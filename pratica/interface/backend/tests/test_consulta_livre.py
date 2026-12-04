"""Consulta livre ao vivo (log por etapas) SOMENTE com Conexao falsa (fake_conexao.py). Nenhum teste toca em SQL Server.

Cobre: desligado (503), trava (409) durante a execucao, SQL perigoso recusado na 1a etapa sem abrir conexao, falha do
servidor destacada na etapa do plano, caminho feliz com diagnostico/prescricao/verificacao, e nada gravado em disco.
"""
import threading
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

import tcclab_api.consulta_livre as CL
from conftest import cfg_ao_vivo
from fake_conexao import FakeConexao
from tcclab_api.main import create_app
from tcclab_api.prescricao_svc import ServicoPrescricao

ESQUEMA_REAL = Path(__file__).resolve().parents[3] / "experimento" / "schema_so2010.json"
SQL = "SELECT Id, Title FROM dbo.Posts WHERE YEAR(CreationDate) = 2008"
URL = "/api/ao-vivo/consulta-livre"


def esperar(c: TestClient, job_id: str, tempo: float = 20.0) -> dict:
    fim = time.time() + tempo
    while time.time() < fim:
        j = c.get(f"{URL}/{job_id}").json()
        if j["estado"] != "executando":
            return j
        time.sleep(0.03)
    raise AssertionError("consulta livre não terminou")


def etapas(job: dict) -> dict:
    return {e["id"]: e for e in job["etapas"]}


def texto(etapa: dict) -> str:
    return "\n".join(l["texto"] for l in etapa["linhas"])


def arvore(p: Path) -> list:
    return sorted(str(x.relative_to(p)) for x in p.rglob("*")) if p.exists() else []


@pytest.fixture()
def livre(tmp_cfg, cfg_nucleo_teste):
    criadas: list[FakeConexao] = []

    def montar(com_prescricao: bool = True, **kw):
        def fabrica(banco):
            c = FakeConexao(banco=banco, **kw)
            criadas.append(c)
            return c
        app = create_app(cfg_ao_vivo(tmp_cfg), fabrica_conexao=fabrica, cfg_nucleo=cfg_nucleo_teste)
        if com_prescricao and ESQUEMA_REAL.is_file():
            app.state.presc = ServicoPrescricao(ESQUEMA_REAL)
        return TestClient(app)

    return montar, criadas


def test_desligado_devolve_503_sem_conexao(cliente):
    r = cliente.post(URL, json={"sql": SQL})
    assert r.status_code == 503 and r.json()["codigo"] == "ao_vivo_desabilitado"


def test_banco_fora_da_lista_devolve_403(livre):
    montar, criadas = livre
    r = montar().post(URL, json={"sql": SQL, "banco": "StackOverflow2010"})
    assert r.status_code == 403 and criadas == []


def test_trabalho_inexistente_404(livre):
    montar, _ = livre
    assert montar().get(f"{URL}/nao-existe").status_code == 404


@pytest.mark.parametrize("sql", ["DELETE FROM dbo.Posts", "SELECT 1; DROP TABLE dbo.Posts", "EXEC sp_who", "   "])
def test_sql_perigoso_falha_na_validacao_sem_abrir_conexao(livre, sql):
    montar, criadas = livre
    c = montar()
    r = c.post(URL, json={"sql": sql})
    assert r.status_code == 202, r.text
    job = esperar(c, r.json()["id"])
    e = etapas(job)
    assert job["estado"] == "erro" and job["etapa_falhou"] == "validar" and job["resultado"] is None
    assert e["validar"]["estado"] == "falhou" and any(l["nivel"] == "erro" for l in e["validar"]["linhas"])
    assert all(e[k]["estado"] == "cancelada" for k in ("conectar", "plano", "diagnostico", "prescricao", "verificacao"))
    assert criadas == []                                                               # nunca chegou ao banco
    assert c.get("/api/estado").json()["ao_vivo"]["trava"]["ocupada"] is False


def test_caminho_feliz_com_diagnostico_prescricao_e_verificacao(livre, tmp_cfg, monkeypatch):
    monkeypatch.setattr(CL, "VERIF_CUSTO_MAX", 1e9)       # o plano da fixture e de uma tabela grande; aqui so importa o fluxo
    monkeypatch.setattr(CL, "VERIF_LINHAS_MAX", 1e12)
    antes = (arvore(tmp_cfg.resultados), arvore(tmp_cfg.ao_vivo_dir))
    montar, criadas = livre
    c = montar()
    r = c.post(URL, json={"sql": SQL})
    assert r.status_code == 202
    job = esperar(c, r.json()["id"])
    assert job["estado"] == "concluido", job["erro"]
    e = etapas(job)
    assert [x["id"] for x in job["etapas"]] == ["validar", "conectar", "plano", "resumo", "diagnostico", "prescricao", "verificacao"]
    for x in job["etapas"]:
        assert x["estado"] in ("ok", "aviso", "pulada") and x["duracao_ms"] is not None and x["linhas"], x
    assert "NÃO executa" in texto(e["plano"])
    res = job["resultado"]
    assert res["tipo_plano"] == "estimado" and res["banco"] == "so_exp" and res["plano"]["valido"] and res["plano_xml"]
    assert res["diagnostico"]["disponivel"] is True and res["diagnostico"]["resultado"]["achados"]
    assert "regra S2" in texto(e["diagnostico"])
    if ESQUEMA_REAL.is_file():
        p = res["prescricao"]
        assert p["disponivel"] and p["erro"] is None and p["resultado"]["reescritas"]
        rw = p["resultado"]["reescritas"][0]
        assert rw["status"] == "equivalente_nos_dados" and rw["verificacao"]["ok"]  # a falsa devolve o mesmo hash
        assert res["verificacao"]["executada"] is True and e["verificacao"]["estado"] == "ok"
    # conexoes fechadas, trava liberada, SHOWPLAN desligado, nada gravado
    assert criadas and all(x.fechada for x in criadas) and criadas[0].showplan is False
    assert c.get("/api/estado").json()["ao_vivo"]["trava"]["ocupada"] is False
    # nada vai para as rodadas; o resultado e salvo so na lista de consultas livres (N1), fora de qualquer rodada
    assert arvore(tmp_cfg.resultados) == antes[0]
    assert sorted(set(arvore(tmp_cfg.ao_vivo_dir)) - set(antes[1])) == ["consultas-livres.json"]
    assert job["salva_id"] == "N1"
    lista = c.get("/api/consultas-livres").json()["consultas"]
    assert [x["id"] for x in lista] == ["N1"] and lista[0]["antipadroes"]
    salva = c.get("/api/consultas-livres/N1").json()
    assert salva["trabalho"]["resultado"]["diagnostico"]["resultado"]["achados"] and salva["trabalho"]["etapas"]
    assert all(r["rodada"] != "N1" for r in c.get("/api/rodadas").json()["rodadas"])
    assert c.delete("/api/consultas-livres/N1").status_code == 200
    assert c.get("/api/consultas-livres").json()["consultas"] == []
    assert c.get("/api/consultas-livres/N1").status_code == 404
    assert not any(s.upper().startswith(("CREATE", "DROP", "ALTER", "INSERT", "UPDATE", "DELETE")) for x in criadas for s in x.chamadas)


