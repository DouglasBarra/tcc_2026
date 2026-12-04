// Gera introducao.pptx: só a seção 1 (Introdução) do artigo, visual cru, foco na narrativa e no conteúdo.
// Rodar (de apresentacao/): NODE_PATH=$PWD/node_modules node gerar_introducao.js
// Fontes do texto: artigo/secoes/01-introducao.tex (ordem dos parágrafos); para os antipadrões, a Tabela do
// catálogo (03-materiais-metodos.tex, 2.3); para os correlatos, a Tabela 1 (04-resultados-discussao.tex, 3.6);
// para as camadas, 2.2. Nenhum número de resultado entra aqui.
const path = require("path");
const pptxgen = require("pptxgenjs");

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13,33 x 7,5 pol
pres.title = "Introdução";

const F = "Calibri";
const MONO = "Consolas";
const INK = "222222";
const GRAY = "555555";
const ACC = "1F4E79";
const BODY = 22;
const SUB = 19;

function base(titulo, etapa) {
  const s = pres.addSlide();
  s.background = { color: "FFFFFF" };
  if (etapa) s.addText(etapa, { x: 0.6, y: 0.25, w: 12, h: 0.35, fontFace: F, fontSize: 14, color: GRAY });
  s.addText(titulo, { x: 0.6, y: 0.55, w: 12.1, h: 1.1, fontFace: F, fontSize: 34, bold: true, color: ACC, valign: "top" });
  return s;
}

function rodape(s, fonte, notas) {
  if (fonte) s.addText(fonte, { x: 0.6, y: 6.85, w: 12.1, h: 0.4, fontFace: F, fontSize: 14, color: GRAY, italic: true });
  if (notas) s.addNotes(notas);
}

function itens(corpo) {
  return corpo.map((t) => {
    if (typeof t === "string") return { text: t, options: { bullet: true, breakLine: true, paraSpaceAfter: 8 } };
    return {
      text: t.t,
      options: {
        bullet: t.nobullet ? false : t.sub ? { indent: 20 } : true,
        indentLevel: t.sub ? 1 : 0, breakLine: true, bold: !!t.b,
        fontSize: t.sub ? SUB : undefined, color: t.sub ? GRAY : undefined, paraSpaceAfter: 6,
      },
    };
  });
}

function slide(titulo, corpo, { fonte, notas, etapa, y = 1.75 } = {}) {
  const s = base(titulo, etapa);
  s.addText(itens(corpo), { x: 0.6, y, w: 12.1, h: 6.75 - y, fontFace: F, fontSize: BODY, color: INK, valign: "top" });
  rodape(s, fonte, notas);
  return s;
}

function tabela(titulo, cab, linhas, { fonte, notas, etapa, larguras, fs = 15, intro } = {}) {
  const s = base(titulo, etapa);
  let y = 1.7;
  if (intro) { s.addText(intro, { x: 0.6, y, w: 12.1, h: 0.75, fontFace: F, fontSize: 20, color: INK, valign: "top" }); y += 0.85; }
  const head = cab.map((c) => ({ text: c, options: { bold: true, fill: { color: "D9E2EC" } } }));
  s.addTable([head, ...linhas], { x: 0.6, y, w: 12.1, colW: larguras, fontFace: F, fontSize: fs, color: INK, border: { type: "solid", pt: 0.75, color: "999999" }, valign: "middle", margin: 0.06 });
  rodape(s, fonte, notas);
  return s;
}

const E1 = "1 Contexto: o problema visto de perto";
const E2 = "2 Como o SQL Server executa uma consulta";
const E3 = "3 O que a literatura já oferece";
const E4 = "4 Lacuna, problema, hipótese e objetivos";

