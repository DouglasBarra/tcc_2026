import { useEffect, useMemo, useState } from 'react';
import { useContexto } from '../contexto.jsx';
import { useApi } from '../hooks/useApi.js';
import { montarUrl, mensagemDeErro } from '../lib/api.js';
import { montarHash, analisarHash } from '../lib/roteador.js';
import { guardar, recuperar } from '../lib/tema.js';
import { Abas, PainelAba } from '../componentes/Abas.jsx';
import { Divisor } from '../componentes/Divisor.jsx';
import { EditorSql } from '../componentes/EditorSql.jsx';
import { Aviso, Badge, Carregando, EstadoVazio } from '../componentes/EstadoVazio.jsx';
import { IconeMenu, IconeReset } from '../componentes/Icones.jsx';
import Diagnostico from './abas/Diagnostico.jsx';
import Analise from './abas/Analise.jsx';
import Prescricao from './abas/Prescricao.jsx';
import Validacao from './abas/Validacao.jsx';
import { statusNaRodada } from './Catalogo.jsx';
import TerminalJob from '../componentes/TerminalJob.jsx';
import { AbaAnalise, AbaDiagnostico, AbaPrescricao, AbaValidacao, resumoDoResultado } from './ConsultaLivre.jsx';
import { fmtData } from '../lib/formatar.js';

const ESCALA_APRESENTACAO = 1.25;
const ehSalva = (id) => /^N\d+$/.test(id ?? '');

/** Lista lateral aberta/fechada (fechada = modo apresentacao, area ampliada); a escolha fica guardada. */
function useLateral() {
  const [aberta, setAberta] = useState(() => recuperar('lateral-aberta', window.innerWidth > 900));
  useEffect(() => { guardar('lateral-aberta', aberta); }, [aberta]);
  return [aberta, setAberta];
}

/** Altura do editor: null = automatica (cabe o texto, ate 280 px); numero = escolhida no puxador. */
function useAlturaEditor(texto, extra = 0) {
  const [altura, setAltura] = useState(() => recuperar('altura-editor-manual', null));
  const auto = Math.max(120, Math.min(280, (texto ?? '').split('\n').length * 25 + 66 + extra));
  return [altura ?? auto, setAltura];
}

const ABAS = [
  { id: 'diagnostico', rotulo: 'Diagnóstico', circulo: '1' },
  { id: 'analise', rotulo: 'Análise', circulo: '2' },
  { id: 'prescricao', rotulo: 'Prescrição', circulo: '3' },
  { id: 'validacao', rotulo: 'Validação', circulo: '4' },
];

