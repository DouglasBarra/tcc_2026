# Profundidade de conteúdo para a apresentação do TCC

Propostas para `apresentacao/apresentacao.pptx` (29 slides). Nenhum arquivo do repositório foi alterado.

## Como ler este documento

**Siglas das fontes** (caminho relativo a `/Users/douglas.barra/Me/tcc_2026`; o número depois dos dois-pontos é a linha):

| Sigla | Arquivo |
|---|---|
| INT | `artigo/secoes/01-introducao.tex` |
| MM | `artigo/secoes/03-materiais-metodos.tex` |
| RD | `artigo/secoes/04-resultados-discussao.tex` |
| CON | `artigo/secoes/05-conclusao.tex` |
| PRE | `pratica/experimento/PRE-REGISTRO.md` (seção indicada) |
| CAT | `pratica/experimento/catalogo.toml` |
| BRA | `artigo/dados/r2/tabelas/tab_bracos_quente.tex` (Tabela do Apêndice A, leituras por variante) |
| EFE | `artigo/dados/r2/tabelas/tab_efeito_antipadrao_quente.tex` |
| TMP | `artigo/dados/r2/tabelas/tab_tempo_consulta_quente.tex` |
| ESC | `artigo/dados/r2/tabelas/tab_escrita_indices.tex` |
| AGG | `artigo/dados/r2/csv/aggregate.csv` |
| CMP | `artigo/dados/r2/csv/comparisons.csv` |
| DET | `artigo/dados/r2/csv/determinism.csv` |
| CRI | `artigo/dados/r2/criterios.json` |
| ANA | `pratica/nucleo/src/tcclab/analise.py` |
| PLA | `pratica/experimento/planos/<consulta>/*.sqlplan` |

**Marcas usadas:**

- **[fora do artigo]**: o fato existe nos CSV, no código ou nos planos, mas não está escrito no artigo. Você pode usar, mas saiba que está indo além do texto que a banca leu.
- **[derivado]**: conta feita por mim a partir de números do artigo (soma, divisão). Refaça a conta antes de falar.
- **[geral]**: conhecimento geral de SQL Server, sem número do experimento (página de 8 KB, árvore B). Não está no artigo; a base bibliográfica mais próxima são os dois livros de Fritchey de 2018 que estão em `artigo/referencias.bib` (chaves `fritchey2018qpt` e `fritchey2018plans`); confira no PDF qual saiu como 2018a e qual como 2018b antes de citar em voz alta.

**Tempo.** Os tempos anotados nos slides somam cerca de 31 minutos. Os roteiros abaixo respeitam o tempo de cada slide, a cerca de 140 palavras por minuto. O que não cabe está em "Se perguntarem". Se o regulamento da banca der 20 minutos, os candidatos a corte são os slides 9 a 11 (camadas, uma frase cada) e o 17 (arquitetura).

**Estado do deck.** Este documento foi escrito sobre a versão de 29 slides. Enquanto eu trabalhava, o gerador foi alterado pelo outro agente; a versão mais recente que conferi tem 36 slides. Diferenças que importam para ler as propostas:

- As propostas estão identificadas pelo **título** do slide; use o título, não o número. Na versão nova, "S2 e S3: o índice nativo achou o gargalo" passou a ser o slide 22 e "A reescrita sozinha não reduziu as leituras", o 23 (aqui aparecem como 23 e 22).
- O deck novo já tem um apêndice A1 a A7 (linha de base só com chave primária; regra de decisão; redução consulta a consulta; compatibilidade 100; cenário frio; custo de escrita; leituras por variante). Para não confundir, os meus slides de apoio se chamam **P1 a P6**. Sobreposição: P3 complementa o A2 existente, P4 o A6, P6 o A4 e o A5. Não têm equivalente no deck: **P1 (emulação), P2 (leituras ≠ tempo) e P5 (decomposição de S2 e pós-hoc)**.
- O deck novo adotou os termos do artigo, "tempo de processamento" e "tempo de execução". Nos roteiros abaixo eu escrevi "tempo de CPU" e "tempo decorrido"; ao colar, uniformize com o termo do slide.
- Já corrigidos na versão nova: a nota de "98,9% a 100%" (seção 5, item 5, primeiro ponto), a menção ao INSERT de Users e Badges na nota do custo de escrita (item 7) e "documento datado" no lugar de "pré-registro" na nota do slide "Objetivo e hipótese". Os demais itens da seção 5 continuavam valendo quando conferi.

**Leia primeiro a seção 5 (pontos fracos).** Três achados mudam o que se fala nos slides 15, 18 e 20, e os roteiros já estão escritos com a versão corrigida.

---

## 1. Roteiros por slide (notas do apresentador) e 2. Acréscimo no slide

Cada item traz: o roteiro falado, as fontes, o "Se perguntarem" e, quando ajuda, **um** acréscimo curto no slide (no máximo 12 palavras).

### Slide 1 — "Boas práticas de indexação e otimização de consultas em SQL Server" (~30 s)

**Roteiro.** Boa noite. Meu nome é Douglas Barra, e este é o meu trabalho de conclusão, orientado pela professora Ana Cláudia Garcia Barbosa. O tema é simples de enunciar: como escrever consultas SQL que leiam menos dados. A pergunta que me interessou foi outra: como saber, com medida e não com opinião, se uma boa prática de fato funcionou. Por isso o subtítulo fala em métricas de performance.

**Fontes.** Título e problema de pesquisa: INT:38.

**Acréscimo no slide.** Nenhum.

### Slide 2 — "Quem escreve a consulta fica sem orientação" (~1 min 30 s)

**Roteiro.** O ponto de partida é um dado da engenharia de software. Costa et al. (2023) analisaram relatos de problema de 20 projetos de código aberto da Apache e viram que os relatos ligados a SQL recebem, com mais frequência, as classificações mais altas de esforço. Os próprios autores avisam que a diferença no tempo de resolução é pequena, então eu uso o dado como indício, não como prova.

O segundo ponto: a consulta é aceita quando devolve o resultado certo. Ninguém reprova uma consulta porque ela leu a tabela inteira para devolver sete linhas. O custo só aparece em produção, quando o volume cresce.

O terceiro: as ferramentas automáticas de ajuste de índice chegam nesse momento, depois. Elas recebem a consulta pronta e propõem um índice. Não dizem a quem escreveu por que aquela forma de escrever saiu cara. A lacuna, portanto, está no momento da escrita. É ali que este trabalho atua.

**Fontes.** Costa et al. (2023) e a ressalva dos autores: INT:14. Correção acima do desempenho: INT:14. Ferramentas automáticas depois da escrita: INT:36, INT:38.

**Se perguntarem.** "Sete linhas" é o caso da consulta V1 (7 linhas em 10,1 milhões; CAT, consulta V1).

**Acréscimo no slide.** Nenhum (o slide já está cheio).

### Slide 3 — "Os trabalhos correlatos atuam depois da escrita" (~1 min 30 s)

**Roteiro.** Revisei oito trabalhos, quatro internacionais e quatro nacionais, e agrupei pelo ponto em que cada um atua.

Leis e Kuschewski (2021) atuam na infraestrutura: qual instância de nuvem contratar. Gretscher e Dittrich (2025) atuam dentro do otimizador, na visão de quem constrói o banco de dados. O grupo maior automatiza o ajuste de índices e a sintonia: o levantamento de Wu et al. (2024), a redução de carga de Brucato et al. (2024) e os três trabalhos brasileiros com ontologias, Marins et al. (2021), Perciliano et al. (2021) e Oliveira et al. (2022). O mais próximo do meu é Araújo et al. (2014), o ARe-SQL, que reescreve consultas automaticamente com 11 heurísticas, mas não liga a reescrita à estratégia de indexação.

O que todos têm em comum: a consulta já está escrita quando a solução entra. Entre esses oito, não encontrei um método manual e iterativo, para o desenvolvedor, que relacione antipadrão, índice e medida. Digo "entre esses oito" de propósito: é uma lacuna em relação aos trabalhos analisados, não uma afirmação sobre toda a literatura.

**Fontes.** INT:26–34; lacuna com a ressalva "entre os trabalhos analisados": INT:38 e INT:42; quadro comparativo: RD:63–90.

**Se perguntarem.** Como os resultados conversam com cada trabalho: RD:92–94 (por exemplo, Araújo et al. relataram até 92,5% com reescrita; aqui a reescrita isolada deu 66,5% no melhor caso e 0% em duas classes, com a ressalva de que a métrica deles pode ser outra).

**Acréscimo no slide.** Trocar "nenhum dos oito trabalhos" por "entre os oito trabalhos analisados, nenhum" (mesma faixa, sem linha nova).

### Slide 4 — "Objetivo e hipótese" (~1 min)

**Roteiro.** O objetivo é propor um framework de quatro camadas que organize práticas de indexação e de reescrita no SQL Server. A palavra importante é "organize": as práticas já existem na literatura; o que proponho é a ordem de aplicação e o critério de verificação.

A hipótese precisa ser falseável, então tem número: as recomendações reduzem em pelo menos 20% a mediana das leituras lógicas. Esse limiar e as regras de análise foram escritos em um documento datado de 25 de outubro, antes da coleta principal, justamente para eu não poder ajustar o critério depois de ver o resultado. Os 20% são um parâmetro do projeto, não uma constante da literatura; o que importa é que ele foi fixado antes.

Antes do método, três conceitos rápidos, que sustentam o resto.

**Fontes.** Objetivo: INT:40. Hipótese operacional: MM:25. Registro em 25/10/2026: MM:90; PRE seção 1 ("H1 (do projeto, parametrizável)") e seção 4 (limiares não mudam depois da coleta).

**Se perguntarem.** "Por que 20%?": ver pergunta 2 da seção 4. Não existe justificativa na literatura para o valor, e o artigo ainda marca o limiar como pendente de confirmação com a orientadora (INT:38). Não invente uma origem.