// ───────────────────────── Capa
{
  const s = pres.addSlide();
  s.addText("Boas práticas de indexação e otimização de consultas em SQL Server", { x: 0.8, y: 1.8, w: 11.7, h: 1.6, fontFace: F, fontSize: 40, bold: true, color: ACC });
  s.addText("Uma abordagem metodológica baseada em métricas de performance", { x: 0.8, y: 3.4, w: 11.7, h: 0.6, fontFace: F, fontSize: 26, color: INK });
  s.addText("Douglas Barra · Orientadora: Profa. Ana Cláudia Garcia Barbosa", { x: 0.8, y: 5.2, w: 11.7, h: 0.5, fontFace: F, fontSize: 20, color: GRAY });
  s.addText("Seção 1: Introdução", { x: 0.8, y: 5.7, w: 11.7, h: 0.5, fontFace: F, fontSize: 20, color: GRAY });
  s.addNotes("Apresento o trabalho. A pergunta que o atravessa: como escrever consultas que leiam menos dados e, principalmente, como saber, com medida e não com opinião, se uma boa prática de fato funcionou.");
}

// ───────────────────────── 1 Contexto
{
  const s = base("Duas consultas, o mesmo resultado", E1);
  s.addText("Pergunta ao banco do Stack Overflow: quantas postagens foram criadas em 2010?", { x: 0.6, y: 1.55, w: 12.1, h: 0.5, fontFace: F, fontSize: 22, color: INK });
  const code = { fontFace: MONO, fontSize: 21, color: INK, fill: { color: "F2F2F2" }, margin: 10, valign: "middle" };
  s.addText("A", { x: 0.6, y: 2.2, w: 0.6, h: 1.0, fontFace: F, fontSize: 28, bold: true, color: GRAY });
  s.addText("SELECT COUNT(*) FROM Posts\nWHERE YEAR(CreationDate) = 2010", { x: 1.2, y: 2.2, w: 11.5, h: 1.0, ...code });
  s.addText("B", { x: 0.6, y: 3.35, w: 0.6, h: 1.0, fontFace: F, fontSize: 28, bold: true, color: GRAY });
  s.addText("SELECT COUNT(*) FROM Posts\nWHERE CreationDate >= '2010-01-01' AND CreationDate < '2011-01-01'", { x: 1.2, y: 3.35, w: 11.5, h: 1.0, ...code });
  s.addText(itens([
    "As duas devolvem exatamente o mesmo número: para quem escreve, as duas estão certas",
    "Mas o banco pode responder por caminhos muito diferentes: percorrer a tabela inteira, registro a registro, ou ir direto ao trecho de 2010",
    { t: "Nada no resultado mostra essa diferença. Como quem escreve a consulta fica sabendo qual é qual?", b: true },
  ]), { x: 0.6, y: 4.55, w: 12.1, h: 2.2, fontFace: F, fontSize: 20, color: INK, valign: "top" });
  rodape(s, "Exemplo do antipadrão AP1, catálogo do trabalho (seção 2.3 do artigo)",
    "Começo por um exemplo, não por definições. As duas consultas contam as postagens de 2010 e devolvem o mesmo número. A diferença está no caminho que o banco percorre para responder, e isso não aparece no resultado. É o fio do trabalho inteiro: a correção do resultado não diz nada sobre o custo. Não revelo ainda qual é a melhor; volto a ela no slide dos antipadrões.");
}

slide("Por que isso importa: desempenho depende da execução", [
  "Sistemas de software guardam seus dados em bancos relacionais e os acessam por consultas escritas em SQL (Structured Query Language)",
  { t: "o desempenho desses sistemas depende da eficiência com que essas consultas são executadas", sub: true },
  "Em aplicações corporativas, três problemas se tornam críticos à medida que crescem o volume de dados e a complexidade das consultas:",
  { t: "problemas de indexação: índices ausentes, ou índices existentes usados de forma incorreta", sub: true },
  { t: "estimativas incorretas de cardinalidade, isto é, do número de registros que uma condição seleciona", sub: true },
  { t: "planos de execução lentos, consequência dos dois anteriores", sub: true },
  { t: "Com poucos dados, A e B parecem iguais; com muitos, a diferença de caminho vira diferença de desempenho", b: true },
], { etapa: E1, fonte: "Sirigiri (2025)",
  notas: "Do exemplo para o contexto geral. O desempenho de quem usa banco relacional depende de como as consultas são executadas. Quando o volume cresce, indexação, cardinalidade e planos lentos deixam de ser detalhe. Cada um desses três termos é explicado nos próximos slides. A última linha é ponte minha, não frase do artigo." });

