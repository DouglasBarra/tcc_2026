"""Consulta livre ao vivo: o usuario escreve um SELECT e o backend executa o framework em etapas, com log incremental.

Pensado para a demonstracao (banca): o frontend acompanha as etapas como num log de pipeline de CI.
Etapas: validar a entrada -> conectar -> capturar o plano ESTIMADO (a consulta nao e executada) -> resumir o plano ->
diagnostico (tcclab.diagnostico) -> prescricao (tcclab.prescricao, via ServicoPrescricao) -> verificacao opcional da
reescrita (executa original e reescrita, SO se o plano estimado for barato, com tempo limite curto).

Seguranca (as mesmas salvaguardas de ao_vivo.py, reaproveitadas dele):
  * desligado sem TCCLAB_AO_VIVO=1 (HTTP 503); recusa com coleta em andamento ou trava ocupada (HTTP 409);
  * banco precisa estar na lista de permissao do nucleo (HTTP 403);
  * so SELECT/WITH de instrucao unica (ao_vivo.validar_consulta), verificado na 1a etapa e mostrado no log;
  * NADA e gravado: o trabalho vive so em memoria (ultimos 20). Nao entra em resultados/, graficos, Painel nem Historico.
Desenvolvimento: testado com Conexao falsa (tests/fake_conexao.py) e com o SQL Server local (so_exp).
"""
from __future__ import annotations

import copy
import threading
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Callable

from tcclab import canais, catalogo
from tcclab.driver import Conexao

from .adaptadores import AdaptadorDiagnostico
from .ao_vivo import AoVivo, agora_utc, validar_consulta
from .planos_svc import resumir_plano
from .trava import TravaOcupada

# Verificacao da reescrita: so roda se o plano estimado indicar consulta barata (ela EXECUTA original e reescrita e
# le todas as linhas para comparar). Valores escolhidos para a demonstracao, nao sao parametros do experimento.
VERIF_CUSTO_MAX = 40.0          # custo estimado da instrucao (StatementSubTreeCost) acima disso: nao verifica
VERIF_LINHAS_MAX = 200_000      # linhas estimadas no resultado acima disso: nao verifica
VERIF_TIMEOUT_S = 20.0          # tempo limite de cada lote na conexao da verificacao
MAX_TRABALHOS = 20

# Leitura das regras para quem nao e da area (os titulos tecnicos ficam em tcclab.diagnostico.REGRAS).
REGRAS_LEIGAS = {
    "S1": "SELECT * (pede todas as colunas da tabela)",
    "S2": "função aplicada à coluna do filtro (impede o uso direto de índice)",
    "S3": "subconsulta repetida para cada linha (subconsulta correlacionada)",
    "P1": "leitura da tabela inteira para filtrar poucas linhas",
    "P2": "idas extras à tabela para buscar colunas (Key Lookup)",
    "P3": "função sobre a coluna no filtro, vista no plano",
    "P4": "avisos do otimizador no plano (ex.: conversão de tipo)",
    "P5": "índice que o próprio otimizador sugere",
    "P6": "laço aninhado executado muitas vezes",
}
ETAPAS = (
    ("validar", "Validar a consulta"),
    ("conectar", "Conectar ao SQL Server"),
    ("plano", "Capturar o plano de execução estimado"),
    ("resumo", "Ler o plano: operadores e custo"),
    ("diagnostico", "Diagnóstico: procurar antipadrões"),
    ("prescricao", "Prescrição: gerar correções"),
    ("verificacao", "Verificar a reescrita no banco"),
)


class _Falha(Exception):
    """Falha de etapa ja registrada no log (a mensagem vai para trabalho.erro)."""


@dataclass
class Etapa:
    id: str
    titulo: str
    estado: str = "pendente"            # pendente | rodando | ok | aviso | falhou | pulada
    inicio_ms: float | None = None      # relativo ao inicio do trabalho
    duracao_ms: float | None = None
    linhas: list[dict] = field(default_factory=list)


