import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import '../estilos/terminal.css';

// Log de um trabalho ao vivo no estilo do "job log" de um pipeline de CI: fundo escuro, linhas numeradas,
// secoes colapsaveis por etapa com icone de estado e duracao. Os dados (linhas, estados, duracoes) vem do backend
// tal como medidos; a revelacao gradual e so ritmo de apresentacao (nao altera nenhum tempo mostrado).

const ROTULO_ESTADO = {
  pendente: 'pendente', rodando: 'executando', ok: 'concluída', aviso: 'concluída com avisos',
  falhou: 'falhou', pulada: 'pulada', cancelada: 'não executada',
};
// ritmo da revelacao (so exibicao; os tempos mostrados sao sempre os medidos no servidor)
export const RITMOS = {
  apresentacao: { linha: 230, etapa: 850, porCaractere: 24, maxDigitacao: 1000, rotulo: 'apresentação' },
  rapido: { linha: 45, etapa: 260, porCaractere: 0, maxDigitacao: 0, rotulo: 'rápido' },
};
const digitacaoMs = (texto, r) => Math.min(r.maxDigitacao, (texto?.length ?? 0) * r.porCaractere);

export function fmtDuracao(ms) {
  if (ms == null || Number.isNaN(ms)) return '';
  if (ms < 1000) return `${Math.max(0, Math.round(ms))} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1).replace('.', ',')} s`;
  return `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;
}

function IconeEstado({ estado }) {
  return (
    <span className={`tj-icone tj-${estado}`} role="img" aria-label={ROTULO_ESTADO[estado] ?? estado}>
      {estado === 'ok' ? '✓' : estado === 'falhou' ? '✕' : estado === 'aviso' ? '!' : estado === 'pulada' ? '»' : estado === 'cancelada' ? '–' : ''}
    </span>
  );
}

/** Sequencia de itens a revelar: cabecalho de cada etapa iniciada e as suas linhas. */
export function itensDoLog(trabalho) {
  const itens = [];
  for (const e of trabalho?.etapas ?? []) {
    if (e.estado === 'pendente') continue;
    if (e.estado === 'cancelada') continue;
    itens.push({ tipo: 'etapa', etapa: e.id });
    (e.linhas ?? []).forEach((l, i) => itens.push({ tipo: 'linha', etapa: e.id, i, nivel: l.nivel, texto: l.texto }));
  }
  return itens;
}

export default function TerminalJob({ trabalho, revelarGradualmente = true, onRevelado, titulo = 'consulta-livre', ritmo = 'rapido' }) {
  const R = RITMOS[ritmo] ?? RITMOS.rapido;
  const digitar = revelarGradualmente && R.porCaractere > 0;
  const itens = useMemo(() => itensDoLog(trabalho), [trabalho]);
  const total = itens.length;
  const [visiveis, setVisiveis] = useState(revelarGradualmente ? 0 : Number.MAX_SAFE_INTEGER);
  const [fechadas, setFechadas] = useState({});
  const corpo = useRef(null);
  const seguir = useRef(true);
  const avisado = useRef(false);

  // novo trabalho: recomeca a revelacao
  useEffect(() => {
    setVisiveis(revelarGradualmente ? 0 : Number.MAX_SAFE_INTEGER);
    setFechadas({});
    avisado.current = false;
    seguir.current = true;
  }, [trabalho?.id, revelarGradualmente]);

  useEffect(() => {
    if (visiveis >= total) return undefined;
    const prox = itens[visiveis];
    const ant = itens[visiveis - 1];
    // depois de um comando "$ ...", espera a digitacao terminar
    const espera = ant?.tipo === 'linha' && ant.nivel === 'cmd' && digitar ? digitacaoMs(ant.texto, R) + R.linha : R.linha;
    const t = setTimeout(() => setVisiveis((v) => v + 1), prox?.tipo === 'etapa' && visiveis > 0 ? R.etapa : espera);
    return () => clearTimeout(t);
  }, [visiveis, total, itens, R, digitar]);

  const terminou = trabalho && trabalho.estado !== 'executando';
  const tudoVisivel = visiveis >= total;
  useEffect(() => {
    if (terminou && tudoVisivel && !avisado.current) {
      avisado.current = true;
      onRevelado?.(trabalho);
    }
  }, [terminou, tudoVisivel, trabalho, onRevelado]);

  useLayoutEffect(() => {
    const el = corpo.current;
    if (el && seguir.current) el.scrollTop = el.scrollHeight;
  });

  const aoRolar = () => {
    const el = corpo.current;
    if (el) seguir.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
  };

  if (!trabalho) return null;

  // monta as linhas visiveis, com numeracao continua
  const mostradas = itens.slice(0, visiveis);
  const porEtapa = new Map();
  for (const it of mostradas) {
    if (!porEtapa.has(it.etapa)) porEtapa.set(it.etapa, 0);
    if (it.tipo === 'linha') porEtapa.set(it.etapa, porEtapa.get(it.etapa) + 1);
  }
  let n = 0;
  const etapasVisiveis = (trabalho.etapas ?? []).filter((e) => porEtapa.has(e.id));
  const canceladas = terminou && tudoVisivel ? (trabalho.etapas ?? []).filter((e) => e.estado === 'cancelada') : [];

  const estadoGeral = !terminou || !tudoVisivel ? 'rodando' : trabalho.estado === 'concluido' ? 'ok' : 'falhou';
  const rotuloGeral = { rodando: 'executando', ok: 'concluído', falhou: 'falhou' }[estadoGeral];

  return (
    <section className="tj" aria-label="Log da execução">
      <header className="tj-topo">
        <span className={`tj-selo tj-selo-${estadoGeral}`}><IconeEstado estado={estadoGeral} /> {rotuloGeral}</span>
        <span className="tj-nome">{titulo}</span>
        <span className="tj-meta">banco {trabalho.banco}</span>
        <span className="tj-espaco" />
        {terminou && tudoVisivel ? <span className="tj-meta">duração real no servidor {fmtDuracao(trabalho.duracao_ms)}{digitar ? ' · exibição desacelerada para leitura' : ''}</span> : <span className="tj-meta tj-pulso">em andamento…</span>}
      </header>
      <div className="tj-corpo" ref={corpo} onScroll={aoRolar} role="log" aria-live="polite" aria-relevant="additions" tabIndex={0}>
        {etapasVisiveis.map((e) => {
          const nLinhas = porEtapa.get(e.id);
          const completa = nLinhas >= (e.linhas?.length ?? 0) && e.estado !== 'rodando';
          const estado = completa ? e.estado : 'rodando';
          const aberta = !fechadas[e.id];
          const destaque = e.estado === 'falhou' && completa;
          n += 1;
          const nCab = n;
          return (
            <div key={e.id} className={`tj-secao ${destaque ? 'tj-secao-falhou' : ''}`}>
              <button type="button" className="tj-linha tj-cab" onClick={() => setFechadas((f) => ({ ...f, [e.id]: !f[e.id] }))} aria-expanded={aberta}>
                <span className="tj-num">{nCab}</span>
                <span className={`tj-seta ${aberta ? 'aberta' : ''}`} aria-hidden="true">›</span>
                <IconeEstado estado={estado} />
                <span className="tj-cab-titulo">{e.titulo}</span>
                <span className="tj-dur">{completa ? fmtDuracao(e.duracao_ms) : ''}</span>
              </button>
              {(e.linhas ?? []).slice(0, nLinhas).map((l, i) => {
                n += 1;
                return aberta ? (
                  <div key={i} className={`tj-linha tj-${l.nivel}`}>
                    <span className="tj-num">{n}</span>
                    <span
                      className={`tj-texto${digitar && l.nivel === 'cmd' ? ' tj-digitando' : ''}`}
                      style={digitar && l.nivel === 'cmd' ? { '--tj-n': l.texto.length, '--tj-ms': `${digitacaoMs(l.texto, R)}ms` } : undefined}
                    >{l.texto}</span>
                  </div>
                ) : null;
              })}
            </div>
          );
        })}
        {canceladas.map((e) => {
          n += 1;
          return (
            <div key={e.id} className="tj-linha tj-cab tj-cancelada-linha">
              <span className="tj-num">{n}</span>
              <span className="tj-seta" aria-hidden="true" />
              <IconeEstado estado="cancelada" />
              <span className="tj-cab-titulo">{e.titulo}</span>
              <span className="tj-dur">não executada</span>
            </div>
          );
        })}
        {terminou && tudoVisivel ? (
          <div className={`tj-linha tj-final ${trabalho.estado === 'concluido' ? 'tj-ok' : 'tj-erro'}`}>
            <span className="tj-num">{n + 1}</span>
            <span className="tj-texto">
              {trabalho.estado === 'concluido'
                ? `Pipeline concluído com sucesso em ${fmtDuracao(trabalho.duracao_ms)} no servidor${digitar ? ' (a exibição acima foi desacelerada para leitura)' : ''}`
                : `Pipeline falhou${trabalho.etapa_falhou ? ` na etapa "${(trabalho.etapas ?? []).find((x) => x.id === trabalho.etapa_falhou)?.titulo ?? trabalho.etapa_falhou}"` : ''}: ${trabalho.erro ?? 'erro desconhecido'}`}
            </span>
          </div>
        ) : (
          <div className="tj-linha tj-cursor-linha"><span className="tj-num" /><span className="tj-cursor" aria-hidden="true" /></div>
        )}
      </div>
    </section>
  );
}