slide("Escrever consultas eficientes é uma tarefa exigente", [
  "Costa et al. (2023) analisaram os relatos de problema (issues) de 20 projetos de código aberto da Apache Software Foundation",
  { t: "os relatos ligados a SQL levaram mais tempo para ser resolvidos (os próprios autores qualificam essa diferença como pequena)", sub: true },
  { t: "e receberam, com mais frequência, as classificações mais altas de esforço percebido", sub: true },
  { t: "Consequência: a correção funcional tende a prevalecer sobre o desempenho", b: true },
  { t: "correção funcional = a consulta retorna os resultados esperados", sub: true },
  { t: "quem escreve confere o resultado; se A e B devolvem o mesmo número, nada sinaliza que uma delas lê dados demais", sub: true },
  "O desempenho só aparece como problema depois, quando a consulta já está em produção e os dados cresceram",
], { etapa: E1, fonte: "Costa et al. (2023)",
  notas: "Aqui está o lado humano do problema. Quem escreve a consulta já tem trabalho para acertar o resultado; desempenho fica para depois. Os autores qualificam como pequena a diferença no tempo de resolução, então o achado que eu destaco é o esforço percebido. A última linha é inferência minha para a narrativa; se perguntarem, ela decorre da prioridade da correção funcional." });

slide("Como medir \"ler dados demais\": leituras lógicas", [
  "Consultas mal estruturadas, ausência de índices adequados ou uso incorreto dos índices existentes levam a operações ineficientes",
  { t: "Varredura completa de tabela: percorre a tabela inteira, mesmo quando só uma fração dos registros é necessária", b: true },
  { t: "na consulta A, o banco lê todas as postagens de todos os anos para contar as de 2010", sub: true },
  { t: "Leitura lógica: cada página de dados lida da memória durante a execução da consulta", b: true },
  { t: "varreduras completas se refletem em um número elevado de leituras lógicas", sub: true },
  { t: "é uma contagem de trabalho: quanto mais páginas lidas, mais trabalho para responder a mesma pergunta", sub: true },
  "Leituras lógicas elevadas costumam decorrer da falta de índices",
  { t: "É a métrica principal deste trabalho, e a hipótese será formulada sobre ela", b: true },
], { etapa: E1, fonte: "Rusanu (2014)",
  notas: "Volto à pergunta do exemplo: como saber qual das duas lê dados demais? Contando páginas lidas. Defino aqui a unidade de medida do trabalho inteiro, a leitura lógica. Varredura completa = muitas leituras. Para entender por que A e B se comportam diferente, preciso mostrar como o SQL Server decide o caminho." });

// ───────────────────────── 2 Como o SQL Server executa
slide("O otimizador transforma a consulta em um plano", [
  "O SQL Server não executa a consulta exatamente como ela foi escrita",
  "Um componente interno, o otimizador de consultas, escolhe a forma mais eficiente de acessar os dados",
  { t: "Plano de execução: sequência de operações físicas que descreve como os dados serão acessados", b: true },
  { t: "varreduras (ler tudo), buscas (ir direto ao ponto pelo índice) e junções (combinar registros de tabelas diferentes)", sub: true },
  "A escolha do plano depende das estatísticas que o sistema mantém sobre a distribuição dos valores de cada coluna",
  { t: "elas estimam quantos registros atendem a um filtro, a cardinalidade", sub: true },
  { t: "Estatísticas desatualizadas ou distribuições irregulares → estimativas imprecisas → plano inadequado", b: true },
], { etapa: E2, fonte: "Fritchey (2018b); Leis et al. (2015); Han et al. (2022)",
  notas: "Para entender por que a escrita importa, mostro quem decide o caminho: o otimizador. Ele traduz a consulta num plano a partir das estatísticas. Se a estimativa erra, o plano erra. É no plano que o trabalho vai procurar as evidências dos antipadrões (camada de diagnóstico)." });