**Acréscimo no slide.** Nenhum.

### Slide 5 — "Leitura lógica: a unidade de medida do trabalho" (~1 min)

**Roteiro.** O SQL Server guarda dados em páginas. Toda página que a consulta precisa passa pela memória do servidor, o buffer pool, e cada passagem conta como uma leitura lógica. Se a página não estava na memória, ela vem do disco, e isso é a leitura física.

Por que essa é a métrica principal e não o tempo? Por três razões. Primeiro, ela mede o trabalho que o plano de execução exige, e não a velocidade da máquina. Segundo, ela é repetível: no meu experimento, o valor foi idêntico entre as repetições em 138 dos 150 grupos medidos, enquanto os tempos variaram. Terceiro, o meu ambiente é emulado, então o tempo absoluto não vale para comparação com outros trabalhos, e a contagem de páginas vale.

Uma ressalva honesta: leitura lógica não depende do hardware, mas depende do plano. Se o otimizador escolhe outro plano, o número muda.

**Fontes.** Definição e escolha como métrica principal: MM:102 (com Rusanu, 2014) e INT:16. 138 de 150 grupos: RD:19 e DET. Emulação: MM:82. Página de 8 KB: [geral].

**Se perguntarem.** Exemplo de dependência do plano: a consulta S2 original leu 894.264 páginas com o estimador de cardinalidade atual e 31.451.276 com o legado, 35 vezes mais, na mesma máquina e com os mesmos dados (RD:57).

**Acréscimo no slide.** "Idêntica entre repetições em 138 de 150 grupos medidos." (8 palavras; RD:19)

### Slide 6 — "Varredura × busca no índice" (~1 min)

**Roteiro.** Sem um índice na coluna do filtro, o SQL Server só tem um caminho: ler todas as páginas da tabela e testar linha por linha. É a varredura.

O índice é uma árvore B: uma cópia ordenada de algumas colunas, com uma raiz, níveis intermediários e folhas. Como está ordenada, o servidor desce da raiz até o primeiro valor que interessa e lê só as folhas daquele trecho. O custo deixa de ser proporcional ao tamanho da tabela e passa a ser proporcional à altura da árvore mais o tamanho do trecho pedido.

Na consulta F1, que conta as postagens de um mês, a tabela Posts tem 800.856 páginas. Com a prescrição, a consulta leu 47. O mês pedido é meio por cento das linhas, e só esse trecho do índice foi lido.

**Fontes.** F1, 800.856 → 47: RD:25 e BRA. F1 filtra um mês, 0,52% das linhas: CAT, consulta F1. Estrutura da árvore B: [geral]; papel do índice: INT:20.

**Se perguntarem.** As tabelas têm o índice clusterizado da chave primária (MM:81); a "varredura da tabela" é, tecnicamente, uma varredura do índice clusterizado (operador Clustered Index Scan em PLA/F1/original.real.sqlplan [fora do artigo]).

**Acréscimo no slide.** "Custo da busca: altura da árvore + trecho pedido." (8 palavras; [geral])

### Slide 7 — "Índice que cobre a consulta" (~1 min)

**Roteiro.** Um índice só com a chave resolve metade do problema: ele acha as linhas, mas não tem as outras colunas. Para cada linha encontrada, o servidor volta à tabela buscar o resto. Essa volta é o key lookup, e ela custa algumas leituras por linha.

Na consulta C1, são 11.354 linhas. Com o índice só na chave e o SELECT * mantido, a consulta leu 46.157 páginas: já é 94,2% menos que a varredura, mas são cerca de quatro leituras por linha. Com a consulta pedindo só as três colunas necessárias e um índice que as inclui, com INCLUDE, a resposta sai inteira do índice: 41 páginas.

Isso explica por que o SELECT * é um antipadrão de desempenho: ele pede todas as colunas, e nenhum índice estreito consegue cobrir.

**Fontes.** C1: 46.157 (só índice) e 41 (prescrição): BRA e RD:29. 11.354 linhas: CAT, consulta C1. "Cerca de quatro leituras por linha": [derivado] 46.157 ÷ 11.354 ≈ 4,07. Mecanismo do key lookup: MM:70 (Tabela do catálogo, AP3).

**Se perguntarem.** O key lookup tem um ponto de virada. Em C4 (3.656 linhas, 1,2% da tabela), o otimizador ignorou o índice só na chave e manteve a varredura, 7.405 páginas, porque estimou que as idas à tabela custariam mais (RD:29; BRA).

**Acréscimo no slide.** "Só na chave: ~4 leituras por linha (46.157 páginas em C1)." (10 palavras; [derivado] de BRA)

### Slide 8 — "Framework de quatro camadas" / Diagnóstico (~40 s)

**Roteiro.** O framework tem quatro camadas, e cada uma entrega algo verificável para a seguinte. A primeira é o diagnóstico. Ela não começa por opinião sobre o texto da consulta; começa pelo plano de execução, que é o que o servidor de fato faz. Procuro três sinais: varredura completa, função aplicada à coluna filtrada e subconsulta correlacionada. A saída é uma evidência com nome: qual antipadrão, em qual operador do plano.

**Fontes.** MM:46.

**Se perguntarem.** O diagnóstico também foi implementado como um detector automático (`tcclab/diagnostico.py`) e avaliado em 13 consultas separadas, mas isso não entrou no artigo (PRE seção 5) [fora do artigo]. Só mencione se a banca perguntar por automação.

**Acréscimo no slide.** Nenhum.

### Slide 9 — "Framework de quatro camadas" / Análise (~40 s)

**Roteiro.** A segunda camada pergunta por que o plano é ruim. Há duas causas possíveis, e a correção muda conforme a causa: ou falta um índice, ou o índice existe e a consulta não consegue usá-lo. Aqui entra a seletividade, que é a fração das linhas que o filtro seleciona: quanto menor a fração, mais o índice ajuda. E entra o outro lado da conta, o custo que o índice impõe a cada INSERT, UPDATE e DELETE.

**Fontes.** MM:48; seletividade e custo de manutenção: INT:20.

**Acréscimo no slide.** Nenhum.

### Slide 10 — "Framework de quatro camadas" / Prescrição (~40 s)

**Roteiro.** A terceira camada é a recomendação concreta: reescrever a consulta, criar ou ajustar o índice, ou as duas coisas. O que a distingue de um conselho genérico é a justificativa: a ordem das colunas do índice precisa ser explicada. A regra que usei é igualdade antes de intervalo, e mais adiante mostro o que acontece quando ela é invertida: 75 vezes mais leituras.

**Fontes.** MM:50; regra de igualdade antes de intervalo: MM:72 (catálogo, AP4); 75 vezes: RD:45.

**Acréscimo no slide.** Nenhum.

### Slide 11 — "Framework de quatro camadas" / Validação (~40 s)

**Roteiro.** A quarta camada é a que impede o framework de virar uma lista de boas intenções. Ela mede antes e depois em três métricas: leituras lógicas, tempo de CPU e tempo decorrido. Mede também o que o índice custa nas escritas. E compara o resultado com o índice que o próprio SQL Server sugere, para saber se o método manual ganhou, empatou ou perdeu da ferramenta. Em duas consultas ele perdeu, e eu mostro.

**Fontes.** MM:52; S2 e S3 em que o nativo foi melhor: RD:49.

**Acréscimo no slide.** Nenhum.

### Slide 12 — "Framework de quatro camadas" / ciclo de iteração (~40 s)

**Roteiro.** O processo é um ciclo. Há duas condições de retorno ao diagnóstico, definidas antes da coleta: a redução ficar abaixo de 20%, ou a prescrição aumentar as leituras da própria consulta. A primeira condição disparou no experimento: a consulta S2 reduziu só 6,4% e voltou ao diagnóstico. Esse caso é a parte mais instrutiva do trabalho e está nos resultados.

**Fontes.** MM:29 e MM:52; definição de efeito colateral como razão maior que 1: PRE seção 1 (último item); S2 com 6,4%: RD:27.

**Acréscimo no slide.** Nenhum.

### Slide 13 — "Catálogo: quatro antipadrões, 19 consultas" (~1 min 30 s)

**Roteiro.** O catálogo tem quatro classes, escolhidas por dois critérios: aparecem com frequência na literatura e têm correção conhecida. Assim o experimento testa o método, não a minha criatividade para inventar correções.

AP1, letra F: função aplicada à coluna do filtro. AP2, letra S: subconsulta correlacionada. AP3, letra C: SELECT * sem necessidade. AP4, letra V: varredura por falta de índice.

São 19 consultas. Nas três primeiras classes, cada consulta tem a versão original e a reescrita, e eu só aceito a reescrita se as duas devolverem o mesmo conjunto de linhas; isso foi conferido nas 14 consultas que têm reescrita. Na classe V não há reescrita: a prescrição é só o índice.

Duas das 19 são controles, F5 e S5, designados antes da coleta. São casos em que eu esperava que o otimizador neutralizasse o antipadrão sozinho. Eles servem para mostrar o limite do catálogo: nem todo antipadrão no texto vira problema no plano. Os parâmetros são valores fixos, para que o plano não mude entre execuções.

Os próximos dois slides explicam por que AP1 e AP2 custam caro.

**Fontes.** Critérios de escolha das classes, nomenclatura e controles: MM:56. Equivalência nas 14 consultas com reescrita: RD:17; verificação por conjunto de linhas: MM:94. Classe V sem reescrita: MM:104 e CAT. Parâmetros literais fixos: CAT, cabeçalho ("sem parameter sniffing") [fora do artigo].

**Se perguntarem.** As consultas cobrem três faixas de seletividade (alta, menos de 1% das linhas; média, 1% a 20%; baixa, mais de 20%): CAT, cabeçalho [fora do artigo]. São 12 de seletividade alta, 4 de média e 1 de baixa entre as 17 principais (AGG, estrato "seletividade") [fora do artigo].

