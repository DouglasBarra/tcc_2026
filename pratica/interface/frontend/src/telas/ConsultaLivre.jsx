import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useContexto } from '../contexto.jsx';
import { ApiError, enviar, mensagemDeErro, obter } from '../lib/api.js';
import { montarHash } from '../lib/roteador.js';
import { guardar, recuperar } from '../lib/tema.js';
import { fmtNum, fmtPct, VAZIO } from '../lib/formatar.js';
import { EditorSql } from '../componentes/EditorSql.jsx';
import { Aviso, Badge, EstadoVazio } from '../componentes/EstadoVazio.jsx';
import { Abas, PainelAba } from '../componentes/Abas.jsx';
import { IconeRaio } from '../componentes/Icones.jsx';
import TerminalJob, { fmtDuracao } from '../componentes/TerminalJob.jsx';
import { PainelDiagnostico } from './abas/Diagnostico.jsx';
import PlanoOperadores from './abas/PlanoOperadores.jsx';
import { TabelaEstatisticas, TabelaObjetos } from './abas/Analise.jsx';
import * as Presc from './abas/Prescricao.jsx';
import '../estilos/terminal.css';

// Consulta livre (demonstracao): o usuario escreve um SELECT; o backend roda o framework em etapas e o log aparece
// como num pipeline de CI. Nada disto e gravado: nao entra em graficos, Painel nem Historico.

// consulta da demonstração na banca: usuários de ago/2008 com medalhas (F, S e V numa consulta só; leve o bastante
// para a reescrita ser conferida no banco)
const EXEMPLO = `SELECT u.Id, u.DisplayName,
  (SELECT COUNT(*) FROM dbo.Badges b WHERE b.UserId = u.Id) AS Medalhas,
  (SELECT MAX(b.Date) FROM dbo.Badges b WHERE b.UserId = u.Id) AS UltimaMedalha
FROM dbo.Users u
WHERE YEAR(u.CreationDate) = 2008 AND MONTH(u.CreationDate) = 8`;
const INTERVALO_MS = 300;
const ESPERA_TROCA_MS = { apresentacao: 2600, rapido: 1400 };

export function resumoDoResultado(r) {
  const achados = r?.diagnostico?.resultado?.achados ?? [];
  const p = r?.prescricao?.resultado ?? {};
  const reescritas = p.reescritas ?? [];
  return {
    achados: achados.length,
    confirmados: achados.filter((a) => a.nivel === 'confirmado').length,
    graves: achados.filter((a) => a.gravidade === 'alta').length,
    custo: r?.plano?.custo_subarvore ?? null,
    indices: (p.indices ?? []).filter((i) => i.decisao === 'propor').length,
    reescritas: reescritas.length,
    verificadas: reescritas.filter((c) => c.status === 'equivalente_nos_dados').length,
  };
}

export const ABAS_LIVRE = [
  { id: 'diagnostico', rotulo: 'Diagnóstico', circulo: '1' },
  { id: 'analise', rotulo: 'Análise', circulo: '2' },
  { id: 'prescricao', rotulo: 'Prescrição', circulo: '3' },
  { id: 'validacao', rotulo: 'Validação', circulo: '4' },
];

function Camada({ n, titulo }) {
  return <div className="camada"><span className="numero" aria-hidden="true">{n}</span><h2>{titulo}</h2></div>;
}

export function AbaDiagnostico({ r, org }) {
  return (
    <>
      <Camada n="1" titulo="Diagnóstico: evidências objetivas" />
      <p className="nota">Evidências de duas fontes que devem se confirmar: a análise do texto SQL e o plano de execução que o SQL Server montou para esta consulta.</p>
      <section className="cartao" aria-labelledby="cl-det">
        <header><h3 id="cl-det">Detecção de antipadrões</h3></header>
        <div className="corpo"><PainelDiagnostico modulo={r.diagnostico} resultado={r.diagnostico?.disponivel ? r.diagnostico : null} /></div>
      </section>
      <section className="cartao" aria-labelledby="cl-plano">
        <header><h3 id="cl-plano">Plano de execução</h3><span className="sub">estimado, capturado agora no banco {r.banco}</span></header>
        <div className="corpo"><PlanoOperadores plano={r.plano} origem={org} /></div>
      </section>
    </>
  );
}

