// Gera apresentacao.pptx (defesa do TCC, 25 a 30 min).
// Rodar: NODE_PATH=$PWD/node_modules node gerar_apresentacao.js && .venv/bin/python pos_processar.py apresentacao.pptx
// Números: seção de resultados do artigo (rodada R2), artigo/dados/r2 e tab_escrita_indices (rodada de escrita corrigida).
//
// Animações: objetos com objectName "@N:..." entram com fade no clique N (pos_processar.py escreve o <p:timing>).
// Objetos "!!nome" são pareados pela transição Morph entre slides (construção do framework).
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const fa = require("react-icons/fa");
const { applyTheme } = require(path.join(
  process.env.HOME,
  ".claude/skills/synced/efbcad47-b0ab-460d-bd05-1a5f6b65d37e_8daeb6ae-e0aa-46bc-bbf5-3476116389df/pptx/scripts/apply_theme.js"
));

const OUT = path.join(__dirname, "apresentacao.pptx");
const DIAG = (f) => path.join(__dirname, "diagramas", f);

// Paleta: Okabe-Ito, a mesma das figuras do artigo (tcclab/relatorio.py), com o mesmo significado em todo o deck:
// verde = framework/prescrição · vermelhão = antipadrão, risco e custo do índice nativo · laranja = limiar de 20% e atenção
// azul-céu = índice isolado · azul-marinho = base (banco de dados). Tons escuros para texto, cheios para preenchimentos.
const HEX = {
  ink: "17202B", white: "FFFFFF", deep: "0B2540", mist: "EEF2F6",
  teal: "007A5E", green: "009E73", amber: "E69F00", amberD: "B86A00", brick: "D55E00", brickD: "B34700",
  slate: "4F5D6B", sea: "56B4E9", blue: "0072B2", night: "1F3B57", grid: "C5CED8", sand: "FFF3D6", rose: "FBE3D6", mint: "A9DCCB",
};
const THEME = {
  name: "TCC Indexacao", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: {
    dk1: HEX.ink, lt1: HEX.white, dk2: HEX.deep, lt2: HEX.mist,
    accent1: HEX.teal, accent2: HEX.amberD, accent3: HEX.brickD,
    accent4: HEX.slate, accent5: HEX.sea, accent6: HEX.night,
    hlink: HEX.teal, folHlink: HEX.slate,
  },
};