**Acréscimo no slide.** Na faixa inferior, trocar "Cada consulta tem a versão original e a otimizada" por "14 consultas têm reescrita equivalente; na classe V, só o índice" (11 palavras; RD:17).

### Slide 14 — "AP1: a função esconde a coluna do índice" (~1 min)

**Roteiro.** O índice está ordenado pelo valor da coluna, a data completa. Quando o filtro é YEAR da data igual a 2010, o que se compara é o resultado de uma função, e o índice não está ordenado por esse resultado. O servidor não tem como descer a árvore: calcula a função em todas as entradas. O nome técnico é predicado não sargável, isto é, que não serve de argumento de busca.

Reescrito como intervalo, maior ou igual a primeiro de janeiro e menor que primeiro de janeiro do ano seguinte, a coluna fica intacta e a busca vai direto ao trecho.

Os números separam as duas contribuições. Só a reescrita, sem índice: nada muda, 800.856 páginas. Só o índice, com a função mantida: 8.330 páginas, porque o servidor varre o índice inteiro, que é estreito. As duas juntas: 47. A reescrita é o que transforma a varredura do índice em busca.

**Fontes.** Mecanismo: MM:66 (catálogo, AP1). F1: 800.856 / 800.856 / 8.330 / 47: BRA. O índice de Posts(CreationDate) ocupa 8.330 páginas: RD:25 e ESC. "Não sargável": termo usado em CAT (cabeçalho) e não no artigo [fora do artigo].

**Se perguntarem.** (a) Nem toda função impede a busca: no controle F5, com CONVERT da coluna para data, o otimizador aproveitou o índice sem reescrita, 50 páginas nas duas variantes (RD:39). (b) O exemplo do slide, YEAR = 2010, é a consulta F4, de seletividade baixa (58% das linhas): mesmo com a busca, ela lê 4.839 páginas, e o ganho de 99,4% vem de o índice ser estreito, não da seletividade (RD:25).

**Acréscimo no slide.** "F1: só reescrita 800.856 · só índice 8.330 · as duas 47 páginas." (11 palavras; BRA)

### Slide 15 — "AP2: subconsulta correlacionada × junção" (~1 min)

**Roteiro.** Pela definição da linguagem, a subconsulta correlacionada é avaliada para cada linha da consulta externa, e a literatura aponta que isso pode crescer de forma quadrática. A junção com GROUP BY calcula tudo em uma passada.

Mas o que o servidor executa não é o texto: é o plano. E aqui os planos medidos contam uma história mais fina. O otimizador do SQL Server 2022 já converteu cada subconsulta em junção por conta própria. O que ele não fez foi juntar subconsultas repetidas sobre a mesma tabela. Na consulta S1, que tem três subconsultas sobre Posts, o plano original varreu Posts três vezes. A reescrita reduziu para uma varredura: de 2,4 milhões de páginas para 808 mil.

Então, neste ambiente, o custo de AP2 foi uma varredura por subconsulta, e não uma execução por linha. No controle S5, com uma subconsulta só, a reescrita produziu o mesmo plano do original.

**Fontes.** Semântica e crescimento quadrático: INT:22 e MM:68 (Neumann, 2025). S1: 2.409.973 (original) e 808.261 (só reescrita): BRA. S5 com plano idêntico: RD:39. Subconsultas múltiplas não convertidas em uma só: RD:94. "Varreu Posts três vezes": [derivado] 3 × 800.856 + 7.405 (Users) = 2.409.973, exato; e 800.856 + 7.405 = 808.261, exato. Planos originais de S1, S2 e S3 só com Hash Match e Clustered Index Scan, cada operador executado uma vez: PLA/S1, S2, S3/original.real.sqlplan [fora do artigo].

**Se perguntarem.** A execução linha a linha apareceu, sim, mas com o estimador de cardinalidade legado: no nível de compatibilidade 100, o plano original de S2 usou laço aninhado com 11.354 execuções do lado interno e leu 31.451.276 páginas (RD:57; plano em `pratica/experimento/resultados/r2-compat100/tcclab_planos/de928c47cc6775bb.sqlplan` [fora do artigo]). Saiba o que foi lido: dessas páginas, 30.557.012 são de uma tabela de trabalho temporária (Worktable, do operador Index Spool), consultada 11.354 vezes; Posts respondeu por 800.856 e Votes por 93.408 (tabela `measurement_io` do SQLite da rodada `r2-compat100`) [fora do artigo]. Ou seja, o servidor não releu Votes a cada linha; ele montou uma estrutura temporária e a consultou linha a linha. Guarde esse dado: ele responde à pergunta "então a literatura está errada?". Não está; o otimizador atual é que evita o pior caso.

**Acréscimo no slide.** Trocar "uma nova leitura de Posts para cada linha externa" por "S1 original: três varreduras de Posts, uma por subconsulta" (9 palavras; [derivado] de BRA).

### Slide 16 — "Dados e ambiente" (~1 min)

**Roteiro.** Os dados são reais: o Stack Overflow de 2008 a 2010, na cópia mantida por Brent Ozar, com licença CC BY-SA. São nove tabelas e 19,3 milhões de linhas. Todas partem só com o índice da chave primária, então a linha de base é um banco sem índices secundários.

O servidor é o SQL Server 2022 Developer em contêiner, com a imagem fixada por digest, para que a versão seja reproduzível.

Fixei o paralelismo em 1 por duas razões medidas: em planos paralelos, as leituras de uma mesma consulta variaram até 2% entre execuções idênticas, e só em plano serial o tempo de CPU é comparável ao tempo decorrido. O preço é que o plano serial pode não ser o que o servidor escolheria sozinho.

A imagem é amd64 e a máquina é Apple Silicon, então houve emulação. Por isso os tempos são relativos, e quem decide a hipótese são as leituras lógicas.

**Fontes.** Dados, tabelas, licença, índices: MM:81. Versão, digest, emulação, memória, MAXDOP e seus motivos: MM:82. Limitação do plano serial: RD:98 e PRE seção 2.

**Se perguntarem.** Memória: 4.096 MB para o SQL Server, e Posts tem 6,7 GB; a tabela não cabe na memória (MM:82; RD:98). Nível de compatibilidade 160, com rodada de sensibilidade em 100 (MM:82).

**Acréscimo no slide.** Nenhum.

### Slide 17 — "Arquitetura do ambiente experimental" (~1 min 30 s)

**Roteiro.** À esquerda, o SQL Server no contêiner. O banco original gerou uma cópia de segurança, com o hash SHA-256 registrado. Cada consulta do experimento começa restaurando um clone dessa cópia. A razão é isolamento: os índices e as estatísticas criados para uma consulta não podem contaminar a seguinte. Todas partem do mesmo estado.

À direita, a ferramenta que escrevi em Python. Ela existe por necessidade, porque o Management Studio não roda no macOS, mas trouxe uma vantagem de método. A ferramenta lê o catálogo, executa cada variante, coleta as métricas e grava tudo em um arquivo SQLite. As tabelas e as figuras do artigo são geradas desse arquivo por script, sem digitação.

Isso tem uma consequência prática para a banca: as tabelas podem ser refeitas a partir dos dados brutos, e o repositório é público. A interface web só lê os resultados; ela não participa da medição.

**Fontes.** Cópia de segurança com SHA-256 e clone por consulta: MM:81. Ferramenta, driver, SQLite, geração por script, repositório público: MM:84. Existe também uma lista que liga cada número das tabelas ao experimento e à execução: `artigo/dados/r2/numeros-do-artigo.md` (colunas "experimento(s)" e "run_id(s)") [fora do artigo].

**Cuidado.** Não diga "todo número do artigo é rastreável" nem "nada foi copiado à mão". Os números do texto corrido foram transcritos (comentário no cabeçalho de RD, linhas 3–5), e há pelo menos um deslize de transcrição (seção 5, item 15). A segunda volta e o custo de escrita vêm de arquivos SQLite separados (`resultados/iteracao2/` e `resultados/escrita-corrigida/`).

**Acréscimo no slide.** "Tabelas e figuras do artigo geradas por script, sem digitação." (10 palavras; MM:84)

### Slide 18 — "Três canais de medição independentes" (~1 min)

**Roteiro.** Um instrumento só pode errar sem que ninguém perceba. Por isso cada execução é medida por três caminhos de coleta diferentes: as mensagens de STATISTICS IO e TIME, que o servidor devolve à sessão; o plano de execução real, em XML, que traz os contadores por operador; e as visões do servidor, a DMV e o Query Store, que agregam as execuções.

Nos testes preliminares, os três deram o mesmo número de leituras lógicas. Não é uma prova de que o número está certo em sentido absoluto, porque os três leem contadores do mesmo motor. É uma prova de que a minha ferramenta não está lendo errado, que era o risco de usar um instrumento próprio.

Um detalhe de resolução: o STATISTICS TIME arredonda para milissegundos, e consultas rápidas dão zero. Por isso a ferramenta também lê os tempos da DMV em microssegundos, logo após cada execução.

**Fontes.** Três canais e a concordância nos testes preliminares: MM:98. Driver independente do idioma: MM:84.

**Atenção (ver seção 5, item 2).** O artigo (MM:98) e o slide dizem que os tempos **analisados** vêm da DMV em microssegundos. Os arquivos da análise indicam outra coisa: o teste estatístico usou `cpu_ms` e `elapsed_ms` (CRI, campo `metricas_teste`), e a tabela de tempos traz medianas iguais a zero com a nota "resolução de 1 ms: razão com piso de 0,5" (TMP, rodapé). O roteiro acima diz apenas que a ferramenta **lê** os microssegundos, o que é verdade (CMP tem `cpu_us` e `elapsed_us`). Confirme com os dados antes de afirmar qual canal foi analisado.

**Acréscimo no slide.** Nenhum; antes, corrigir a frase "os tempos analisados vêm da DMV, em microssegundos" (seção 5, item 2).