slide("O índice: atalho para localizar registros, com custo", [
  { t: "Índice: estrutura auxiliar que organiza os valores de uma ou mais colunas para localizar registros sem percorrer a tabela inteira", b: true },
  "A eficácia depende da seletividade da coluna, a proporção entre valores distintos e registros",
  { t: "identificadores únicos têm alta seletividade e se beneficiam do índice", sub: true },
  { t: "campos com poucos valores possíveis tendem a oferecer ganho reduzido", sub: true },
  "Em índices compostos (mais de uma coluna), a ordem das colunas determina o aproveitamento",
  { t: "se a consulta não filtra pela primeira coluna, o sistema recorre com frequência a uma varredura completa", sub: true },
  { t: "O índice tem custo de manutenção: cada inserção, atualização ou exclusão precisa atualizá-lo", b: true },
  { t: "o índice escolhido influencia tanto o tempo de acesso quanto o de inserção", sub: true },
], { etapa: E2, fonte: "Fritchey (2018a); Saidu et al. (2024)",
  notas: "O índice é a ferramenta principal da otimização, mas não é de graça. Seletividade e ordem das colunas decidem se ele ajuda. Guardar o ponto do custo de escrita: ele volta na lacuna (as ferramentas não mostram esse custo) e é medido no experimento." });

tabela("A forma de escrever também decide o plano: antipadrões",
  ["Antipadrão", "Exemplo", "Efeito no plano de execução"],
  [
    ["AP1 · Função aplicada à coluna filtrada", "WHERE YEAR(CreationDate) = 2010 (a consulta A)", "O valor é recalculado para cada registro; o índice da coluna não localiza os registros → varredura completa"],
    ["AP2 · Subconsulta correlacionada no lugar de junção", "Contagem de postagens por usuário calculada em subconsulta para cada linha", "A subconsulta é reexecutada para cada registro da consulta externa; o tempo pode crescer de forma quadrática"],
    ["AP3 · Seleção desnecessária de colunas", "SELECT *", "O índice não contém as colunas pedidas: busca adicional na tabela base para cada registro (key lookup) ou varredura"],
    ["AP4 · Varredura por falta de índice", "Filtro de igualdade em coluna sem índice", "O sistema lê todas as páginas da tabela para encontrar poucos registros"],
  ],
  { etapa: E2, larguras: [3.2, 3.7, 5.2], fs: 16,
    intro: "Antipadrão: escrita que retorna o resultado correto, mas leva a operações ineficientes. Este trabalho tratou de quatro:",
    fonte: "Karwin (2010); Neumann (2025); Fritchey (2018a). Tabela do catálogo, seção 2.3 do artigo",
    notas: "Fecho a parte conceitual: o desempenho depende do índice e da escrita. Revelo o exemplo do início: a consulta A é o AP1, a função sobre a coluna impede o índice de localizar os registros. Os quatro antipadrões são o recorte do trabalho e viram o catálogo de 19 consultas na seção de métodos." });

// ───────────────────────── 3 Correlatos
slide("Correlatos internacionais: infraestrutura e otimizador", [
  "Foram analisadas pesquisas internacionais e nacionais sobre otimização de consultas e ajuste de índices; elas se concentram na automação",
  { t: "Leis e Kuschewski (2021)", b: true },
  { t: "modelo que considera a carga de trabalho e o hardware para determinar a configuração ideal de instâncias em nuvem, em sistemas de processamento analítico", sub: true },
  { t: "mostram que desempenho e custo podem variar em ordens de grandeza conforme a configuração escolhida", sub: true },
  { t: "limitação: a decisão ocorre na infraestrutura; não aborda a indexação nem a escrita da consulta em ambientes transacionais", sub: true },
  { t: "Gretscher e Dittrich (2025)", b: true },
  { t: "comparam as otimizações dividida (split), holística e híbrida em um sistema de pesquisa, pelo tempo de otimização e pela qualidade do plano, e propõem uma estratégia híbrida", sub: true },
  { t: "limitação: foco na construção do plano pelo otimizador, a perspectiva de quem desenvolve o SGBD; não propõe método para quem escreve as consultas", sub: true },
], { etapa: E3,
  notas: "Para cada trabalho, o que faz e a limitação sob a ótica deste trabalho. Estes dois atuam em outra camada: infraestrutura e otimizador." });