def test_verificacao_pulada_quando_o_plano_e_caro(livre, monkeypatch):
    monkeypatch.setattr(CL, "VERIF_CUSTO_MAX", 0.0001)                 # qualquer plano fica "caro"
    montar, criadas = livre
    c = montar()
    job = esperar(c, c.post(URL, json={"sql": SQL}).json()["id"])
    assert job["estado"] == "concluido"
    v = etapas(job)["verificacao"]
    assert v["estado"] == "pulada" and "não verificada" in texto(v)
    assert job["resultado"]["verificacao"]["executada"] is False
    assert len(criadas) == 1                                            # nenhuma conexao extra: nada foi executado
    for rw in ((job["resultado"]["prescricao"].get("resultado") or {}).get("reescritas") or []):
        assert rw["status"] == "nao_verificada"                         # nunca finge que verificou


def test_verificacao_desligada_pelo_usuario(livre, monkeypatch):
    monkeypatch.setattr(CL, "VERIF_CUSTO_MAX", 1e9)
    montar, criadas = livre
    c = montar()
    job = esperar(c, c.post(URL, json={"sql": SQL, "verificar": False}).json()["id"])
    assert etapas(job)["verificacao"]["estado"] == "pulada" and len(criadas) == 1


def test_reescrita_divergente_e_marcada(livre, monkeypatch):
    if not ESQUEMA_REAL.is_file():
        pytest.skip("esquema do banco ausente")
    monkeypatch.setattr(CL, "VERIF_CUSTO_MAX", 1e9)
    monkeypatch.setattr(CL, "VERIF_LINHAS_MAX", 1e12)
    montar, _ = livre
    c = montar(divergir_se="CreationDate >=")
    job = esperar(c, c.post(URL, json={"sql": SQL}).json()["id"])
    rw = job["resultado"]["prescricao"]["resultado"]["reescritas"][0]
    assert rw["status"] == "divergente" and etapas(job)["verificacao"]["estado"] == "aviso"


def test_falha_do_servidor_destaca_a_etapa_do_plano_e_libera_trava(livre):
    montar, criadas = livre
    c = montar(falhar_se="YEAR(CreationDate)")
    job = esperar(c, c.post(URL, json={"sql": SQL}).json()["id"])
    e = etapas(job)
    assert job["estado"] == "erro" and job["etapa_falhou"] == "plano" and e["plano"]["estado"] == "falhou"
    assert e["validar"]["estado"] == "ok" and e["conectar"]["estado"] == "ok" and e["diagnostico"]["estado"] == "cancelada"
    assert "falha simulada" in texto(e["plano"]) and job["resultado"] is None
    assert criadas[0].fechada and criadas[0].showplan is False
    assert c.get("/api/estado").json()["ao_vivo"]["trava"]["ocupada"] is False


def test_trava_ocupada_devolve_409_enquanto_roda(livre):
    montar, _ = livre
    segurar, iniciou = threading.Event(), threading.Event()
    c = montar(bloquear=segurar, iniciou=iniciou)
    r = c.post(URL, json={"sql": SQL})
    assert r.status_code == 202
    try:
        assert iniciou.wait(10)
        j = c.get(f"{URL}/{r.json()['id']}").json()
        assert j["estado"] == "executando" and j["resultado"] is None
        assert etapas(j)["validar"]["estado"] == "ok" and etapas(j)["conectar"]["estado"] == "rodando"
        r2 = c.post(URL, json={"sql": SQL})
        assert r2.status_code == 409 and r2.json()["codigo"] == "trava_ocupada"
        assert c.post("/api/ao-vivo/diagnosticar", json={"sql": SQL}).status_code == 409
    finally:
        segurar.set()
    assert esperar(c, r.json()["id"])["estado"] == "concluido"
    assert c.get("/api/estado").json()["ao_vivo"]["trava"]["ocupada"] is False


def test_nao_aparece_nos_trabalhos_da_validacao(livre):
    montar, _ = livre
    c = montar()
    esperar(c, c.post(URL, json={"sql": SQL}).json()["id"])
    assert c.get("/api/ao-vivo/trabalhos").json() == {"trabalhos": []}
    assert c.get("/api/rodadas").json()["rodadas"] == []