### Slide 19 — "Protocolo de medição: antes e depois, pareado" (~1 min 30 s)

**Roteiro.** O desenho é pareado: cada consulta é o controle de si mesma. Assim, a diferença entre consultas, que é enorme, não entra na comparação.

A ordem é ABA: meço o original, depois as variantes, depois o original de novo. Se as duas medições do original diferirem em mais de 25% no tempo de CPU, o ambiente mudou no meio do caminho, e na segunda rodada a consulta foi repetida. Isso aconteceu uma vez, com a F3. O ABA detecta a deriva; ele não a elimina.

Antes de cada bloco, três passos, cada um com um motivo. Criar o índice da variante. Atualizar as estatísticas com leitura completa, para o otimizador decidir com a informação certa e eu não confundir antipadrão com estatística desatualizada. E limpar o cache de planos, para que o plano seja compilado já com o índice presente.

São duas execuções de aquecimento, 20 repetições com cache quente e 8 com cache frio. E duas rodadas completas: a primeira com a máquina em uso, a segunda sem outra carga. As medianas de leituras lógicas no cache quente foram as mesmas nas duas, em todos os 56 pares de consulta e variante. É a evidência mais forte de que a métrica principal não depende do ruído da máquina.

**Fontes.** Pareamento, ABA, 25% sobre a mediana do tempo de processamento, repetições: MM:88. Rodadas e regra de repetição só na R2: MM:90; F3 repetida: RD:43. Passos antes de cada bloco: MM:94. 56 de 56 pares no quente; 48 de 56 no frio, com diferença de até 2,6%: RD:19. ABA detecta e não elimina: RD:98.

**Se perguntarem.** Por que 20 e 8 repetições: o plano inicial era 30 e 10, reduzido antes da coleta porque a rodada levaria mais de 6 horas; a justificativa está registrada (PRE seção 3) [fora do artigo]. O braço de contraexemplo de S1 usou 3 repetições no quente, exceção declarada antes da coleta (PRE seção 3; CAT, consulta S1) [fora do artigo].

**Acréscimo no slide.** "R1 = R2 nas leituras lógicas: 56 de 56 pares." (9 palavras; RD:19)

### Slide 20 — "A hipótese foi confirmada para o conjunto" (~1 min 30 s)

**Roteiro.** O resultado central. Nas 17 consultas principais, a redução mediana das leituras lógicas foi de 99,9%. O limiar era 20%.

Preciso ser exato sobre o que cada número diz. O teste de Wilcoxon responde a uma pergunta: há mudança sistemática entre antes e depois? A resposta é sim, com p menor que 0,001. Como as 17 consultas reduziram, esse é o menor p que o teste exato consegue produzir com 17 pares. O limiar de 20% é outra coisa: é uma regra sobre a mediana, fixada antes. E ela é atendida com folga: o intervalo de confiança de 95% vai de 99,0% a 100%, e o limite de baixo está muito acima de 20.

Por que essas escolhas? Wilcoxon, porque são só 17 pares e porque ele usa postos: duas consultas muito diferentes das outras, como S2 e S3, não dominam o resultado. E a escolha foi fixada antes de ver os dados. Holm, porque testei três métricas e quis controlar o erro do conjunto. Bootstrap, porque não existe fórmula simples para o intervalo de uma mediana de razões.

Individualmente, 16 das 17 atingiram o limiar. A exceção é a S2, com 6,4%.

Nos tempos, a redução mediana foi de 99,0% nas duas métricas, mas são valores relativos, por causa da emulação.

**Fontes.** 99,9%, p, Holm, 16 de 17, S2 6,4%, tempos 99,0%: RD:43; EFE. IC95% [99,0; 100,0]: EFE. Teste pareado entre consultas, α = 0,05, Holm para três métricas: MM:104. Teste bilateral sobre o logaritmo da razão, H0: mediana do log igual a zero: EFE (rodapé da tabela) e ANA:210–237. Bootstrap percentil com 10.000 reamostragens e semente fixa: PRE seção 1; CRI [fora do artigo]. "Menor p possível com 17 pares": p bruto = 0,0000153 = 2/2^17 e p de Holm = 0,0000458 (AGG, linha "principal, quente, todas, logical_reads", colunas `p_bruto`, `p_holm` e `p_minimo`) [fora do artigo].

**Se perguntarem.** (a) Com os dois controles, n = 19: a mediana continua 99,9% (RD:43). (b) Sem os valores atípicos, o resultado das leituras é o mesmo (AGG, análise "sem_atipicos") [fora do artigo]. (c) No cache frio: 99,9%, IC [98,9; 100,0] (`artigo/dados/r2/tabelas/tab_efeito_antipadrao_frio.tex`). (d) Normalidade: o teste de Shapiro-Wilk sobre o log das razões das 17 consultas não rejeitou a normalidade (p = 0,707; AGG, coluna `shapiro_p_lograzao`) [fora do artigo]. Portanto não diga que os dados "não são normais"; o argumento a favor do Wilcoxon é a amostra pequena, a robustez e a escolha prévia. (e) A unidade de análise é a consulta, um número por consulta; as 20 repetições medem o ruído de cada consulta e não entram como n do teste (ANA:6–8) [fora do artigo].

**Acréscimo no slide.** "Limite inferior do IC95%: 99,0%, muito acima do limiar de 20%." (11 palavras; EFE)

### Slide 21 — "A subconsulta correlacionada teve o menor efeito" (~1 min)

**Roteiro.** Por classe, três das quatro ficaram no teto: em função, SELECT * e varredura, cada consulta reduziu entre 98,9% e 100%.

A subconsulta correlacionada é a exceção, com mediana de 63,1%. Esse número pede cuidado. A classe tem quatro consultas, com reduções de 99,0%, 97,2%, 28,9% e 6,4%. A mediana de quatro valores é o ponto médio dos dois do meio: 63,1% não é o resultado de nenhuma consulta. E o intervalo, de 6,4% a 99,0%, é simplesmente o menor e o maior valor. Com quatro pares, o menor p possível no Wilcoxon é 0,125, então o teste por classe não tem como rejeitar nada. Por isso digo que a análise por classe é exploratória.

O que a classe mostra, de fato, é heterogeneidade: duas consultas quase perfeitas e duas em que a prescrição errou o alvo. O porquê está logo adiante.

**Fontes.** Medianas por classe e IC de AP2: EFE; CON:13. Reduções por consulta de AP2: [derivado] de BRA (S1 24.239/2.409.973; S4 22.636/808.261; S3 e S2 em RD:27). Faixas por classe: F 99,4% a 100% (RD:25), C 99,6% a 100% (RD:29), V 98,9% (V5) a 100% (RD:29). p mínimo de 0,125 com n = 4 e marca de exploratório: EFE (rodapé †). IC marcado como não confiável com menos de 6 consultas: AGG, coluna `ic_confiavel` [fora do artigo].

**Se perguntarem.** Nos tempos, AP2 também teve o menor efeito: 52,2% de CPU e 51,6% de decorrido (CON:13; EFE).

**Atenção.** A nota atual do slide diz "entre 99,4% e 100%"; o correto é 98,9% a 100% (V5 leu 82 de 7.405 páginas; BRA; RD:29).

**Acréscimo no slide.** "Por consulta: S1 99,0% · S4 97,2% · S3 28,9% · S2 6,4%." (11 palavras; [derivado] de BRA e RD:27)

### Slide 22 — "A reescrita sozinha não reduziu as leituras" (~1 min)

**Roteiro.** Este slide separa as duas recomendações nas 12 consultas que têm reescrita.

A reescrita isolada teve mediana de zero. Em função e em SELECT *, ela não mudou uma página sequer, e o motivo é mecânico: sem índice, o único caminho de acesso continua sendo a varredura. A reescrita não cria um caminho; ela libera o uso de um caminho que ainda não existe. A exceção é a subconsulta correlacionada: em S1, a reescrita sozinha reduziu 66,5%, porque trocou três varreduras por uma.

O índice isolado teve mediana de 88,5%. Parece que ele faz quase tudo, mas olhem a F3: com a função DATEDIFF mantida, o índice reduziu só 40,8%, porque o servidor percorre o índice inteiro em vez de buscar.

A combinação leu menos que o índice isolado em 11 das 12. A conclusão prática: as duas recomendações não são alternativas; uma habilita a outra.

**Fontes.** Medianas 0% e 88,5%, 11 de 12, exceção S4: RD:45. Reescrita sem efeito em F e C: RD:25 e RD:29. S1 com 66,5% só de reescrita: RD:27. F3 com 40,8% e o motivo: RD:25. n = 12 nas duas variantes: AGG (grupos "reescrita" e "indice", estrato "todas") [fora do artigo].

**Se perguntarem.** (a) A barra de 99,9% é das 17 consultas; nas mesmas 12 das outras duas barras, a mediana da prescrição é 99,7% [derivado] de BRA (ver seção 5, item 6). (b) Em S4, a reescrita com HAVING piorou o índice isolado: 22.636 contra 13.875 páginas (RD:27). (c) A reescrita isolada reduziu também S2 (5,2%) e S3 (14,8%) [derivado] de BRA.

**Acréscimo no slide.** "Exceção: em S1 a reescrita sozinha reduziu 66,5%." (8 palavras; RD:27)

### Slide 23 — "S2 e S3: o índice nativo achou o gargalo" (~1 min 30 s)

**Roteiro.** Este é o ponto em que o método manual errou, e eu prefiro mostrar a esconder.

S2 lista as postagens de um usuário com duas subconsultas sobre Votes, uma contagem e um máximo. Eu segui a receita do catálogo: reescrevi como junção e indexei a coluna de junção em Votes. A redução foi de 6,4%. Por quê? Os números respondem. O plano original lia 894 mil páginas: uma varredura de Posts, de 800 mil, e duas de Votes, de 46 mil cada. Posts era quase 90% do custo, e eu indexei a outra tabela. O erro foi de diagnóstico: olhei para o antipadrão que eu estava procurando, a subconsulta, e não para o operador mais caro do plano, que era o filtro externo por usuário.