@dataclass
class TrabalhoLivre:
    id: str
    sql: str
    banco: str
    verificar: bool
    criado_utc: str
    estado: str = "executando"          # executando | concluido | erro
    etapas: list[Etapa] = field(default_factory=lambda: [Etapa(i, t) for i, t in ETAPAS])
    erro: str | None = None
    etapa_falhou: str | None = None
    resultado: dict | None = None
    fim_utc: str | None = None
    duracao_ms: float | None = None
    nome: str | None = None
    salva_id: str | None = None         # id N<k> com que o resultado foi salvo na lista de consultas
    _t0: float = field(default_factory=time.perf_counter, repr=False)
    _lock: threading.Lock = field(default_factory=threading.Lock, repr=False)

    def _ms(self) -> float:
        return round((time.perf_counter() - self._t0) * 1000.0, 1)

    def etapa(self, id_: str) -> Etapa:
        return next(e for e in self.etapas if e.id == id_)

    def log(self, id_: str, texto: str, nivel: str = "info") -> None:
        with self._lock:
            self.etapa(id_).linhas.append({"t_ms": self._ms(), "nivel": nivel, "texto": texto})

    def iniciar(self, id_: str) -> None:
        with self._lock:
            e = self.etapa(id_)
            e.estado, e.inicio_ms = "rodando", self._ms()

    def terminar(self, id_: str, estado: str) -> None:
        with self._lock:
            e = self.etapa(id_)
            e.estado = estado
            e.duracao_ms = round(self._ms() - (e.inicio_ms or 0.0), 1)

    def como_dict(self, com_resultado: bool = True) -> dict:
        with self._lock:
            return {
                "id": self.id, "tipo": "consulta_livre", "banco": self.banco, "sql": self.sql, "verificar": self.verificar,
                "estado": self.estado, "criado_utc": self.criado_utc, "fim_utc": self.fim_utc, "duracao_ms": self.duracao_ms,
                "erro": self.erro, "etapa_falhou": self.etapa_falhou, "nome": self.nome, "salva_id": self.salva_id,
                "etapas": [{"id": e.id, "titulo": e.titulo, "estado": e.estado, "inicio_ms": e.inicio_ms,
                            "duracao_ms": e.duracao_ms, "linhas": list(e.linhas)} for e in self.etapas],
                "resultado": self.resultado if (com_resultado and self.estado == "concluido") else None,
            }


def _fmt(x: Any, casas: int = 0) -> str:
    if x is None:
        return "n/d"
    try:
        v = float(x)
    except (TypeError, ValueError):
        return str(x)
    s = f"{v:,.{casas}f}"
    return s.replace(",", " ").replace(".", ",").replace(" ", ".")


def _msg(e: BaseException) -> str:
    """Texto da excecao sem a tupla do driver (pytds devolve args = (mensagem, None))."""
    a = getattr(e, "args", None)
    return a[0] if a and isinstance(a[0], str) else str(e)


def _curto(s: str | None, n: int = 110) -> str:
    s = " ".join((s or "").split())
    return s if len(s) <= n else s[: n - 1] + "…"


