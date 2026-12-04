import { Fragment, useEffect, useMemo, useState } from 'react';
import { useContexto } from '../../contexto.jsx';
import { enviar } from '../../lib/api.js';
import { Num } from '../../componentes/Num.jsx';
import { Aviso, Badge, Carregando, EstadoVazio } from '../../componentes/EstadoVazio.jsx';
import { fmtData, fmtInt, fmtPct, fmtNum, fmtLegendaSeletividade, rotuloSeletividade, VAZIO } from '../../lib/formatar.js';
import { mensagemDeErro } from '../../lib/api.js';
import { opcoesDePlano, origemPlano, usePlano } from './Diagnostico.jsx';

/** Objetos (tabela/indice) acessados no plano, com cardinalidade e fracao devolvida; agrupados por objeto. */
export function objetosDoPlano(plano) {
  const mapa = new Map();
  for (const o of plano?.operadores ?? []) {
    if (!o.objeto) continue;
    const m = mapa.get(o.objeto) ?? { objeto: o.objeto, tipo_indice: o.tipo_indice, operadores: [] };
    m.operadores.push(o);
    mapa.set(o.objeto, m);
  }
  return [...mapa.values()];
}


/** Tabela "Objetos acessados no plano": cardinalidade e fracao devolvida por operador (tambem usada na consulta livre). */
export function TabelaObjetos({ resumo, org }) {
  const objetos = objetosDoPlano(resumo);
  const real = resumo?.eh_plano_real;
  return (
    <div className="rolagem">
      <table className="tabela">
        <caption>Cardinalidade da tabela e fração das linhas que cada operador devolve ({real ? 'linhas reais' : 'linhas estimadas'} ÷ cardinalidade da tabela), lidas do XML.</caption>
        <thead><tr><th scope="col">Objeto</th><th scope="col">Tipo</th><th scope="col">Operador</th><th scope="col" className="n">Cardinalidade da tabela</th><th scope="col" className="n">Linhas lidas</th><th scope="col" className="n">Linhas devolvidas</th><th scope="col" className="n">Fração da tabela</th></tr></thead>
        <tbody>
          {objetos.flatMap((ob) => ob.operadores.map((o) => (
            <tr key={`${ob.objeto}-${o.node_id}`}>
              <th scope="row" className="mono">{ob.objeto}</th>
              <td>{ob.tipo_indice ?? VAZIO}</td>
              <td>{o.operador_fisico} <span className="sub">nó {o.node_id}</span></td>
              <td className="n"><Num valor={o.cardinalidade_tabela} origem={{ ...org, nota: `nó ${o.node_id}: TableCardinality` }} rotulo="cardinalidade da tabela" /></td>
              <td className="n"><Num valor={o.linhas_lidas_reais} origem={{ ...org, nota: `nó ${o.node_id}: ActualRowsRead` }} rotulo="linhas lidas" /></td>
              <td className="n"><Num valor={real ? o.linhas_reais : o.linhas_estimadas} origem={{ ...org, nota: `nó ${o.node_id}: ${real ? 'ActualRows' : 'EstimateRows'}` }} rotulo="linhas devolvidas" /></td>
              <td className="n"><Num valor={(real ? o.fracao_real : o.fracao_estimada) == null ? null : (real ? o.fracao_real : o.fracao_estimada) * 100} formato={(x) => fmtPct(x, x < 0.1 ? 3 : 2)} origem={{ ...org, nota: `nó ${o.node_id}: ${real ? 'ActualRows' : 'EstimateRows'} ÷ TableCardinality` }} rotulo="fração da tabela" /></td>
            </tr>
          )))}
          {!objetos.length ? <tr><td colSpan={7} className="sub">O plano não referencia tabela ou índice.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

/** Frase "o que e" de uma estatistica: usa os metadados do banco (modo ao vivo) ou, sem eles, so o nome. */
export function explicarEstatistica(nome, d) {
  const col = d?.colunas;
  if (d && d.existe === false && /^ix_exp_/i.test(nome ?? '')) return `Estatística do índice ${nome}, criado pela prescrição durante a medição: nasce junto com o índice, lendo todas as linhas. O índice foi removido depois (DDL de reversão), por isso não está no banco agora.`;
  if (d && d.existe === false && !col) return 'Não existe mais no banco atual: o plano é de outra execução (o clone so_exp é recriado antes de cada consulta medida).';
  const recriado = d && d.existe === false ? ' Foi criada durante a medição e não está no banco agora, porque o clone so_exp é recriado antes de cada consulta.' : '';
  if (d?.origem === 'automatica' || (!d && /^_WA_Sys_/.test(nome ?? ''))) {
    return col
      ? `Criada sozinha pelo SQL Server: a consulta precisou estimar valores de ${col} e não havia estatística sobre essa coluna.${recriado}`
      : 'Criada sozinha pelo SQL Server (nome _WA_Sys_...): a consulta precisou estimar valores de uma coluna sem estatística.';
  }
  if (d?.origem === 'indice') {
    const tudo = d.amostragem_pct != null && d.amostragem_pct >= 99.95;
    return `Estatística do índice ${d.indice}${d.chave_primaria ? ' (chave primária)' : ''}: nasce junto com o índice${tudo ? ', lendo todas as linhas' : ''}.`;
  }
  if (!d && /^PK_/.test(nome ?? '')) return 'Estatística do índice da chave primária: nasce junto com o índice.';
  if (d?.origem === 'manual') return 'Criada manualmente (CREATE STATISTICS).';
  return d ? 'Estatística do banco usada pelo otimizador.' : '';
}

/** Tabela "Estatisticas lidas pelo otimizador" (OptimizerStatsUsage do plano), com a coluna e o "o que e" de cada uma. */
export function TabelaEstatisticas({ resumo, org }) {
  const { estado } = useContexto();
  const vivo = Boolean(estado?.dados?.ao_vivo?.habilitado);
  const lista = resumo.estatisticas_usadas ?? [];
  const chave = lista.map((e) => `${e.tabela}|${e.estatistica}`).join(';');
  const [det, setDet] = useState({});
  useEffect(() => {
    if (!vivo || !lista.length) return undefined;
    let ativo = true;
    enviar('/api/ao-vivo/estatisticas', { itens: lista.map((e) => ({ tabela: e.tabela ?? '', estatistica: e.estatistica ?? '' })) })
      .then((r) => { if (ativo) setDet(Object.fromEntries((r.itens ?? []).map((x) => [`${x.tabela}|${x.estatistica}`, x]))); })
      .catch(() => {});
    return () => { ativo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vivo, chave]);
  const de = (e) => det[`${String(e.tabela ?? '').replace(/[[\]]/g, '')}|${e.estatistica}`];

  if (!lista.length) return <div className="corpo"><EstadoVazio titulo="O plano não registra estatísticas usadas" motivo="Sem elemento OptimizerStatsUsage neste XML." /></div>;
  return (
    <div className="rolagem">
      <table className="tabela tabela-estat">
        <caption>O otimizador não lê a tabela para planejar: consulta estes resumos da distribuição dos valores de cada coluna para estimar quantas linhas virão.{vivo ? '' : ' Ligue o modo ao vivo para ver a coluna e a amostragem de cada uma.'}</caption>
        <thead><tr><th scope="col">Tabela</th><th scope="col">Coluna (estatística)</th><th scope="col" className="n">Amostragem</th><th scope="col" className="n">Última atualização</th></tr></thead>
        <tbody>
          {lista.map((e, i) => {
            const d = de(e);
            const oque = explicarEstatistica(e.estatistica, d);
            return (
              <Fragment key={i}>
              <tr className={oque ? 'com-oque' : ''}>
                <th scope="row" className="mono">{e.tabela ?? VAZIO}</th>
                <td>
                  {d?.colunas ? <div className="estat-coluna">{d.colunas}</div> : null}
                  <div className="mono sub">{e.estatistica ?? VAZIO}</div>
                </td>
                <td className="n estat-amostra">
                  <Num valor={e.amostragem_pct} formato={(x) => fmtPct(x, 1)} origem={{ ...org, nota: `StatisticsInfo ${e.estatistica}: SamplingPercent` }} rotulo="amostragem" />
                  {d?.linhas_tabela && d.linhas_amostradas != null ? <div className="sub">{fmtInt(d.linhas_amostradas)} de {fmtInt(d.linhas_tabela)} linhas</div>
                    : d?.linhas_tabela && e.amostragem_pct != null ? <div className="sub">≈ {fmtInt(Math.round(d.linhas_tabela * e.amostragem_pct / 100))} de {fmtInt(d.linhas_tabela)} linhas</div> : null}
                </td>
                <td className="n sub">{fmtData(e.ultima_atualizacao)}</td>
              </tr>
              {oque ? <tr className="linha-oque"><td colSpan={4}><span className="rotulo-oque">O que é:</span> {oque}</td></tr> : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Analise({ id, rodada, detalhe, validacao, catalogo, planoSel, setPlanoSel }) {
  const opcoes = useMemo(() => opcoesDePlano(detalhe, validacao.dados), [detalhe, validacao.dados]);
  const sel = opcoes.find((o) => o.id === planoSel) ?? opcoes[0] ?? null;
  const plano = usePlano(id, rodada, sel);
  const resumo = plano.dados?.resumo;
  const org = origemPlano(sel, rodada, plano.dados);

  return (
    <>
      <div className="camada"><span className="numero" aria-hidden="true">2</span><h2>Análise: índices, estatísticas e seletividade</h2></div>

      <section className="cartao" aria-labelledby="a-decl">
        <header><h3 id="a-decl">O que o catálogo declara</h3><span className="sub">fonte: {detalhe.arquivo}</span></header>
        <div className="corpo">
          <dl className="kv">
            <dt>Tabelas</dt><dd className="mono">{detalhe.tabelas.join(', ')}</dd>
            <dt>Seletividade</dt><dd><Badge tipo="acento">{rotuloSeletividade(detalhe.seletividade)}</Badge> <span className="sub">{catalogo?.dados?.legenda_seletividade ? `· fração das linhas da tabela que a consulta devolve: ${fmtLegendaSeletividade(catalogo.dados.legenda_seletividade)}` : ''}</span></dd>
            <dt>Papel no experimento</dt><dd>{detalhe.papel}</dd>
          </dl>
          <p className="nota">A seletividade acima é a classe declarada pelo autor; a observada no plano está na tabela seguinte.</p>
        </div>
      </section>

      <section className="cartao" aria-labelledby="a-obj">
        <header>
          <h3 id="a-obj">Objetos acessados no plano</h3>
          {opcoes.length ? (
            <label className="campo"><span className="so-leitor">Fonte do plano</span>
              <select name="selecao" value={sel?.id ?? ''} onChange={(e) => setPlanoSel(e.target.value)} aria-label="Fonte do plano">
                {opcoes.map((o) => <option key={o.id} value={o.id}>{o.rotulo}</option>)}
              </select>
            </label>
          ) : null}
        </header>
        <div className="corpo sem-padding">
          {!opcoes.length ? <div className="corpo"><EstadoVazio titulo="Sem plano para analisar" motivo="Sem planos salvos nem gravados em medição para esta consulta." /></div>
            : plano.carregando ? <div className="corpo"><Carregando /></div>
              : plano.erro ? <div className="corpo"><Aviso tipo="erro" titulo="Plano indisponível">{mensagemDeErro(plano.erro)}</Aviso></div>
                : !resumo?.valido ? <div className="corpo"><EstadoVazio titulo="Plano ilegível" motivo={resumo?.motivo ?? plano.dados?.motivo_sem_xml} /></div>
                  : (
                    <TabelaObjetos resumo={resumo} org={org} />
                  )}
        </div>
      </section>

      {resumo?.valido ? (
        <section className="cartao" aria-labelledby="a-est">
          <header><h3 id="a-est">Estatísticas lidas pelo otimizador</h3><span className="sub">OptimizerStatsUsage do plano</span></header>
          <div className="corpo sem-padding">
            <TabelaEstatisticas resumo={resumo} org={org} />
          </div>
        </section>
      ) : null}

      <section className="cartao" aria-labelledby="a-causa">
        <header><h3 id="a-causa">Causa classificada</h3></header>
        <div className="corpo">
          <EstadoVazio titulo="Classificador de causa ainda não disponível" motivo="O núcleo não tem módulo de análise de causa (índice ausente, não utilizável, ordem de colunas, cobertura, estatística). O inventário completo de índices (sys.indexes) também não é coletado: só os índices que aparecem nos planos são mostrados." />
        </div>
      </section>
    </>
  );
}