O índice sugerido pelo SQL Server cobriu esse filtro e reduziu 89,6%.

A regra de iteração fez o que devia: S2 ficou abaixo de 20% e voltou ao diagnóstico. Na segunda volta, com o índice também em OwnerUserId, S2 chegou a 95,9%, e o tempo caiu de 2,9 segundos para 34 milissegundos.

Duas ressalvas. A segunda volta é pós-hoc: não estava registrada antes da coleta, e as conclusões principais usam só a primeira. E quem apontou o gargalo foi a ferramenta nativa. A conclusão que tiro é que método manual e ferramenta automática se complementam.

**Fontes.** S2 e S3 na primeira volta, nativo, segunda volta, tempos: RD:27. Pós-hoc e não pré-registrada: MM:104; PRE seção 7, item 2 ("As conclusões principais usam só a prescrição da iteração 1"). Complementaridade: RD:92–94; CON:17. Decomposição do plano original de S2: [derivado] 800.856 + 2 × 46.704 = 894.264, exato (BRA: Posts = 800.856 em F1; Votes = 46.704 em V1); Posts = 89,6% do total [derivado]. SQL de S2: CAT.

**Se perguntarem.** (a) S3 passou o limiar por pouco (28,9%) e, pela regra, não voltaria; entrou na segunda volta porque tinha o mesmo defeito (PRE seção 7, item 2). (b) Na segunda volta S3 foi a 99,2%, 8.673 páginas (RD:27). (c) S2 na segunda volta leu 36.441 páginas (RD:27), contra 93.431 do índice nativo sozinho (BRA): juntar o índice do framework com o do filtro externo foi melhor que cada um isolado.

**Acréscimo no slide.** "No plano original de S2, varrer Posts era 90% das leituras." (11 palavras; [derivado] de BRA)

**Interpretação a confirmar.** A frase em primeira pessoa ("olhei para o antipadrão que eu estava procurando") é uma leitura minha do que aconteceu; o artigo diz apenas que a prescrição indexou a tabela interna e que as leituras vinham de Posts (RD:27). Mantenha só se corresponder ao que você de fato fez.

### Slide 24 — "Um índice mal escolhido pode piorar a consulta" (~1 min)

**Roteiro.** Dois contraexemplos, medidos de propósito, que justificam a camada de validação.

O primeiro, em S1: a reescrita com um índice só em OwnerUserId, sem as colunas que a consulta lê. O servidor usou o índice e, para cada postagem, voltou à tabela buscar Score e ViewCount. Resultado: 4,96 milhões de leituras, mais que o dobro do original, e cerca de 40 segundos por execução contra 7. O índice existia, foi usado e piorou. É o key lookup em massa.

O segundo, em V4: o filtro é igualdade no usuário e intervalo na pontuação. Com o usuário primeiro, as entradas daquele usuário ficam juntas no índice, já ordenadas por pontuação: 11 páginas. Com a pontuação primeiro, as entradas do usuário ficam espalhadas por todo o trecho de pontuação maior que dez: 825 páginas, 75 vezes mais. As mesmas duas colunas, o mesmo tamanho de índice; só a ordem mudou.

**Fontes.** S1: 4.964.675 contra 2.409.973, 2,06 vezes, 40 s contra 7 s: RD:45. V4: 825 contra 11, e ainda 99,9% abaixo da linha de base: RD:45. Regra de igualdade antes de intervalo: MM:72. Os dois índices de V4 ocupam as mesmas 8.333 páginas: ESC. Mecanismos conferidos nos planos reais da R2 (`pratica/experimento/resultados/r2-compat160/tcclab_planos/`): o contraexemplo de S1 tem busca no índice seguida de busca por chave no índice clusterizado, em laço aninhado; o índice invertido de V4 é usado por busca (Index Seek), não por varredura [fora do artigo].

**Se perguntarem.** O índice invertido de V4 ainda é 99,9% melhor que não ter índice (RD:45). O ponto do slide é a diferença entre um índice bom e um índice certo, não que a ordem errada seja pior que nada.

**Acréscimo no slide.** "Mesmo tamanho de índice (8.333 páginas); só a ordem mudou." (9 palavras; ESC)

### Slide 25 — "O índice nativo para SELECT * custa caro para manter" (~1 min 30 s)

**Roteiro.** Índice não é de graça: toda escrita na tabela precisa atualizá-lo. Medi esse custo com INSERT, UPDATE e DELETE das mesmas mil linhas, com e sem o índice, em transação desfeita.

A unidade de comparação são os bytes gravados no log de transações. Leituras lógicas não servem aqui: sem índice secundário, a linha de base lê muito poucas páginas, e a razão explode, até 798 vezes, sem significar custo real.

Nos índices do framework, o UPDATE da coluna-chave custou cerca de três vezes mais log. Faz sentido: a entrada do índice sai de uma posição e entra em outra. O INSERT e o DELETE ficaram, na maioria, abaixo de duas vezes. A exceção foram quatro índices de tabelas de linha estreita, Badges e Users, em que o INSERT custou de 4,6 a 14 vezes.

Agora a comparação. Para um SELECT *, o recurso nativo sugere um índice que inclui todas as colunas. Em Posts, isso dá 863.949 páginas, 72 vezes o índice do framework, e o UPDATE custa 27,7 vezes, contra 3,0. E esse índice ainda leu mais: 2.845 páginas contra 41.

A sugestão nativa informa o ganho estimado na leitura e não informa esse custo. O protocolo reporta o custo e não o julga: pesar ganho contra custo depende da proporção de leituras e escritas de cada sistema.

**Fontes.** Método da medição de escrita: MM:96. Faixas de INSERT (1,06 a 1,88 em 13 de 17; 4,59 a 14,1 nos outros quatro), UPDATE (2,8 a 3,3), DELETE (1,07 a 1,88), razão de leituras até 798 e por que se usa o log: RD:51. Índices nativos (863.949 contra 12.023 páginas; 27,7 contra 3,0; Comments 7,8 contra 3,0; Users 8,6 contra 3,3): RD:53; ESC. C1: 2.845 contra 41: RD:49. Sugestão nativa sem custo de escrita: INT:36; RD:92. "Reporta e não julga": RD:51.

**Se perguntarem.** (a) O índice nativo de Posts (863.949 páginas) é maior que a própria tabela (800.856 páginas) [derivado] de ESC e BRA. (b) O recurso nativo não sugeriu nada em 6 das 17 consultas: F1 a F4, S1 e S4 (RD:49). (c) A medição de escrita feita junto com as consultas tinha um defeito de método, foi descartada e refeita em rodada dedicada; a correção está registrada (MM:96; PRE seção 7, item 1). A rodada de sensibilidade reproduziu as razões com diferença máxima de 1,1% em 42 pares (RD:51).

**Acréscimo no slide.** No cartão "1 a 3×", acrescentar: "exceção: INSERT de 4,6 a 14× em Badges e Users" (10 palavras; RD:51).

### Slide 26 — "Limitações" (~1 min 30 s)

**Roteiro.** Seis limitações, e para cada uma digo o que ela afeta e o que não afeta.

Emulação: afeta os tempos absolutos, que não são comparáveis com outros trabalhos. Não afeta as leituras lógicas, e a comparação relativa entre versões continua válida.

Um conjunto de dados e um sistema gerenciador: os números valem para o Stack Overflow 2010 no SQL Server 2022. O que eu esperaria que se transfira são os mecanismos, e não as porcentagens.

Sem concorrência: medi um usuário por vez. Contenção e bloqueios ficaram fora, e o custo de escrita dos índices pesa mais justamente sob concorrência.

Paralelismo fixado em 1: os planos são seriais e podem diferir dos que o servidor escolheria.

Tabela maior que a memória: Posts tem 6,7 GB e o servidor, 4 GB. O cenário quente é parcial nessa tabela, o que afeta os tempos, não a contagem de páginas.

E a aplicação pelo próprio autor: eu propus o método, escolhi as consultas e apliquei as recomendações. O caso S2 mostra que isso não garantiu resultado a favor, mas o viés é possível, e avaliar com outros desenvolvedores é o primeiro trabalho futuro.

**Fontes.** Todas as limitações: RD:98; CON:17. Deriva acima de 25% em F4 e S4 (R1) e F3 (R2): RD:98.

**Se perguntarem.** (a) No cenário quente, uma varredura de Posts teve mediana de 799.381 leituras por pré-carregamento (read-ahead) em 800.856 lógicas (CMP, F1, `read_ahead_reads`) [fora do artigo]; o STATISTICS IO as conta como leituras antecipadas, não como "physical reads". (b) O cenário frio é frio só para o SQL Server, não para o disco do sistema hospedeiro (MM:88; RD:98).

**Acréscimo no slide.** No cartão "Um conjunto de dados, um SGBD": "transferem-se os mecanismos, não as porcentagens" (6 palavras; interpretação, coerente com RD:98).

### Slide 27 — "Conclusão" (~1 min 30 s)

**Roteiro.** Retomo o objetivo: propor um framework de quatro camadas e verificar se ele reduz as leituras lógicas em pelo menos 20%. Para o conjunto das 17 consultas, a hipótese foi confirmada, com redução mediana de 99,9%. Para uma consulta, S2, não foi confirmada na primeira volta, e isso está na conclusão do artigo como ressalva.

As contribuições são quatro. O framework, com um critério verificável em cada camada e uma regra de iteração. O catálogo, com 19 consultas em versão original e otimizada. O protocolo de medição, com critérios fixados antes da coleta, cache frio e quente separados e o custo de escrita incluído. E a evidência experimental.

Dessa evidência, três achados que eu levaria para a prática. Reescrever sem indexar não reduziu as leituras em duas das três classes com reescrita. Um índice que não cobre a consulta pode piorá-la: 2,06 vezes. E a ordem das colunas pesa: 75 vezes.

