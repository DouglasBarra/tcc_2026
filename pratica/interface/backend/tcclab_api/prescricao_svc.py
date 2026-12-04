"""Prescricao (camada 3) via tcclab.prescricao, com as justificativas que o nucleo gera.

Offline: usa o SQL, um plano XML (salvo em disco ou capturado ao vivo por quem chama) e o esquema do banco
(experimento/schema_so2010.json). Nunca abre conexao. A interface so apresenta o que o nucleo devolve.
"""
from __future__ import annotations

import re
import threading
from pathlib import Path
from typing import Any

from .adaptadores import _para_json

_RE_DDL = re.compile(r"ON\s+([\w.\[\]]+)\s*\(([^)]*)\)(?:\s*INCLUDE\s*\(([^)]*)\))?", re.I)


def _assinatura_indice(ddl: str | None) -> list[tuple[str, tuple[str, ...], frozenset[str]]]:
    """(tabela, colunas da chave em ordem, colunas do INCLUDE) de cada CREATE INDEX do texto."""
    sig = []
    for m in _RE_DDL.finditer(ddl or ""):
        limpar = lambda s: s.replace("[", "").replace("]", "").strip().lower()  # noqa: E731
        tabela = limpar(m.group(1)).split(".")[-1]
        chave = tuple(limpar(c).split()[0] for c in m.group(2).split(",") if c.strip())
        inc = frozenset(limpar(c) for c in (m.group(3) or "").split(",") if c.strip())
        sig.append((tabela, chave, inc))
    return sig


def colunas_do_catalogo(antipadrao: str, sql_reescrita: str | None) -> list[str] | None:
    """Colunas da reescrita do catalogo para AP3 (o mesmo criterio de experimento/avaliar_prescricao.py)."""
    if antipadrao != "AP3" or not sql_reescrita:
        return None
    m = re.match(r"\s*SELECT (.*?) FROM", sql_reescrita, re.S | re.I)
    return [x.strip() for x in m.group(1).split(",")] if m else None


class ServicoPrescricao:
    def __init__(self, esquema_path: Path):
        self.esquema_path = esquema_path
        self._mod: Any = None
        self._esquema: Any = None
        self._motivo: str | None = None
        self._cache: dict[tuple, dict] = {}
        self._lock = threading.Lock()
        try:
            from tcclab import prescricao, schema  # noqa: PLC0415
            self._mod = prescricao
            if esquema_path.is_file():
                self._esquema = schema.carregar(str(esquema_path))
            else:
                self._motivo = f"esquema não encontrado em {esquema_path}"
        except ModuleNotFoundError as e:
            self._motivo = f"tcclab.prescricao exige o pacote '{e.name}', que não está instalado"
        except Exception as e:  # noqa: BLE001
            self._motivo = f"tcclab.prescricao não pôde ser carregado: {e!r}"

    @property
    def disponivel(self) -> bool:
        return self._mod is not None and self._esquema is not None

    @property
    def motivo(self) -> str | None:
        return self._motivo

    def gerar(self, sql: str, plano_xml: str | None, colunas: list[str] | None = None, ddl_catalogo: str | None = None) -> dict:
        """Roda `prescrever` e devolve {disponivel, erro, resultado}. `ddl_catalogo` marca qual indice gerado e o medido."""
        if not self.disponivel:
            return {"disponivel": False, "motivo": self._motivo, "resultado": None}
        chave = (sql, hash(plano_xml), tuple(colunas or ()), ddl_catalogo)
        with self._lock:
            if chave in self._cache:
                return self._cache[chave]
        try:
            p = self._mod.prescrever(sql, plano_xml, self._esquema, colunas)
            res = _para_json(p.para_dict())
        except Exception as e:  # noqa: BLE001
            return {"disponivel": True, "erro": f"tcclab.prescricao falhou: {e!r}", "resultado": None}
        cat = _assinatura_indice(ddl_catalogo)
        for ind in res.get("indices", []):
            sig = _assinatura_indice(ind.get("ddl"))
            ind["igual_ao_catalogo"] = bool(sig) and bool(cat) and any(
                s[0] == c[0] and s[1] == c[1] and s[2] == c[2] for s in sig for c in cat)
        out = {"disponivel": True, "erro": None, "resultado": res, "colunas_informadas": colunas}
        with self._lock:
            self._cache[chave] = out
        return out