async function icon(name, hex, size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: "#" + hex, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13,333 x 7,5 pol
  pres.author = "Douglas Gonçalves E Barra";
  pres.title = "Boas práticas de indexação e otimização de consultas em SQL Server";
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  const C = pres.SchemeColor;
  const W = 13.333, M = 0.6, CW = W - 2 * M;

  // ---------- grupos de animação ----------
  let G = 0, NID = 0;
  const g = (n) => { G = n; };
  const nm = (o) => (o && o.objectName) || (G > 0 ? `@${G}:${++NID}` : undefined);
  let s;
  // Seções de conteúdo: cada uma tem o seu layout (marcador de páginas no topo). "CONTEUDO"/"ESCURO" viram CONT_n/ESC_n.
  const SECOES = ["Problema e objetivo", "Conceitos", "Método", "Resultados", "Encerramento"];
  const slide = (masterName, sectionTitle) => {
    G = 0;
    const n = SECOES.indexOf(sectionTitle);
    if (masterName === "APX") { s = pres.addSlide({ masterName: "APX", sectionTitle }); return s; }
    const real = masterName === "CONTEUDO" ? `CONT_${n}` : masterName === "ESCURO" ? `ESC_${n}` : masterName;
    s = pres.addSlide({ masterName: real, sectionTitle }); return s;
  };

  // ---------- identidade: "páginas de 8 KB" ----------
  // O motivo visual é a página de dados: quadrados que o SQL Server lê. Aparece no marcador de seção
  // (uma página por seção, a atual preenchida), nos selos dos ícones e na arte da capa (uma busca no índice
  // que lê só um trecho contíguo de páginas).
  async function arteCapa() {
    const PX = 200, Wp = Math.round(W * PX), Hp = Math.round(7.5 * PX);
    const cols = 8, rows = 12, cell = 0.42 * PX, step = 0.52 * PX;
    const x0 = (12.73 - (cols - 1) * 0.52 - 0.42) * PX, y0 = 0.68 * PX;
    const lidas = new Set([50, 51, 52, 53, 54]); const alvo = 50; // linha 6: a busca cai numa página e lê o trecho contíguo
    let r = "";
    for (let i = 0; i < rows * cols; i++) {
      const x = x0 + (i % cols) * step, y = y0 + Math.floor(i / cols) * step;
      const f = i === alvo ? "#" + HEX.amber : lidas.has(i) ? "#" + HEX.teal : "none";
      const st = lidas.has(i) || i === alvo ? "none" : "#24476B";
      r += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="${0.05 * PX}" fill="${f}" stroke="${st}" stroke-width="3"/>`;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wp}" height="${Hp}"><rect width="100%" height="100%" fill="#${HEX.deep}"/>${r}</svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return "image/png;base64," + buf.toString("base64");
  }
  const CAPA_BG = await arteCapa();

  // marcador de seção: cinco páginas, as já vistas em tom claro, a atual preenchida, as próximas só contornadas
  const PG = 0.15, PGAP = 0.06, MY = 0.36;
  function marcador(n, dark) {
    const objs = [];
    for (let k = 0; k < SECOES.length; k++) {
      const past = k < n, cur = k === n;
      const fill = cur ? (dark ? HEX.amber : HEX.teal) : past ? (dark ? "2E5478" : HEX.mint) : (dark ? HEX.deep : HEX.white);
      const line = cur || past ? fill : (dark ? "2E5478" : HEX.grid);
      objs.push({ rect: { x: M + k * (PG + PGAP), y: MY, w: PG, h: PG, fill: { color: fill }, line: { color: line, width: 1 } } });
    }
    objs.push({ text: { text: (SECOES[n] || "Apêndice").toUpperCase(), options: { x: M + SECOES.length * (PG + PGAP) + 0.12, y: MY - 0.06, w: 6, h: 0.27,
      fontSize: 13, bold: true, charSpacing: 2, color: dark ? C.accent5 : C.accent1, margin: 0, valign: "middle" } } });
    return objs;
  }

  // ---------- layouts ----------
  const footer = (dark) => [{ text: { text: "Indexação e otimização de consultas em SQL Server · TCC · Unesc 2026",
    options: { x: M, y: 7.0, w: 9, h: 0.3, fontSize: 10, color: dark ? C.accent5 : C.accent4, margin: 0 } } }];
  const slideNum = (dark) => ({ x: 12.2, y: 7.0, w: 0.55, h: 0.3, fontSize: 10, color: dark ? C.accent5 : C.accent4, align: "right" });
  const CAPA_TW = 7.3;
  pres.defineSlideMaster({ title: "CAPA", background: { data: CAPA_BG }, objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.0, w: CAPA_TW, h: 2.75, fontSize: 40, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "sub", type: "body", x: 0.8, y: 3.95, w: CAPA_TW, h: 0.9, fontSize: 22, color: C.accent5, valign: "top", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "autor", type: "body", x: 0.8, y: 5.3, w: CAPA_TW, h: 1.3, fontSize: 16, color: C.background1, valign: "top", margin: 0 }, text: "" } },
  ] });
  const titulo = (dark) => ({ placeholder: { options: { name: "title", type: "title", x: M, y: 0.55, w: CW, h: 0.85, fontSize: 34, bold: true,
    color: dark ? C.background1 : C.text2, valign: "middle", align: "left", margin: 0 }, text: "" } });
  SECOES.forEach((_, n) => {
    pres.defineSlideMaster({ title: `CONT_${n}`, background: { color: HEX.white }, objects: [...marcador(n, false), titulo(false), ...footer(false)], slideNumber: slideNum(false) });
    if (n === SECOES.length - 1) pres.defineSlideMaster({ title: `ESC_${n}`, background: { color: HEX.deep }, objects: [...marcador(n, true), titulo(true), ...footer(true)], slideNumber: slideNum(true) });
  });

  pres.defineSlideMaster({ title: "APX", background: { color: HEX.white }, objects: [...marcador(SECOES.length, false), titulo(false), ...footer(false)], slideNumber: slideNum(false) });

  const IC = {};
  for (const [k, n] of [["clock", "FaClock"], ["search", "FaSearch"], ["robot", "FaRobot"], ["pen", "FaPen"], ["db", "FaDatabase"],
    ["server", "FaServer"], ["layers", "FaLayerGroup"], ["cogs", "FaCogs"], ["chip", "FaMicrochip"], ["users", "FaUsers"],
    ["memory", "FaMemory"], ["user", "FaUserEdit"], ["redo", "FaRedo"], ["list", "FaListOl"], ["chart", "FaChartBar"],
    ["check", "FaCheck"], ["warn", "FaExclamationTriangle"], ["flask", "FaFlask"], ["stream", "FaStream"], ["eye", "FaEye"],
    ["cloud", "FaCloud"], ["sliders", "FaSlidersH"], ["edit", "FaEdit"], ["book", "FaBookOpen"], ["bulb", "FaLightbulb"]])
    IC[k] = await icon(n, HEX.white);

  // ---------- auxiliares (todos respeitam o grupo de animação atual) ----------
  function badge(x, y, d, ic, fill) {
    const k = G > 0 ? `@${G}:${++NID}` : undefined;
    // selo em forma de página (quadrado de cantos suaves), o mesmo motivo do marcador de seção
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: d, h: d, rectRadius: d * 0.16, fill: { color: fill }, line: { type: "none" }, objectName: k });
    const p = d * 0.25;
    s.addImage({ data: IC[ic], x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: "", objectName: k ? k + "i" : undefined });
  }
  function card(x, y, w, h, fill = C.background2, o = {}) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill }, line: { type: "none" }, objectName: nm(o) });
  }
  const T = (text, o) => s.addText(text, Object.assign({ isTextBox: true, margin: 0, valign: "top", fontSize: 16, color: C.text1 }, o, { objectName: nm(o) }));
  // caixa com texto dentro (um só objeto, anima junto)
  function box(text, x, y, w, h, o = {}) {
    const { fill = HEX.mist, color = C.text1, line, radius = 0.08, fontSize = 14, ...rest } = o;
    s.addText(text, Object.assign({ shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: radius, x, y, w, h, fill: { color: fill },
      line: line || { type: "none" }, color, fontSize, align: "center", valign: "middle", margin: 4 }, rest, { objectName: nm(o) }));
  }
  // linha entre dois pontos, com seta opcional no fim
  function arrow(x1, y1, x2, y2, o = {}) {
    const { color = HEX.slate, width = 2, dash, head = true } = o;
    s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
      flipH: x2 < x1, flipV: y2 < y1, line: { color, width, dashType: dash, endArrowType: head ? "triangle" : undefined }, objectName: nm(o) });
  }

  const chartBase = {
    catAxisLabelColor: HEX.ink, valAxisLabelColor: HEX.slate, catAxisLabelFontSize: 18, valAxisLabelFontSize: 14,
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt",
    dataLabelFontSize: 18, dataLabelColor: HEX.ink, catAxisLineShow: false, valAxisLineShow: false,
    catGridLine: { style: "none" }, showValue: true, dataLabelFormatCode: '0.0"%"',
    valAxisMinVal: 0, valAxisMaxVal: 112, valAxisHidden: true, valGridLine: { style: "none" },
  };

  // =====================================================================
  // ABERTURA
  // =====================================================================
  pres.addSection({ title: "Abertura" });
  slide("CAPA", "Abertura");
  s.addText("Boas práticas de indexação e otimização de consultas em SQL Server", { placeholder: "title" });
  s.addText("Uma abordagem metodológica baseada em métricas de performance", { placeholder: "sub" });
  s.addText([
    { text: "Douglas Gonçalves E Barra", options: { bold: true, breakLine: true } },
    { text: "Orientadora: Ma. Ana Cláudia Garcia Barbosa", options: { breakLine: true } },
    { text: "Ciência da Computação · Unesc · 2026" }], { placeholder: "autor" });
  s.addNotes("(~30 s) Meu nome é Douglas Barra, e este é o meu trabalho de conclusão, orientado pela professora Ana Cláudia Garcia Barbosa. O tema é simples de enunciar: como escrever consultas SQL que leiam menos dados. A pergunta que me interessou foi outra: como saber, com medida e não com opinião, se uma boa prática de fato funcionou. Por isso o subtítulo fala em métricas de performance.");

  pres.addSection({ title: "Problema e objetivo" });
  // ---------- Problema ----------
  slide("CONTEUDO", "Problema e objetivo");
  s.addText("Quem escreve a consulta fica sem orientação", { placeholder: "title" });
  [["pen", HEX.teal, "Escrever consultas é tarefa de alto esforço", "Problemas ligados a SQL recebem com mais frequência as classificações mais altas de esforço (COSTA et al., 2023)."],
   ["check", HEX.slate, "O desempenho cede lugar à correção", "A consulta é aceita quando devolve o resultado certo, mesmo que leia a tabela inteira."],
   ["robot", HEX.brick, "As ferramentas automáticas chegam depois", "O ajuste automático de índices atua sobre a consulta já escrita e não ensina quem a escreve."],
  ].forEach(([ic, col, h, b], i) => {
    g(i + 1); const y = 1.75 + i * 1.6;
    badge(M, y, 0.85, ic, col);
    T(h, { x: M + 1.15, y: y - 0.02, w: 6.0, h: 0.45, fontSize: 22, bold: true });
    T(b, { x: M + 1.15, y: y + 0.45, w: 6.0, h: 0.8, fontSize: 18, color: C.accent4 });
  });
  g(4);
  const fx = 8.4, fw = 4.3;
  [["Escrita da consulta", "lacuna"], ["Execução em produção", ""], ["Ajuste automático", "atuação das ferramentas"]].forEach(([t, tag], i) => {
    const y = 1.8 + i * 1.55;
    box(t, fx, y, fw, 1.0, { fill: i === 0 ? HEX.sand : HEX.mist, fontSize: 20, bold: true, color: i === 0 ? C.text1 : C.accent4, align: "left", margin: 14 });
    if (tag) T(tag, { x: fx + fw - 2.1, y: y + 0.08, w: 1.85, h: 0.3, fontSize: 15, align: "right", color: i === 0 ? C.accent2 : C.accent4, italic: true });
    if (i < 2) arrow(fx + fw / 2, y + 1.05, fx + fw / 2, y + 1.5);
  });
  s.addNotes("(~1 min 30 s) O ponto de partida é um dado da engenharia de software. Costa et al. (2023) analisaram relatos de problema de 20 projetos de código aberto da Apache e viram que os relatos ligados a SQL recebem, com mais frequência, as classificações mais altas de esforço. Os próprios autores avisam que a diferença no tempo de resolução é pequena, então eu uso o dado como indício, não como prova.\n\nO segundo ponto: a consulta é aceita quando devolve o resultado certo. Ninguém reprova uma consulta porque ela leu a tabela inteira para devolver sete linhas. O custo só aparece em produção, quando o volume cresce.\n\nO terceiro: as ferramentas automáticas de ajuste de índice chegam nesse momento, depois. Elas recebem a consulta pronta e propõem um índice. Não dizem a quem escreveu por que aquela forma de escrever saiu cara. A lacuna, portanto, está no momento da escrita. É ali que este trabalho atua.\n\nSe perguntarem: \"Sete linhas\" é o caso da consulta V1.");

  // ---------- Trabalhos correlatos ----------
  slide("CONTEUDO", "Problema e objetivo");
  s.addText("Os trabalhos correlatos atuam depois da escrita", { placeholder: "title" });
  const rw = (CW - 3 * 0.3) / 4;
  [["cloud", "Infraestrutura", "Leis e Kuschewski (2021)", "Instâncias em nuvem; não trata de índices nem da escrita"],
   ["cogs", "Otimizador", "Gretscher e Dittrich (2025)", "Construção do plano, visão de quem desenvolve o SGBD"],
   ["sliders", "Ajuste automático e sintonia", "Wu et al. (2024) · Brucato et al. (2024) · Marins et al. (2021) · Perciliano et al. (2021) · Oliveira et al. (2022)", "Automação sobre carga já existente"],
   ["edit", "Reescrita automática", "Araújo et al. (2014), ARe-SQL", "Reescrita sem relação com a indexação"],
  ].forEach(([ic, h, who, gap], i) => {
    g(i + 1); const x = M + i * (rw + 0.3), y = 1.55;
    card(x, y, rw, 4.2);
    badge(x + 0.3, y + 0.3, 0.7, ic, HEX.slate);
    T(h, { x: x + 0.3, y: y + 1.15, w: rw - 0.6, h: 0.75, fontSize: 20, bold: true });
    T(who, { x: x + 0.3, y: y + 1.9, w: rw - 0.6, h: 1.3, fontSize: 14, color: C.accent4 });
    T(gap, { x: x + 0.3, y: y + 3.25, w: rw - 0.6, h: 0.85, fontSize: 17 });
  });
  g(5);
  box([{ text: "Lacuna: ", options: { bold: true, color: C.accent2 } }, { text: "entre os oito trabalhos analisados, nenhum propõe um método manual e iterativo que oriente quem escreve a consulta." }],
    M, 5.95, CW, 0.85, { fill: HEX.sand, fontSize: 18, align: "left", margin: 14, radius: 0.12 });
  s.addNotes("(~1 min 30 s) Revisei oito trabalhos, quatro internacionais e quatro nacionais, e agrupei pelo ponto em que cada um atua.\n\nLeis e Kuschewski (2021) atuam na infraestrutura: qual instância de nuvem contratar. Gretscher e Dittrich (2025) atuam dentro do otimizador, na visão de quem constrói o banco de dados. O grupo maior automatiza o ajuste de índices e a sintonia: o levantamento de Wu et al. (2024), a redução de carga de Brucato et al. (2024) e os três trabalhos brasileiros com ontologias, Marins et al. (2021), Perciliano et al. (2021) e Oliveira et al. (2022). O mais próximo do meu é Araújo et al. (2014), o ARe-SQL, que reescreve consultas automaticamente com 11 heurísticas, mas não liga a reescrita à estratégia de indexação.\n\nO que todos têm em comum: a consulta já está escrita quando a solução entra. Entre esses oito, não encontrei um método manual e iterativo, para o desenvolvedor, que relacione antipadrão, índice e medida. Digo \"entre esses oito\" de propósito: é uma lacuna em relação aos trabalhos analisados, não uma afirmação sobre toda a literatura.\n\nSe perguntarem: Como os resultados conversam com cada trabalho (por exemplo, Araújo et al. relataram até 92,5% com reescrita; aqui a reescrita isolada deu 66,5% no melhor caso e 0% em duas classes, com a ressalva de que a métrica deles pode ser outra).\n\nTransição: se ninguém orienta quem escreve, a proposta deste trabalho é justamente esse método, com um critério fixado antes de medir.");

  // ---------- Objetivo e hipótese ----------
  slide("CONTEUDO", "Problema e objetivo");
  s.addText("Objetivo e hipótese", { placeholder: "title" });
  T("Objetivo", { x: M, y: 1.7, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
  T("Propor um framework metodológico de quatro camadas que organize práticas de indexação e de reescrita de consultas no SQL Server.", { x: M, y: 2.15, w: 6.6, h: 1.4, fontSize: 22 });
  g(1);
  T("Hipótese", { x: M, y: 3.85, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
  T("As recomendações do framework reduzem a mediana das leituras lógicas de consultas com antipadrões de escrita.", { x: M, y: 4.3, w: 6.6, h: 1.2, fontSize: 22 });
  T("Critério e regras registrados antes da coleta (25/10/2026).", { x: M, y: 5.7, w: 6.6, h: 0.4, fontSize: 16, italic: true, color: C.accent4 });
  g(2);
  card(8.0, 1.7, 4.73, 4.4, HEX.deep);
  T("≥ 20%", { x: 8.0, y: 2.2, w: 4.73, h: 1.5, fontSize: 72, bold: true, color: HEX.amber, align: "center", fontFace: "Cambria", valign: "middle" });
  T("de redução mediana nas leituras lógicas: o limiar de melhoria significativa", { x: 8.4, y: 3.9, w: 3.93, h: 1.5, fontSize: 20, color: C.background1, align: "center" });
  s.addNotes("(~1 min) O objetivo é propor um framework de quatro camadas que organize práticas de indexação e de reescrita no SQL Server. A palavra importante é \"organize\": as práticas já existem na literatura; o que proponho é a ordem de aplicação e o critério de verificação.\n\nA hipótese precisa ser falseável, então tem número: as recomendações reduzem em pelo menos 20% a mediana das leituras lógicas. Esse limiar e as regras de análise foram escritos em um documento datado de 25 de outubro, antes da coleta principal, justamente para eu não poder ajustar o critério depois de ver o resultado. Os 20% são um parâmetro do projeto, não uma constante da literatura; o que importa é que ele foi fixado antes.\n\nAntes do método, três conceitos rápidos, que sustentam o resto.\n\nSe perguntarem: \"Por que 20%?\": ver pergunta 2 da seção 4. Não existe justificativa na literatura para o valor, e o artigo ainda marca o limiar como pendente de confirmação com a orientadora. Não invente uma origem.\n\nAdianto o resultado: a mediana foi 99,9%, e o caso interessante é a classe em que a prescrição errou o alvo.");

  // =====================================================================
  // CONCEITOS
  // =====================================================================
  pres.addSection({ title: "Conceitos" });
  // ---------- Leitura lógica ----------
  slide("CONTEUDO", "Conceitos");
  s.addText("Leitura lógica: a unidade de medida do trabalho", { placeholder: "title" });
  g(1);
  card(4.3, 1.65, 4.6, 3.35, HEX.mist);
  T("Buffer pool (memória do SQL Server)", { x: 4.5, y: 1.78, w: 4.2, h: 0.4, fontSize: 16, bold: true, color: C.accent4 });
  {
    const k = `@1:${++NID}`; // grade de páginas: um grupo só
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const hot = (r * 6 + c) % 5 === 1 || (r === 2 && c > 2);
      s.addShape(pres.shapes.RECTANGLE, { x: 4.55 + c * 0.7, y: 2.3 + r * 0.57, w: 0.55, h: 0.42, fill: { color: hot ? HEX.teal : HEX.white },
        line: { color: HEX.slate, width: 0.75 }, objectName: k });
    }
  }
  T("cada quadrado = 1 página de 8 KB", { x: 4.5, y: 4.6, w: 4.2, h: 0.3, fontSize: 15, color: C.accent4, align: "center" });
  box("Consulta\nSELECT …", 10.0, 2.55, 2.7, 1.4, { fill: HEX.teal, color: C.background1, fontSize: 20, bold: true });
  arrow(8.95, 3.25, 9.95, 3.25, { color: HEX.teal, width: 2.5 });
  T("leitura\nlógica", { x: 8.85, y: 2.5, w: 1.25, h: 0.65, fontSize: 15, bold: true, color: C.accent1, align: "center" });
  g(2);
  s.addText("Disco\n(.mdf)", { shape: pres.shapes.CAN, x: 0.6, y: 2.2, w: 2.2, h: 2.2, fill: { color: HEX.slate }, line: { type: "none" },
    color: C.background1, fontSize: 20, bold: true, align: "center", valign: "middle", objectName: nm() });
  arrow(2.85, 3.3, 4.25, 3.3, { color: HEX.brick, width: 2.5 });
  T("leitura física\n(cache frio)", { x: 2.75, y: 2.6, w: 1.6, h: 0.6, fontSize: 15, bold: true, color: C.accent3, align: "center" });
  g(3);
  box([{ text: "Por que medir leituras lógicas? ", options: { bold: true, color: C.accent1 } },
       { text: "Elas contam as páginas que a consulta precisou tocar. Não dependem da CPU nem da emulação: medem o trabalho da consulta, não a velocidade da máquina." }],
    M, 5.35, CW, 1.3, { fill: HEX.sand, fontSize: 19, align: "left", margin: 14, radius: 0.12 });
  s.addNotes("(~1 min) O SQL Server guarda dados em páginas. Toda página que a consulta precisa passa pela memória do servidor, o buffer pool, e cada passagem conta como uma leitura lógica. Se a página não estava na memória, ela vem do disco, e isso é a leitura física.\n\nPor que essa é a métrica principal e não o tempo? Por três razões. Primeiro, ela mede o trabalho que o plano de execução exige, e não a velocidade da máquina. Segundo, ela é repetível: no meu experimento, o valor foi idêntico entre as repetições em 138 dos 150 grupos medidos, enquanto os tempos variaram. Terceiro, o meu ambiente é emulado, então o tempo absoluto não vale para comparação com outros trabalhos, e a contagem de páginas vale.\n\nUma ressalva honesta: leitura lógica não depende do hardware, mas depende do plano. Se o otimizador escolhe outro plano, o número muda.\n\nSe perguntarem: Exemplo de dependência do plano: a consulta S2 original leu 894.264 páginas com o estimador de cardinalidade atual e 31.451.276 com o legado, 35 vezes mais, na mesma máquina e com os mesmos dados.");

  // ---------- Varredura x busca ----------
  slide("CONTEUDO", "Conceitos");
  s.addText("Varredura × busca no índice", { placeholder: "title" });
  g(1);
  T("Varredura (scan)", { x: M, y: 1.6, w: 5.8, h: 0.45, fontSize: 24, bold: true, color: C.accent3 });
  {
    const k = `@1:${++NID}`;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++)
      s.addShape(pres.shapes.RECTANGLE, { x: M + c * 0.46, y: 2.2 + r * 0.38, w: 0.36, h: 0.28, fill: { color: HEX.brick }, line: { type: "none" }, objectName: k });
  }
  T("lê todas as páginas da tabela", { x: M, y: 4.6, w: 5.8, h: 0.35, fontSize: 18, color: C.accent4 });
  T("F1 original: 800.856 páginas", { x: M, y: 4.95, w: 5.8, h: 0.55, fontSize: 26, bold: true, fontFace: "Cambria", color: C.accent3 });
  g(2);
  const RX = 7.0;
  T("Busca no índice (seek)", { x: RX, y: 1.6, w: 5.7, h: 0.45, fontSize: 24, bold: true, color: C.accent1 });
  {
    const k = `@2:${++NID}`;
    const node = (cx, y, w, h, on) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: cx - w / 2, y, w, h, rectRadius: 0.06,
      fill: { color: on ? HEX.teal : HEX.mist }, line: { color: on ? HEX.teal : HEX.slate, width: 1 }, objectName: k });
    const edge = (x1, y1, x2, y2, on) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: y1, w: Math.abs(x2 - x1) || 0.001, h: y2 - y1,
      flipH: x2 < x1, line: { color: on ? HEX.teal : HEX.grid, width: on ? 3 : 1.5 }, objectName: k });
    const L2 = [8.1, 9.85, 11.6], L3 = [7.6, 8.6, 9.35, 10.35, 11.1, 12.1];
    L2.forEach((cx, i) => edge(9.85, 2.6, cx, 3.0, i === 1));
    L3.forEach((cx, i) => edge(L2[Math.floor(i / 2)], 3.4, cx, 3.8, i === 3));
    node(9.85, 2.2, 1.0, 0.4, true);
    L2.forEach((cx, i) => node(cx, 3.0, 1.0, 0.4, i === 1));
    L3.forEach((cx, i) => node(cx, 3.8, 0.75, 0.35, i === 3));
  }
  T("raiz → nível intermediário → folhas ordenadas", { x: RX, y: 4.25, w: 5.7, h: 0.3, fontSize: 15, color: C.accent4, align: "center" });
  T("desce a árvore até o trecho pedido", { x: RX, y: 4.6, w: 5.7, h: 0.35, fontSize: 18, color: C.accent4 });
  T("F1 com a prescrição: 47 páginas", { x: RX, y: 4.95, w: 5.7, h: 0.55, fontSize: 26, bold: true, fontFace: "Cambria", color: C.accent1 });
  g(3);
  box([{ text: "Índice = cópia ordenada de algumas colunas. ", options: { bold: true, color: C.accent1 } },
       { text: "A ordem permite pular direto ao trecho pedido, em vez de ler a tabela inteira." }],
    M, 5.85, CW, 0.85, { fill: HEX.sand, fontSize: 19, align: "left", margin: 14, radius: 0.12 });
  s.addNotes("(~1 min) Sem um índice na coluna do filtro, o SQL Server só tem um caminho: ler todas as páginas da tabela e testar linha por linha. É a varredura.\n\nO índice é uma árvore B: uma cópia ordenada de algumas colunas, com uma raiz, níveis intermediários e folhas. Como está ordenada, o servidor desce da raiz até o primeiro valor que interessa e lê só as folhas daquele trecho. O custo deixa de ser proporcional ao tamanho da tabela e passa a ser proporcional à altura da árvore mais o tamanho do trecho pedido.\n\nNa consulta F1, que conta as postagens de um mês, a tabela Posts tem 800.856 páginas. Com a prescrição, a consulta leu 47. O mês pedido é meio por cento das linhas, e só esse trecho do índice foi lido.\n\nSe perguntarem: As tabelas têm o índice clusterizado da chave primária; a \"varredura da tabela\" é, tecnicamente, uma varredura do índice clusterizado.");

  // ---------- Key lookup x cobertura ----------
  slide("CONTEUDO", "Conceitos");
  s.addText("Índice que cobre a consulta", { placeholder: "title" });
  g(1);
  box([{ text: "Índice só na chave", options: { bold: true, breakLine: true } }, { text: "(OwnerUserId)" }], M, 1.75, 3.3, 1.3, { fill: HEX.mist, fontSize: 19 });
  box([{ text: "Tabela base Posts", options: { bold: true, breakLine: true } }, { text: "todas as colunas" }], 8.3, 1.6, 4.43, 1.6, { fill: HEX.rose, fontSize: 19 });
  [1.95, 2.4, 2.85].forEach((y, i) => arrow(3.95, y, 8.25, 1.8 + i * 0.6, { color: HEX.brick, width: 2, dash: "dash" }));
  T("uma ida à tabela para cada linha encontrada (key lookup)", { x: 4.1, y: 3.05, w: 4.1, h: 0.65, fontSize: 16, color: C.accent3, bold: true, align: "center" });
  g(2);
  box([{ text: "Índice de cobertura", options: { bold: true, breakLine: true } }, { text: "(OwnerUserId) INCLUDE (Score, CreationDate)" }], M, 4.05, 3.3, 1.3,
    { fill: HEX.teal, color: C.background1, fontSize: 17 });
  arrow(3.95, 4.7, 8.25, 4.7, { color: HEX.teal, width: 3 });
  T("tudo o que a consulta pede já está no índice", { x: 4.1, y: 3.95, w: 4.1, h: 0.65, fontSize: 16, color: C.accent1, bold: true, align: "center" });
  box([{ text: "Resposta só com o índice", options: { bold: true, breakLine: true } }, { text: "C1 com a prescrição: 41 páginas" }], 8.3, 4.05, 4.43, 1.3,
    { fill: HEX.mist, fontSize: 19 });
  g(3);
  box([{ text: "SELECT * pede todas as colunas, ", options: { bold: true, color: C.accent3 } },
       { text: "então nenhum índice estreito cobre a consulta. Em C1, o índice só na chave reduziu 94,2%; o de cobertura chegou a 41 páginas." }],
    M, 5.75, CW, 0.95, { fill: HEX.sand, fontSize: 18, align: "left", margin: 14, radius: 0.12 });
  s.addNotes("(~1 min) Um índice só com a chave resolve metade do problema: ele acha as linhas, mas não tem as outras colunas. Para cada linha encontrada, o servidor volta à tabela buscar o resto. Essa volta é o key lookup, e ela custa algumas leituras por linha.\n\nNa consulta C1, são 11.354 linhas. Com o índice só na chave e o SELECT * mantido, a consulta leu 46.157 páginas: já é 94,2% menos que a varredura, mas são cerca de quatro leituras por linha. Com a consulta pedindo só as três colunas necessárias e um índice que as inclui, com INCLUDE, a resposta sai inteira do índice: 41 páginas.\n\nIsso explica por que o SELECT * é um antipadrão de desempenho: ele pede todas as colunas, e nenhum índice estreito consegue cobrir.\n\nSe perguntarem: O key lookup tem um ponto de virada. Em C4 (3.656 linhas, 1,2% da tabela), o otimizador ignorou o índice só na chave e manteve a varredura, 7.405 páginas, porque estimou que as idas à tabela custariam mais.\n\nTransição: com leitura lógica, busca e cobertura em mente, o framework organiza como chegar ao índice certo em quatro passos.");

  // =====================================================================
  // MÉTODO
  // =====================================================================
  pres.addSection({ title: "Método" });
  const layers = [
    ["search", "Diagnóstico", "antipadrões e evidências no plano", ["Lê o plano de execução da consulta existente",
      "Procura varreduras completas, funções sobre colunas filtradas e subconsultas correlacionadas", "Entrega evidências objetivas para as camadas seguintes"]],
    ["layers", "Análise", "índices, seletividade e custo de escrita", ["Confronta as evidências com os índices existentes",
      "Avalia a seletividade das colunas de filtro e de junção", "Decide se falta um índice ou se o existente é mal usado, e pesa o custo de escrita"]],
    ["edit", "Prescrição", "reescrita e índice", ["Reescreve a consulta para eliminar o antipadrão",
      "Cria ou ajusta o índice, com a ordem das colunas justificada pela seletividade", "Recomendações específicas, não sugestões genéricas"]],
    ["chart", "Validação", "métricas, custo e índice nativo", ["Compara leituras lógicas, tempo de processamento e tempo de execução, antes e depois",
      "Mede o custo de INSERT, UPDATE e DELETE do índice criado", "Compara com o índice sugerido pelo próprio SQL Server"]],
  ];
  const bw = 2.75, gap = 0.35;
  const fwNotes = [
    "(~40 s) O framework tem quatro camadas, e cada uma entrega algo verificável para a seguinte. A primeira é o diagnóstico. Ela não começa por opinião sobre o texto da consulta; começa pelo plano de execução, que é o que o servidor de fato faz. Procuro três sinais: varredura completa, função aplicada à coluna filtrada e subconsulta correlacionada. A saída é uma evidência com nome: qual antipadrão, em qual operador do plano.\n\nSe perguntarem: O diagnóstico também foi implementado como um detector automático e avaliado em 13 consultas separadas, mas isso não entrou no artigo [fora do artigo]. Só mencione se a banca perguntar por automação.",
    "(~40 s) A segunda camada pergunta por que o plano é ruim. Há duas causas possíveis, e a correção muda conforme a causa: ou falta um índice, ou o índice existe e a consulta não consegue usá-lo. Aqui entra a seletividade, que é a fração das linhas que o filtro seleciona: quanto menor a fração, mais o índice ajuda. E entra o outro lado da conta, o custo que o índice impõe a cada INSERT, UPDATE e DELETE.",
    "(~40 s) A terceira camada é a recomendação concreta: reescrever a consulta, criar ou ajustar o índice, ou as duas coisas. O que a distingue de um conselho genérico é a justificativa: a ordem das colunas do índice precisa ser explicada. A regra que usei é igualdade antes de intervalo, e mais adiante mostro o que acontece quando ela é invertida: 75 vezes mais leituras.",
    "(~40 s) A quarta camada é a que impede o framework de virar uma lista de boas intenções. Ela mede antes e depois em três métricas: leituras lógicas, tempo de processamento e tempo de execução. Mede também o que o índice custa nas escritas. E compara o resultado com o índice que o próprio SQL Server sugere, para saber se o método manual ganhou, empatou ou perdeu da ferramenta. Em duas consultas ele perdeu, e eu mostro.",
    "(~40 s) O processo é um ciclo. Há duas condições de retorno ao diagnóstico, definidas antes da coleta: a redução ficar abaixo de 20%, ou a prescrição aumentar as leituras da própria consulta. A primeira condição disparou no experimento: a consulta S2 reduziu só 6,4% e voltou ao diagnóstico. Esse caso é a parte mais instrutiva do trabalho e está nos resultados.",
  ];
  for (let step = 0; step <= 4; step++) {
    slide("CONTEUDO", "Método");
    s.addText("Framework de quatro camadas", { placeholder: "title" });
    layers.forEach(([ic, name, sub], i) => {
      const x = M + i * (bw + gap);
      const active = step === 4 || i === step, done = step === 4 || i <= step;
      const y = active && step < 4 ? 1.5 : 1.65, h = active && step < 4 ? 2.2 : 1.9;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: bw, h, rectRadius: 0.12, fill: { color: done ? HEX.teal : HEX.mist }, line: { type: "none" }, objectName: `!!camada${i}` });
      s.addImage({ data: IC[ic], x: x + 0.25, y: y + 0.25, w: 0.42, h: 0.42, objectName: `!!camada${i}_ic`, altText: "", transparency: done ? 0 : 100 });
      s.addText(`${i + 1}. ${name}`, { isTextBox: true, margin: 0, x: x + 0.25, y: y + 0.78, w: bw - 0.5, h: 0.45, fontSize: 22, bold: true,
        color: done ? C.background1 : C.accent4, objectName: `!!camada${i}_t` });
      s.addText(sub, { isTextBox: true, margin: 0, x: x + 0.25, y: y + 1.2, w: bw - 0.5, h: 0.6, valign: "top", fontSize: 16,
        color: done ? C.background2 : C.accent4, objectName: `!!camada${i}_s` });
      if (i < 3) arrow(x + bw + 0.04, 2.6, x + bw + gap - 0.04, 2.6, { objectName: `!!seta${i}` });
    });
    if (step < 4) {
      const [, name, , bullets] = layers[step];
      card(M, 4.0, CW, 2.65, C.background2, { objectName: "!!detalhe" });
      T(name, { x: M + 0.4, y: 4.2, w: 4, h: 0.45, fontSize: 22, bold: true, color: C.accent1, objectName: "!!detalhe_t" });
      s.addText(bullets.map((b, k) => ({ text: b, options: { bullet: true, breakLine: k < bullets.length - 1 } })),
        { isTextBox: true, margin: 0, x: M + 0.4, y: 4.75, w: CW - 0.8, h: 1.7, fontSize: 20, color: C.text1, paraSpaceAfter: 8, valign: "top", objectName: "!!detalhe_b" });
    } else {
      const x0 = M + bw / 2, x3 = M + 3 * (bw + gap) + bw / 2, yb = 3.55, yl = 4.3;
      arrow(x3, yb, x3, yl, { color: HEX.brick, width: 2.5, dash: "dash", head: false, objectName: "!!laco1" });
      arrow(x3, yl, x0, yl, { color: HEX.brick, width: 2.5, dash: "dash", head: false, objectName: "!!laco2" });
      arrow(x0, yl, x0, yb, { color: HEX.brick, width: 2.5, dash: "dash", objectName: "!!laco3" });
      T("Sem redução de 20% ou com efeito colateral: volta ao diagnóstico", { x: x0 + 0.3, y: yl + 0.1, w: x3 - x0 - 0.6, h: 0.45,
        fontSize: 18, bold: true, color: C.accent3, align: "center", objectName: "!!laco_t" });
      card(M, 5.25, CW, 1.4, C.background2, { objectName: "!!detalhe" });
      T([{ text: "Processo iterativo. ", options: { bold: true, color: C.accent1 } },
        { text: "A validação usa métricas objetivas; se o ganho não aparece, a mesma consulta passa por uma nova volta, com novo diagnóstico." }],
        { x: M + 0.4, y: 5.25, w: CW - 0.8, h: 1.4, fontSize: 20, valign: "middle", objectName: "!!detalhe_b" });
    }
    s.addNotes(fwNotes[step]);
  }

  // ---------- Catálogo ----------
  slide("CONTEUDO", "Método");
  s.addText("Catálogo: quatro antipadrões, 19 consultas", { placeholder: "title" });
  const cw2 = (CW - 0.3) / 2, ch2 = 2.25;
  [["AP1 · F", "Função aplicada à coluna filtrada", "WHERE YEAR(CreationDate) = 2010", "Filtro por intervalo + índice na coluna"],
   ["AP2 · S", "Subconsulta correlacionada", "(SELECT COUNT(*) FROM Posts …)", "JOIN com GROUP BY + índice de apoio"],
   ["AP3 · C", "SELECT * desnecessário", "SELECT * FROM Posts WHERE …", "Listar colunas + índice com INCLUDE"],
   ["AP4 · V", "Varredura por falta de índice", "WHERE OwnerUserId = @id AND Score > …", "Índice: igualdade antes de intervalo"],
  ].forEach(([tag, name, code, fix], i) => {
    g(i + 1); const x = M + (i % 2) * (cw2 + 0.3), y = 1.6 + Math.floor(i / 2) * (ch2 + 0.3);
    card(x, y, cw2, ch2);
    T(tag, { x: x + 0.35, y: y + 0.25, w: 1.4, h: 0.35, fontSize: 16, bold: true, color: C.accent3 });
    T(name, { x: x + 0.35, y: y + 0.6, w: cw2 - 0.7, h: 0.45, fontSize: 22, bold: true });
    box(code, x + 0.35, y + 1.12, cw2 - 0.7, 0.5, { fill: HEX.white, color: C.accent3, fontSize: 16, fontFace: "Courier New", align: "left", margin: 8, radius: 0.02 });
    T([{ text: "→ ", options: { bold: true, color: C.accent1 } }, { text: fix }], { x: x + 0.35, y: y + 1.75, w: cw2 - 0.7, h: 0.45, fontSize: 18 });
  });
  g(5);
  T("17 principais + 2 controles (F5, S5) · reescrita com o mesmo resultado nas 14 que a têm",
    { x: M, y: 6.45, w: CW, h: 0.4, fontSize: 15, color: C.accent4, italic: true });
  s.addNotes("(~1 min 30 s) O catálogo tem quatro classes, escolhidas por dois critérios: aparecem com frequência na literatura e têm correção conhecida. Assim o experimento testa o método, não a minha criatividade para inventar correções.\n\nAP1, letra F: função aplicada à coluna do filtro. AP2, letra S: subconsulta correlacionada. AP3, letra C: SELECT * sem necessidade. AP4, letra V: varredura por falta de índice.\n\nSão 19 consultas. Nas três primeiras classes, cada consulta tem a versão original e a reescrita, e eu só aceito a reescrita se as duas devolverem o mesmo conjunto de linhas; isso foi conferido nas 14 consultas que têm reescrita. Na classe V não há reescrita: a prescrição é só o índice.\n\nDuas das 19 são controles, F5 e S5, designados antes da coleta. São casos em que eu esperava que o otimizador neutralizasse o antipadrão sozinho. Eles servem para mostrar o limite do catálogo: nem todo antipadrão no texto vira problema no plano. Os parâmetros são valores fixos, para que o plano não mude entre execuções.\n\nOs próximos dois slides explicam por que AP1 e AP2 custam caro.\n\nSe perguntarem: As consultas cobrem três faixas de seletividade (alta, menos de 1% das linhas; média, 1% a 20%; baixa, mais de 20%): CAT, cabeçalho [fora do artigo]. São 12 de seletividade alta, 4 de média e 1 de baixa entre as 17 principais [fora do artigo].\n\nTransição: para testar o framework, eu precisava de consultas com problemas conhecidos: esse é o catálogo.");

  // ---------- AP1: função na coluna ----------
  slide("CONTEUDO", "Método");
  s.addText("AP1: a função esconde a coluna do índice", { placeholder: "title" });
  const dates = ["2008-08-01", "2009-03-12", "2009-12-31", "2010-01-05", "2010-06-21", "2010-12-30"];
  g(1);
  box("WHERE YEAR(CreationDate) = 2010", M, 1.6, 5.7, 0.75, { fill: HEX.rose, color: C.accent3, fontSize: 18, fontFace: "Courier New", bold: true });
  T("índice em CreationDate (ordenado)", { x: M, y: 2.5, w: 3.0, h: 0.3, fontSize: 14, color: C.accent4 });
  dates.forEach((d, i) => {
    const y = 2.85 + i * 0.5;
    box(d, M + 0.2, y, 2.4, 0.4, { fill: HEX.mist, fontSize: 16, fontFace: "Courier New", radius: 0.04, objectName: "@1:ap1L" });
    T("YEAR( ) = ?", { x: M + 2.85, y: y + 0.05, w: 1.6, h: 0.3, fontSize: 15, color: C.accent3, bold: true, objectName: "@1:ap1L" });
  });
  T("a função precisa ser calculada em todas as linhas: não dá para buscar no índice", { x: M, y: 5.95, w: 5.7, h: 0.65, fontSize: 17, color: C.accent3 });
  g(2);
  const AX = 6.95;
  box("WHERE CreationDate >= '2010-01-01'\n  AND CreationDate <  '2011-01-01'", AX, 1.6, 5.78, 0.75, { fill: HEX.mist, color: C.accent1, fontSize: 17, fontFace: "Courier New", bold: true, align: "left", margin: 10 });
  T("mesmo índice, coluna intacta", { x: AX, y: 2.5, w: 3.0, h: 0.3, fontSize: 14, color: C.accent4 });
  dates.forEach((d, i) => {
    const y = 2.85 + i * 0.5, on = i >= 3;
    box(d, AX + 0.2, y, 2.4, 0.4, { fill: on ? HEX.teal : HEX.mist, color: on ? C.background1 : C.accent4, fontSize: 16, fontFace: "Courier New", radius: 0.04, objectName: "@2:ap1R" });
  });
  arrow(AX + 2.85, 4.35, AX + 2.85, 5.75, { color: HEX.teal, width: 3, head: false, objectName: "@2:ap1R" });
  T("busca direta no intervalo de 2010", { x: AX + 3.05, y: 4.8, w: 2.7, h: 0.6, fontSize: 17, bold: true, color: C.accent1 });
  T("o índice ordenado leva direto ao trecho pedido", { x: AX, y: 5.95, w: 5.78, h: 0.65, fontSize: 17, color: C.accent1 });
  s.addNotes("(~1 min) O índice está ordenado pelo valor da coluna, a data completa. Quando o filtro é YEAR da data igual a 2010, o que se compara é o resultado de uma função, e o índice não está ordenado por esse resultado. O servidor não tem como descer a árvore: calcula a função em todas as entradas. O nome técnico é predicado não sargável, isto é, que não serve de argumento de busca.\n\nReescrito como intervalo, maior ou igual a primeiro de janeiro e menor que primeiro de janeiro do ano seguinte, a coluna fica intacta e a busca vai direto ao trecho.\n\nOs números separam as duas contribuições. Só a reescrita, sem índice: nada muda, 800.856 páginas. Só o índice, com a função mantida: 8.330 páginas, porque o servidor varre o índice inteiro, que é estreito. As duas juntas: 47. A reescrita é o que transforma a varredura do índice em busca.\n\nSe perguntarem: (a) Nem toda função impede a busca: no controle F5, com CONVERT da coluna para data, o otimizador aproveitou o índice sem reescrita, 50 páginas nas duas variantes. (b) O exemplo do slide, YEAR = 2010, é a consulta F4, de seletividade baixa (58% das linhas): mesmo com a busca, ela lê 4.839 páginas, e o ganho de 99,4% vem de o índice ser estreito, não da seletividade.");

  // ---------- AP2: subconsulta correlacionada ----------
  slide("CONTEUDO", "Método");
  s.addText("AP2: subconsulta correlacionada × junção", { placeholder: "title" });
  g(1);
  T("Subconsulta correlacionada", { x: M, y: 1.6, w: 5.8, h: 0.45, fontSize: 22, bold: true, color: C.accent3 });
  for (let i = 0; i < 5; i++) {
    const y = 2.25 + i * 0.62;
    box(`Usuário ${i + 1}`, M + 0.2, y, 1.7, 0.45, { fill: HEX.mist, fontSize: 16, objectName: "@1:ap2L" });
    arrow(M + 1.95, y + 0.22, 4.25, 3.45, { color: HEX.brick, width: 1.75, objectName: "@1:ap2L" });
  }
  box([{ text: "Posts", options: { bold: true, breakLine: true } }, { text: "subconsulta" }], 4.3, 2.75, 1.9, 1.4, { fill: HEX.rose, fontSize: 18 });
  T("pela definição, reavaliada para cada linha externa", { x: M, y: 5.45, w: 5.8, h: 0.6, fontSize: 17, color: C.accent3 });
  g(2);
  T("Junção com GROUP BY", { x: 7.0, y: 1.6, w: 5.7, h: 0.45, fontSize: 22, bold: true, color: C.accent1 });
  box("Users", 7.0, 2.4, 1.7, 0.75, { fill: HEX.mist, fontSize: 18, bold: true });
  box("Posts", 7.0, 3.85, 1.7, 0.75, { fill: HEX.mist, fontSize: 18, bold: true });
  arrow(8.75, 2.78, 9.25, 3.3, { color: HEX.teal, width: 2.5 });
  arrow(8.75, 4.22, 9.25, 3.7, { color: HEX.teal, width: 2.5 });
  box([{ text: "JOIN", options: { bold: true, breakLine: true } }, { text: "GROUP BY" }], 9.3, 3.0, 1.6, 1.0, { fill: HEX.teal, color: C.background1, fontSize: 18 });
  arrow(10.95, 3.5, 11.35, 3.5, { color: HEX.teal, width: 2.5 });
  box("contagem por usuário", 11.4, 3.0, 1.33, 1.0, { fill: HEX.mist, fontSize: 15 });
  T("uma passada só; o índice vai onde estão as leituras", { x: 7.0, y: 5.45, w: 5.7, h: 0.6, fontSize: 17, color: C.accent1 });
  g(3);
  T("O otimizador às vezes já faz essa conversão sozinho: no controle S5, o plano da reescrita foi idêntico ao do original.",
    { x: M, y: 6.25, w: CW, h: 0.4, fontSize: 15, italic: true, color: C.accent4 });
  s.addNotes("(~1 min) Pela definição da linguagem, a subconsulta correlacionada é avaliada para cada linha da consulta externa, e a literatura aponta que isso pode crescer de forma quadrática. A junção com GROUP BY calcula tudo em uma passada.\n\nMas o que o servidor executa não é o texto: é o plano. E aqui os planos medidos contam uma história mais fina. O otimizador do SQL Server 2022 já converteu cada subconsulta em junção por conta própria. O que ele não fez foi juntar subconsultas repetidas sobre a mesma tabela. Na consulta S1, que tem três subconsultas sobre Posts, o plano original varreu Posts três vezes. A reescrita reduziu para uma varredura: de 2,4 milhões de páginas para 808 mil.\n\nEntão, neste ambiente, o custo de AP2 foi uma varredura por subconsulta, e não uma execução por linha. No controle S5, com uma subconsulta só, a reescrita produziu o mesmo plano do original.\n\nSe perguntarem: A execução linha a linha apareceu, sim, mas com o estimador de cardinalidade legado: no nível de compatibilidade 100, o plano original de S2 usou laço aninhado com 11.354 execuções do lado interno e leu 31.451.276 páginas. Saiba o que foi lido: dessas páginas, 30.557.012 são de uma tabela de trabalho temporária (Worktable, do operador Index Spool), consultada 11.354 vezes; Posts respondeu por 800.856 e Votes por 93.408 [fora do artigo]. Ou seja, o servidor não releu Votes a cada linha; ele montou uma estrutura temporária e a consultou linha a linha. Guarde esse dado: ele responde à pergunta \"então a literatura está errada?\". Não está; o otimizador atual é que evita o pior caso.\n\nTransição: essas 19 consultas foram medidas em um ambiente controlado; vou mostrar como garanti que só o framework variasse.");

  // ---------- Dados e ambiente ----------
  slide("CONTEUDO", "Método");
  s.addText("Dados e ambiente", { placeholder: "title" });
  const ew = (CW - 3 * 0.3) / 4;
  [["db", "19,3 mi", "linhas no Stack Overflow 2010", "9 tabelas, dados reais, só chave primária"],
   ["list", "19", "consultas", "4 classes de antipadrão, 4 ou 5 consultas cada"],
   ["server", "SQL Server 2022", "Developer em Docker", "Query Store em captura completa"],
   ["stream", "MAXDOP = 1", "plano serial", "leituras estáveis e tempos comparáveis"],
  ].forEach(([ic, big, lab, det], i) => {
    g(i + 1); const x = M + i * (ew + 0.3);
    card(x, 1.65, ew, 3.6);
    badge(x + 0.3, 1.95, 0.7, ic, HEX.teal);
    T(big, { x: x + 0.3, y: 2.8, w: ew - 0.6, h: 0.9, fontSize: big.length > 7 ? 24 : 34, bold: true, fontFace: "Cambria", color: C.accent1, valign: "middle" });
    T(lab, { x: x + 0.3, y: 3.75, w: ew - 0.6, h: 0.6, fontSize: 17, bold: true });
    T(det, { x: x + 0.3, y: 4.4, w: ew - 0.6, h: 0.8, fontSize: 17, color: C.accent4 });
  });
  g(5);
  card(M, 5.45, CW, 1.3, HEX.sand);
  badge(M + 0.3, 5.7, 0.8, "warn", HEX.amber);
  T([{ text: "Métrica principal: leituras lógicas. ", options: { bold: true } },
     { text: "A imagem amd64 rodou emulada em Apple Silicon: os tempos valem só como comparação relativa, e as leituras lógicas, que não dependem da arquitetura, decidem a hipótese." }],
    { x: M + 1.4, y: 5.45, w: CW - 1.7, h: 1.3, fontSize: 18, valign: "middle" });
  s.addNotes("(~1 min) Os dados são reais: o Stack Overflow de 2008 a 2010, na cópia mantida por Brent Ozar, com licença CC BY-SA. São nove tabelas e 19,3 milhões de linhas. Todas partem só com o índice da chave primária, então a linha de base é um banco sem índices secundários.\n\nO servidor é o SQL Server 2022 Developer em contêiner, com a imagem fixada por digest, para que a versão seja reproduzível.\n\nFixei o paralelismo em 1 por duas razões medidas: em planos paralelos, as leituras de uma mesma consulta variaram até 2% entre execuções idênticas, e só em plano serial o tempo de processamento é comparável ao de execução. O preço é que o plano serial pode não ser o que o servidor escolheria sozinho.\n\nA imagem é amd64 e a máquina é Apple Silicon, então houve emulação. Por isso os tempos são relativos, e quem decide a hipótese são as leituras lógicas.\n\nSe perguntarem: Memória: 4.096 MB para o SQL Server, e Posts tem 6,7 GB; a tabela não cabe na memória. Nível de compatibilidade 160, com rodada de sensibilidade em 100.");

  // ---------- Arquitetura ----------
  slide("CONTEUDO", "Método");
  s.addText("Arquitetura do ambiente experimental", { placeholder: "title" });
  const aW = CW, aH = aW * 986 / 2446;
  s.addImage({ path: DIAG("arquitetura.png"), x: M, y: 1.45, w: aW, h: aH,
    altText: "SQL Server 2022 em contêiner Docker com o banco StackOverflow2010, cópia de segurança e clone so_exp; ferramenta Python tcclab conectada por python-tds, gravando em SQLite, com relatório para o artigo e interface web somente leitura" });
  T("Fonte editável: apresentacao/diagramas/arquitetura.drawio", { x: M, y: 6.45, w: CW, h: 0.3, fontSize: 14, italic: true, color: C.accent4 });
  s.addNotes("(~1 min 30 s) À esquerda, o SQL Server no contêiner. O banco original gerou uma cópia de segurança, com o hash SHA-256 registrado. Cada consulta do experimento começa restaurando um clone dessa cópia. A razão é isolamento: os índices e as estatísticas criados para uma consulta não podem contaminar a seguinte. Todas partem do mesmo estado.\n\nÀ direita, a ferramenta que escrevi em Python. Ela existe por necessidade, porque o Management Studio não roda no macOS, mas trouxe uma vantagem de método. A ferramenta lê o catálogo, executa cada variante, coleta as métricas e grava tudo em um arquivo SQLite. As tabelas e as figuras do artigo são geradas desse arquivo por script, sem digitação.\n\nIsso tem uma consequência prática para a banca: as tabelas podem ser refeitas a partir dos dados brutos, e o repositório é público. A interface web só lê os resultados; ela não participa da medição.");

  // ---------- Três canais ----------
  slide("CONTEUDO", "Método");
  s.addText("Três canais de medição independentes", { placeholder: "title" });
  const kW = CW, kH = kW * 706 / 2642;
  s.addImage({ path: DIAG("canais.png"), x: M, y: 1.5, w: kW, h: kH,
    altText: "Cada execução é medida por três canais (STATISTICS IO/TIME, plano real em XML, DMV e Query Store), conferidos entre si antes de gravar no SQLite e seguir para a análise" });
  const half = (CW - 0.3) / 2;
  g(1);
  card(M, 5.0, half, 1.6, HEX.mist);
  T([{ text: "Leituras lógicas", options: { bold: true, color: C.accent1, breakLine: true } },
     { text: "Nos testes preliminares, os três canais deram o mesmo número." }], { x: M + 0.3, y: 5.15, w: half - 0.6, h: 1.3, fontSize: 18 });
  g(2);
  card(M + half + 0.3, 5.0, half, 1.6, HEX.mist);
  T([{ text: "Tempos", options: { bold: true, color: C.accent1, breakLine: true } },
     { text: "STATISTICS TIME registra milissegundos inteiros; a DMV também foi lida, em microssegundos." }], { x: M + half + 0.6, y: 5.15, w: half - 0.6, h: 1.3, fontSize: 18 });
  s.addNotes("(~1 min) Um instrumento só pode errar sem que ninguém perceba. Por isso cada execução é medida por três caminhos de coleta diferentes: as mensagens de STATISTICS IO e TIME, que o servidor devolve à sessão; o plano de execução real, em XML, que traz os contadores por operador; e as visões do servidor, a DMV e o Query Store, que agregam as execuções.\n\nNos testes preliminares, os três deram o mesmo número de leituras lógicas. Não é uma prova de que o número está certo em sentido absoluto, porque os três leem contadores do mesmo motor. É uma prova de que a minha ferramenta não está lendo errado, que era o risco de usar um instrumento próprio.\n\nUm detalhe de resolução: o STATISTICS TIME arredonda para milissegundos, e consultas rápidas dão zero. Por isso a ferramenta também lê os tempos da DMV em microssegundos, logo após cada execução.\n\nAtenção: o teste estatístico usou os tempos em milissegundos (cpu_ms, elapsed_ms), com piso de 0,5 ms quando a mediana é zero; os microssegundos da DMV foram coletados, mas não entram no teste. O artigo (seção 3.6) diz o contrário e precisa ser corrigido.");

  // ---------- Protocolo ----------
  slide("CONTEUDO", "Método");
  s.addText("Protocolo de medição: antes e depois, pareado", { placeholder: "title" });
  {
    const nw = 1.45, ng = (CW - 7 * nw) / 6, ny = 2.15, nh = 1.05;
    const nos = [["Restaurar", "clone so_exp", HEX.slate, false], ["A", "original", HEX.brick, false], ["Reescrita", "isolada", HEX.mist, false],
      ["Índice", "isolado", HEX.mist, false], ["Prescrição", "reescrita + índice", HEX.teal, false], ["Índice", "nativo", HEX.white, true], ["A", "original", HEX.brick, false]];
    nos.forEach(([t, sub, fill, dash], i) => {
      const x = M + i * (nw + ng), dark = fill === HEX.slate || fill === HEX.brick || fill === HEX.teal;
      box([{ text: t, options: { bold: true, breakLine: true, fontSize: 18 } }, { text: sub, options: { fontSize: 14 } }], x, ny, nw, nh,
        { fill, color: dark ? C.background1 : C.text1, line: dash ? { color: HEX.slate, width: 1.5, dashType: "dash" } : (fill === HEX.mist ? { color: HEX.grid, width: 1 } : undefined) });
      if (i < 6) arrow(x + nw + 0.03, ny + nh / 2, x + nw + ng - 0.03, ny + nh / 2, { color: HEX.slate, width: 2 });
    });
    const xa = M + nw + ng + nw / 2, xb = M + 6 * (nw + ng) + nw / 2, yt = 1.72;
    arrow(xa, ny, xa, yt, { color: HEX.brick, width: 2, dash: "dash", head: false });
    arrow(xa, yt, xb, yt, { color: HEX.brick, width: 2, dash: "dash", head: false });
    arrow(xb, yt, xb, ny, { color: HEX.brick, width: 2, dash: "dash" });
    T("deriva > 25% entre os dois A: repetir o experimento", { x: 4.2, y: yt - 0.2, w: 5.0, h: 0.4, fontSize: 16, bold: true, color: C.accent3, align: "center", valign: "middle", fill: { color: HEX.white } });
  }
  [["redo", "Antes de cada bloco", "criar o índice da variante, atualizar estatísticas com FULLSCAN e limpar o cache de planos"],
   ["clock", "Repetições", "2 aquecimentos + 20 repetições com cache quente e 8 com cache frio (DROPCLEANBUFFERS)"],
   ["eye", "Duas rodadas completas", "R1 com a máquina em uso e R2 sem outra carga; a análise usa a R2"],
  ].forEach(([ic, h, b], i) => {
    g(i + 1); const y = 3.75 + i * 1.0;
    badge(M, y, 0.7, ic, HEX.slate);
    T([{ text: h + ": ", options: { bold: true } }, { text: b }], { x: M + 1.0, y: y - 0.05, w: CW - 1.0, h: 0.8, fontSize: 20, valign: "middle" });
  });
  s.addNotes("(~1 min 30 s) O desenho é pareado: cada consulta é o controle de si mesma. Assim, a diferença entre consultas, que é enorme, não entra na comparação.\n\nA ordem é ABA: meço o original, depois as variantes, depois o original de novo. Se as duas medições do original diferirem em mais de 25% no tempo de processamento, o ambiente mudou no meio do caminho, e na segunda rodada a consulta foi repetida. Isso aconteceu uma vez, com a F3. O ABA detecta a deriva; ele não a elimina.\n\nAntes de cada bloco, três passos, cada um com um motivo. Criar o índice da variante. Atualizar as estatísticas com leitura completa, para o otimizador decidir com a informação certa e eu não confundir antipadrão com estatística desatualizada. E limpar o cache de planos, para que o plano seja compilado já com o índice presente.\n\nSão duas execuções de aquecimento, 20 repetições com cache quente e 8 com cache frio. E duas rodadas completas: a primeira com a máquina em uso, a segunda sem outra carga. As medianas de leituras lógicas no cache quente foram as mesmas nas duas, em todos os 56 pares de consulta e variante. É a evidência mais forte de que a métrica principal não depende do ruído da máquina.\n\nSe perguntarem: Por que 20 e 8 repetições: o plano inicial era 30 e 10, reduzido antes da coleta porque a rodada levaria mais de 6 horas; a justificativa está registrada [fora do artigo]. O braço de contraexemplo de S1 usou 3 repetições no quente, exceção declarada antes da coleta [fora do artigo].\n\nTransição: com esse protocolo, o resultado central foi este.");

  // =====================================================================
  // RESULTADOS
  // =====================================================================
  pres.addSection({ title: "Resultados" });
  slide("CONTEUDO", "Resultados");
  s.addText("A hipótese foi confirmada para o conjunto", { placeholder: "title" });
  const sw = (CW - 2 * 0.3) / 3;
  [["99,9%", "redução mediana das leituras lógicas nas 17 consultas principais", HEX.teal],
   ["p < 0,001", "teste de Wilcoxon exato, com correção de Holm para as três métricas", HEX.night],
   ["16 de 17", "consultas atingiram o limiar de 20% individualmente; a exceção foi S2", HEX.slate],
  ].forEach(([big, lab, col], i) => {
    g(i + 1); const x = M + i * (sw + 0.3);
    card(x, 1.75, sw, 3.4, col);
    T(big, { x: x + 0.3, y: 2.1, w: sw - 0.6, h: 1.3, fontSize: 54, bold: true, fontFace: "Cambria", color: C.background1, valign: "middle" });
    T(lab, { x: x + 0.3, y: 3.55, w: sw - 0.6, h: 1.4, fontSize: 19, color: C.background1 });
  });
  g(4);
  T([{ text: "Tempo de processamento e de execução: ", options: { bold: true } }, { text: "redução mediana de 99,0% nas duas métricas (valores relativos, por causa da emulação). IC95% bootstrap das leituras: [99,0; 100,0]." }],
    { x: M, y: 5.5, w: CW, h: 0.8, fontSize: 18, color: C.accent4 });
  s.addNotes("(~1 min 30 s) O resultado central. Nas 17 consultas principais, a redução mediana das leituras lógicas foi de 99,9%. O limiar era 20%.\n\nPreciso ser exato sobre o que cada número diz. O teste de Wilcoxon responde a uma pergunta: há mudança sistemática entre antes e depois? A resposta é sim, com p menor que 0,001. Como as 17 consultas reduziram, esse é o menor p que o teste exato consegue produzir com 17 pares. O limiar de 20% é outra coisa: é uma regra sobre a mediana, fixada antes. E ela é atendida com folga: o intervalo de confiança de 95% vai de 99,0% a 100%, e o limite de baixo está muito acima de 20.\n\nPor que essas escolhas? Wilcoxon, porque são só 17 pares e porque ele usa postos: duas consultas muito diferentes das outras, como S2 e S3, não dominam o resultado. E a escolha foi fixada antes de ver os dados. Holm, porque testei três métricas e quis controlar o erro do conjunto. Bootstrap, porque não existe fórmula simples para o intervalo de uma mediana de razões.\n\nIndividualmente, 16 das 17 atingiram o limiar. A exceção é a S2, com 6,4%.\n\nNos tempos, a redução mediana foi de 99,0% nas duas métricas, mas são valores relativos, por causa da emulação.\n\nSe perguntarem: (a) Com os dois controles, n = 19: a mediana continua 99,9%. (b) Sem os valores atípicos, o resultado das leituras é o mesmo [fora do artigo]. (c) No cache frio: 99,9%, IC [98,9; 100,0]. (d) Normalidade: o teste de Shapiro-Wilk sobre o log das razões das 17 consultas não rejeitou a normalidade [fora do artigo]. Portanto não diga que os dados \"não são normais\"; o argumento a favor do Wilcoxon é a amostra pequena, a robustez e a escolha prévia. (e) A unidade de análise é a consulta, um número por consulta; as 20 repetições medem o ruído de cada consulta e não entram como n do teste [fora do artigo].");

  slide("CONTEUDO", "Resultados");
  s.addText("A subconsulta correlacionada teve o menor efeito", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [{ name: "Redução mediana das leituras lógicas", labels: ["AP1 · Função", "AP2 · Subconsulta", "AP3 · SELECT *", "AP4 · Varredura"], values: [99.9, 63.1, 100.0, 100.0] }],
    Object.assign({}, chartBase, { x: M, y: 1.55, w: 7.6, h: 5.1, barDir: "col", barGapWidthPct: 60, chartColors: [HEX.green, HEX.amber, HEX.green, HEX.green],
      showLegend: false, dataLabelPosition: "outEnd", showTitle: true, title: "Redução mediana das leituras lógicas, cache quente", titleFontSize: 16, titleColor: HEX.ink, titleFontFace: "+mn-lt" }));
  g(1);
  card(8.6, 1.75, 4.13, 4.7);
  T("AP2: 63,1%", { x: 8.9, y: 2.0, w: 3.6, h: 0.6, fontSize: 26, bold: true, fontFace: "Cambria", color: C.accent2 });
  T([{ text: "IC95% de 6,4% a 99,0%: o efeito variou muito entre as consultas da classe.", options: { breakLine: true } },
     { text: " ", options: { breakLine: true, fontSize: 8 } },
     { text: "Em S2 e S3 a prescrição atacou a tabela errada da junção.", options: { breakLine: true } },
     { text: " ", options: { breakLine: true, fontSize: 8 } },
     { text: "Classes com 4 ou 5 consultas: testes por classe são exploratórios.", options: { color: C.accent4, italic: true, fontSize: 16 } }],
    { x: 8.9, y: 2.75, w: 3.6, h: 3.5, fontSize: 18 });
  s.addNotes("(~1 min) Por classe, três das quatro ficaram no teto: em função, SELECT * e varredura, cada consulta reduziu entre 98,9% e 100%.\n\nA subconsulta correlacionada é a exceção, com mediana de 63,1%. Esse número pede cuidado. A classe tem quatro consultas, com reduções de 99,0%, 97,2%, 28,9% e 6,4%. A mediana de quatro valores é o ponto médio dos dois do meio: 63,1% não é o resultado de nenhuma consulta. E o intervalo, de 6,4% a 99,0%, é simplesmente o menor e o maior valor. Com quatro pares, o menor p possível no Wilcoxon é 0,125, então o teste por classe não tem como rejeitar nada. Por isso digo que a análise por classe é exploratória.\n\nO que a classe mostra, de fato, é heterogeneidade: duas consultas quase perfeitas e duas em que a prescrição errou o alvo. O porquê está logo adiante.\n\nSe perguntarem: Nos tempos, AP2 também teve o menor efeito: 52,2% no processamento e 51,6% na execução.\n\nTransição: por que a subconsulta ficou atrás? Porque em duas consultas a prescrição indexou a tabela errada, e o índice nativo mostrou isso.");

  slide("CONTEUDO", "Resultados");
  s.addText("S2 e S3: o índice nativo achou o gargalo", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [
    { name: "Prescrição, 1ª volta", labels: ["S2", "S3"], values: [6.4, 28.9] },
    { name: "Índice nativo", labels: ["S2", "S3"], values: [89.6, 70.3] },
    { name: "2ª volta (pós-hoc)*", labels: ["S2", "S3"], values: [95.9, 99.2] },
  ], Object.assign({}, chartBase, { x: M, y: 1.55, w: 7.2, h: 4.8, barDir: "col", barGrouping: "clustered", barGapWidthPct: 70,
    chartColors: [HEX.amber, HEX.brick, HEX.green], showLegend: true, legendPos: "b", legendFontSize: 16, legendColor: HEX.ink, dataLabelPosition: "outEnd" }));
  T("* Segunda volta do framework: análise pós-hoc, não pré-registrada.", { x: M, y: 6.4, w: 7.2, h: 0.35, fontSize: 14, italic: true, color: C.accent4 });
  [["O que houve", "A prescrição indexou a tabela interna da junção (Votes, Comments), mas as leituras vinham da varredura de Posts pelo filtro externo, OwnerUserId."],
   ["O framework detectou", "S2 ficou abaixo de 20%, e a regra de iteração devolve a consulta ao diagnóstico."],
   ["Segunda volta", "Com o índice em OwnerUserId, S2 foi a 95,9% e o tempo caiu de 2,9 s para 34 ms."],
  ].forEach(([h, b], i) => {
    g(i + 1); const y = 1.6 + i * 1.65;
    T(h, { x: 8.3, y, w: 4.43, h: 0.45, fontSize: 20, bold: true, color: i === 2 ? C.accent1 : C.text1 });
    T(b, { x: 8.3, y: y + 0.45, w: 4.43, h: 1.15, fontSize: 17 });
  });
  s.addNotes("(~1 min 30 s) Este é o ponto em que o método manual errou, e eu prefiro mostrar a esconder.\n\nS2 lista as postagens de um usuário com duas subconsultas sobre Votes, uma contagem e um máximo. Eu segui a receita do catálogo: reescrevi como junção e indexei a coluna de junção em Votes. A redução foi de 6,4%. Por quê? Os números respondem. O plano original lia 894 mil páginas: uma varredura de Posts, de 800 mil, e duas de Votes, de 46 mil cada. Posts era quase 90% do custo, e eu indexei a outra tabela. O gargalo não era a subconsulta: era o filtro externo por usuário, na varredura de Posts.\n\nO índice sugerido pelo SQL Server cobriu esse filtro e reduziu 89,6%.\n\nA regra de iteração fez o que devia: S2 ficou abaixo de 20% e voltou ao diagnóstico. Na segunda volta, com o índice também em OwnerUserId, S2 chegou a 95,9%, e o tempo caiu de 2,9 segundos para 34 milissegundos.\n\nDuas ressalvas. A segunda volta é pós-hoc: não estava registrada antes da coleta, e as conclusões principais usam só a primeira. E quem apontou o gargalo foi a ferramenta nativa. A conclusão que tiro é que método manual e ferramenta automática se complementam.\n\nSe perguntarem: (a) S3 passou o limiar por pouco (28,9%) e, pela regra, não voltaria; entrou na segunda volta porque tinha o mesmo defeito. (b) Na segunda volta S3 foi a 99,2%, 8.673 páginas. (c) S2 na segunda volta leu 36.441 páginas, contra 93.431 do índice nativo sozinho: juntar o índice do framework com o do filtro externo foi melhor que cada um isolado.\n\nTransição: separando a reescrita e o índice, fica claro quem faz o trabalho.");

  slide("CONTEUDO", "Resultados");
  s.addText("A reescrita sozinha não reduziu as leituras", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [{ name: "Redução mediana", labels: ["Reescrita isolada", "Índice isolado", "Prescrição (reescrita + índice)"], values: [0, 88.5, 99.9] }],
    Object.assign({}, chartBase, { x: M, y: 1.6, w: 7.6, h: 4.6, barDir: "bar", barGapWidthPct: 55, valAxisMaxVal: 125, chartColors: [HEX.slate, HEX.sea, HEX.green],
      showLegend: false, dataLabelPosition: "outEnd", catAxisOrientation: "maxMin", showTitle: true, title: "Redução mediana das leituras lógicas por variante", titleFontSize: 16, titleColor: HEX.ink, titleFontFace: "+mn-lt" }));
  [["Sem índice, o plano continua varrendo a tabela", "F1: 800.856 páginas antes e depois da reescrita"],
   ["O índice faz a maior parte do trabalho", "mediana de 88,5% sem mexer na consulta"],
   ["A combinação vai mais longe", "a prescrição leu menos que o índice isolado em 11 das 12 consultas com reescrita (exceção: S4)"],
  ].forEach(([h, b], i) => {
    g(i + 1); const y = 1.75 + i * 1.5;
    T(h, { x: 8.6, y, w: 4.13, h: 0.7, fontSize: 20, bold: true });
    T(b, { x: 8.6, y: y + 0.72, w: 4.13, h: 0.75, fontSize: 17, color: C.accent4 });
  });
  s.addNotes("(~1 min) Este slide separa as duas recomendações nas 12 consultas que têm reescrita.\n\nA reescrita isolada teve mediana de zero. Em função e em SELECT *, ela não mudou uma página sequer, e o motivo é mecânico: sem índice, o único caminho de acesso continua sendo a varredura. A reescrita não cria um caminho; ela libera o uso de um caminho que ainda não existe. A exceção é a subconsulta correlacionada: em S1, a reescrita sozinha reduziu 66,5%, porque trocou três varreduras por uma.\n\nO índice isolado teve mediana de 88,5%. Parece que ele faz quase tudo, mas olhem a F3: com a função DATEDIFF mantida, o índice reduziu só 40,8%, porque o servidor percorre o índice inteiro em vez de buscar.\n\nA combinação leu menos que o índice isolado em 11 das 12. A conclusão prática: as duas recomendações não são alternativas; uma habilita a outra.\n\nSe perguntarem: (a) A barra de 99,9% é das 17 consultas; nas mesmas 12 das outras duas barras, a mediana da prescrição é 99,7% [derivado]. (b) Em S4, a reescrita com HAVING piorou o índice isolado: 22.636 contra 13.875 páginas. (c) A reescrita isolada reduziu também S2 (5,2%) e S3 (14,8%) [derivado].\n\nTransição: e criar índice também não basta: um índice mal escolhido piora a consulta.");

  slide("CONTEUDO", "Resultados");
  s.addText("Um índice mal escolhido pode piorar a consulta", { placeholder: "title" });
  const kw = (CW - 0.4) / 2;
  [["2,06×", "mais leituras", "S1, reescrita com índice que não cobre as colunas lidas", "4.964.675 contra 2.409.973 páginas do original; cerca de 40 s por execução, contra 7 s"],
   ["75×", "mais leituras que a ordem prescrita", "V4, índice com as colunas invertidas: (Score, OwnerUserId)", "825 contra 11 páginas; a igualdade deve vir antes do intervalo"],
  ].forEach(([big, unit, ctx, det], i) => {
    g(i + 1); const x = M + i * (kw + 0.4);
    card(x, 1.7, kw, 4.6);
    badge(x + 0.4, 2.0, 0.75, "warn", HEX.brick);
    T(big, { x: x + 0.4, y: 2.95, w: kw - 0.8, h: 1.1, fontSize: 60, bold: true, fontFace: "Cambria", color: C.accent3, valign: "middle" });
    T(unit, { x: x + 0.4, y: 4.05, w: kw - 0.8, h: 0.45, fontSize: 22, bold: true });
    T(ctx, { x: x + 0.4, y: 4.55, w: kw - 0.8, h: 0.75, fontSize: 18 });
    T(det, { x: x + 0.4, y: 5.3, w: kw - 0.8, h: 0.85, fontSize: 16, color: C.accent4 });
  });
  s.addNotes("(~1 min) Dois contraexemplos, medidos de propósito, que justificam a camada de validação.\n\nO primeiro, em S1: a reescrita com um índice só em OwnerUserId, sem as colunas que a consulta lê. O servidor usou o índice e, para cada postagem, voltou à tabela buscar Score e ViewCount. Resultado: 4,96 milhões de leituras, mais que o dobro do original, e cerca de 40 segundos por execução contra 7. O índice existia, foi usado e piorou. É o key lookup em massa.\n\nO segundo, em V4: o filtro é igualdade no usuário e intervalo na pontuação. Com o usuário primeiro, as entradas daquele usuário ficam juntas no índice, já ordenadas por pontuação: 11 páginas. Com a pontuação primeiro, as entradas do usuário ficam espalhadas por todo o trecho de pontuação maior que dez: 825 páginas, 75 vezes mais. As mesmas duas colunas, o mesmo tamanho de índice; só a ordem mudou.\n\nSe perguntarem: O índice invertido de V4 ainda é 99,9% melhor que não ter índice. O ponto do slide é a diferença entre um índice bom e um índice certo, não que a ordem errada seja pior que nada.\n\nTransição: mesmo o índice certo tem um preço, que aparece nas escritas.");

  slide("CONTEUDO", "Resultados");
  s.addText("O índice nativo para SELECT * custa caro para manter", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [
    { name: "Índice do framework", labels: ["Posts", "Comments", "Users"], values: [3.0, 3.0, 3.3] },
    { name: "Índice nativo", labels: ["Posts", "Comments", "Users"], values: [27.7, 7.8, 8.6] },
  ], Object.assign({}, chartBase, { x: M, y: 1.55, w: 7.2, h: 4.9, barDir: "col", barGrouping: "clustered", barGapWidthPct: 70,
    chartColors: [HEX.green, HEX.brick], showLegend: true, legendPos: "b", legendFontSize: 16, legendColor: HEX.ink, dataLabelPosition: "outEnd",
    dataLabelFormatCode: '0.0"×"', valAxisMaxVal: 31, showTitle: true, title: "Bytes de log do UPDATE de mil linhas, em relação a sem índice", titleFontSize: 16, titleColor: HEX.ink, titleFontFace: "+mn-lt" }));
  [["1 a 3×", "custo no log das escritas na maioria dos índices; INSERT de 4,6 a 14× em Badges e Users"],
   ["72×", "mais páginas no índice nativo de Posts: 863.949 contra 12.023 (inclui Body, texto longo)"],
   ["C1: 2.845 × 41", "páginas lidas pelo índice nativo × pela prescrição: além de caro, leu mais"],
  ].forEach(([big, b], i) => {
    g(i + 1); const y = 1.65 + i * 1.6;
    T(big, { x: 8.3, y, w: 4.43, h: 0.6, fontSize: 28, bold: true, fontFace: "Cambria", color: i === 0 ? C.accent1 : C.accent3 });
    T(b, { x: 8.3, y: y + 0.6, w: 4.43, h: 0.9, fontSize: 17 });
  });
  s.addNotes("(~1 min 30 s) Índice não é de graça: toda escrita na tabela precisa atualizá-lo. Medi esse custo com INSERT, UPDATE e DELETE das mesmas mil linhas, com e sem o índice, em transação desfeita.\n\nA unidade de comparação são os bytes gravados no log de transações. Leituras lógicas não servem aqui: sem índice secundário, a linha de base lê muito poucas páginas, e a razão explode, até 798 vezes, sem significar custo real.\n\nNos índices do framework, o UPDATE da coluna-chave custou cerca de três vezes mais log. Faz sentido: a entrada do índice sai de uma posição e entra em outra. O INSERT e o DELETE ficaram, na maioria, abaixo de duas vezes. A exceção foram quatro índices de tabelas de linha estreita, Badges e Users, em que o INSERT custou de 4,6 a 14 vezes.\n\nAgora a comparação. Para um SELECT *, o recurso nativo sugere um índice que inclui todas as colunas. Em Posts, isso dá 863.949 páginas, 72 vezes o índice do framework, e o UPDATE custa 27,7 vezes, contra 3,0. E esse índice ainda leu mais: 2.845 páginas contra 41.\n\nA sugestão nativa informa o ganho estimado na leitura e não informa esse custo. O protocolo reporta o custo e não o julga: pesar ganho contra custo depende da proporção de leituras e escritas de cada sistema.\n\nSe perguntarem: (a) O índice nativo de Posts (863.949 páginas) é maior que a própria tabela (800.856 páginas) [derivado]. (b) O recurso nativo não sugeriu nada em 6 das 17 consultas: F1 a F4, S1 e S4. (c) A medição de escrita feita junto com as consultas tinha um defeito de método, foi descartada e refeita em rodada dedicada; a correção está registrada. A rodada de sensibilidade reproduziu as razões com diferença máxima de 1,1% em 42 pares.\n\nTransição: esses números valem dentro de alguns limites, que eu quero deixar explícitos.");

  // =====================================================================
  // ENCERRAMENTO
  // =====================================================================
  pres.addSection({ title: "Encerramento" });
  slide("CONTEUDO", "Encerramento");
  s.addText("Limitações", { placeholder: "title" });
  const lw = (CW - 0.3) / 2;
  [["chip", "Emulação de arquitetura", "tempos absolutos não comparáveis com outros trabalhos"],
   ["db", "Um conjunto de dados, um SGBD", "Stack Overflow 2010 no SQL Server 2022"],
   ["users", "Sem concorrência", "um usuário por vez, sem carga simultânea"],
   ["stream", "Paralelismo fixado em 1", "planos paralelos ficaram fora do estudo"],
   ["memory", "Tabela maior que a memória", "varreduras de Posts tiveram leituras físicas mesmo com cache quente"],
   ["user", "Framework aplicado pelo autor", "falta avaliar com outros desenvolvedores"],
  ].forEach(([ic, h, b], i) => {
    g(Math.floor(i / 2) + 1); const x = M + (i % 2) * (lw + 0.3), y = 1.65 + Math.floor(i / 2) * 1.6;
    card(x, y, lw, 1.35);
    badge(x + 0.3, y + 0.3, 0.75, ic, HEX.slate);
    T(h, { x: x + 1.3, y: y + 0.25, w: lw - 1.6, h: 0.45, fontSize: 20, bold: true });
    T(b, { x: x + 1.3, y: y + 0.7, w: lw - 1.6, h: 0.5, fontSize: 17, color: C.accent4 });
  });
  s.addNotes("(~1 min 30 s) Seis limitações, e para cada uma digo o que ela afeta e o que não afeta.\n\nEmulação: afeta os tempos absolutos, que não são comparáveis com outros trabalhos. Não afeta as leituras lógicas, e a comparação relativa entre versões continua válida.\n\nUm conjunto de dados e um sistema gerenciador: os números valem para o Stack Overflow 2010 no SQL Server 2022. O que eu esperaria que se transfira são os mecanismos, e não as porcentagens.\n\nSem concorrência: medi um usuário por vez. Contenção e bloqueios ficaram fora, e o custo de escrita dos índices pesa mais justamente sob concorrência.\n\nParalelismo fixado em 1: os planos são seriais e podem diferir dos que o servidor escolheria.\n\nTabela maior que a memória: Posts tem 6,7 GB e o servidor, 4 GB. O cenário quente é parcial nessa tabela, o que afeta os tempos, não a contagem de páginas.\n\nE a aplicação pelo próprio autor: eu propus o método, escolhi as consultas e apliquei as recomendações. O caso S2 mostra que isso não garantiu resultado a favor, mas o viés é possível, e avaliar com outros desenvolvedores é o primeiro trabalho futuro.\n\nSe perguntarem: (a) No cenário quente, uma varredura de Posts teve mediana de 799.381 leituras por pré-carregamento (read-ahead) em 800.856 lógicas [fora do artigo]; o STATISTICS IO as conta como leituras antecipadas, não como \"physical reads\". (b) O cenário frio é frio só para o SQL Server, não para o disco do sistema hospedeiro.\n\nTransição: dentro desses limites, a resposta à pergunta do trabalho é:");

  slide("ESCURO", "Encerramento");
  s.addText("Conclusão", { placeholder: "title" });
  T("Hipótese confirmada para o conjunto: redução mediana de 99,9% nas leituras lógicas. O método manual e a ferramenta nativa se complementam.",
    { x: M, y: 1.55, w: CW, h: 1.0, fontSize: 24, color: C.background1 });
  const cw4 = (CW - 3 * 0.3) / 4;
  [["layers", "Framework", "quatro camadas com critérios verificáveis e regra de iteração"],
   ["book", "Catálogo", "19 consultas com antipadrão, na versão original e otimizada"],
   ["flask", "Protocolo", "critérios fixados antes da coleta, cache frio e quente, custo de escrita"],
   ["chart", "Evidência", "reescrita sem índice não basta; índice errado piora; ordem das colunas pesa"],
  ].forEach(([ic, h, b], i) => {
    g(i + 1); const x = M + i * (cw4 + 0.3);
    card(x, 2.95, cw4, 3.4, HEX.night);
    badge(x + 0.3, 3.25, 0.75, ic, HEX.teal);
    T(h, { x: x + 0.3, y: 4.2, w: cw4 - 0.6, h: 0.45, fontSize: 22, bold: true, color: C.background1 });
    T(b, { x: x + 0.3, y: 4.7, w: cw4 - 0.6, h: 1.5, fontSize: 17, color: C.background2 });
  });
  s.addNotes("(~1 min 30 s) Retomo o objetivo: propor um framework de quatro camadas e verificar se ele reduz as leituras lógicas em pelo menos 20%. Para o conjunto das 17 consultas, a hipótese foi confirmada, com redução mediana de 99,9%. Para uma consulta, S2, não foi confirmada na primeira volta, e isso está na conclusão do artigo como ressalva.\n\nAs contribuições são quatro. O framework, com um critério verificável em cada camada e uma regra de iteração. O catálogo, com 19 consultas em versão original e otimizada. O protocolo de medição, com critérios fixados antes da coleta, cache frio e quente separados e o custo de escrita incluído. E a evidência experimental.\n\nDessa evidência, três achados que eu levaria para a prática. Reescrever sem indexar não reduziu as leituras em duas das três classes com reescrita. Um índice que não cobre a consulta pode piorá-la: 2,06 vezes. E a ordem das colunas pesa: 75 vezes.\n\nE a lição de método: a ferramenta nativa viu o que eu não vi em S2 e S3, e eu vi o que ela não vê no SELECT *, que é o custo de manter o índice. Os dois enfoques se complementam.");

  slide("CONTEUDO", "Encerramento");
  s.addText("Trabalhos futuros", { placeholder: "title" });
  [["users", "Avaliar com desenvolvedores se a orientação do framework muda a escrita das consultas"],
   ["sliders", "Investigar a relação entre a seletividade das colunas e a magnitude do ganho"],
   ["cloud", "Generalizar o catálogo para outros dados, outros SGBDs e cargas concorrentes"],
   ["cogs", "Estudar a combinação do método manual com a sugestão nativa de índices"],
  ].forEach(([ic, t], i) => {
    g(i + 1); const y = 1.7 + i * 1.2;
    badge(M, y, 0.8, ic, HEX.teal);
    T(t, { x: M + 1.1, y, w: CW - 1.1, h: 0.8, fontSize: 22, valign: "middle" });
  });
  s.addNotes("(~1 min) Cada trabalho futuro responde a uma limitação que acabei de listar.\n\nPrimeiro, avaliar com desenvolvedores: o framework foi aplicado por mim, e a pergunta que realmente importa, se a orientação muda a forma como as pessoas escrevem consultas, continua aberta.\n\nSegundo, a relação entre seletividade e ganho. Tenho indícios, como a F4, de seletividade baixa, e a C4, em que o otimizador recusou o índice, mas com 17 consultas não dá para modelar essa relação.\n\nTerceiro, generalizar: outros dados, outros sistemas gerenciadores e, principalmente, carga concorrente, onde o custo de escrita passa a contar.\n\nQuarto, combinar o método manual com a sugestão nativa. S2 e S3 sugerem um passo concreto: usar a sugestão nativa como conferência do diagnóstico, antes de prescrever.\n\n(Lista ainda a validar com a orientadora: marcada como pendente no artigo.)");

  slide("CAPA", "Encerramento");
  s.addText("Obrigado", { placeholder: "title" });
  s.addText("Perguntas?", { placeholder: "sub" });
  s.addText([{ text: "Código, consultas e dados: " }, { text: "github.com/DouglasBarra/tcc_2026", options: { bold: true } }], { placeholder: "autor" });
  s.addNotes("(~15 s) Agradeço à professora Ana Cláudia pela orientação e à banca pela leitura. O código, as consultas e os dados brutos estão no repositório público indicado no slide. Fico à disposição para as perguntas.");

  // =====================================================================
  // APÊNDICE (slides de reserva para perguntas da banca)
  // =====================================================================
  pres.addSection({ title: "Apêndice" });
  const stat = (x, y, w, h, big, label, fill) => {
    card(x, y, w, h, fill);
    T(big, { x: x + 0.3, y: y + 0.3, w: w - 0.6, h: 1.0, fontSize: 44, bold: true, fontFace: "Cambria", color: C.background1 });
    T(label, { x: x + 0.3, y: y + 1.45, w: w - 0.6, h: h - 1.65, fontSize: 18, color: C.background1 });
  };
  const sw3 = (CW - 0.6) / 3;

  // A1 linha de base
  slide("APX", "Apêndice");
  s.addText("A1 · Por que partir só com a chave primária?", { placeholder: "title" });
  [["flask", HEX.teal, "Isola o antipadrão", "Cada consulta mede a prescrição sobre um problema conhecido, sem índices criados para outras consultas interferindo."],
   ["layers", HEX.night, "O índice sozinho não explica o ganho", "Índice isolado: 88,5%. Prescrição: 99,9%. A prescrição leu menos que o índice isolado em 11 das 12 consultas com reescrita."],
   ["eye", HEX.amber, "Os controles mostram o limite", "Em F5 e S5 o otimizador já neutraliza o antipadrão: F5 lê 50 páginas com o índice, com ou sem reescrita; em S5 a reescrita lê o mesmo que o original."],
  ].forEach(([ic, cor, h, b], i) => {
    const y = 1.65 + i * 1.5;
    badge(M, y, 0.8, ic, cor);
    T(h, { x: M + 1.1, y: y - 0.05, w: CW - 1.1, h: 0.45, fontSize: 22, bold: true });
    T(b, { x: M + 1.1, y: y + 0.42, w: CW - 1.1, h: 0.9, fontSize: 18, color: C.accent4 });
  });
  T("Num banco que já tem índices secundários, o espaço de ganho tende a ser menor; esse cenário não foi medido.",
    { x: M, y: 6.25, w: CW, h: 0.4, fontSize: 16, italic: true, color: C.accent4 });
  s.addNotes("Usar se a banca disser que a linha de base sem índices torna o ganho fácil. O argumento: o desenho isola o antipadrão; a decomposição mostra que não é só criar índice (88,5% contra 99,9%); e os controles F5 e S5 mostram os casos em que o otimizador já resolve. Fonte: artigo, seções 3.3 e 4.2; tab_bracos_quente.");

  // A2 regra de decisão
  slide("APX", "Apêndice");
  s.addText("A2 · Regra de decisão: magnitude e significância", { placeholder: "title" });
  const ax = M + 0.2, aw = CW - 0.4, ay = 2.95, px = (v) => ax + aw * v / 100;
  T("Redução mediana das leituras lógicas, 17 consultas principais", { x: M, y: 1.55, w: CW, h: 0.4, fontSize: 18, bold: true });
  s.addShape(pres.shapes.LINE, { x: ax, y: ay, w: aw, h: 0, line: { color: HEX.slate, width: 2 } });
  [0, 20, 40, 60, 80, 100].forEach((v) => {
    s.addShape(pres.shapes.LINE, { x: px(v), y: ay - 0.08, w: 0, h: 0.16, line: { color: HEX.slate, width: 1.5 } });
    T(v + "%", { x: px(v) - 0.4, y: ay + 0.15, w: 0.8, h: 0.3, fontSize: 15, align: "center", color: C.accent4 });
  });
  s.addShape(pres.shapes.LINE, { x: px(20), y: ay - 0.55, w: 0, h: 0.55, line: { color: HEX.amber, width: 3, dashType: "dash" } });
  T("limiar: 20%", { x: px(20) - 0.8, y: ay - 0.9, w: 1.6, h: 0.32, fontSize: 16, bold: true, align: "center", color: C.accent2 });
  s.addShape(pres.shapes.RECTANGLE, { x: px(99.0), y: ay - 0.12, w: px(100) - px(99.0) + 0.02, h: 0.24, fill: { color: HEX.sea }, line: { type: "none" } });
  s.addShape(pres.shapes.OVAL, { x: px(99.9) - 0.13, y: ay - 0.13, w: 0.26, h: 0.26, fill: { color: HEX.teal }, line: { type: "none" } });
  T("99,9% · IC95% [99,0; 100,0]", { x: px(100) - 3.2, y: ay - 0.9, w: 3.2, h: 0.32, fontSize: 16, bold: true, align: "right", color: C.accent1 });
  [[HEX.teal, "Magnitude", "Critério fixado antes da coleta: mediana ≥ 20%. O limite inferior do IC95% bootstrap, 99,0%, fica muito acima do limiar."],
   [HEX.night, "Significância", "Wilcoxon exato para amostras pareadas, por métrica, α = 0,05, com correção de Holm para as três métricas: p < 0,001."],
  ].forEach(([cor, h, b], i) => {
    const x = M + i * (CW / 2 + 0.15), w = CW / 2 - 0.15;
    card(x, 3.75, w, 2.0);
    s.addShape(pres.shapes.RECTANGLE, { x: x + 0.3, y: 4.05, w: 0.18, h: 0.18, fill: { color: cor }, line: { type: "none" } });
    T(h, { x: x + 0.6, y: 3.95, w: w - 0.9, h: 0.4, fontSize: 22, bold: true });
    T(b, { x: x + 0.3, y: 4.5, w: w - 0.6, h: 1.1, fontSize: 18 });
  });
  T("Por classe, com 4 ou 5 consultas, o menor p possível no Wilcoxon exato é 0,125 ou 0,0625: os testes por classe são exploratórios.",
    { x: M, y: 6.05, w: CW, h: 0.5, fontSize: 16, italic: true, color: C.accent4 });
  s.addNotes("Usar se perguntarem como um teste de diferença em relação a zero se liga ao limiar de 20%. O Wilcoxon responde se a redução generaliza entre as consultas; a magnitude é decidida pela mediana e pelo intervalo de confiança. Fonte: artigo, seção 3.5 e 4.3.");

  // A3 redução por consulta
  slide("APX", "Apêndice");
  s.addText("A3 · Redução das leituras lógicas, consulta a consulta", { placeholder: "title" });
  const BR = [["F1", 800856, 47], ["F2", 7405, 3], ["F3", 46704, 50], ["F4", 800856, 4839], ["F5*", 46704, 50],
    ["S1", 2409973, 24239], ["S2", 894264, 837274], ["S3", 1138570, 809506], ["S4", 808261, 22636], ["S5*", 13952, 9319],
    ["C1", 800856, 41], ["C2", 800856, 3], ["C3", 168857, 40], ["C4", 7405, 32],
    ["V1", 46704, 3], ["V2", 168857, 27], ["V3", 6547, 9], ["V4", 800856, 11], ["V5", 7405, 82]];
  const red = BR.map(([, o, p]) => Math.round((1 - p / o) * 1000) / 10);
  s.addChart(pres.charts.BAR, [{ name: "Redução", labels: BR.map((r) => r[0]), values: red }],
    Object.assign({}, chartBase, { x: M, y: 1.5, w: 8.6, h: 5.3, barDir: "col", barGapWidthPct: 35, catAxisLabelFontSize: 14, dataLabelFontSize: 12,
      dataLabelFormatCode: '0"%"', showLegend: false,
      chartColors: BR.map(([n], i) => (n.endsWith("*") ? HEX.grid : red[i] < 20 ? HEX.brick : red[i] < 90 ? HEX.amber : HEX.green)), invertedColors: undefined }));
  card(9.55, 1.7, 3.18, 4.9);
  T([{ text: "16 de 17", options: { bold: true, fontSize: 28, fontFace: "Cambria", color: C.accent1, breakLine: true } },
     { text: "consultas principais acima de 20%.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "S2: 6,4%. ", options: { bold: true, color: C.accent3 } }, { text: "S3: 28,9%.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "* Controles (F5, S5), fora do teste da hipótese.", options: { italic: true, color: C.accent4, fontSize: 16 } }],
    { x: 9.8, y: 1.95, w: 2.7, h: 4.4, fontSize: 18 });
  T("Mediana das leituras lógicas, cenário quente: 1 − prescrição/original.", { x: M, y: 6.75, w: 8.6, h: 0.25, fontSize: 14, italic: true, color: C.accent4 });
  s.addNotes("Usar se pedirem o resultado por consulta. Calculado da tabela de braços do artigo (tab_bracos_quente): 1 menos a razão entre a mediana da prescrição e a do original. Em S5 a redução de 33% vem do índice, não da reescrita.");

  // A4 sensibilidade
  slide("APX", "Apêndice");
  s.addText("A4 · Sensibilidade ao nível de compatibilidade 100", { placeholder: "title" });
  stat(M, 1.6, sw3, 2.6, "99,9%", "redução mediana no nível 100, estimador de cardinalidade legado (p < 0,001)", HEX.teal);
  stat(M + sw3 + 0.3, 1.6, sw3, 2.6, "51 de 56", "pares de consulta e variante com as mesmas leituras do nível 160 (diferença < 1%)", HEX.night);
  stat(M + 2 * (sw3 + 0.3), 1.6, sw3, 2.6, "35×", "mais páginas no original de S2 com o estimador legado: 31.451.276 contra 894.264", HEX.slate);
  card(M, 4.55, CW, 1.25, HEX.sand);
  T([{ text: "Leitura para S2: ", options: { bold: true } },
     { text: "no nível 100 a prescrição reduziu 97,3%. O ganho menor no nível 160 reflete um plano original já bem escolhido pelo estimador atual. As outras diferenças ficaram em S4 (índice isolado: 22.636 páginas, contra 13.875)." }],
    { x: M + 0.3, y: 4.8, w: CW - 0.6, h: 1.2, fontSize: 18 });
  s.addNotes("Usar se perguntarem sobre o estimador de cardinalidade ou sobre o nível de compatibilidade em que o conjunto é distribuído. Fonte: artigo, seção 4.5.");

  // A5 cache frio
  slide("APX", "Apêndice");
  s.addText("A5 · Cenário frio", { placeholder: "title" });
  stat(M, 1.6, sw3, 2.6, "99,9%", "redução mediana das leituras lógicas, IC95% [98,9; 100,0], p < 0,001", HEX.teal);
  stat(M + sw3 + 0.3, 1.6, sw3, 2.6, "99,1%", "no tempo de processamento e 99,2% no de execução (valores relativos)", HEX.night);
  stat(M + 2 * (sw3 + 0.3), 1.6, sw3, 2.6, "62,4%", "AP2 de novo com o menor efeito, IC95% [1,5; 98,5]", HEX.slate);
  card(M, 4.55, CW, 1.25, HEX.sand);
  T([{ text: "Ressalva: ", options: { bold: true } },
     { text: "Posts (6,7 GB) é maior que a memória do SQL Server (4.096 MB); o frio é frio para o SQL Server, não para o disco. R1 e R2 coincidiram em 48 dos 56 pares, e os demais diferiram até 2,6%." }],
    { x: M + 0.3, y: 4.8, w: CW - 0.6, h: 1.2, fontSize: 18 });
  s.addNotes("Usar se perguntarem por que a análise principal é no cenário quente. As leituras no frio variam com o pré-carregamento assíncrono (read-ahead), cerca de 12%, por isso o frio é reportado à parte. Fonte: artigo, seção 4.1 e tab_efeito_antipadrao_frio.");

  // tabelas
  const th = (t) => ({ text: t, options: { bold: true, color: HEX.white, fill: { color: HEX.deep }, align: "center" } });
  const tabOpts = (x, w, colW, fs = 11) => ({ x, y: 1.5, w, colW, fontSize: fs, fontFace: "Calibri", color: HEX.ink, rowH: 0.2, margin: [0.01, 0.05, 0.01, 0.05],
    border: { type: "solid", pt: 0.5, color: HEX.grid }, valign: "middle" });

  // A6 custo de escrita
  slide("APX", "Apêndice");
  s.addText("A6 · Custo de escrita por índice (bytes de log)", { placeholder: "title" });
  const ESC = [["Badges(UserId)", "1.914", "4,59", "2,83", "1,77"], ["Comments(PostId) +Score", "8.652", "1,26", "2,90", "1,27"],
    ["Comments(UserId)", "6.724", "1,86", "2,83", "1,26"], ["Comments(UserId) +PostId, Score", "10.560", "1,26", "2,96", "1,28"],
    ["Comments(UserId) +4 colunas †", "167.145", "1,90", "7,79", "1,99"], ["Posts(CreationDate)", "8.330", "1,06", "2,90", "1,07"],
    ["Posts(OwnerUserId)", "6.470", "1,68", "2,83", "1,07"], ["Posts(OwnerUserId) +Score, CreationDate", "12.023", "1,07", "3,03", "1,08"],
    ["Posts(OwnerUserId) +Score, ViewCount", "10.162", "1,06", "2,96", "1,07"], ["Posts(OwnerUserId, Score)", "8.333", "1,06", "2,90", "1,07"],
    ["Posts(Score, OwnerUserId)", "8.333", "1,06", "2,90", "1,07"], ["Posts(OwnerUserId) +18 colunas †", "863.949", "1,95", "27,7", "1,99"],
    ["Users(DisplayName) +Reputation", "1.282", "13,6", "2,82", "1,25"], ["Users(Location)", "847", "1,86", "2,98", "1,26"],
    ["Users(Location) +DisplayName, Reputation", "1.772", "14,1", "3,33", "1,30"], ["Users(Reputation) +DisplayName", "1.279", "13,9", "3,22", "1,25"],
    ["Users(Location) +12 colunas †", "7.354", "18,3", "8,56", "2,00"], ["Votes(CreationDate) +VoteTypeId", "27.638", "1,86", "2,96", "1,88"],
    ["Votes(PostId)", "17.589", "1,80", "2,83", "1,82"], ["Votes(PostId) +CreationDate", "27.624", "1,86", "2,96", "1,88"]];
  s.addTable([[th("Índice"), th("Págs."), th("INSERT"), th("UPDATE"), th("DELETE")],
    ...ESC.map((r) => r.map((c, j) => ({ text: c, options: { align: j ? "right" : "left", fill: { color: r[0].includes("†") ? HEX.sand : j % 2 ? HEX.white : HEX.white } } })))],
    tabOpts(M, 8.4, [4.2, 1.05, 1.05, 1.05, 1.05], 12));
  card(9.3, 1.5, 3.43, 5.04);
  T([{ text: "1 a 3×", options: { bold: true, fontSize: 28, fontFace: "Cambria", color: C.accent1, breakLine: true } },
     { text: "no log das escritas, na maioria dos índices do framework.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "INSERT: 4,59 a 14,1× ", options: { bold: true } }, { text: "em Badges e Users, tabelas de linha estreita.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "† Índices nativos: ", options: { bold: true, color: C.accent2 } }, { text: "UPDATE até 27,7×.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "Razão com/sem índice, mediana de 10 repetições de 1.000 linhas.", options: { italic: true, color: C.accent4, fontSize: 15 } }],
    { x: 9.55, y: 1.75, w: 2.95, h: 4.6, fontSize: 17 });
  s.addNotes("Usar se perguntarem se o custo de escrita compensa. O protocolo reporta o custo e não o julga. As razões de leituras lógicas de UPDATE e DELETE são altas porque a linha de base lê poucas páginas, por isso a comparação usa bytes de log. Fonte: tab_escrita_indices (rodada de escrita corrigida).");

  // A7 as 19 consultas
  slide("APX", "Apêndice");
  s.addText("A7 · As 19 consultas: leituras lógicas por variante", { placeholder: "title" });
  const fmt = (v) => (v == null ? "–" : v.toLocaleString("pt-BR"));
  const BQ = [["F1", "AP1", 800856, 800856, 8330, 47, null], ["F2", "AP1", 7405, 7405, 1282, 3, null], ["F3", "AP1", 46704, 46704, 27638, 50, null],
    ["F4", "AP1", 800856, 800856, 8330, 4839, null], ["F5*", "AP1", 46704, 46704, 50, 50, null], ["S1", "AP2", 2409973, 808261, 57988, 24239, null],
    ["S2", "AP2", 894264, 847560, 873692, 837274, 93431], ["S3", "AP2", 1138570, 969713, 818160, 809506, 337737], ["S4", "AP2", 808261, 808261, 13875, 22636, null],
    ["S5*", "AP2", 13952, 13952, 9319, 9319, 6570], ["C1", "AP3", 800856, 800856, 46157, 41, 2845], ["C2", "AP3", 800856, 800856, 227, 3, 14],
    ["C3", "AP3", 168857, 168857, 54311, 40, 615], ["C4", "AP3", 7405, 7405, 7405, 32, 164], ["V1", "AP4", 46704, null, null, 3, null],
    ["V2", "AP4", 168857, null, null, 27, null], ["V3", "AP4", 6547, null, null, 9, null], ["V4", "AP4", 800856, null, null, 11, null], ["V5", "AP4", 7405, null, null, 82, null]];
  s.addTable([[th("Consulta"), th("Classe"), th("Original"), th("Só reescrita"), th("Só índice"), th("Prescrição"), th("Nativo")],
    ...BQ.map((r) => r.map((c, j) => ({ text: j < 2 ? c : fmt(c), options: { align: j < 2 ? "left" : "right", bold: j === 5,
      italic: r[0].endsWith("*"), fill: { color: r[0] === "S2" || r[0] === "S3" ? HEX.rose : HEX.white } } })))],
    tabOpts(M, 9.2, [1.1, 1.0, 1.5, 1.5, 1.3, 1.4, 1.4], 12));
  card(10.1, 1.5, 2.63, 4.8);
  T([{ text: "Mediana das leituras lógicas, cenário quente.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "Prescrição: ", options: { bold: true } }, { text: "reescrita com índice (AP1 a AP3) ou só o índice (AP4).", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "–: braço inexistente ou sem sugestão nativa distinta.", options: { breakLine: true } },
     { text: " ", options: { fontSize: 8, breakLine: true } },
     { text: "* Controles.", options: { italic: true } }],
    { x: 10.3, y: 1.7, w: 2.25, h: 4.4, fontSize: 16, color: C.accent4 });
  s.addNotes("Usar se pedirem os números de uma consulta específica. Fonte: tab_bracos_quente (artigo, Apêndice A). Em destaque, S2 e S3, as duas em que a primeira volta da prescrição errou o alvo.");

  // versão curta: slides ocultos (continuam no arquivo; reexibir com o botão direito > Mostrar slide)
  const OCULTOS = [8, 9, 10, 11, 14, 17, 18, 28];
  if (!process.env.MOSTRAR_TODOS) OCULTOS.forEach((n) => { pres.slides[n - 1].hidden = true; });


  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("ok:", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