E a lição de método: a ferramenta nativa viu o que eu não vi em S2 e S3, e eu vi o que ela não vê no SELECT *, que é o custo de manter o índice. Os dois enfoques se complementam.

**Fontes.** CON:11 (objetivo, hipótese, ressalva de S2), CON:15 (contribuições e os três achados), CON:17 (complementaridade).

**Acréscimo no slide.** Na faixa do topo, depois de "99,9% nas leituras lógicas": "(S2 só atingiu o limiar na segunda volta, pós-hoc)" (9 palavras; CON:11 e CON:17).

### Slide 28 — "Trabalhos futuros" (~1 min)

**Roteiro.** Cada trabalho futuro responde a uma limitação que acabei de listar.

Primeiro, avaliar com desenvolvedores: o framework foi aplicado por mim, e a pergunta que realmente importa, se a orientação muda a forma como as pessoas escrevem consultas, continua aberta.

Segundo, a relação entre seletividade e ganho. Tenho indícios, como a F4, de seletividade baixa, e a C4, em que o otimizador recusou o índice, mas com 17 consultas não dá para modelar essa relação.

Terceiro, generalizar: outros dados, outros sistemas gerenciadores e, principalmente, carga concorrente, onde o custo de escrita passa a contar.

Quarto, combinar o método manual com a sugestão nativa. S2 e S3 sugerem um passo concreto: usar a sugestão nativa como conferência do diagnóstico, antes de prescrever.

**Fontes.** CON:19. F4: RD:25. C4: RD:29. A lista está marcada como pendente de validação com a orientadora (CON:19).

**Acréscimo no slide.** Nenhum.

### Slide 29 — "Obrigado" (~15 s)

**Roteiro.** Agradeço à professora Ana Cláudia pela orientação e à banca pela leitura. O código, as consultas e os dados brutos estão no repositório público indicado no slide. Fico à disposição para as perguntas.

**Fontes.** Repositório: MM:84.

**Acréscimo no slide.** Nenhum.

---

## 3. Slides de apoio (apêndice) para perguntas difíceis

Seis slides, para ficar depois do "Obrigado". Cada um tem título em forma de afirmação, conteúdo e a fonte exata dos dados.

### P1 — "A emulação afeta o tempo, não a contagem de páginas"

**Conteúdo.**

- Ambiente: imagem amd64 emulada em Apple Silicon (arm64); 4.096 MB para o SQL Server (MM:82).
- Leituras lógicas, R1 (máquina em uso) contra R2 (sem outra carga): mesmas medianas em 56 de 56 pares no cache quente; no frio, 48 de 56, com diferença de até 2,6% (RD:19).
- Tempos: redução mediana de 98,8% na R1 e de 99,0% na R2 (RD:43). O ruído mudou o tempo e não mudou a conclusão.
- Deriva acima de 25% entre as duas medições do original: F4 e S4 na R1; F3 na R2, repetida (RD:43; RD:98).
- Frase de fecho: "os tempos são comparados entre versões na mesma máquina; não são comparáveis com outros trabalhos".

**Formato sugerido.** Tabela de duas linhas (leituras lógicas; tempos) por duas colunas (R1; R2).

**Não afirmar.** Não há medição em hardware nativo; não se sabe quanto a emulação distorce a razão entre CPU e leitura. Diga isso se perguntarem.

### P2 — "Leitura lógica não é tempo: onde as duas métricas discordam"

**Conteúdo.** Tabela com quatro linhas, cache quente, R2:

| Consulta | Leituras lógicas | Tempo de CPU | Fonte |
|---|---|---|---|
| F1 | −100,0% (800.856 → 47) | 2.582,5 ms → 1 ms | BRA; TMP |
| S3 | −28,9% (atinge o limiar) | −5,6% (razão 0,944) | RD:27; TMP |
| S2 | −6,4% | −13,7% (razão 0,863) | RD:27; TMP |
| S5 (controle), prescrição | −33,2% (13.952 → 9.319) | +74% (60,6 ms → 105,5 ms) | BRA; CMP [fora do artigo] |
| S5 (controle), só índice | −33,2% (13.952 → 9.319) | −4,8% (60,6 ms → 57,7 ms) | BRA; CMP [fora do artigo] |

- Limiar de 20% atingido por 16 de 17 consultas nas leituras (RD:43) e por 15 de 17 no tempo de CPU; S2 e S3 ficam abaixo ([derivado] de TMP: razões 0,863 e 0,944).
- Por que as leituras são a métrica principal mesmo assim: idênticas entre repetições em 138 de 150 grupos (RD:19) e independentes da arquitetura (MM:82); o tempo é a métrica de conferência.

**Cuidado.** O caso S5 só existe em CMP (linha S5, grupo `prescricao_do_framework`, métricas `cpu_us` e `elapsed_us`; IC95% da razão de 1,73 a 1,75). O artigo fala só das leituras de S5 (RD:39). O aumento só aparece na combinação de reescrita com índice; com o índice e a consulta original, as mesmas 9.319 páginas levaram 57,7 ms. Isso indica que, com o índice presente, original e reescrita não se comportaram da mesma forma, o que qualifica a nota do slide 15 ("plano idêntico" foi observado sem o índice; RD:39). Não afirme a causa do aumento de tempo: eu não analisei o plano da variante com índice. Diga "a prescrição leu menos páginas e levou mais tempo; não investiguei a causa, e é um controle, fora da análise principal". Vale conferir o plano antes da banca.

### P3 — "Escolhas estatísticas: o que cada uma responde"

**Conteúdo.**

- Unidade de análise: a consulta (n = 17). Um número por consulta, a razão das medianas depois/antes. As repetições medem o ruído de cada consulta e não inflam o n (MM:88; ANA:6–8).
- Wilcoxon de postos sinalizados, pareado, bilateral, sobre o logaritmo da razão. H0: a mediana do log da razão é zero (EFE, rodapé; ANA:210–237). Motivo: amostra pequena, robustez a consultas extremas (S2, S3) e escolha fixada antes da coleta. O Shapiro-Wilk do log das razões não rejeitou a normalidade (p = 0,707; AGG), então o argumento não é "os dados não são normais".
- p exato = 2/2^17 ≈ 0,000015, o menor possível com 17 pares, porque todas as 17 reduziram. Holm para três métricas: ≈ 0,000046 (AGG).
- O limiar de 20% é uma regra de decisão sobre a mediana, fixada antes (MM:104; PRE seção 1). O teste não é "contra 20%". Evidência do limiar: IC95% [99,0; 100,0] (EFE).
- Bootstrap percentil entre consultas, 10.000 reamostragens, semente fixa 20261005 (PRE seção 1; CRI).
- Por classe (n = 4 ou 5): p mínimo de 0,125 ou 0,062; o teste não pode rejeitar H0. Análise exploratória (EFE, rodapé †).
- Atípicos: marcados pelas cercas de Tukey e mantidos; a sensibilidade sem eles deu o mesmo resultado nas leituras (MM:90; AGG).

**Fonte.** EFE; AGG; ANA; PRE seção 1; MM:104.

### P4 — "Custo de escrita: quanto cada índice pesa no log"

**Conteúdo.** Recorte da Tabela de custo de escrita (ESC), razão de bytes de log com/sem o índice, UPDATE de mil linhas na coluna-chave:

| Índice | Páginas | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| Posts(OwnerUserId) +Score, CreationDate (framework) | 12.023 | 1,07 | 3,03 | 1,08 |
| Posts(OwnerUserId) +18 colunas (nativo) | 863.949 | 1,95 | 27,7 | 1,99 |
| Comments(UserId) +PostId, Score (framework) | 10.560 | 1,26 | 2,96 | 1,28 |
| Comments(UserId) +4 colunas (nativo) | 167.145 | 1,90 | 7,79 | 1,99 |
| Users(Location) +DisplayName, Reputation (framework) | 1.772 | 14,1 | 3,33 | 1,30 |
| Users(Location) +12 colunas (nativo) | 7.354 | 18,3 | 8,56 | 2,00 |

- Método: mesmas mil linhas, com e sem o índice, em transação desfeita (MM:96).
- Por que bytes de log e não leituras: a razão de leituras chega a 798 vezes porque a linha de base lê poucas páginas (RD:51).
- O que a medição não cobre: concorrência, bloqueios, fragmentação e divisão de páginas ao longo do tempo (RD:98, "sem concorrência").
- Decisão: depende da proporção de leituras e escritas do sistema; o protocolo reporta e não julga (RD:51).

**Fonte.** ESC (todas as linhas da tabela acima); RD:51; RD:53.

### P5 — "S2 e S3: por que a prescrição errou e o que é pós-hoc"

**Conteúdo.**

- Decomposição das leituras de S2, cache quente (BRA; contas [derivado]):
  - Original: 894.264 = Posts 800.856 + 2 × Votes 46.704.
  - Prescrição, 1ª volta (índice em Votes): 837.274. A varredura de Posts continua.
  - Índice nativo (filtro externo em Posts): 93.431.
  - 2ª volta (os dois índices): 36.441 (RD:27).
- Linha do tempo (horário local; os bancos gravam em UTC): critérios registrados em 25/10/2026; R1 de 18h41 a 20h31 do mesmo dia; R2 da noite de 25/10 à madrugada de 26/10; segunda volta medida em seguida, na madrugada de 26/10, e rotulada como pós-hoc (MM:104; PRE seções 6 a 8; `started_at` e `finished_at` da tabela `experiment` em `pratica/experimento/resultados/*/tcclab.sqlite` [fora do artigo]).
- O que a segunda volta sustenta: que a regra de iteração identifica o caso e que a correção funciona. O que não sustenta: a hipótese, que foi avaliada só com a primeira volta (PRE seção 7, item 2).
- Efeito do estimador de cardinalidade: no nível de compatibilidade 100, o original de S2 leu 31.451.276 páginas, e a mesma prescrição da 1ª volta reduziu 97,3% (RD:57). O "erro" da prescrição depende do plano que o otimizador escolhe para o original. Das 31.451.276 páginas, 30.557.012 são de tabela de trabalho temporária (`measurement_io`, rodada `r2-compat100`) [fora do artigo].

