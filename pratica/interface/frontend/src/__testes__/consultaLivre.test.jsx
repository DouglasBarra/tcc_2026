// Dados SINTETICOS: so existem neste arquivo de teste. Verificam o log em estilo pipeline e o fluxo da consulta livre.
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TerminalJob, { fmtDuracao, itensDoLog } from '../componentes/TerminalJob.jsx';
import ConsultaLivre, { resumoDoResultado } from '../telas/ConsultaLivre.jsx';
import { Contexto } from '../contexto.jsx';
import { analisarHash, montarHash } from '../lib/roteador.js';

// CodeMirror precisa de medidas de layout que o jsdom nao tem: aqui o editor vira um textarea simples.
vi.mock('../componentes/EditorSql.jsx', () => ({
  EditorSql: ({ valor, onChange, rotulo }) => <textarea aria-label={rotulo} value={valor} onChange={(e) => onChange?.(e.target.value)} />,
}));

// o React so aplica as atualizacoes ao sair de cada act: avanca o relogio falso em passos curtos
async function avancar(ms, passo = 100) {
  for (let t = 0; t < ms; t += passo) {
    // eslint-disable-next-line no-await-in-loop
    await act(async () => { await vi.advanceTimersByTimeAsync(passo); });
  }
}

const etapa = (id, titulo, estado, linhas = [], duracao_ms = 12) => ({ id, titulo, estado, inicio_ms: 0, duracao_ms, linhas: linhas.map(([nivel, texto]) => ({ t_ms: 1, nivel, texto })) });

const JOB_OK = {
  id: 'j1', banco: 'so_exp', estado: 'concluido', duracao_ms: 321, erro: null, etapa_falhou: null,
  etapas: [
    etapa('validar', 'Validar a consulta', 'ok', [['cmd', '$ tcclab validar'], ['ok', 'consulta aceita: é só leitura']]),
    etapa('plano', 'Capturar o plano de execução estimado', 'ok', [['info', 'o servidor só monta o plano'], ['aviso', 'o otimizador sugere um índice']], 220),
    etapa('verificacao', 'Verificar a reescrita no banco', 'pulada', [['info', 'não verificada: sem reescrita']], 0),
  ],
  resultado: null,
};

const JOB_FALHOU = {
  id: 'j2', banco: 'so_exp', estado: 'erro', duracao_ms: 8, erro: 'o SQL Server não conseguiu planejar a consulta', etapa_falhou: 'plano',
  etapas: [
    etapa('validar', 'Validar a consulta', 'ok', [['ok', 'consulta aceita']]),
    etapa('plano', 'Capturar o plano de execução estimado', 'falhou', [['erro', "Invalid object name 'dbo.X'."]]),
    etapa('diagnostico', 'Diagnóstico: procurar antipadrões', 'cancelada', []),
  ],
};