slide("Correlatos internacionais: ajuste automático de índices", [
  { t: "Wu et al. (2024)", b: true },
  { t: "levantamento sobre o ajuste automático de índices: organiza as técnicas em pré-processamento, estimativa do benefício dos índices e seleção de índices", sub: true },
  { t: "discute a aplicação em produtos comerciais e de código aberto", sub: true },
  { t: "limitação: abrangente quanto às técnicas, mas não propõe um modelo estruturado que o desenvolvedor aplique de forma manual e iterativa ao escrever e revisar consultas", sub: true },
  { t: "Brucato et al. (2024)", b: true },
  { t: "propõem a redução da carga de trabalho (workload reduction) para acelerar o ajuste de índices: menos tempo em cada chamada ao otimizador com índices hipotéticos, sem afetar de modo relevante a qualidade do ajuste", sub: true },
  { t: "limitação: foco na automação sobre uma carga de trabalho já existente, etapa posterior à escrita das consultas", sub: true },
  { t: "O fio comum: todos atuam depois que a consulta existe, ou em outra camada do sistema", b: true },
], { etapa: E3,
  notas: "Estes dois estão mais perto do tema (índices), mas automatizam sobre consultas já escritas. Pendência do artigo: confirmar com a orientadora se Brucato et al. (autores da Microsoft) é compatível com a regra de não citar a Microsoft." });

slide("No Brasil: sintonia e reescrita automáticas", [
  { t: "Marins et al. (2021): Outer-Tuning, framework extensível baseado em ontologia de domínio para sintonia semiautomática de bancos relacionais", b: false },
  { t: "Perciliano et al. (2021): inferência de ações de sintonia com a ontologia OnDBTuning, avaliada na recomendação de índices", b: false },
  { t: "Oliveira et al. (2022): método automático para gerar e selecionar combinações de ações de sintonia, mais eficientes que as soluções locais independentes", b: false },
  { t: "Araújo et al. (2014): ARe-SQL, reescrita automática e não intrusiva de consultas SQL baseada em 11 heurísticas, com ganhos de até 92,5% em alguns casos", b: true },
  { t: "o mais próximo da etapa de prescrição deste trabalho", sub: true },
  { t: "mas também automático, posterior à escrita e sem relação explícita com a estratégia de indexação", sub: true },
  { t: "A literatura nacional segue a mesma direção: automatizar a sintonia do sistema, não orientar quem escreve", b: true },
], { etapa: E3,
  notas: "A literatura nacional reforça o padrão: automação ou semiautomação. O ARe-SQL é o mais próximo porque reescreve consultas, mas não liga a reescrita ao índice. O quadro completo está na Tabela 1 do artigo (seção 3.6)." });

tabela("Trabalhos correlatos e a lacuna de cada um",
  ["Trabalho", "Foco", "Lacuna em relação a este trabalho"],
  [
    ["Leis e Kuschewski (2021)", "Configuração de instâncias em nuvem para processamento analítico", "Atua na infraestrutura; não trata de indexação nem da escrita da consulta"],
    ["Gretscher e Dittrich (2025)", "Estratégias de otimização de consultas no otimizador", "Perspectiva de quem desenvolve o sistema de banco de dados"],
    ["Wu et al. (2024)", "Levantamento do ajuste automático de índices", "Não oferece método manual e iterativo para o desenvolvedor"],
    ["Brucato et al. (2024)", "Redução da carga de trabalho para acelerar o ajuste de índices", "Automação sobre carga existente, posterior à escrita"],
    ["Marins et al. (2021)", "Framework com ontologia para sintonia semiautomática", "Sintonia do sistema; não orienta a escrita da consulta"],
    ["Perciliano et al. (2021)", "Inferência de ações de sintonia com ontologia", "Recomendação de índices por inferência; sem foco em antipadrões de escrita"],
    ["Oliveira et al. (2022)", "Combinação e seleção automática de ações de sintonia", "Automação; sem validação por métricas ligada à escrita da consulta"],
    ["Araújo et al. (2014)", "Reescrita automática de consultas SQL", "Reescrita sem relação explícita com a estratégia de indexação"],
  ],
  { etapa: E3, larguras: [3.0, 4.3, 4.8], fs: 14, fonte: "Tabela 1 do artigo (seção 3.6)",
    notas: "Slide-resumo dos correlatos, para deixar visível a lacuna de cada um lado a lado. Posso passar rápido por ele se o tempo apertar." });