**Fonte.** BRA; RD:27; RD:57; PRE seção 7.

### P6 — "Robustez e alcance: o que se mantém fora da configuração principal"

**Conteúdo.**

| Variação | Redução mediana das leituras lógicas | Fonte |
|---|---|---|
| Principal (17 consultas, quente, compatibilidade 160) | 99,9% [99,0; 100,0] | EFE |
| Com os dois controles (19) | 99,9% | RD:43 |
| Cache frio | 99,9% [98,9; 100,0] | `tab_efeito_antipadrao_frio.tex` |
| Compatibilidade 100 (estimador legado) | 99,9%, p < 0,001; 51 de 56 pares iguais aos do nível 160 (diferença menor que 1%) | RD:57 |
| Segunda rodada completa (R2 contra R1) | 56 de 56 pares idênticos no quente | RD:19 |

- O que não foi testado: outro conjunto de dados, outro SGBD, concorrência, planos paralelos, parâmetros variáveis (RD:98; parâmetros literais fixos em CAT).
- O que os controles mostram sobre o alcance do catálogo: o otimizador neutralizou o antipadrão em F5 (CONVERT para data) e em S5 (subconsulta única) (RD:39).
- Frase de fecho: "os mecanismos (busca em árvore B, cobertura, ordem das colunas) são gerais; as porcentagens são deste conjunto".

---

## 4. Dez perguntas prováveis da banca, com respostas-modelo

**1. O teste de Wilcoxon prova que a redução é de pelo menos 20%?**
Não. O teste rejeita a hipótese de que não houve mudança entre antes e depois (p < 0,001; é bilateral, sobre o logaritmo da razão). O limiar de 20% é uma regra de decisão sobre a mediana, fixada antes da coleta. O que sustenta o limiar é a própria mediana, de 99,9%, e o intervalo de confiança de 95%, cujo limite inferior é 99,0%. (EFE, rodapé; MM:104; ANA:210)

**2. Por que 20%? De onde vem esse limiar?**
É um parâmetro do projeto, não um valor tirado da literatura, e eu não vou atribuir a ele uma origem que não tem. O que dá validade ao critério é ter sido fixado antes da coleta, em documento datado de 25 de outubro. O resultado também não é sensível ao valor: 16 das 17 consultas reduziram mais de 28%, e 15 delas, mais de 97%; só a S2, com 6,4%, ficaria abaixo de qualquer limiar razoável. (PRE seção 1; MM:90; contagens [derivado] de BRA)

**3. Por que leituras lógicas e não tempo, que é o que o usuário percebe?**
Porque a leitura lógica mede o trabalho que o plano exige e é repetível: foi idêntica entre repetições em 138 de 150 grupos e igual nas duas rodadas em todos os 56 pares do cache quente, enquanto o tempo variou e, no meu ambiente emulado, não é comparável em valor absoluto. O tempo foi medido como conferência e apontou na mesma direção, com redução mediana de 99,0%. Reconheço que as duas métricas podem discordar: em S3, as leituras caíram 28,9% e o tempo de CPU, só 5,6%. (MM:102; RD:19; RD:43; TMP)

**4. A emulação não invalida os resultados?**
Invalida a comparação dos tempos absolutos com outros trabalhos, e o artigo declara isso. Não afeta a contagem de páginas, que é uma propriedade do plano de execução e decidiu a hipótese. Como evidência, a rodada com a máquina em uso e a rodada sem carga deram as mesmas medianas de leituras lógicas nos 56 pares. Não medi em hardware nativo, então não sei dizer quanto a emulação distorce a razão entre os tempos. (MM:82; RD:19; RD:98)

**5. Dezessete consultas escolhidas pelo senhor, com ganho de 99,9%. Isso não era previsível?**
Em parte, sim: as classes foram escolhidas por terem correção conhecida, e a linha de base não tinha índices secundários, então o teto do ganho é alto. Por isso eu não apresento os 99,9% como a contribuição. A contribuição está no que não era previsível e foi medido: a reescrita isolada com 0% em duas classes, o índice que piorou a consulta em 2,06 vezes, a ordem das colunas que mudou as leituras em 75 vezes e a consulta em que a prescrição falhou. O catálogo, os controles e os critérios foram fixados antes da coleta, e nenhuma consulta foi excluída. (MM:56; MM:81; RD:17; RD:45; PRE seção 4)

**6. Os resultados valem para outro banco de dados ou outro SGBD?**
As porcentagens, não: valem para o Stack Overflow 2010 no SQL Server 2022, com um usuário por vez e plano serial. O que eu esperaria que se transfira são os mecanismos, como a busca em árvore B, a cobertura e a ordem das colunas, que não são exclusivos deste sistema; mas isso é uma expectativa, não um resultado medido. A única variação que testei foi o nível de compatibilidade 100, com o estimador de cardinalidade legado: a mediana se manteve em 99,9%. Generalizar é um dos trabalhos futuros. (RD:57; RD:98; CON:19)

**7. Por que a prescrição falhou em S2? Isso não é uma falha do framework?**
Foi uma falha da minha aplicação da camada de diagnóstico. No plano original, a varredura de Posts pelo filtro do usuário respondia por cerca de 90% das leituras, e eu indexei a tabela da subconsulta, porque estava olhando para o antipadrão e não para o operador mais caro. O framework fez o que foi desenhado para fazer: a validação mediu 6,4%, abaixo do limiar, e devolveu a consulta ao diagnóstico. O aprendizado é um critério a acrescentar ao diagnóstico: identificar primeiro o operador que concentra as leituras. (RD:27; decomposição [derivado] de BRA; MM:52) — A causa em primeira pessoa e o critério novo são interpretação, não estão no artigo; confirme antes de usar.

**8. A segunda volta de S2 e S3 não é ajustar o método depois de ver o resultado?**
Seria, se eu a usasse para confirmar a hipótese, e eu não uso. A hipótese foi avaliada só com a primeira volta, em que S2 não atingiu o limiar, e isso está na conclusão. A segunda volta está rotulada como pós-hoc e não pré-registrada no método, nos resultados e no slide. Ela serve para mostrar que a regra de iteração identifica o caso e que a correção funciona, e a pista veio do índice nativo, o que também está dito. (MM:104; RD:27; RD:43; PRE seção 7, item 2)

**9. Se o SQL Server já sugere índices, para que um método manual?**
Porque a sugestão nativa tem limites que eu medi. Ela não sugeriu nada em 6 das 17 consultas, entre elas as quatro de função sobre coluna, em que a solução exige reescrever. Para SELECT *, sugeriu índices com todas as colunas, até 72 vezes maiores, que leram mais páginas que os do framework e custaram até 27,7 vezes no log do UPDATE, custo que a sugestão não informa. Em contrapartida, ela achou o gargalo que eu não vi em S2 e S3; por isso concluo que os dois se complementam. (RD:49; RD:53; RD:92)

**10. Qual foi o papel da inteligência artificial no trabalho?**
Está na declaração ao final do artigo: usei o assistente Claude para conferir e organizar referências, revisar a redação, apoiar o desenvolvimento dos scripts de coleta, medição e análise e preparar os slides. Eu revisei o que foi produzido e respondo pelo conteúdo. A salvaguarda de método é a rastreabilidade: os dados brutos, o código e o documento de critérios estão no repositório público, e as tabelas e figuras do artigo são geradas deles por script. (`artigo/secoes/07-declaracao-ia.tex`; MM:84) — **Leia antes a seção 5, item 1: a resposta precisa estar alinhada com o que o repositório público mostra.**

**Reservas (se sobrar tempo de estudo).**

- *A subconsulta correlacionada é mesmo executada linha a linha?* No SQL Server 2022 com o estimador atual, não foi: o otimizador converteu cada subconsulta em junção, e o custo foi uma varredura por subconsulta. Com o estimador legado, sim: em S2, laço aninhado com 11.354 execuções e 31,4 milhões de páginas, quase todas de uma tabela de trabalho temporária. (RD:57; PLA e `measurement_io` [fora do artigo])
- *Por que MAXDOP 1?* Em planos paralelos as leituras variaram até 2% entre execuções idênticas, e o tempo de CPU deixa de ser comparável ao decorrido. A limitação é que o plano serial pode diferir do que o servidor escolheria. (MM:82; RD:98)
- *E o custo de escrita em um sistema real?* Medi o custo isolado, em bytes de log, com um usuário. Sob concorrência o custo tende a pesar mais, e isso não foi medido. A decisão depende da proporção entre leituras e escritas. (RD:51; RD:98)

---

## 5. Pontos fracos e exageros no texto atual do deck (e do artigo)

Em ordem de gravidade. Os três primeiros merecem decisão sua antes da banca.

### 1. O repositório público contradiz parte do que o slide 4, o slide 27 e a declaração de IA dizem

- `pratica/experimento/PRE-REGISTRO.md`, logo no cabeçalho, diz: "Status das decisões: tomadas pelo assistente sob autonomia dada pelo autor [...]. Todas são provisórias até o autor confirmar". Na seção 1: "Teste, α e Holm são proposta do assistente; não há fonte no material da disciplina; confirmar com a orientadora".
- A declaração de IA (`artigo/secoes/07-declaracao-ia.tex`) lista "apoiar o desenvolvimento dos scripts de coleta, medição e análise". Não menciona a proposta do desenho estatístico nem das regras do pré-registro.
- O slide 29 divulga o endereço do repositório. Um membro da banca que abrir o arquivo verá a frase acima.
- O "pré-registro" é um documento interno datado. O registro e a coleta são do mesmo dia: a última alteração anterior aos resultados está anotada às 18h40 de 25/10 (PRE seção 6), e a R1 começou às 18h41 (`resultados/r1-compat160/coleta.log`, primeira linha). O PRE seção 8 fala em "execução registrada (26/10/2026)", mas a R1 rodou na noite de 25/10. No git, o arquivo aparece pela primeira vez no commit `c3b6361`, de 05/11/2026, depois da coleta. A data de 25/10 não é verificável por terceiros. O próprio documento registra hashes do catálogo, o que ajuda, mas não é um registro externo com carimbo de tempo.
- O artigo ainda traz marcas `\PENDENTE` exatamente nesses pontos: o limiar de 20% (INT:38), o teste, o α e a correção (MM:104), a classificação da pesquisa (MM:23) e os trabalhos futuros (CON:19). Confira se essas marcas aparecem no PDF entregue.

