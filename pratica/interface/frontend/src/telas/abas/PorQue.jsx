import { Aviso, Badge, EstadoVazio } from '../../componentes/EstadoVazio.jsx';
import { fmtInt, fmtNum, fmtPct } from '../../lib/formatar.js';

/** Remove referencias internas do nucleo (knowledge/NN §x.y, numero da camada) que nada dizem a quem le a tela. */
export function limparTexto(t) {
  if (!t) return '';
  return String(t)
    .replace(/,?\s*knowledge\/\d+\s*§[\d.]+/g, '')
    .replace(/\s*\(antipadrão \d\)/g, '')
    .replace(/\(antipadrão (\d);\s*/g, '(')
    .replace(/^Causa \(camada [^)]*\):\s*[\w/]+\.\s*/, '')
    .replace(/reescrita RW-0\d/g, 'reescrita')
    .replace(/\(no catálogo, o ganho só aparece com/g, '(no experimento, o ganho só apareceu com')
    .replace(/e a torna sargável/g, 'e permite que o SQL Server use um índice sobre ela')
    .replace(/continua não sargável/g, 'continua impedindo o uso do índice')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const CAUSAS = {
  indice_ausente: 'Não existe índice que comece pelas colunas usadas no filtro ou na junção. Sem ele, o SQL Server é obrigado a ler a tabela inteira para achar as linhas que interessam.',
  predicado_nao_sargavel: 'O filtro aplica uma função sobre a coluna. Assim o SQL Server precisa calcular a função em todas as linhas e não consegue usar um índice para ir direto aos dados.',
  subconsulta_correlacionada_repetida: 'A consulta repete subconsultas que releem a mesma tabela para cada linha do resultado.',
};

const PAPEL = { igualdade: 'igualdade (=)', juncao: 'junção', intervalo: 'intervalo (>=, <)' };

/** "filtro devolve 0,52% da tabela (limiar 20,0%)" -> { pct: '0,52%', limiar: '20,0%', acima } */
export function fracaoDoFiltro(justificativa) {
  const m = /filtro devolve ([\d.,]+)% da tabela \(limiar ([\d.,]+)%\)/.exec(justificativa ?? '');
  if (!m) return null;
  const num = (s) => Number(s.replace(/\./g, '').replace(',', '.'));
  return { pct: `${m[1]}%`, limiar: `${m[2].replace(/,0$/, '')}%`, acima: num(m[1]) > num(m[2]) };
}

function Bloco({ titulo, children }) {
  return (
    <div className="porque-bloco">
      <h5>{titulo}</h5>
      <div>{children}</div>
    </div>
  );
}

/** O porque de UM indice proposto (ou da decisao de nao indexar). */
export function PorQueIndice({ ind, comValidacao = true }) {
  if (ind.decisao !== 'propor') {
    return (
      <div className="porque">
        <Bloco titulo={`Por que NÃO criar índice em ${ind.tabela}`}>{limparTexto(ind.justificativa)}</Bloco>
      </div>
    );
  }
  const fr = fracaoDoFiltro(ind.justificativa);
  const antes = ind.leituras_antes;
  const depois = ind.leituras_depois;
  const red = antes && depois != null ? (1 - depois / antes) * 100 : null;
  const esc = ind.impacto_escrita;
  const causas = String(ind.causa ?? '').split('/').filter((c) => CAUSAS[c]);
  return (
    <div className="porque">
      {antes ? (
        <div className="porque-destaque" aria-label="Leituras estimadas antes e depois do índice">
          <div><span className="porque-num">{fmtInt(antes)}</span><span className="sub">páginas lidas hoje (a tabela inteira)</span></div>
          <span className="porque-seta" aria-hidden="true">→</span>
          <div><span className="porque-num acento">~{fmtInt(Math.max(1, Math.round(depois)))}</span><span className="sub">páginas com o índice (estimativa)</span></div>
          {red != null ? <Badge tipo="ok">{fmtPct(red, red > 99 ? 2 : 1)} menos leitura</Badge> : null}
        </div>
      ) : null}
      <Bloco titulo="Qual é o problema">
        {causas.length ? causas.map((c) => <p key={c}>{CAUSAS[c]}</p>) : <p>{ind.causa}</p>}
        {ind.evidencia?.length ? (
          <details><summary className="sub">evidência no plano de execução</summary><ul className="sub">{ind.evidencia.map((e) => <li key={e}>{e}</li>)}</ul></details>
        ) : null}
      </Bloco>
      {fr ? (
        <Bloco titulo="Quanto da tabela a consulta realmente usa">
          {fr.acima
            ? <p>O filtro devolve <strong>{fr.pct}</strong> das linhas, acima do limiar de {fr.limiar} em que buscar pelo índice costuma compensar. Aqui o ganho vem de outro lugar: o índice é bem mais estreito que a tabela e já contém todas as colunas que a consulta lê, então o SQL Server lê menos páginas mesmo percorrendo muitas linhas.</p>
            : <p>O filtro devolve só <strong>{fr.pct}</strong> das linhas da tabela, abaixo do limiar de {fr.limiar}. Com um índice, o SQL Server vai direto a essas linhas em vez de ler todas.</p>}
        </Bloco>
      ) : null}
      {ind.chave?.length ? (
        <Bloco titulo="Por que as colunas estão nesta ordem">
          <div className="chips">{ind.chave.map((c, i) => <Badge key={c.coluna} tipo="acento">{i + 1}. {c.coluna} <span className="sub">· {PAPEL[c.papel] ?? c.papel}</span></Badge>)}</div>
          <p>{ind.chave.length === 1
            ? `O índice tem uma só coluna na chave: ${ind.chave[0].coluna}, a que a consulta usa para ${ind.chave[0].papel === 'juncao' ? 'ligar as tabelas' : 'filtrar'}. É por ela que o SQL Server passa a encontrar as linhas.`
            : `${limparTexto(ind.justificativa_ordem)} Regra geral: colunas comparadas por igualdade vêm primeiro, depois as de junção, e por último uma coluna de intervalo; colunas depois de um intervalo não ajudam na busca.`}</p>
        </Bloco>
      ) : null}
      {ind.justificativa_include ? <Bloco titulo="Colunas incluídas (INCLUDE)"><p>{limparTexto(ind.justificativa_include)}</p></Bloco> : null}
      {esc ? (
        <Bloco titulo="O custo do índice">
          <p>
            Ocupa cerca de <strong>{fmtNum(esc.mb_estimados, 1)} MB</strong> ({fmtInt(esc.paginas_estimadas)} páginas). Cada inserção, exclusão ou alteração em {esc.tabela} passa a manter {esc.indices_depois} estruturas em vez de {esc.indices_antes}: a leitura fica mais rápida e a escrita fica um pouco mais cara.{comValidacao ? ' O custo medido de escrita está na aba Validação.' : ''}
          </p>
        </Bloco>
      ) : null}
      {ind.ressalvas?.length ? <Aviso tipo="alerta" titulo="Atenção"><ul>{ind.ressalvas.map((r) => <li key={r}>{limparTexto(r)}</li>)}</ul></Aviso> : null}
    </div>
  );
}

const NOME_REGRA = {
  'RW-01': 'função na coluna → comparação direta',
  'RW-02': 'subconsultas repetidas → JOIN com agrupamento',
  'RW-03': 'SELECT * → só as colunas necessárias',
};
/** Nome legivel da reescrita (em vez de "RW-01" ou "todas as regras aplicaveis juntas (RW-01, RW-02)"). */
export function nomeReescrita(rw) {
  const regras = rw?.regras_aplicadas?.length ? rw.regras_aplicadas : [rw?.regra];
  const nomes = regras.map((r) => NOME_REGRA[r]).filter(Boolean);
  return nomes.length ? nomes.join(' + ') : limparTexto(rw?.titulo);
}

const STATUS_RW = {
  equivalente_nos_dados: ['ok', 'mesmo resultado confirmado no banco'],
  divergente: ['erro', 'resultado DIFERENTE do original'],
  erro: ['erro', 'verificação falhou'],
  nao_verificada: ['', 'resultado não verificado nesta análise'],
};

/** O porque da reescrita (RW-01 funcao -> intervalo, RW-02 subconsulta -> JOIN, RW-03 SELECT * -> colunas). */
export function PorQueReescrita({ rw, mostrarStatus = true }) {
  if (!rw) return null;
  const [tipo, rotulo] = STATUS_RW[rw.status] ?? STATUS_RW.nao_verificada;
  return (
    <div className="porque">
      <Bloco titulo="Por que reescrever">
        {(() => {
          // a reescrita combinada junta as justificativas de cada regra com " | ": um item por regra, com o nome dela
          const partes = String(rw.justificativa ?? '').split(/\s*\|\s*/).filter(Boolean);
          const regras = rw.regras_aplicadas?.length ? rw.regras_aplicadas : [rw.regra];
          if (partes.length <= 1) return <p>{limparTexto(rw.justificativa)}</p>;
          return (
            <ul className="porque-itens">
              {partes.map((t, i) => <li key={i}>{NOME_REGRA[regras[i]] ? <strong>{NOME_REGRA[regras[i]]}: </strong> : null}{limparTexto(t)}</li>)}
            </ul>
          );
        })()}
      </Bloco>
      {rw.trechos?.length ? (
        <Bloco titulo="O que muda no texto">
          <ul className="porque-trechos">
            {rw.trechos.map((t) => {
              const [a, d] = t.split(' -> ');
              return <li key={t}><code>{a}</code><span className="porque-seta" aria-hidden="true">→</span><code>{d ?? ''}</code></li>;
            })}
          </ul>
        </Bloco>
      ) : null}
      {rw.premissas?.length ? (
        <Bloco titulo="Por que o resultado continua o mesmo">
          <ul>{rw.premissas.map((p) => <li key={p}>{limparTexto(p)}</li>)}</ul>
        </Bloco>
      ) : null}
      {mostrarStatus ? <div className="chips"><Badge tipo={tipo}>{rotulo}</Badge></div> : null}
    </div>
  );
}

/**
 * Prescricao completa (reescrita + indices + recomendacoes) a partir do retorno de ServicoPrescricao.gerar:
 * { disponivel, motivo?, erro?, resultado, colunas_informadas }. Usado na consulta livre (ao vivo).
 */
export function ResultadoPrescricao({ dados }) {
  if (!dados) return null;
  if (!dados.disponivel) return <EstadoVazio titulo="Prescrição indisponível" motivo={dados.motivo} />;
  if (dados.erro) return <Aviso tipo="erro" titulo="A prescrição falhou">{dados.erro}</Aviso>;
  const r = dados.resultado ?? {};
  const rw = r.reescrita_final;
  const indices = r.indices ?? [];
  return (
    <div className="porque-lista">
      {rw ? (
        <section className="cartao">
          <header><h3>Correção 1: reescrever a consulta</h3><Badge>{nomeReescrita(rw)}</Badge></header>
          <div className="corpo">
            <div className="codigo codigo-inteiro"><span className="rotulo">Consulta reescrita</span><pre>{rw.sql_reescrito}</pre></div>
            <PorQueReescrita rw={rw} />
          </div>
        </section>
      ) : null}
      {indices.map((ind, i) => (
        <section className="cartao" key={`${ind.tabela}-${i}`}>
          <header><h3>Correção {(rw ? 2 : 1) + i}: {ind.decisao === 'propor' ? `criar índice em ${ind.tabela}` : `não indexar ${ind.tabela}`}</h3></header>
          <div className="corpo">
            {ind.ddl ? <div className="codigo codigo-inteiro"><span className="rotulo">Criar</span><pre>{ind.ddl}</pre></div> : null}
            <PorQueIndice ind={ind} comValidacao={false} />
          </div>
        </section>
      ))}
      {(r.recomendacoes ?? []).map((x) => (
        <Aviso key={x.texto} tipo="info" titulo={x.texto}>{limparTexto(x.justificativa)}</Aviso>
      ))}
      {[...(r.nao_determinado ?? []), ...(r.avisos ?? [])].length ? (
        <Aviso tipo="alerta" titulo="O que a ferramenta não conseguiu determinar"><ul>{[...(r.nao_determinado ?? []), ...(r.avisos ?? [])].map((x) => <li key={x}>{limparTexto(x)}</li>)}</ul></Aviso>
      ) : null}
    </div>
  );
}