slide("E o custo do índice nas operações de escrita?", [
  "Entre os métodos de ajuste automático de índices:",
  { t: "parte considera apenas a recuperação de dados, sem o impacto das modificações", sub: true },
  { t: "outra parte inclui o custo de manutenção dos índices", sub: true },
  "O SQL Server tem um recurso nativo que sugere índices ausentes no plano de execução",
  { t: "nos planos coletados neste trabalho, a sugestão traz as colunas e o impacto estimado na consulta", sub: true },
  { t: "mas não traz o custo que o índice impõe às operações de escrita (INSERT, UPDATE, DELETE)", sub: true },
  { t: "Quem aceita a sugestão vê o ganho na leitura, mas não o preço que paga em cada escrita", b: true },
], { etapa: E3, fonte: "Wu et al. (2024)",
  notas: "Retomo o custo de manutenção do slide do índice. Esse ponto justifica duas escolhas do método: medir o custo de escrita de cada índice e comparar o índice do framework com o sugerido pela ferramenta nativa." });

// ───────────────────────── 4 Lacuna, problema, hipótese, objetivos
slide("A lacuna", [
  "Entre os trabalhos analisados, as soluções:",
  { t: "atuam sobre a consulta já escrita", sub: true },
  { t: "visam à automação (do ajuste de índices, da sintonia, da reescrita)", sub: true },
  { t: "Não foi encontrado método que, ao mesmo tempo:", b: true },
  { t: "1. oriente o desenvolvedor durante a escrita da consulta", sub: true },
  { t: "2. relacione antipadrões de escrita a estratégias de indexação", sub: true },
  { t: "3. verifique o efeito por métricas objetivas, incluindo o custo de escrita", sub: true },
  "Voltando ao exemplo: quem escreve a consulta A não tem um procedimento que mostre o problema, proponha a correção e prove que ela funcionou",
], { etapa: E4,
  notas: "O slide que amarra tudo: contexto, conceitos e correlatos convergem aqui. Três condições que nenhum trabalho analisado reúne. A última linha retoma o exemplo do início. O item 'incluindo o custo de escrita' vem da justificativa do artigo." });

slide("Problema de pesquisa e hipótese", [
  { t: "Problema de pesquisa", b: true },
  { t: "Como sistematizar boas práticas de indexação e de escrita de consultas em SQL Server de modo que seu efeito seja verificável?", sub: true },
  { t: "Hipótese", b: true },
  { t: "A aplicação do framework proposto reduz em pelo menos 20% as leituras lógicas de consultas com antipadrões de escrita.", sub: true },
  { t: "Por que leituras lógicas", b: true },
  { t: "é a métrica que conta o trabalho feito pela consulta (páginas lidas), apresentada no início", sub: true },
  { t: "o limiar de 20% define o que conta como melhoria significativa e é parametrizável", sub: true },
], { etapa: E4,
  notas: "O problema pede um método verificável; a hipótese torna isso mensurável. Ela é formulada sobre leituras lógicas, a métrica definida antes. Pendência do artigo: confirmar com a orientadora o limiar de 20%." });