function Lateral({ catalogo, rodada, atual, aberta }) {
  const [busca, setBusca] = useState('');
  const consultas = catalogo.dados?.consultas ?? [];
  const salvas = useApi('/api/consultas-livres');
  const novas = (salvas.dados?.consultas ?? []).filter((c) => {
    const t = busca.trim().toLowerCase();
    return !t || `${c.id} ${c.titulo} ${c.sql}`.toLowerCase().includes(t);
  });
  const grupos = useMemo(() => {
    const t = busca.trim().toLowerCase();
    const mapa = new Map();
    for (const c of consultas) {
      if (t && !`${c.id} ${c.titulo}`.toLowerCase().includes(t)) continue;
      if (!mapa.has(c.antipadrao)) mapa.set(c.antipadrao, []);
      mapa.get(c.antipadrao).push(c);
    }
    return [...mapa.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [consultas, busca]);
  return (
    <aside className={`lateral ${aberta ? 'aberta' : ''}`} aria-label="Consultas do catálogo">
      <div className="busca"><a className="btn primario btn-nova-consulta" href={montarHash('consulta-livre')}>+ Nova consulta</a><input type="search" name="busca" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar consulta" aria-label="Buscar consulta" style={{ width: '100%' }} /></div>
      {catalogo.carregando ? <Carregando /> : null}
      {novas.length ? (
        <details className="grupo-ap grupo-novas" open>
          <summary title="Consultas escritas e diagnosticadas ao vivo; não entram nos gráficos">Novas (ao vivo) <span style={{ fontWeight: 400, textTransform: 'none' }}>({novas.length})</span></summary>
          {novas.map((c) => (
            <a key={c.id} className="item-consulta" href={montarHash('consulta', c.id, { rodada })} aria-current={c.id === atual ? 'true' : undefined}>
              <span className="ponto ao-vivo" role="img" aria-label="diagnosticada ao vivo" />
              <span className="id">{c.id}</span>
              <span className="tit" title={c.sql}>{c.titulo}</span>
            </a>
          ))}
        </details>
      ) : null}
      {grupos.map(([ap, lista]) => (
        <details className="grupo-ap" key={ap} open>
          <summary title={catalogo.dados?.descricoes_antipadrao?.[ap]}>{ap} <span style={{ fontWeight: 400, textTransform: 'none' }}>({lista.length})</span></summary>
          {lista.map((c) => {
            const st = statusNaRodada(c, rodada);
            return (
              <a key={c.id} className="item-consulta" href={montarHash('consulta', c.id, { rodada })} aria-current={c.id === atual ? 'true' : undefined}>
                <span className={`ponto ${st.tipo === 'medida' ? 'medida' : st.tipo === 'parcial' ? 'parcial' : ''}`} role="img" aria-label={st.rotulo} />
                <span className="id">{c.id}</span>
                <span className="tit" title={c.titulo}>{c.titulo}</span>
              </a>
            );
          })}
        </details>
      ))}
      {!catalogo.carregando && !grupos.length ? <div style={{ padding: 12 }}><EstadoVazio titulo="Nenhuma consulta" motivo="Catálogo vazio ou filtro sem resultado." /></div> : null}
    </aside>
  );
}

function ConsultaCatalogo({ rota }) {
  const ctx = useContexto();
  const { catalogo, rodada, estado, setRodada } = ctx;
  const consultas = catalogo.dados?.consultas ?? [];
  const id = rota.id ?? consultas.find((c) => c.medida_em?.some((m) => m.rodada === rodada))?.id ?? consultas[0]?.id ?? null;
  const aba = ABAS.some((a) => a.id === rota.params.aba) ? rota.params.aba : 'diagnostico';
  const exp = rota.params.exp ? Number(rota.params.exp) : undefined;

  const detalhe = useApi(id ? montarUrl(`/api/consultas/${id}`, { rodada }) : null);
  const validacao = useApi(id && rodada ? montarUrl(`/api/rodadas/${rodada}/consultas/${id}/validacao`, { experimento: exp }) : null);
  const escrita = useApi(id && rodada ? `/api/rodadas/${rodada}/consultas/${id}/escrita` : null);

  const [variante, setVariante] = useState('original');
  const [edicoes, setEdicoes] = useState({});
  const [planoSel, setPlanoSel] = useState(null);
  const [analisado, setAnalisado] = useState(null); // { texto, achados } do ultimo diagnostico: base das marcas no editor
  const [lateralAberta, setLateralAberta] = useLateral();
  useEffect(() => { setVariante('original'); setEdicoes({}); setPlanoSel(null); setAnalisado(null); }, [id]);

  const d = detalhe.dados;
  const planej = d?.variantes_planejadas ?? [];
  const nomes = planej.length ? planej : d ? [{ nome: 'original', sql: d.sql_original, kind: 'original' }] : [];
  const atual = nomes.find((v) => v.nome === variante) ?? nomes[0] ?? null;
  const original = nomes.find((v) => v.kind === 'original');
  const textoCatalogo = atual?.sql ?? '';
  const texto = edicoes[atual?.nome] ?? textoCatalogo;
  const modificado = atual && edicoes[atual.nome] !== undefined && edicoes[atual.nome] !== textoCatalogo;
  const [alturaEditor, setAltura] = useAlturaEditor(texto, atual?.ddl_aplicar ? 34 : 0);

  // marca no editor so as linhas do texto que foi de fato analisado (se o texto mudou, as marcas somem)
  const marcas = useMemo(
    () => (analisado && analisado.texto === texto
      ? (analisado.achados ?? []).filter((a) => a.linha_sql).map((a) => ({ linha: a.linha_sql, titulo: `${a.id} ${a.regra}: ${a.explicacao ?? ''}` }))
      : []),
    [analisado, texto],
  );

  const setParams = (novos) => {
    const { tela, id: i, params } = analisarHash(window.location.hash);
    window.location.hash = montarHash(tela, i ?? id, { ...params, rodada, ...novos });
  };
  const setAba = (a) => setParams({ aba: a });

  const painel = () => {
    if (!d) return null;
    const comum = { id, rodada, detalhe: d, validacao, escrita, estado, catalogo, planoSel, setPlanoSel };
    if (aba === 'diagnostico') return <Diagnostico {...comum} textoEditor={texto} textoCatalogo={original?.sql ?? ''} onAnalisado={setAnalisado} />;
    if (aba === 'analise') return <Analise {...comum} />;
    if (aba === 'prescricao') return <Prescricao {...comum} />;
    return (
      <Validacao
        {...comum} textoOriginal={edicoes.original ?? original?.sql ?? ''} textoDepois={texto} ddlDepois={atual?.ddl_aplicar ?? null}
        onRodada={(r) => { setRodada(r); }} params={rota.params} setParams={setParams}
      />
    );
  };

  return (
    <div className={`consulta${lateralAberta ? '' : ' lateral-fechada'}`} style={{ '--escala-apresentacao': ESCALA_APRESENTACAO }}>
      <Lateral catalogo={catalogo} rodada={rodada} atual={id} aberta={lateralAberta} />
      <section className="area" style={{ '--h-editor': `${alturaEditor}px` }} aria-label={id ? `Consulta ${id}` : 'Consulta'}>
        {!id ? (
          <div className="pagina"><EstadoVazio titulo="Nenhuma consulta selecionada" motivo="O catálogo está vazio ou indisponível." /></div>
        ) : (
          <>
            <div className="editor-bloco">
              <div className="editor-barra">
                <button type="button" className="btn discreto btn-lateral" onClick={() => setLateralAberta(!lateralAberta)} aria-expanded={lateralAberta} title={lateralAberta ? 'Esconder a lista e ampliar a consulta (modo apresentação)' : 'Mostrar a lista de consultas'}><IconeMenu /> {lateralAberta ? 'Esconder lista' : 'Consultas'}</button>
                <span className="titulo">{id}</span>
                {d ? <Badge tipo="acento" titulo={d.descricao_antipadrao}>{d.antipadrao}</Badge> : null}
                {d ? <span className="sub" style={{ flex: '1 1 12em', minWidth: 0 }}>{d.titulo}</span> : null}
                <div className="chips" role="group" aria-label="Variante exibida no editor">
                  {nomes.map((v) => (
                    <button key={v.nome} type="button" className="btn" aria-pressed={atual?.nome === v.nome} onClick={() => setVariante(v.nome)}>{v.nome}</button>
                  ))}
                </div>
                {modificado ? (
                  <>
                    <Badge tipo="alerta">texto modificado (só vale para o modo ao vivo)</Badge>
                    <button type="button" className="btn discreto" onClick={() => setEdicoes((e) => { const { [atual.nome]: _, ...resto } = e; return resto; })}><IconeReset /> restaurar</button>
                  </>
                ) : null}
              </div>
              {detalhe.carregando && !d ? <Carregando /> : detalhe.erro ? <Aviso tipo="erro" titulo="Consulta indisponível">{mensagemDeErro(detalhe.erro)}</Aviso> : (
                <>
                  <EditorSql valor={texto} onChange={(t) => atual && setEdicoes((e) => ({ ...e, [atual.nome]: t }))} rotulo={`Editor T-SQL da variante ${atual?.nome ?? ''} de ${id}`} marcas={marcas} />
                  {atual?.ddl_aplicar ? <div className="editor-barra" style={{ borderTop: '1px solid var(--borda)', borderBottom: 0 }}><span className="sub">DDL aplicado nesta variante:</span> <code>{atual.ddl_aplicar}</code></div> : null}
                </>
              )}
            </div>
            <Divisor altura={alturaEditor} onChange={setAltura} onReset={() => setAltura(null)} escala={lateralAberta ? 1 : ESCALA_APRESENTACAO} />
            <div className="painel-abas">
              <Abas abas={ABAS} ativa={aba} onChange={setAba} rotulo="Camadas do framework" prefixo="camada" />
              <PainelAba id={aba} prefixo="camada">
                {d ? painel() : detalhe.carregando ? <Carregando /> : <EstadoVazio titulo="Consulta não encontrada" motivo="O id não está no catálogo (catalogo.toml ou controles_limpos.toml)." />}
              </PainelAba>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/** Consulta escrita ao vivo e salva (N1, N2...): mesma visualizacao das consultas do catalogo, com o resultado salvo. */
function ConsultaSalva({ rota }) {
  const { catalogo, rodada } = useContexto();
  const id = rota.id;
  const r = useApi(`/api/consultas-livres/${encodeURIComponent(id)}`);
  const aba = ABAS.some((a) => a.id === rota.params.aba) ? rota.params.aba : 'diagnostico';
  const [lateralAberta, setLateralAberta] = useLateral();
  const [verLog, setVerLog] = useState(false);
  useEffect(() => { setVerLog(false); }, [id]);
  const c = r.dados;
  const job = c?.trabalho;
  const res = job?.resultado;
  const sql = job?.sql ?? '';
  const [alturaEditor, setAltura] = useAlturaEditor(sql, 46); // +46: a barra desta tela ocupa duas linhas
  const marcas = useMemo(
    () => (res?.diagnostico?.resultado?.achados ?? []).filter((a) => a.linha_sql).map((a) => ({ linha: a.linha_sql, titulo: `${a.id} ${a.regra ?? ''}: ${a.explicacao ?? ''}` })),
    [res],
  );
  const s = res ? resumoDoResultado(res) : null;
  const abas = ABAS.map((a) => (s && a.id === 'diagnostico' ? { ...a, contador: s.achados } : s && a.id === 'prescricao' ? { ...a, contador: s.indices + (s.reescritas ? 1 : 0) } : a));
  const setAba = (a) => { setVerLog(false); window.location.hash = montarHash('consulta', id, { rodada, aba: a }); };
  const org = res ? { nota: `captura ao vivo no banco ${res.banco} (${res.capturado_utc} UTC)` } : {};
  const excluir = async () => {
    if (!window.confirm(`Excluir a consulta ${id} da lista? O resultado salvo é apagado.`)) return;
    await fetch(`/api/consultas-livres/${encodeURIComponent(id)}`, { method: 'DELETE' });
    window.location.hash = montarHash('consulta', null, { rodada });
  };

  return (
    <div className={`consulta${lateralAberta ? '' : ' lateral-fechada'}`} style={{ '--escala-apresentacao': ESCALA_APRESENTACAO }}>
      <Lateral catalogo={catalogo} rodada={rodada} atual={id} aberta={lateralAberta} />
      <section className="area" style={{ '--h-editor': `${alturaEditor}px` }} aria-label={`Consulta ${id}`}>
        <div className="editor-bloco">
          <div className="editor-barra">
            <button type="button" className="btn discreto btn-lateral" onClick={() => setLateralAberta(!lateralAberta)} aria-expanded={lateralAberta} title={lateralAberta ? 'Esconder a lista e ampliar a consulta (modo apresentação)' : 'Mostrar a lista de consultas'}><IconeMenu /> {lateralAberta ? 'Esconder lista' : 'Consultas'}</button>
            <span className="titulo">{id}</span>
            <Badge tipo="info" titulo="Diagnosticada ao vivo; não entra nos gráficos nem no histórico">ao vivo</Badge>
            {(c?.antipadroes ?? []).map((ap) => <Badge key={ap} tipo="acento" titulo={catalogo.dados?.descricoes_antipadrao?.[ap]}>{ap}</Badge>)}
            <span className="sub" style={{ flex: '1 1 12em', minWidth: 0 }}>{c?.nome ?? (job ? `escrita em ${fmtData(job.criado_utc)}` : '')}</span>
            <div className="chips">
              <button type="button" className="btn" aria-pressed={verLog} onClick={() => setVerLog(!verLog)} disabled={!job}>Log da execução</button>
              <a className="btn" href={montarHash('consulta-livre', null, { de: id })}>Editar e rodar de novo</a>
              <button type="button" className="btn discreto" onClick={excluir} disabled={!c}>Excluir</button>
            </div>
          </div>
          {r.carregando && !c ? <Carregando /> : r.erro ? <Aviso tipo="erro" titulo="Consulta indisponível">{mensagemDeErro(r.erro)}</Aviso>
            : <EditorSql valor={sql} somenteLeitura rotulo={`SQL da consulta ${id}`} marcas={marcas} />}
        </div>
        <Divisor altura={alturaEditor} onChange={setAltura} onReset={() => setAltura(null)} escala={lateralAberta ? 1 : ESCALA_APRESENTACAO} />
        <div className="painel-abas">
          <Abas abas={abas} ativa={aba} onChange={setAba} rotulo="Camadas do framework" prefixo="camada" />
          <PainelAba id={aba} prefixo="camada">
            {!res ? (r.carregando ? <Carregando /> : <EstadoVazio titulo="Consulta não encontrada" motivo="Ela pode ter sido excluída." />)
              : verLog ? <TerminalJob trabalho={job} revelarGradualmente={false} titulo={`diagnóstico ao vivo · ${id}`} />
                : aba === 'diagnostico' ? <AbaDiagnostico r={res} org={org} />
                  : aba === 'analise' ? <AbaAnalise r={res} org={org} />
                    : aba === 'prescricao' ? <AbaPrescricao r={res} />
                      : <AbaValidacao r={res} />}
          </PainelAba>
        </div>
      </section>
    </div>
  );
}

export default function Consulta(props) {
  return ehSalva(props.rota.id) ? <ConsultaSalva {...props} /> : <ConsultaCatalogo {...props} />;
}
