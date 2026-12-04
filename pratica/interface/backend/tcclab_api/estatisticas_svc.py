"""Detalhes das estatisticas citadas num plano (OptimizerStatsUsage): coluna, origem e amostragem.

O XML do plano so traz o nome da estatistica (ex.: _WA_Sys_00000003_7E6CC920). Para explicar "o que e" na tela,
consulta os metadados do banco (sys.stats, sys.stats_columns, sys.indexes, sys.dm_db_stats_properties): leitura de
catalogo, instantanea, que nao toca nos dados. So e chamada com o modo ao vivo ligado.
"""
from __future__ import annotations

import re

from tcclab.driver import Conexao

_RE_TABELA = re.compile(r"^[A-Za-z0-9_.\[\] ]{1,256}$")
_RE_NOME = re.compile(r"^[A-Za-z0-9_#@$ ]{1,128}$")
MAX_ITENS = 40


def _limpar_tabela(t: str) -> str:
    return (t or "").replace("[", "").replace("]", "").strip()


def _lit(s: str) -> str:
    return "N'" + s.replace("'", "''") + "'"


def detalhar(con: Conexao, itens: list[dict]) -> list[dict]:
    """itens: [{tabela: 'dbo.Badges', estatistica: '_WA_Sys_...'}] -> mesmos itens com os metadados (ou existe=False)."""
    validos = []
    for it in itens[:MAX_ITENS]:
        tab, nome = _limpar_tabela(it.get("tabela", "")), (it.get("estatistica") or "").strip()
        if _RE_TABELA.match(tab) and _RE_NOME.match(nome):
            validos.append((tab, nome))
    if not validos:
        return []
    valores = ", ".join(f"({_lit(t)}, {_lit(n)})" for t, n in validos)
    sql = f"""
SET NOCOUNT ON;
SELECT v.tabela, v.nome, s.stats_id,
       (SELECT STRING_AGG(c.name, ', ') WITHIN GROUP (ORDER BY sc.stats_column_id)
          FROM sys.stats_columns sc JOIN sys.columns c ON c.object_id = sc.object_id AND c.column_id = sc.column_id
         WHERE sc.object_id = s.object_id AND sc.stats_id = s.stats_id) AS colunas,
       CAST(s.auto_created AS int), CAST(s.user_created AS int), i.name AS indice, CAST(i.is_primary_key AS int), i.type_desc,
       sp.rows, sp.rows_sampled, CONVERT(varchar(19), sp.last_updated, 126), sp.modification_counter,
       -- _WA_Sys_<id da coluna em hex>_<id do objeto>: a coluna sai do proprio nome, mesmo que a estatistica nao exista mais
       CASE WHEN v.nome LIKE '[_]WA[_]Sys[_]%' THEN COL_NAME(OBJECT_ID(v.tabela),
            TRY_CONVERT(int, TRY_CONVERT(varbinary(4), '0x' + SUBSTRING(v.nome, 9, 8), 1))) END AS coluna_do_nome,
       (SELECT SUM(p.rows) FROM sys.partitions p WHERE p.object_id = OBJECT_ID(v.tabela) AND p.index_id IN (0, 1)) AS linhas_tabela_atual
  FROM (VALUES {valores}) AS v(tabela, nome)
  LEFT JOIN sys.stats s ON s.object_id = OBJECT_ID(v.tabela) AND s.name = v.nome
  LEFT JOIN sys.indexes i ON i.object_id = s.object_id AND i.index_id = s.stats_id
  OUTER APPLY sys.dm_db_stats_properties(s.object_id, s.stats_id) sp;"""
    res = con.executar_lote(sql, guardar_linhas=MAX_ITENS)
    linhas = res.conjuntos[0].linhas if res.conjuntos else []
    saida = []
    for (tab, nome, stats_id, colunas, auto, user, indice, pk, tipo_ind, rows, sampled, atualizada, mods, col_nome, linhas_tab) in linhas:
        if stats_id is None:
            # nao existe agora (o plano e de outra execucao): o que da para saber pelo nome e pela tabela
            saida.append({"tabela": tab, "estatistica": nome, "existe": False, "colunas": col_nome,
                          "origem": "automatica" if col_nome else None, "linhas_tabela": linhas_tab})
            continue
        origem = "indice" if indice else "automatica" if auto else "manual" if user else "outra"
        saida.append({
            "tabela": tab, "estatistica": nome, "existe": True, "colunas": colunas, "origem": origem,
            "indice": indice, "chave_primaria": bool(pk), "tipo_indice": tipo_ind,
            "linhas_tabela": rows, "linhas_amostradas": sampled,
            "amostragem_pct": (100.0 * sampled / rows) if rows and sampled is not None else None,
            "atualizada_utc": atualizada, "modificacoes": mods,
        })
    return saida
