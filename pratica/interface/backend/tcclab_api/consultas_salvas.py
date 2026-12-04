"""Consultas livres salvas (N1, N2, ...): o resultado de cada diagnostico ao vivo concluido, para aparecer na lista
lateral junto com as consultas do catalogo.

Fica num JSON em `ao-vivo/consultas-livres.json` (a pasta das validacoes ao vivo). Nao e uma rodada (so pastas com
tcclab.sqlite contam como rodada), entao nada daqui entra no Painel, nos graficos, no Historico nem no catalogo.
"""
from __future__ import annotations

import json
import os
import re
import threading
from pathlib import Path

ID_SALVA = re.compile(r"^N(\d{1,4})$")
MAX_SALVAS = 50


def eh_id_salva(qid: str) -> bool:
    return bool(ID_SALVA.match(qid or ""))


def _antipadroes(job: dict) -> list[str]:
    achados = (((job.get("resultado") or {}).get("diagnostico") or {}).get("resultado") or {}).get("achados") or []
    return sorted({a.get("antipadrao") for a in achados if a.get("antipadrao")})


def _titulo(sql: str) -> str:
    linha = " ".join((sql or "").split())
    return linha if len(linha) <= 90 else linha[:87] + "..."


class ArmazemConsultasLivres:
    def __init__(self, arquivo: Path):
        self.arquivo = arquivo
        self._lock = threading.Lock()

    def _ler(self) -> list[dict]:
        try:
            dados = json.loads(self.arquivo.read_text(encoding="utf-8"))
            return dados.get("consultas", []) if isinstance(dados, dict) else []
        except FileNotFoundError:
            return []
        except (OSError, ValueError):
            return []

    def _gravar(self, consultas: list[dict]) -> None:
        self.arquivo.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.arquivo.with_suffix(".tmp")
        tmp.write_text(json.dumps({"versao": 1, "consultas": consultas}, ensure_ascii=False), encoding="utf-8")
        os.replace(tmp, self.arquivo)

    @staticmethod
    def resumo(c: dict) -> dict:
        job = c.get("trabalho") or {}
        achados = (((job.get("resultado") or {}).get("diagnostico") or {}).get("resultado") or {}).get("achados") or []
        return {"id": c["id"], "nome": c.get("nome"), "titulo": c.get("nome") or _titulo(job.get("sql", "")),
                "sql": job.get("sql", ""), "criado_utc": job.get("criado_utc"), "antipadroes": _antipadroes(job),
                "n_achados": len(achados)}

    def listar(self) -> list[dict]:
        with self._lock:
            return [self.resumo(c) for c in self._ler()]

    def obter(self, qid: str) -> dict | None:
        with self._lock:
            c = next((c for c in self._ler() if c.get("id") == qid), None)
        return None if c is None else {**self.resumo(c), "trabalho": c.get("trabalho")}

    def salvar(self, trabalho: dict, nome: str | None = None) -> str:
        """Guarda um trabalho concluido (como_dict com resultado) e devolve o id novo (N<k>)."""
        with self._lock:
            consultas = self._ler()
            k = max((int(m.group(1)) for c in consultas if (m := ID_SALVA.match(c.get("id", "")))), default=0) + 1
            qid = f"N{k}"
            nome = (nome or "").strip()[:120] or None
            consultas.append({"id": qid, "nome": nome, "trabalho": trabalho})
            self._gravar(consultas[-MAX_SALVAS:])
            return qid

    def excluir(self, qid: str) -> bool:
        with self._lock:
            consultas = self._ler()
            novas = [c for c in consultas if c.get("id") != qid]
            if len(novas) == len(consultas):
                return False
            self._gravar(novas)
            return True
