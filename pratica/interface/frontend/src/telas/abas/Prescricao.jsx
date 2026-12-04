import { Num } from '../../componentes/Num.jsx';
import { Aviso, Badge, EstadoVazio } from '../../componentes/EstadoVazio.jsx';
import { fmtNum, VAZIO } from '../../lib/formatar.js';
import { useApi } from '../../hooks/useApi.js';
import { mensagemDeErro } from '../../lib/api.js';
import { PorQueIndice, PorQueReescrita } from './PorQue.jsx';

export { ResultadoPrescricao } from './PorQue.jsx';

function Codigo({ rotulo, texto }) {
  return (
    <div className="codigo codigo-inteiro">
      <span className="rotulo">{rotulo}</span>
      <pre>{texto ?? VAZIO}</pre>
    </div>
  );
}

/** Por que nao ha braco nativo: usa SOMENTE o que a coleta registrou (notas de coleta_consulta e de catalogo.variantes_de). */
export function motivoSemNativo(detalhe, validacao) {
  if (!validacao?.disponivel) return 'Sem coleta desta consulta na rodada selecionada: não há registro do índice sugerido pelo otimizador.';
  const reg = validacao.registro_coleta ?? [];
  const ultima = [...reg].reverse().find((r) => r.experiment_id === validacao.experimento?.experiment_id) ?? reg[reg.length - 1];
  const notas = [...(ultima?.notas ?? []), ...(detalhe.notas_variantes ?? [])];
  const achada = notas.find((n) => /nao sugeriu|não sugeriu/i.test(n));
  const igual = notas.find((n) => /nativo igual/i.test(n));
  if (achada) return 'O otimizador não sugeriu índice para a consulta original (nota gravada pela coleta).';
  if (igual) return 'O índice sugerido pelo otimizador é igual ao do framework: o braço não é medido separadamente (nota gravada pela coleta).';
  if (!detalhe.tem_indice) return 'A consulta não tem índice a prescrever, então a coleta não captura o braço nativo.';
  return 'A coleta não registrou índice sugerido pelo otimizador para esta consulta.';
}