**Sugestão.** Decidir com a orientadora: (a) confirmar formalmente o teste e o limiar, para retirar os pendentes; (b) ajustar a declaração de IA para cobrir o apoio às decisões de análise, se for o caso; (c) nos slides 4 e 27, preferir "critérios fixados em documento datado, antes da coleta" a "pré-registrado", que sugere registro em plataforma externa. Na fala, nunca dizer que o registro é auditável por data.

### 2. Slide 18: "os tempos analisados vêm da DMV, em microssegundos" não bate com os arquivos da análise

- CRI, campo `metricas_teste`: `logical_reads`, `cpu_ms`, `elapsed_ms`. O teste e a redução de 99,0% foram calculados em milissegundos.
- TMP mostra medianas "depois" iguais a 0 ms em seis consultas (F2, C2, V1 a V4), com a nota de rodapé "Mediana igual a zero (resolução de 1 ms): razão com piso de 0,5 (cota)".
- A mediana de 99,0% nas duas métricas de tempo é exatamente a razão com piso da F2: 1 − 0,5/48 = 98,96% (AGG: 98,958 para `cpu_ms` e para `elapsed_ms`). Por isso CPU e decorrido dão o mesmo número.
- Os microssegundos existem e foram coletados (CMP, `cpu_us` e `elapsed_us`). Calculada sobre eles, a redução mediana das 17 seria 99,06% nas duas métricas [fora do artigo; conta minha sobre CMP]. A conclusão não muda.
- O mesmo descompasso está no artigo (MM:98).

**Sugestão.** No slide, trocar por "STATISTICS TIME arredonda para milissegundos; a DMV, em microssegundos, serve de conferência", ou refazer a análise de tempo em microssegundos e atualizar artigo e slide. Enquanto isso, não afirmar em voz alta qual canal foi "analisado".

### 3. Slide 15 (e slide 13): "uma nova leitura de Posts para cada linha externa" não foi o que se mediu

- Os planos reais originais de S1, S2 e S3 no nível 160 têm só Hash Match e Clustered Index Scan, com cada operador executado uma vez (PLA).
- As leituras fecham como uma varredura por subconsulta: S1 = 3 × 800.856 + 7.405 = 2.409.973; S2 = 800.856 + 2 × 46.704 = 894.264; S3 = 800.856 + 2 × 168.857 = 1.138.570 (BRA; todas exatas).
- A reexecução por linha é a semântica da linguagem (INT:22; MM:68), e apareceu de fato só com o estimador legado (compatibilidade 100): S2 com laço aninhado, 11.354 execuções e 31.451.276 páginas, das quais 30.557.012 em tabela de trabalho temporária (RD:57; plano e `measurement_io` em `r2-compat100`).
- O próprio artigo aponta nessa direção em RD:94 ("nem as subconsultas múltiplas sobre a mesma tabela").

**Sugestão.** Usar o roteiro novo do slide 15 e trocar a legenda do diagrama (acréscimo proposto). Isso transforma um ponto vulnerável em um ponto forte: "eu olhei o plano, não só o texto".

### 4. Slide 20: a justaposição "99,9% · p < 0,001 · limiar de 20%" sugere um teste contra 20%

O teste é contra "nenhuma mudança" (ver pergunta 1). O slide não erra, mas induz a leitura errada. O acréscimo proposto (limite inferior do IC) resolve. Além disso, "16 de 17" vale para as leituras; no tempo de CPU são 15 de 17 ([derivado] de TMP: S2 e S3).

### 5. Slide 21: dois problemas

- Nota do apresentador: "entre 99,4% e 100% por consulta" está errado; V5 reduziu 98,9% (RD:29). Correto: "entre 98,9% e 100%".
- "IC95% de 6,4% a 99,0%" é o mínimo e o máximo de quatro consultas; o código marca esse intervalo como não confiável (AGG, `ic_confiavel = False`). Apresentar como "variou de 6,4% a 99,0%" é mais honesto que chamar de IC95%. O slide já diz que os testes por classe são exploratórios, o que está certo.

### 6. Slide 22: título generaliza e o gráfico mistura denominadores

- Título "A reescrita sozinha não reduziu as leituras": vale para a mediana e para as classes de função e SELECT *. Em S1 a reescrita sozinha reduziu 66,5% (RD:27); em S2 e S3, 5,2% e 14,8% [derivado]. O artigo e o resumo usam a mesma frase curta, mas a conclusão (CON:15) qualifica "nas classes de função e de SELECT *". Sugestão de título: "Sem índice, a reescrita quase não reduziu as leituras".
- As barras de 0,0 e 88,5 são medianas de 12 consultas (as que têm reescrita); a barra de 99,9 é das 17. Nas mesmas 12, a prescrição dá 99,7% [derivado] de BRA. Sugestão: trocar a terceira barra por 99,7 com a legenda "12 consultas com reescrita", ou anotar o n de cada barra.

### 7. Slide 25: "1 a 3×" omite a exceção do INSERT

O cartão diz "na maioria dos índices", o que é verdade, mas o INSERT custou de 4,59 a 14,1 vezes em quatro dos 17 índices do framework, de Badges e Users (RD:51). Um deles, Users(Location) +DisplayName, Reputation, é justamente o que aparece no gráfico com 3,3 no UPDATE (ESC). O gráfico mostra só o UPDATE; convém dizer isso em voz alta.

### 8. Slide 13: "Cada consulta tem a versão original e a otimizada, com o mesmo resultado"

As cinco consultas da classe V não têm reescrita; a "otimizada" é a mesma consulta com índice. São 14 as consultas com reescrita e equivalência conferida (RD:17). Há acréscimo proposto.

### 9. Slide 5: "não dependem da CPU nem da emulação" é verdade, mas incompleto

As leituras dependem do plano, e o plano depende do estimador de cardinalidade: S2 original, 894.264 contra 31.451.276 páginas entre os níveis 160 e 100 (RD:57). Além disso, não são perfeitamente determinísticas: em 12 dos 150 grupos houve variação (até 6 páginas no quente; cerca de 12% no frio), em planos com key lookup ou laços aninhados (RD:19; DET).

### 10. Slides 6 e 14: pequenas imprecisões de fala

- Nota do slide 6: "Sem índice, o SQL Server só tem uma opção". As tabelas têm o índice clusterizado da chave primária (MM:81). Dizer "sem índice na coluna do filtro".
- Slide 14: o exemplo YEAR(CreationDate) = 2010 é a consulta F4, de seletividade baixa (58% das linhas), em que a busca ainda lê 4.839 páginas (RD:25); os números citados no slide 6 (47 páginas) são da F1, que filtra um mês de 2008 (CAT). Se alguém cruzar os dois slides, a explicação é essa.

### 11. Slide 18: "independentes"

Os três canais são caminhos de coleta independentes, mas leem contadores do mesmo motor. A concordância valida a ferramenta de coleta, não o contador do SQL Server. O roteiro novo já diz isso. A concordância foi verificada "em testes preliminares" (MM:98), não em cada execução da rodada principal; o slide já usa essa formulação.

### 12. Slide 19: a regra de deriva

"Deriva acima de 25% entre os dois originais repete o experimento" vale só para a R2, uma vez por consulta, e a deriva é medida na mediana do tempo de CPU (MM:88; MM:90). Na R1 a deriva foi só registrada (PRE seção 6).

### 13. Slide 23: quem fez o diagnóstico da segunda volta

O slide diz "o framework detectou". O framework detectou que S2 não atingiu o limiar; quem apontou a causa foi a sugestão do índice nativo (RD:27). O roteiro novo separa as duas coisas. E S3 atingiu o limiar (28,9%): pela regra, não voltaria ao diagnóstico.

### 14. Slide 2: a citação de Costa et al. (2023)

O slide está fiel ao artigo, mas os próprios autores qualificam como pequena a diferença no tempo de resolução (INT:14). Não diga "SQL é mais difícil" sem a ressalva.

### 15. Erro de contagem no artigo (não no deck), para corrigir antes da banca

RD:19 diz "138 dos 150 grupos" e, em seguida, "Nos 13 restantes". São 12 (150 − 138; DET tem 12 grupos com `deterministico = False`: 4 no quente e 8 no frio). Outros restos de edição no artigo: os comentários de cabeçalho de RD e CON ainda falam em "Números da rodada R1"; isso não aparece no PDF, mas indica que vale reconferir.

### 16. Controle S5: resultado que o artigo não discute

No controle S5, a prescrição reduziu as leituras em 33,2% ("atinge o critério", `tab_controles_quente.tex`), mas o tempo de CPU e o decorrido subiram cerca de 74% (60,6 ms → 105,5 ms; CMP) [fora do artigo]. Só com o índice, sem a reescrita, as mesmas 9.319 páginas levaram 57,7 ms (CMP). É um controle, fora da análise principal, e eu não investiguei a causa. Se a banca tiver aberto os CSV, é uma pergunta possível; o slide de apoio P2 já a antecipa.

### 17. Tempo total

As notas somam cerca de 31 minutos para 29 slides. Confirme o tempo regulamentar da banca; se for 20 minutos, é preciso cortar (sugestões no início deste documento).