describe('TerminalJob: log em estilo pipeline', () => {
  it('numera as linhas, mostra estado e duracao de cada etapa e a linha final', () => {
    const { container } = render(<TerminalJob trabalho={JOB_OK} revelarGradualmente={false} />);
    const log = screen.getByRole('log');
    expect(within(log).getByText('$ tcclab validar')).toBeInTheDocument();
    const nums = [...container.querySelectorAll('.tj-num')].map((n) => n.textContent).filter(Boolean);
    expect(nums).toEqual(nums.map((_, i) => String(i + 1)));               // numeracao continua, sem buracos
    expect(screen.getByRole('button', { name: /Capturar o plano/ })).toHaveTextContent('220 ms');
    expect(within(log).getAllByRole('img', { name: 'concluída' }).length).toBe(2);
    expect(screen.getByRole('img', { name: 'pulada' })).toBeInTheDocument();
    expect(log).toHaveTextContent('Pipeline concluído com sucesso em 321 ms');
    expect(container.querySelector('.tj-aviso')).toHaveTextContent('o otimizador sugere um índice');
  });

  it('secao colapsa e expande pelo cabecalho', () => {
    render(<TerminalJob trabalho={JOB_OK} revelarGradualmente={false} />);
    const cab = screen.getByRole('button', { name: /Validar a consulta/ });
    expect(cab).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(cab);
    expect(cab).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('consulta aceita: é só leitura')).toBeNull();
    fireEvent.click(cab);
    expect(screen.getByText('consulta aceita: é só leitura')).toBeInTheDocument();
  });

  it('falha: destaca a etapa, mostra a mensagem e as etapas nao executadas', () => {
    const { container } = render(<TerminalJob trabalho={JOB_FALHOU} revelarGradualmente={false} />);
    expect(container.querySelector('.tj-secao-falhou')).toHaveTextContent('Capturar o plano');
    expect(container.querySelector('.tj-secao-falhou')).toHaveTextContent("Invalid object name 'dbo.X'.");
    expect(screen.getByRole('log')).toHaveTextContent('Pipeline falhou na etapa "Capturar o plano de execução estimado": o SQL Server não conseguiu planejar a consulta');
    expect(screen.getByText('Diagnóstico: procurar antipadrões').closest('.tj-cancelada-linha')).not.toBeNull();
    expect(container.querySelector('.tj-selo-falhou')).toHaveTextContent('falhou');
  });

  it('revela as linhas aos poucos e avisa uma vez quando terminou', async () => {
    vi.useFakeTimers();
    try {
      const fim = vi.fn();
      render(<TerminalJob trabalho={JOB_OK} onRevelado={fim} />);
      expect(screen.queryByText('consulta aceita: é só leitura')).toBeNull();
      expect(screen.getByText('executando')).toBeInTheDocument();
      await avancar(5000);
      expect(screen.getByText('consulta aceita: é só leitura')).toBeInTheDocument();
      expect(fim).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('itensDoLog ignora etapas pendentes e canceladas; fmtDuracao em pt-BR', () => {
    expect(itensDoLog(JOB_FALHOU).filter((i) => i.tipo === 'etapa').map((i) => i.etapa)).toEqual(['validar', 'plano']);
    expect(fmtDuracao(12.4)).toBe('12 ms');
    expect(fmtDuracao(1530)).toBe('1,5 s');
    expect(fmtDuracao(null)).toBe('');
  });
});

describe('rota da consulta livre', () => {
  it('#/consulta-livre e uma tela propria', () => {
    expect(analisarHash('#/consulta-livre').tela).toBe('consulta-livre');
    expect(montarHash('consulta-livre')).toBe('#/consulta-livre');
  });
});

const RESULTADO = {
  banco: 'so_exp', sql: 'x', capturado_utc: '2026-11-26 12:00:00', tipo_plano: 'estimado',
  plano: { valido: true, eh_plano_real: false, custo_subarvore: 5.8, operadores: [{ node_id: 0, operador_fisico: 'Clustered Index Scan', objeto: '[dbo].[Users]', linhas_estimadas: 10 }] },
  diagnostico: { disponivel: true, erro: null, resultado: { achados: [{ id: 'S2-1', regra: 'S2', antipadrao: 'AP1', gravidade: 'alta', nivel: 'confirmado', fontes: ['sql', 'plano'], evidencia: 'YEAR(CreationDate)', explicacao: 'função sobre coluna' }], sql_analisavel: true, plano: 'estimado', regras_executadas: ['S1', 'S2'], regras_ignoradas: {}, avisos: [], limiares: {} } },
  prescricao: { disponivel: true, erro: null, resultado: { indices: [{ tabela: 'Users', decisao: 'propor', ddl: 'CREATE INDEX IX_t ON dbo.Users (CreationDate)' }], reescritas: [{ regra: 'RW-01', titulo: 'função sobre coluna', sql_reescrito: 'SELECT 1', status: 'equivalente_nos_dados' }], reescrita_final: null, recomendacoes: [], nao_determinado: [], avisos: [] } },
  verificacao: { executada: true, motivo: null },
};

describe('resumoDoResultado', () => {
  it('conta achados, indices e reescritas verificadas a partir do retorno da API', () => {
    expect(resumoDoResultado(RESULTADO)).toEqual({ achados: 1, confirmados: 1, graves: 1, custo: 5.8, indices: 1, reescritas: 1, verificadas: 1 });
    expect(resumoDoResultado(null)).toMatchObject({ achados: 0, indices: 0, custo: null });
  });
});

describe('ConsultaLivre: do log ao resultado', () => {
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  const ctx = (ao) => ({ estado: { dados: { ao_vivo: ao }, recarregar: () => {} } });
  const resposta = (corpo, status = 200) => Promise.resolve(new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } }));

  it('com o modo ao vivo desligado, o botao fica desabilitado e explica por que', () => {
    render(<Contexto.Provider value={ctx({ habilitado: false, motivo_desabilitado: 'defina TCCLAB_AO_VIVO=1' })}><ConsultaLivre /></Contexto.Provider>);
    expect(screen.getByRole('button', { name: /Diagnosticar ao vivo/ })).toBeDisabled();
    expect(screen.getByText(/TCCLAB_AO_VIVO=1/)).toBeInTheDocument();
  });

  it('envia o SQL, mostra o log e troca para o resultado', async () => {
    vi.useFakeTimers();
    const executando = { ...JOB_OK, estado: 'executando', etapas: JOB_OK.etapas.slice(0, 1) };
    const pronto = { ...JOB_OK, resultado: RESULTADO };
    const fetch = vi.fn((url, op) => (op?.method === 'POST' ? resposta(executando, 202) : resposta(pronto)));
    vi.stubGlobal('fetch', fetch);
    render(<Contexto.Provider value={ctx({ habilitado: true, trava: { ocupada: false }, coletas_em_andamento: [] })}><ConsultaLivre /></Contexto.Provider>);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Diagnosticar ao vivo/ })); });
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({ verificar: true });
    expect(screen.getByRole('log')).toBeInTheDocument();
    await avancar(60000); // ritmo de apresentacao (padrao): o log e revelado devagar
    expect(fetch.mock.calls.some(([u]) => u === '/api/ao-vivo/consulta-livre/j1')).toBe(true);
    // resultado nas mesmas quatro abas das consultas do catalogo
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('Diagnóstico'), expect.stringContaining('Análise'), expect.stringContaining('Prescrição'), expect.stringContaining('Validação')]));
    expect(screen.getByText('Diagnóstico: evidências objetivas')).toBeInTheDocument();
    expect(screen.getByText('Plano de execução')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Prescrição/ }));
    expect(screen.getByText('Prescrição: reescrita e índice')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Validação/ }));
    expect(screen.getByText('A consulta corrigida devolve o mesmo resultado?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Análise/ }));
    expect(screen.getByText('Objetos acessados no plano')).toBeInTheDocument();
    expect(screen.queryByRole('log')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Ver o log da execução' }));
    expect(screen.getByRole('log')).toHaveTextContent('Pipeline concluído com sucesso');
    await avancar(5000);
    expect(screen.getByRole('log')).toBeInTheDocument();                          // rever o log nao volta sozinho ao resultado
  });

  it('recusa da API (409) aparece como aviso, sem log', async () => {
    vi.stubGlobal('fetch', vi.fn(() => resposta({ codigo: 'trava_ocupada', detalhe: 'outro experimento está em andamento (x)' }, 409)));
    render(<Contexto.Provider value={ctx({ habilitado: true, trava: { ocupada: false }, coletas_em_andamento: [] })}><ConsultaLivre /></Contexto.Provider>);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: /Diagnosticar ao vivo/ })); });
    expect(screen.getByRole('alert')).toHaveTextContent('Recusado agora: outro experimento está em andamento (x)');
    expect(screen.queryByRole('log')).toBeNull();
  });
});