export function AbaAnalise({ r, org }) {
  const indices = (r.prescricao?.resultado?.indices ?? []);
  return (
    <>
      <Camada n="2" titulo="Análise: índices, estatísticas e seletividade" />
      <section className="cartao" aria-labelledby="cl-obj">
        <header><h3 id="cl-obj">Objetos acessados no plano</h3></header>
        <div className="corpo sem-padding">{r.plano?.valido ? <TabelaObjetos resumo={r.plano} org={org} /> : <div className="corpo"><EstadoVazio titulo="Plano ilegível" motivo={r.plano?.motivo} /></div>}</div>
      </section>
      {r.plano?.valido ? (
        <section className="cartao" aria-labelledby="cl-est">
          <header><h3 id="cl-est">Estatísticas lidas pelo otimizador</h3><span className="sub">OptimizerStatsUsage do plano</span></header>
          <div className="corpo sem-padding"><TabelaEstatisticas resumo={r.plano} org={org} /></div>
        </section>
      ) : null}
      <section className="cartao" aria-labelledby="cl-causa">
        <header><h3 id="cl-causa">Causa encontrada</h3><span className="sub">por tabela, segundo o módulo de análise</span></header>
        <div className="corpo">
          {indices.length ? (
            <ul className="lista-causas">
              {indices.map((i, k) => (
                <li key={`${i.tabela}-${k}`}>
                  <strong className="mono">{i.tabela}</strong>{' '}
                  {String(i.causa ?? '').split('/').map((c) => <span key={c} className={`lozenge lozenge-${COR_CAUSA[c] ?? 'padrao'}`}>{ROTULO_CAUSA[c] ?? c}</span>)}
                  {(i.evidencia ?? []).slice(0, 2).map((e) => <div key={e} className="sub">{e}</div>)}
                </li>
              ))}
            </ul>
          ) : <EstadoVazio titulo="Nenhuma causa de lentidão por índice" motivo="O módulo não encontrou tabela lida por inteiro sem necessidade nesta consulta." />}
        </div>
      </section>
    </>
  );
}

// cor do lozenge (estilo Jira/Confluence) por causa
const COR_CAUSA = { indice_ausente: 'amarelo', predicado_nao_sargavel: 'vermelho', subconsulta_correlacionada_repetida: 'roxo' };

const ROTULO_CAUSA = {
  indice_ausente: 'falta índice',
  predicado_nao_sargavel: 'filtro com função na coluna',
  subconsulta_correlacionada_repetida: 'subconsulta repetida por linha',
};

export function AbaPrescricao({ r }) {
  return (
    <>
      <Camada n="3" titulo="Prescrição: reescrita e índice" />
      <p className="nota">Correções geradas pelo módulo de prescrição do framework a partir do plano capturado agora e do esquema do banco, cada uma com o porquê.</p>
      <Presc.ResultadoPrescricao dados={r.prescricao} />
    </>
  );
}