{
  const s = base("Objetivo geral: um framework de quatro camadas", E4);
  s.addText("Propor um framework metodológico para a otimização de consultas em SQL Server, organizado em quatro camadas sequenciais e fundamentado na literatura, tendo como critério de eficácia a hipótese formulada.",
    { x: 0.6, y: 1.6, w: 12.1, h: 1.0, fontFace: F, fontSize: 21, color: INK, valign: "top" });
  const cam = [
    ["1. Diagnóstico", "Identifica antipadrões de escrita a partir de evidências no plano de execução"],
    ["2. Análise", "Examina os índices existentes, a seletividade das colunas e o custo de escrita de um novo índice"],
    ["3. Prescrição", "Reescrita da consulta, criação ou ajuste de índice, ou ambos, com justificativa técnica"],
    ["4. Validação", "Compara as três métricas antes e depois, mede o custo de escrita e compara com o índice nativo"],
  ];
  cam.forEach(([t, d], i) => {
    const x = 0.6 + i * 3.08;
    s.addText(t, { x, y: 2.8, w: 2.9, h: 0.6, fontFace: F, fontSize: 20, bold: true, color: "FFFFFF", fill: { color: ACC }, align: "center", valign: "middle" });
    s.addText(d, { x, y: 3.4, w: 2.9, h: 1.9, fontFace: F, fontSize: 17, color: INK, fill: { color: "EEF2F6" }, valign: "top", margin: 8 });
  });
  s.addText("Processo iterativo: sem melhoria significativa (redução mediana de pelo menos 20% nas leituras lógicas) ou com efeito colateral negativo, volta-se ao diagnóstico.",
    { x: 0.6, y: 5.55, w: 12.1, h: 0.9, fontFace: F, fontSize: 19, color: GRAY, italic: true, valign: "top" });
  rodape(s, "Camadas detalhadas na seção 2.2 do artigo",
    "Apresento só os nomes e o papel de cada camada; o detalhamento é na seção de métodos. Destaque para o ciclo: a validação pode mandar de volta ao diagnóstico.");
}

slide("Objetivos específicos", [
  { t: "1. Revisar trabalhos correlatos qualificados sobre otimização de consultas e ajuste de índices, consolidando as limitações de cada um em quadro comparativo", b: false },
  { t: "2. Catalogar quatro classes de antipadrões de escrita, cada uma com ao menos quatro consultas de teste nas versões original e otimizada", b: false },
  { t: "3. Definir o modelo do framework, com critérios verificáveis em cada camada e um limiar de melhoria significativa", b: false },
  { t: "4. Executar o experimento antes e depois sobre o conjunto de dados público Stack Overflow 2010, com 20 repetições por consulta no cenário quente e 8 no frio", b: false },
  { t: "5. Mensurar a variação percentual das leituras lógicas, do tempo de processamento e do tempo de execução entre as versões original e otimizada, por antipadrão", b: false },
], { etapa: E4,
  notas: "Cinco objetivos, um verbo cada: revisar, catalogar, definir, executar, mensurar. O 1 é o que acabei de mostrar; o 2 e o 3 estão na seção de métodos; o 4 e o 5, nos resultados." });

slide("Justificativa: por que este trabalho e por que SQL Server", [
  { t: "Contribuição: um método sistematizado, de aplicação manual e iterativa, que", b: true },
  { t: "explicita a relação entre a escrita da consulta, a indexação e o desempenho", sub: true },
  { t: "submete cada recomendação à verificação por métricas objetivas e à medição do custo de escrita", sub: true },
  { t: "Ineditismo, entre os trabalhos analisados", b: true },
  { t: "reunir em um único procedimento verificável a identificação de antipadrões, a análise dos índices existentes, a prescrição e a validação", sub: true },
  { t: "Por que SQL Server", b: true },
  { t: "oferece recursos nativos de diagnóstico de desempenho, como o Query Store, repositório que guarda o histórico dos planos de execução e permite identificar regressões ao longo do tempo", sub: true },
  { t: "adota o T-SQL, dialeto da linguagem SQL próprio desse sistema", sub: true },
], { etapa: E4, fonte: "Fritchey (2018a)",
  notas: "Fecho a introdução com a contribuição e a escolha do SGBD. O ineditismo é a resposta direta à lacuna: as três condições num só procedimento." });

slide("Como o trabalho está organizado", [
  { t: "2 Materiais e Métodos", b: true },
  { t: "o framework, o catálogo de antipadrões, os dados e o ambiente, o delineamento, os procedimentos e a análise dos dados", sub: true },
  { t: "3 Resultados e Discussão", b: true },
  { t: "efeito por antipadrão, teste da hipótese, custo de escrita, comparação com o índice nativo e com os correlatos, limitações", sub: true },
  { t: "4 Conclusão", b: true },
  { t: "contribuições, limitações e trabalhos futuros", sub: true },
], { etapa: E4,
  notas: "Transição para a seção 2: agora mostro como o framework foi construído e testado." });

pres.writeFile({ fileName: path.join(__dirname, "introducao.pptx") }).then((f) => console.log("ok:", f));