export default function Prescricao({ id, detalhe, validacao, escrita, rodada }) {
  const gerada = useApi(id ? `/api/consultas/${id}/prescricao` : null);
  const g = gerada.dados?.disponivel && !gerada.dados?.erro ? gerada.dados.resultado : null;
  const indicesCat = (g?.indices ?? []).filter((i) => i.igual_ao_catalogo);
  const indicesExtras = (g?.indices ?? []).filter((i) => !i.igual_ao_catalogo && i.decisao === 'propor');
  const planej = detalhe.variantes_planejadas ?? [];
  const nativo = planej.find((v) => v.kind === 'nativo');
  const presc = planej.find((v) => v.kind === 'prescricao') ?? planej.find((v) => v.kind === 'indice');
  const eq = validacao.dados?.coleta?.equivalencia;
  const ind = escrita.dados?.disponivel ? escrita.dados.indice : null;
  const extras = planej.filter((v) => !['original', 'reescrita', 'indice', 'prescricao', 'nativo'].includes(v.kind));

  return (
    <>
      <div className="camada"><span className="numero" aria-hidden="true">3</span><h2>Prescrição: reescrita e índice</h2></div>
      <p className="nota">
        A reescrita e o índice medidos no experimento estão declarados em {detalhe.arquivo}. O “por quê” de cada correção é gerado pelo módulo de prescrição do framework (tcclab.prescricao), a partir do plano de execução real salvo{gerada.dados?.rotulo_plano ? ` (${gerada.dados.rotulo_plano})` : ''} e do esquema do banco. Nas 19 consultas do catálogo, o índice gerado por esse módulo coincide com o declarado.
      </p>
      {gerada.erro ? <Aviso tipo="erro" titulo="Justificativas indisponíveis">{mensagemDeErro(gerada.erro)}</Aviso> : null}
      {gerada.dados && !gerada.dados.disponivel ? <Aviso tipo="alerta" titulo="Justificativas indisponíveis">{gerada.dados.motivo}</Aviso> : null}
      {gerada.dados?.erro ? <Aviso tipo="erro" titulo="O módulo de prescrição falhou">{gerada.dados.erro}</Aviso> : null}

      {detalhe.sql_reescrita ? (
        <section className="cartao" aria-labelledby="p-rew">
          <header><h3 id="p-rew">A. Reescrita da consulta</h3>
            {eq ? <Badge tipo={eq.ok ? 'ok' : 'erro'}>equivalência de resultado: {eq.ok ? 'idêntico' : 'divergente'}</Badge> : <Badge>equivalência: sem registro nesta rodada</Badge>}
          </header>
          <div className="corpo grade-2">
            <Codigo rotulo="Antes (original)" texto={detalhe.sql_original} />
            <Codigo rotulo="Depois (reescrita)" texto={detalhe.sql_reescrita} />
          </div>
          {detalhe.sql_equivalencia ? <div className="corpo"><Codigo rotulo="Consulta usada para verificar a equivalência (a reescrita muda a projeção)" texto={detalhe.sql_equivalencia} /></div> : null}
          {eq?.aplicavel ? (
            <div className="corpo nota">
              Equivalência verificada por hash de multiconjunto das linhas, antes de medir: <Num valor={eq.linhas} origem={{ rodada, tabela: 'coleta_consulta', metrica: 'equivalencia_json.linhas', experiment_id: validacao.dados?.experimento?.experiment_id }} rotulo="linhas do resultado" /> linhas.
            </div>
          ) : null}
          {g?.reescrita_final ? <div className="corpo"><PorQueReescrita rw={g.reescrita_final} mostrarStatus={false} /></div> : null}
        </section>
      ) : (
        <EstadoVazio titulo="Esta consulta não tem reescrita no catálogo" motivo="Classe AP4 (varredura por falta de índice) é tratada só com índice." />
      )}

      <section className="cartao" aria-labelledby="p-idx">
        <header><h3 id="p-idx">B. Índice</h3></header>
        <div className="corpo" style={{ display: 'grid', gap: 12 }}>
          {presc?.ddl_aplicar ? (
            <>
              <Codigo rotulo={`Criar (variante ${presc.nome})`} texto={presc.ddl_aplicar} />
              <Codigo rotulo="Reverter" texto={presc.ddl_reverter} />
            </>
          ) : <EstadoVazio titulo="Sem índice declarado" motivo="O catálogo não define índice para esta consulta." />}
          {ind ? (
            <p className="nota">
              Medido na coleta: <Num valor={ind.paginas} origem={{ rodada, tabela: 'escrita_indice', metrica: 'paginas', nota: `índice ${ind.nome}` }} rotulo="páginas do índice" /> páginas usadas; criação em <Num valor={ind.criacao_ms} formato={(x) => `${fmtNum(x, 1)} ms`} origem={{ rodada, tabela: 'escrita_indice', metrica: 'criacao_ms', nota: `índice ${ind.nome}` }} rotulo="tempo de criação" />. Custo de escrita completo na aba Validação.
            </p>
          ) : <p className="nota">Tamanho e custo de escrita do índice: sem medição nesta rodada.</p>}
          {indicesCat.map((ind) => <PorQueIndice key={ind.ddl} ind={ind} />)}
          {g && presc?.ddl_aplicar && !indicesCat.length ? <p className="nota">O módulo de prescrição não gerou um índice igual ao declarado para esta consulta; veja as sugestões abaixo.</p> : null}
        </div>
      </section>

      {indicesExtras.length ? (
        <section className="cartao" aria-labelledby="p-extra-gerado">
          <header><h3 id="p-extra-gerado">Outros índices sugeridos pelo módulo</h3><Badge>não medidos no experimento</Badge></header>
          <div className="corpo" style={{ display: 'grid', gap: 12 }}>
            {indicesExtras.map((ind) => (
              <div key={ind.ddl} style={{ display: 'grid', gap: 8 }}>
                <Codigo rotulo={`Sugestão para ${ind.tabela}`} texto={ind.ddl} />
                <PorQueIndice ind={ind} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="cartao" aria-labelledby="p-nat">
        <header><h3 id="p-nat">C. Índice sugerido pelo otimizador (braço de comparação)</h3></header>
        <div className="corpo" style={{ display: 'grid', gap: 12 }}>
          {nativo ? <Codigo rotulo="Capturado do plano estimado (MissingIndexes) na coleta" texto={nativo.ddl_aplicar} />
            : <EstadoVazio titulo="Sem braço nativo nesta rodada" motivo={motivoSemNativo(detalhe, validacao.dados)} />}
        </div>
      </section>

      {extras.length ? (
        <section className="cartao" aria-labelledby="p-ext">
          <header><h3 id="p-ext">D. Braços extras (contraexemplos e controles)</h3></header>
          <div className="corpo" style={{ display: 'grid', gap: 12 }}>
            {extras.map((v) => <Codigo key={v.nome} rotulo={`${v.nome} (${v.kind})`} texto={v.ddl_aplicar} />)}
          </div>
        </section>
      ) : null}
    </>
  );
}