class ConsultaLivre:
    def __init__(self, ao_vivo: AoVivo, diag: AdaptadorDiagnostico, presc: Callable[[], Any],
                 fabrica_verificacao: Callable[[str, float], Conexao] | None = None, host: Callable[[], str] | None = None,
                 ao_salvar: Callable[[dict, str | None], str] | None = None):
        self.ao_salvar = ao_salvar
        self.ao_vivo = ao_vivo
        self.diag = diag
        self.presc = presc
        self.fabrica_verificacao = fabrica_verificacao
        self.host = host
        self.trabalhos: dict[str, TrabalhoLivre] = {}
        self._ctxs: dict[str, dict] = {}      # conexao, XML e resultado parcial de cada trabalho (fora do objeto exposto)
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ API
    def iniciar(self, sql: str, banco: str | None = None, verificar: bool = True, nome: str | None = None) -> TrabalhoLivre:
        av = self.ao_vivo
        av._exigir_disponivel()                       # 503 desligado / 409 coleta em andamento
        alvo = av._banco(banco)                       # 403 fora da lista de permissao
        if not av.trava.tentar(f"consulta livre em {alvo}"):
            raise TravaOcupada(av.trava.estado().get("dono") or "desconhecido", time.time())
        try:
            job = TrabalhoLivre(id=time.strftime("%Y%m%d-%H%M%S", time.gmtime()) + "-" + uuid.uuid4().hex[:6],
                                sql=sql if isinstance(sql, str) else "", banco=alvo, verificar=bool(verificar),
                                criado_utc=agora_utc(), nome=(nome or "").strip()[:120] or None)
            with self._lock:
                self.trabalhos[job.id] = job
                for velho in sorted(self.trabalhos)[:-MAX_TRABALHOS]:
                    self.trabalhos.pop(velho, None)
            threading.Thread(target=self._executar, args=(job,), name=f"consulta-livre-{job.id}", daemon=True).start()
        except BaseException:
            av.trava.liberar()
            raise
        return job

    def obter(self, job_id: str) -> TrabalhoLivre | None:
        with self._lock:
            return self.trabalhos.get(job_id)

    # ------------------------------------------------------------------ execucao
    def _executar(self, job: TrabalhoLivre) -> None:
        ctx = self._ctxs.setdefault(job.id, {"resultado": {}})
        atual = None
        estado, erro = "erro", None
        try:
            for id_, fn in (("validar", self._validar), ("conectar", self._conectar), ("plano", self._plano),
                            ("resumo", self._resumo), ("diagnostico", self._diagnostico), ("prescricao", self._prescricao),
                            ("verificacao", self._verificacao)):
                atual = id_
                job.iniciar(id_)
                job.terminar(id_, fn(job) or "ok")
            estado = "concluido"
        except _Falha as e:
            job.terminar(atual, "falhou")
            erro = str(e)
        except BaseException as e:  # noqa: BLE001 - o trabalho nunca pode vazar a trava
            erro = f"{type(e).__name__}: {_curto(_msg(e), 300)}"
            if atual:
                job.log(atual, f"erro inesperado: {erro}", "erro")
                job.terminar(atual, "falhou")
        finally:
            con = ctx.pop("con", None)
            if con is not None:
                try:
                    con.fechar()
                except Exception:  # noqa: BLE001
                    pass
            self.ao_vivo.trava.liberar()     # antes de publicar o estado final: o proximo pedido ja encontra a trava livre
            self._ctxs.pop(job.id, None)
            with job._lock:
                if estado != "concluido":
                    for e in job.etapas:
                        if e.estado == "pendente":
                            e.estado = "cancelada"
                job.fim_utc = agora_utc()
                job.duracao_ms = job._ms()
                job.erro, job.etapa_falhou = erro, (atual if estado != "concluido" else None)
                job.resultado = ctx["resultado"] if estado == "concluido" else None
            # salva o resultado na lista de consultas ANTES de publicar "concluido", para o frontend ja receber o id
            salva_id = None
            if estado == "concluido" and self.ao_salvar is not None:
                try:
                    snap = job.como_dict(com_resultado=False)
                    snap.update({"estado": "concluido", "resultado": job.resultado})
                    snap.pop("salva_id", None)
                    salva_id = self.ao_salvar(snap, job.nome)
                except Exception as e:  # noqa: BLE001 - falhar ao salvar nao desfaz o diagnostico
                    job.log("verificacao", f"aviso: não foi possível salvar a consulta na lista ({type(e).__name__})", "aviso")
            with job._lock:
                job.salva_id = salva_id
                job.estado = estado

    def _ctx(self, job: TrabalhoLivre) -> dict:
        return self._ctxs.setdefault(job.id, {"resultado": {}})

    # ------------------------------------------------------------------ etapas
    def _validar(self, job: TrabalhoLivre) -> str:
        sql = job.sql
        job.log("validar", "$ tcclab validar --somente-leitura", "cmd")
        n_linhas = len(sql.splitlines()) if isinstance(sql, str) else 0
        job.log("validar", f"texto recebido: {_fmt(len(sql or ''))} caracteres em {n_linhas} linha(s)")
        try:
            validar_consulta(sql)
        except ValueError as e:
            msg = str(e).removeprefix("sql: ")
            job.log("validar", f"consulta recusada: {msg}", "erro")
            job.log("validar", "por segurança, o modo ao vivo só aceita UMA consulta de leitura (SELECT ou WITH)", "erro")
            raise _Falha(f"consulta recusada na validação: {msg}") from e
        job.log("validar", "uma única instrução, começando com SELECT/WITH", "ok")
        job.log("validar", "nenhum comando de escrita ou administração (INSERT, UPDATE, DELETE, DROP, EXEC...)", "ok")
        job.log("validar", "consulta aceita: é só leitura", "ok")
        return "ok"

    def _conectar(self, job: TrabalhoLivre) -> str:
        host = ""
        if self.host:
            try:
                host = self.host()
            except Exception:  # noqa: BLE001
                host = ""
        job.log("conectar", f"$ conectar {host + '/' if host else ''}{job.banco}", "cmd")
        job.log("conectar", f"banco '{job.banco}' está na lista de bancos permitidos", "ok")
        job.log("conectar", "trava global adquirida: nenhum outro experimento roda ao mesmo tempo", "ok")
        t0 = time.perf_counter()
        try:
            con = self.ao_vivo.fabrica(job.banco)
        except Exception as e:  # noqa: BLE001
            job.log("conectar", f"falha ao conectar: {type(e).__name__}: {_curto(_msg(e), 200)}", "erro")
            raise _Falha(f"não foi possível conectar ao banco {job.banco}") from e
        self._ctx(job)["con"] = con
        job.log("conectar", f"conectado em {_fmt((time.perf_counter() - t0) * 1000, 0)} ms", "ok")
        try:
            r = con.executar_lote("SELECT @@VERSION")
            linhas = [c for c in r.conjuntos if not c.eh_plano_xml and c.linhas]
            if linhas:
                versao = str(linhas[0].linhas[0][0]).splitlines()[0].strip()
                job.log("conectar", f"servidor: {_curto(versao, 90)}")
        except Exception:  # noqa: BLE001 - informativo
            pass
        return "ok"

    def _plano(self, job: TrabalhoLivre) -> str:
        con = self._ctx(job)["con"]
        job.log("plano", "$ SET SHOWPLAN_XML ON", "cmd")
        job.log("plano", "enviando a consulta: o servidor só monta o plano, NÃO executa a consulta")
        t0 = time.perf_counter()
        try:
            xml, _ = canais.capturar_plano_estimado(con, job.sql)
        except Exception as e:  # noqa: BLE001
            job.log("plano", f"o servidor recusou a consulta: {_curto(_msg(e), 300)}", "erro")
            raise _Falha(f"o SQL Server não conseguiu planejar a consulta: {_curto(_msg(e), 200)}") from e
        job.log("plano", "$ SET SHOWPLAN_XML OFF", "cmd")
        job.log("plano", f"plano recebido em {_fmt((time.perf_counter() - t0) * 1000, 0)} ms ({_fmt(len(xml) / 1024, 1)} KB de XML)", "ok")
        self._ctx(job)["xml"] = xml
        res = self._ctx(job)["resultado"]
        res.update({"origem": "ao_vivo", "banco": job.banco, "tipo_plano": "estimado", "plano_xml": xml,
                    "capturado_utc": agora_utc(), "sql": job.sql})
        return "ok"

    def _resumo(self, job: TrabalhoLivre) -> str:
        resumo = resumir_plano(self._ctx(job)["xml"])
        self._ctx(job)["resultado"]["plano"] = resumo
        if not resumo.get("valido"):
            job.log("resumo", f"plano ilegível: {resumo.get('motivo')}", "aviso")
            return "aviso"
        ops = resumo.get("operadores") or []
        job.log("resumo", f"custo estimado da consulta: {_fmt(resumo.get('custo_subarvore'), 3)} · linhas estimadas no resultado: {_fmt(resumo.get('linhas_estimadas'))}")
        job.log("resumo", f"{len(ops)} operador(es) no plano:")
        for o in ops[:14]:
            obj = f"  em {_curto(o.get('objeto'), 60)}" if o.get("objeto") else ""
            job.log("resumo", f"  nó {o.get('node_id')}: {o.get('operador_fisico')}{obj}  (≈ {_fmt(o.get('linhas_estimadas'))} linhas)")
        if len(ops) > 14:
            job.log("resumo", f"  … mais {len(ops) - 14} operador(es)")
        for a in resumo.get("avisos") or []:
            job.log("resumo", f"aviso do otimizador: {_curto(str(a), 140)}", "aviso")
        for m in resumo.get("indices_ausentes") or []:
            job.log("resumo", f"o otimizador sugere um índice em {m.get('tabela')} (impacto estimado {_fmt(m.get('impacto'), 1)}%)", "aviso")
        return "ok"

    def _diagnostico(self, job: TrabalhoLivre) -> str:
        job.log("diagnostico", "$ tcclab diagnosticar --sql --plano estimado", "cmd")
        d = self.diag.executar(job.sql, self._ctx(job)["xml"])
        self._ctx(job)["resultado"]["diagnostico"] = d
        if not d.get("disponivel"):
            job.log("diagnostico", f"módulo de diagnóstico indisponível: {d.get('motivo')}", "aviso")
            return "aviso"
        if d.get("erro"):
            job.log("diagnostico", d["erro"], "erro")
            raise _Falha("o módulo de diagnóstico falhou")
        r = d.get("resultado") or {}
        achados = r.get("achados") or []
        if not r.get("sql_analisavel", True):
            job.log("diagnostico", f"o texto do SQL não pôde ser analisado: {r.get('motivo_sql')} (isso NÃO significa 'sem problemas')", "aviso")
        por_regra: dict[str, int] = {}
        for a in achados:
            por_regra[a.get("regra")] = por_regra.get(a.get("regra"), 0) + 1
        ignoradas = r.get("regras_ignoradas") or {}
        for rid in list(r.get("regras_executadas") or []) + [k for k in ignoradas if k not in (r.get("regras_executadas") or [])]:
            nome = REGRAS_LEIGAS.get(rid, rid)
            if rid in ignoradas:
                job.log("diagnostico", f"regra {rid} · {nome} → não executada ({ignoradas[rid]})", "aviso")
            elif por_regra.get(rid):
                job.log("diagnostico", f"regra {rid} · {nome} → {por_regra[rid]} achado(s)", "aviso")
            else:
                job.log("diagnostico", f"regra {rid} · {nome} → nada encontrado", "ok")
        for a in achados:
            ap = f" [{a.get('antipadrao')}]" if a.get("antipadrao") else ""
            job.log("diagnostico", f"achado {a.get('id')}{ap} gravidade {a.get('gravidade')}, {a.get('nivel')}: {_curto(a.get('explicacao'), 140)}",
                    "erro" if a.get("gravidade") == "alta" else "aviso")
        for av in r.get("avisos") or []:
            job.log("diagnostico", f"aviso: {_curto(str(av), 140)}", "aviso")
        conf = sum(1 for a in achados if a.get("nivel") == "confirmado")
        job.log("diagnostico", f"{len(achados)} achado(s), {conf} confirmado(s) pelo SQL e pelo plano" if achados
                else "nenhum antipadrão encontrado nas regras executadas", "ok")
        return "ok"

    def _prescricao(self, job: TrabalhoLivre) -> str:
        job.log("prescricao", "$ tcclab prescrever --indices --reescritas", "cmd")
        try:
            svc = self.presc()
        except Exception:  # noqa: BLE001
            svc = None
        if svc is None:
            dados = {"disponivel": False, "motivo": "serviço de prescrição não configurado", "resultado": None}
        else:
            dados = copy.deepcopy(svc.gerar(job.sql, self._ctx(job)["xml"], None, None))  # gerar usa cache: nunca alterar o original
        self._ctx(job)["resultado"]["prescricao"] = dados
        if not dados.get("disponivel"):
            job.log("prescricao", f"prescrição indisponível: {dados.get('motivo')}", "aviso")
            return "aviso"
        if dados.get("erro"):
            job.log("prescricao", dados["erro"], "erro")
            raise _Falha("o módulo de prescrição falhou")
        r = dados.get("resultado") or {}
        propostos = [i for i in r.get("indices") or [] if i.get("decisao") == "propor"]
        for i in r.get("indices") or []:
            if i.get("decisao") == "propor":
                job.log("prescricao", f"índice proposto em {i.get('tabela')}: {_curto(i.get('ddl'), 160)}", "ok")
            else:
                job.log("prescricao", f"índice NÃO recomendado em {i.get('tabela')}: {_curto(i.get('justificativa'), 140)}")
        for c in r.get("reescritas") or []:
            job.log("prescricao", f"reescrita {c.get('regra')}: {_curto(c.get('titulo'), 120)} (candidata, ainda não verificada)", "ok")
        for rec in r.get("recomendacoes") or []:
            job.log("prescricao", f"recomendação {rec.get('regra')}: {_curto(rec.get('texto'), 140)}")
        n_rw = len(r.get("reescritas") or [])
        job.log("prescricao", f"{len(propostos)} índice(s) e {n_rw} reescrita(s) sugeridos, cada um com justificativa", "ok")
        return "ok"

    def _verificacao(self, job: TrabalhoLivre) -> str:
        res = self._ctx(job)["resultado"]
        info = {"executada": False, "motivo": None, "limites": {"custo_max": VERIF_CUSTO_MAX, "linhas_max": VERIF_LINHAS_MAX,
                                                                "tempo_limite_s": VERIF_TIMEOUT_S}}
        res["verificacao"] = info
        r = ((res.get("prescricao") or {}).get("resultado") or {})
        alvos = list(r.get("reescritas") or [])
        final = r.get("reescrita_final")
        if final and not any(c.get("sql_reescrito") == final.get("sql_reescrito") for c in alvos):
            alvos.append(final)

        def pular(motivo: str, nivel: str = "info") -> str:
            info["motivo"] = motivo
            job.log("verificacao", f"não verificada: {motivo}", nivel)
            return "pulada"

        if not job.verificar:
            return pular("verificação desligada pelo usuário")
        if not alvos:
            return pular("não há reescrita para comparar")
        plano = res.get("plano") or {}
        custo, linhas = plano.get("custo_subarvore"), plano.get("linhas_estimadas")
        if custo is None or custo > VERIF_CUSTO_MAX:
            return pular(f"custo estimado {_fmt(custo, 1)} acima do limite de {_fmt(VERIF_CUSTO_MAX, 0)} para a demonstração "
                         "(executar a consulta levaria tempo demais)", "aviso")
        if linhas is not None and linhas > VERIF_LINHAS_MAX:
            return pular(f"o resultado teria ≈ {_fmt(linhas)} linhas, acima do limite de {_fmt(VERIF_LINHAS_MAX)}", "aviso")
        if self.fabrica_verificacao is None:
            return pular("conexão de verificação indisponível", "aviso")
        job.log("verificacao", f"$ executar original e reescrita (tempo limite de {_fmt(VERIF_TIMEOUT_S, 0)} s por consulta)", "cmd")
        job.log("verificacao", "compara as linhas devolvidas (mesmo conjunto, em qualquer ordem)")
        try:
            con = self.fabrica_verificacao(job.banco, VERIF_TIMEOUT_S)
        except Exception as e:  # noqa: BLE001
            return pular(f"falha ao abrir a conexão de verificação: {_curto(_msg(e), 160)}", "aviso")
        algum_ok = algum_ruim = False
        try:
            try:  # o servidor recusa sozinho qualquer consulta cujo custo estimado passe do limite
                con.executar_lote(f"SET QUERY_GOVERNOR_COST_LIMIT {int(VERIF_CUSTO_MAX)}")
                con.executar_lote("SET LOCK_TIMEOUT 5000")
            except Exception:  # noqa: BLE001
                pass
            for c in alvos:
                q = catalogo.Consulta(id=c.get("regra") or "RW", antipadrao="-", titulo=c.get("titulo") or "", tabelas=[],
                                      seletividade="-", sql_original=job.sql, sql_reescrita=c.get("sql_reescrito"),
                                      sql_equivalencia=c.get("sql_equivalencia"))
                t0 = time.perf_counter()
                try:
                    v = catalogo.verificar_equivalencia(con, q)
                except Exception as e:  # noqa: BLE001 - erro, tempo esgotado: nunca vira "verificada"
                    c["status"], c["verificacao"] = "erro", {"erro": _curto(_msg(e), 300)}
                    job.log("verificacao", f"{c.get('regra')}: não verificada ({type(e).__name__}: {_curto(_msg(e), 140)})", "aviso")
                    algum_ruim = True
                    if isinstance(e, (TimeoutError, OSError)):   # tempo esgotado: a conexao nao serve mais; nao insiste
                        job.log("verificacao", "tempo esgotado: as demais reescritas ficam não verificadas", "aviso")
                        break
                    continue
                ms = (time.perf_counter() - t0) * 1000
                c["verificacao"] = v
                if v.get("ok"):
                    c["status"] = "equivalente_nos_dados"
                    algum_ok = True
                    job.log("verificacao", f"{c.get('regra')}: mesmo resultado nos dados ({_fmt(v.get('linhas'))} linha(s), {_fmt(ms, 0)} ms)", "ok")
                else:
                    c["status"] = "divergente"
                    algum_ruim = True
                    job.log("verificacao", f"{c.get('regra')}: resultado DIFERENTE do original: a reescrita é descartada", "erro")
        finally:
            try:
                con.fechar()
            except Exception:  # noqa: BLE001
                pass
        # a combinada pode ser a mesma candidata de uma regra so: copia o status
        if final and final not in alvos:
            par = next((c for c in alvos if c.get("sql_reescrito") == final.get("sql_reescrito")), None)
            if par is not None:
                final["status"], final["verificacao"] = par.get("status"), copy.deepcopy(par.get("verificacao"))
        info["executada"] = True
        job.log("verificacao", "vale para os dados deste banco, nesta execução; não é prova lógica de equivalência")
        return "aviso" if algum_ruim or not algum_ok else "ok"