export function AbaValidacao({ r }) {
  const p = r.prescricao?.resultado ?? {};
  const rw = p.reescrita_final;
  const v = r.verificacao;
  const ver = rw?.verificacao;
  const indices = (p.indices ?? []).filter((i) => i.decisao === 'propor' && i.leituras_antes);
  return (
    <>
      <Camada n="4" titulo="Validação" />
      <section className="cartao" aria-labelledby="cl-eq">
        <header>
          <h3 id="cl-eq">A consulta corrigida devolve o mesmo resultado?</h3>
          {rw ? <Badge tipo={rw.status === 'equivalente_nos_dados' ? 'ok' : rw.status === 'divergente' ? 'erro' : ''}>{rw.status === 'equivalente_nos_dados' ? 'sim: mesmas linhas' : rw.status === 'divergente' ? 'não: resultado diferente' : 'não verificada'}</Badge> : null}
        </header>
        <div className="corpo">
          {!rw ? <p>Não há reescrita para conferir: a correção desta consulta é só o índice, que não muda o resultado.</p>
            : rw.status === 'equivalente_nos_dados' ? (
              <p>O SQL Server executou a consulta original e a reescrita, e as duas devolveram exatamente as mesmas <strong>{fmtNum(ver?.linhas)}</strong> linhas (comparadas como conjunto, em qualquer ordem). Isso vale para os dados deste banco, nesta execução.</p>
            ) : rw.status === 'divergente' ? <Aviso tipo="erro" titulo="A reescrita devolveu um resultado diferente">Ela é descartada: uma correção que muda a resposta não serve.</Aviso>
              : <p>A conferência não foi feita: {v?.motivo ?? 'a opção estava desmarcada ou a consulta é pesada demais para executar ao vivo'}.</p>}
        </div>
      </section>
      {indices.length ? (
        <section className="cartao" aria-labelledby="cl-ganho">
          <header><h3 id="cl-ganho">Ganho esperado com os índices</h3><Badge>estimativa do módulo, não medição</Badge></header>
          <div className="corpo sem-padding">
            <div className="rolagem">
              <table className="tabela tabela-ganho">
                <thead><tr><th scope="col">Tabela</th><th scope="col" className="n">Páginas lidas hoje</th><th scope="col" className="n">Com o índice (estimativa)</th><th scope="col" className="n">Redução</th></tr></thead>
                <tbody>
                  {indices.map((i) => (
                    <tr key={i.ddl}>
                      <th scope="row" className="mono">{i.tabela}</th>
                      <td className="n">{fmtNum(i.leituras_antes)}</td>
                      <td className="n">~{fmtNum(Math.max(1, Math.round(i.leituras_depois)))}</td>
                      <td className="n reducao">−{fmtPct((1 - i.leituras_depois / i.leituras_antes) * 100, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      ) : null}
      <Aviso tipo="info" titulo="E a medição completa?">
        Nas 19 consultas do catálogo, cada versão foi executada 20 vezes antes e depois das correções, com intervalo de confiança e teste estatístico. É isso que aparece na aba Validação dessas consultas e no Painel. Uma consulta escrita agora não passa por essa coleta: aqui a validação é a conferência do resultado e a estimativa de ganho.
      </Aviso>
    </>
  );
}

function Resultado({ job, onVerLog }) {
  const r = job.resultado;
  const s = resumoDoResultado(r);
  const [aba, setAba] = useState('diagnostico');
  const org = { nota: `captura ao vivo no banco ${r.banco} (${r.capturado_utc} UTC)` };
  const abas = ABAS_LIVRE.map((a) => (a.id === 'diagnostico' ? { ...a, contador: s.achados } : a.id === 'prescricao' ? { ...a, contador: s.indices + (s.reescritas ? 1 : 0) } : a));
  return (
    <div className="cl-trocar" style={{ display: 'grid', gap: 18 }}>
      <div className="cl-acoes">
        <Aviso tipo="ok" titulo="Diagnóstico ao vivo concluído">
          Plano estimado capturado no banco {r.banco} em {fmtDuracao(job.duracao_ms)}. A consulta não foi executada para o diagnóstico; nada disto entra nos gráficos nem no histórico.
        </Aviso>
        <button type="button" className="btn" onClick={onVerLog}>Ver o log da execução</button>
      </div>

      <div className="cl-resumo" aria-label="Resumo">
        <div className={`cl-tile ${s.graves ? 'erro' : 'ok'}`}><span className="valor">{s.achados}</span><span className="rotulo">problema(s) encontrado(s){s.achados ? `, ${s.confirmados} confirmado(s)` : ''}</span></div>
        <div className="cl-tile acento"><span className="valor">{s.custo == null ? VAZIO : fmtNum(s.custo, 2)}</span><span className="rotulo">custo estimado pelo SQL Server</span></div>
        <div className="cl-tile acento"><span className="valor">{s.indices}</span><span className="rotulo">índice(s) sugerido(s)</span></div>
        <div className="cl-tile acento"><span className="valor">{s.reescritas}</span><span className="rotulo">reescrita(s) sugerida(s){s.reescritas ? `, ${s.verificadas} verificada(s) no banco` : ''}</span></div>
      </div>

      <div className="cl-abas">
        <Abas abas={abas} ativa={aba} onChange={setAba} rotulo="Camadas do framework" prefixo="cl-camada" />
        <PainelAba id={aba} prefixo="cl-camada">
          {aba === 'diagnostico' ? <AbaDiagnostico r={r} org={org} />
            : aba === 'analise' ? <AbaAnalise r={r} org={org} />
              : aba === 'prescricao' ? <AbaPrescricao r={r} />
                : <AbaValidacao r={r} />}
        </PainelAba>
      </div>
    </div>
  );
}

export default function ConsultaLivre({ rota }) {
  const { estado, rodada } = useContexto();
  const ao = estado.dados?.ao_vivo;
  const [sql, setSql] = useState(() => recuperar('consulta-livre-sql', EXEMPLO));
  const [verificar, setVerificar] = useState(true);
  const ritmo = 'apresentacao'; // log sempre devagar, para a banca acompanhar
  const [nome, setNome] = useState('');
  const [job, setJob] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState(null);
  const [vista, setVista] = useState('log'); // log | resultado
  const [revisao, setRevisao] = useState(false); // log reaberto depois do resultado: sem animacao nem troca automatica
  const [revelando, setRevelando] = useState(false); // o log ainda esta sendo mostrado aos poucos
  const timerTroca = useRef(null);
  const refLog = useRef(null);
  const refRes = useRef(null);

  useEffect(() => { guardar('consulta-livre-sql', sql); }, [sql]);
  // "editar e rodar de novo" a partir de uma consulta salva: #/consulta-livre?de=N1
  const de = rota?.params?.de;
  useEffect(() => {
    if (!de) return;
    obter(`/api/consultas-livres/${encodeURIComponent(de)}`).then((c) => { setSql(c.trabalho?.sql ?? ''); setNome(c.nome ?? ''); }).catch(() => {});
  }, [de]);
  useEffect(() => () => clearTimeout(timerTroca.current), []);

  // acompanha o trabalho ate terminar
  const jobId = job?.id;
  const rodando = job?.estado === 'executando';
  useEffect(() => {
    if (!jobId || !rodando) return undefined;
    let vivo = true;
    let falhas = 0;
    let t = null;
    const passo = async () => {
      try {
        const j = await obter(`/api/ao-vivo/consulta-livre/${jobId}`);
        if (!vivo) return;
        falhas = 0;
        setJob(j);
        if (j.estado === 'executando') t = setTimeout(passo, INTERVALO_MS);
        else estado.recarregar?.(); // a trava ja foi liberada: atualiza o aviso do topo
      } catch (e) {
        if (!vivo) return;
        falhas += 1;
        if (e instanceof ApiError && e.status === 404) { setErro(mensagemDeErro(e)); setJob((x) => x && { ...x, estado: 'erro', erro: mensagemDeErro(e) }); return; }
        if (falhas < 10) t = setTimeout(passo, INTERVALO_MS * 2);
        else { setErro(mensagemDeErro(e)); setJob((x) => x && { ...x, estado: 'erro', erro: mensagemDeErro(e) }); }
      }
    };
    t = setTimeout(passo, INTERVALO_MS);
    return () => { vivo = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId, rodando]);

  // leva a atencao para o log quando comeca e para o resultado quando ele aparece
  useEffect(() => { if (jobId && vista === 'log' && !revisao) refLog.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }, [jobId, vista, revisao]);
  useEffect(() => { if (vista === 'resultado') refRes.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }); }, [vista]);

  const iniciar = async () => {
    clearTimeout(timerTroca.current);
    setErro(null);
    setJob(null);
    setEnviando(true);
    try {
      const j = await enviar('/api/ao-vivo/consulta-livre', { sql, verificar, nome: nome.trim() || null });
      setVista('log');
      setRevisao(false);
      setRevelando(true);
      setJob(j);
    } catch (e) {
      setErro(e instanceof ApiError && e.status === 409 ? `Recusado agora: ${e.detalhe}. Tente de novo em instantes.` : mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const aoRevelar = useCallback((j) => {
    setRevelando(false);
    if (j.estado !== 'concluido') return;
    clearTimeout(timerTroca.current);
    timerTroca.current = setTimeout(() => irParaResultado(j), ESPERA_TROCA_MS[ritmo] ?? 1400);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ritmo, rodada]);

  // pronto: volta para a visualizacao normal das consultas, com a nova (N<k>) selecionada na lista
  function irParaResultado(j) {
    if (j?.salva_id) window.location.hash = montarHash('consulta', j.salva_id, { rodada });
    else setVista('resultado'); // nao conseguiu salvar: mostra o resultado aqui mesmo
  }
  const verResultado = () => { clearTimeout(timerTroca.current); setRevelando(false); irParaResultado(job); };
  const verLog = () => { clearTimeout(timerTroca.current); setRevisao(true); setVista('log'); };

  // linhas do SQL citadas pelos achados (so enquanto o texto do editor e o texto diagnosticado)
  const marcas = useMemo(() => {
    const r = job?.resultado;
    if (!r || r.sql !== sql) return [];
    return (r.diagnostico?.resultado?.achados ?? []).filter((a) => a.linha_sql).map((a) => ({ linha: a.linha_sql, titulo: `${a.id}: ${a.explicacao ?? ''}` }));
  }, [job, sql]);

  const bloqueado = !ao?.habilitado || ao?.trava?.ocupada || Boolean(ao?.coletas_em_andamento?.length);
  const ocupado = enviando || rodando || revelando;
  const concluido = job?.estado === 'concluido' && job?.resultado;

  return (
    <div className="pagina">
      <header>
        <div>
          <h1>Nova consulta</h1>
          <p>Escreva uma consulta de leitura ao banco de dados. O TCC Lab pede ao SQL Server o plano de execução, procura antipadrões e sugere correções, mostrando cada etapa enquanto acontece.</p>
        </div>
        <a className="btn discreto" href={montarHash('consulta')}>← Voltar às consultas do catálogo</a>
      </header>

      <section className="cartao" aria-labelledby="cl-editor-titulo">
        <header>
          <h3 id="cl-editor-titulo">Consulta SQL</h3>
          <span className="sub">só SELECT/WITH · uma instrução · banco {ao?.habilitado ? 'so_exp' : VAZIO}</span>
        </header>
        <div className="cl-editor"><EditorSql valor={sql} onChange={setSql} rotulo="Editor da nova consulta T-SQL" marcas={marcas} /></div>
        <div className="cl-barra">
          <button type="button" className="btn primario cl-btn-rodar" onClick={iniciar} disabled={bloqueado || ocupado || !sql.trim()}>
            <IconeRaio /> {ocupado ? 'Diagnosticando…' : 'Diagnosticar ao vivo'}
          </button>
          <label className="cl-check">
            <input type="checkbox" checked={verificar} onChange={(e) => setVerificar(e.target.checked)} disabled={ocupado} />
            conferir no banco se a reescrita devolve as mesmas linhas (só se a consulta for leve; executa a consulta)
          </label>
          <label className="cl-check">
            nome (opcional)
            <input type="text" name="nome" value={nome} onChange={(e) => setNome(e.target.value)} disabled={ocupado} maxLength={120} placeholder="ex.: medalhas de quem entrou em ago/2008" style={{ minWidth: '22em' }} />
          </label>
          <span className="espaco" />
          {sql !== EXEMPLO ? <button type="button" className="btn discreto" onClick={() => setSql(EXEMPLO)} disabled={ocupado}>Restaurar exemplo</button> : null}
        </div>
      </section>

      {!ao?.habilitado ? (
        <Aviso tipo="info" titulo="Modo ao vivo desligado">{ao?.motivo_desabilitado ?? 'Estado do modo ao vivo desconhecido.'}</Aviso>
      ) : ao?.coletas_em_andamento?.length ? (
        <Aviso tipo="alerta" titulo="Coleta em andamento">O modo ao vivo fica bloqueado para não perturbar as medições.</Aviso>
      ) : null}
      {erro ? <Aviso tipo="erro" titulo="Não foi possível diagnosticar">{erro}</Aviso> : null}

      {job && vista === 'log' ? (
        <div className="cl-trocar" style={{ display: 'grid', gap: 12, scrollMarginTop: 16 }} key={`log-${job.id}`} ref={refLog}>
          <TerminalJob trabalho={job} onRevelado={revisao ? undefined : aoRevelar} revelarGradualmente={!revisao} ritmo={ritmo} titulo="diagnóstico ao vivo · consulta livre" />
          <div className="cl-acoes">
            <span className="sub">
              {job.estado === 'executando' || revelando ? 'Executando as etapas no servidor…'
                : concluido ? (revisao ? 'Log da última execução.' : job?.salva_id ? `Pronto. Consulta salva como ${job.salva_id}; abrindo na lista de consultas…` : 'Pronto. Abrindo o resultado…')
                  : 'A execução parou na etapa destacada em vermelho. Corrija a consulta e tente de novo.'}
            </span>
            {concluido ? <button type="button" className="btn primario" onClick={verResultado}>{revisao ? 'Voltar ao resultado' : job?.salva_id ? `Abrir ${job.salva_id} agora` : 'Ver resultado agora'}</button> : null}
          </div>
        </div>
      ) : null}

      {concluido && vista === 'resultado' ? <div ref={refRes} style={{ scrollMarginTop: 16 }}><Resultado job={job} onVerLog={verLog} key={`res-${job.id}`} /></div> : null}

      {!job ? (
        <p className="nota">
          Etapas: validar a consulta, conectar ao SQL Server, capturar o plano estimado (a consulta não é executada), ler o plano, procurar antipadrões e gerar as correções.
          <Badge tipo="info">não entra nos gráficos nem no histórico</Badge>
        </p>
      ) : null}
    </div>
  );
}
