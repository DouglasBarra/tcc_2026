# Roteiro da apresentação — TCC

Nov 21, 2026 · @Douglas Barra

O que eu vou falar em cada slide. O deck só muda depois que este texto fechar.

## Regras da defesa

- **Tempo:** mirar 20 min (18–22 ok, 30 é o máximo). Cerca de 1 min por slide, uns 20 slides.
- **Slides:** só tópicos e figuras, nada de parágrafo. Fundo claro, letra escura e grande; evitar amarelo e verde-claro.
- **Público:** tratar a banca como a família (pedido da Profa. Ana). Toda palavra técnica vem com analogia.
- **Gráficos:** explicar eixo, cor, onde olhar e a conclusão em uma frase.
- **Correlatos:** só na Discussão, nunca na Introdução (Prof. Marlon).
- **Prazo:** mandar os slides para a Profa. Ana antes do ensaio; entrega final por volta de 6/12.

## Glossário: um termo por conceito

Os mesmos termos do artigo, na fala, nos slides e no texto. A coluna da direita é o que não dizer, porque a banca pode achar que é outra coisa.

| Use | Significa | Não use |
| --- | --- | --- |
| leituras lógicas | páginas que o banco lê da memória; a métrica principal | "I/O", "acessos" |
| tempo de processamento | tempo de CPU gasto pela consulta | "tempo de CPU" |
| tempo de execução | tempo do início ao fim da consulta | "tempo decorrido" |
| *framework* de quatro camadas | diagnóstico, análise, prescrição e validação | "metodologia", "modelo" |
| antipadrão / classe | jeito de escrever que custa caro; as 4 classes F, S, C, V | "má prática", "erro" |
| consulta original | a versão com o antipadrão | "versão ruim" |
| reescrita isolada | só a consulta reescrita, sem índice novo | "otimização" |
| índice isolado | só o índice novo, consulta original | "índice sozinho" (ok só na fala) |
| prescrição | reescrita + índice juntos, o que o *framework* recomenda | na fala, "versão otimizada"; no artigo ela é sinônimo definido de prescrição |
| índice nativo | índice sugerido pelo próprio SQL Server (índices ausentes) | "índice automático" |
| linha de base | banco só com a chave primária, sem índices secundários | "banco zerado" |
| cenário quente / frio | dados já na memória / memória limpa | "cache" sem explicar |
| custo de escrita | quanto o índice encarece INSERT, UPDATE e DELETE, medido em bytes de log | "overhead" |
| limiar de 20% | redução mínima da mediana das leituras lógicas | "meta" (ok só na fala) |
| primeira / segunda volta | 1ª aplicação do *framework* / a repetição em S2 e S3, feita depois | "iteração 2" |
| documento datado | regras escritas em 25/10/2026, antes da coleta | "pré-registro" (sugere registro externo) |

## 1. Abertura (slides 1–2, \~1 min)

**Slide 1 — Capa** (30 s)

- No slide: logos Unesc e curso; título; Douglas Gonçalves E Barra; orientadora Profa. Ma. Ana Cláudia Garcia Barbosa.
- Fala: cumprimentar a banca, dizer o nome e o título. Nada mais.

**Fala:** Boa tarde a todos. Meu nome é Douglas Barra, e vou apresentar o meu trabalho de conclusão, orientado pela professora Ana Cláudia Garcia Barbosa. O título é "Boas práticas de indexação e otimização de consultas em SQL Server: uma abordagem metodológica baseada em métricas de performance".

**Slide 2 — Estrutura da apresentação** (30 s)

- No slide: Introdução · Conceitos · Método · Resultados · Discussão · Conclusão.
- Fala: narrar a ordem em uma frase. Slide para respirar.

**Fala:** Vou começar contando por que escolhi esse tema. Depois mostro o problema e o que eu quis alcançar. Explico duas ideias que vão aparecer o tempo todo, o método e os resultados. No fim, comparo com outros trabalhos e fecho com a conclusão.

## 2. Introdução (slides 3–7, \~5 min)

**Slide 3 — Por que eu fiz este trabalho** (1 min)

- No slide, três cartões: **Suporte técnico** (SQL todo dia, e a resposta precisa ser rápida) · **Funciona, mas demora** (às vezes leva minutos, até horas) · **Ninguém ensina** (o trabalho que o banco tem por trás de cada consulta).
- Faixa de baixo: "A pergunta: o que mudar na consulta, e quanto melhora?", que puxa o slide do problema.

**Fala:** Eu trabalho com suporte técnico, e boa parte do meu dia é consultar o banco de dados para responder alguém: seja um cliente, um colega, uma emergência. E nessas horas eu preciso encontrar uma resposta rápida.

Com o tempo eu percebi uma coisa: quando a gente aprende SQL, aprende a fazer a consulta trazer o dado certo. Pouca gente aprende a pensar no trabalho que o banco tem para chegar nesse dado. A consulta funciona, mas às vezes leva minutos, e até horas. E quase ninguém percebe que, por trás, o banco está lendo uma tabela inteira, com milhões de linhas, para achar meia dúzia de registros.

Daí veio a pergunta deste trabalho: dá pra ter um passo a passo que mostre o que está errado numa consulta, o que mudar, e quanto melhorou?

**Slide 4 — O problema** (1 min 30 s)

- A consulta é aceita quando devolve o resultado certo, mesmo que leia a tabela inteira para achar 7 linhas (a consulta V1 procurava 7 linhas em 10,1 milhões).
- O custo só aparece depois, em produção, quando os dados crescem.
- As ferramentas automáticas chegam tarde: recebem a consulta pronta e não explicam a quem escreveu por que saiu cara.
- Analogia: procurar um assunto num livro sem índice remissivo.

**Fala:**&#32;

Uma das consultas do meu trabalho procura 7 linhas numa tabela de 10,1 milhões. Sem o índice certo, o banco lê a tabela inteira para achar essas 7. É como procurar um assunto num livro sem índice remissivo: você acha, mas folheando o livro todo.

Com pouco dado, ninguém percebe. O problema aparece depois, quando a tabela cresce e o sistema fica lento. As ferramentas automáticas chegam nesse momento: pegam a consulta pronta e sugerem um índice. Mas não explicam a quem escreveu por que aquela consulta saiu cara.

**Slide 5 — Objetivo geral** (45 s)

- Propor um *framework* de 4 camadas (diagnóstico, análise, prescrição, validação) para otimizar consultas no SQL Server.
- Meta: reduzir em pelo menos 20% as leituras lógicas, ou seja, as páginas que o banco lê (explico no slide 8).

**Fala:** O objetivo geral do meu projeto é de propor um *framework*, um passo a passo com quatro camadas: diagnóstico, análise, prescrição e validação. Ele organiza boas práticas de indexação e de escrita de consultas no SQL Server. As práticas já existiam. O que o trabalho propõe é a ordem de aplicação e um jeito de conferir se funcionou.

O critério que eu utilizei para o *framework, *é se redução da mediana das leituras lógicas é de pelo menos 20%.

**Slide 6 — Objetivos específicos** (1 min)

1. Revisar 8 trabalhos correlatos.
2. Catalogar 4 classes de antipadrões, 19 consultas.
3. Definir o modelo do *framework* com critérios verificáveis.
4. Executar o experimento antes e depois no Stack Overflow 2010.
5. Medir a variação das leituras lógicas, do tempo de processamento e do tempo de execução.

**Fala:** Para chegar lá, são cinco objetivos específicos. O primeiro foi revisar quatro trabalhos correlatos e suas téses. O segundo, montar um catálogo com quatro classes de antipadrão, que são jeitos de escrever SQL que não levam em consideração o custo computacional. Realizei todos os testes com 19 consultas diferentes. O terceiro, definir o *framework* com critérios que dá para verificar em cada camada. O quarto, rodar o experimento antes e depois num banco real e público, o Stack Overflow de 2010. E o quinto, medir quanto mudaram as leituras lógicas, o tempo de processamento e o tempo de execução.

**Slide 7 — Justificativa** (45 s)

- Método manual e iterativo para quem escreve a consulta, no momento da escrita.
- Cada recomendação é verificada por medida, incluindo o custo de escrita do índice.
- Não citar os correlatos aqui; eles ficam para a Discussão.

**Fala:** Por que fazer isso? Porque a forma como a consulta é escrita já decide boa parte do custo dela. Entre os trabalhos que analisei, não encontrei um método para esse momento. O *framework* é manual, aplicado por quem escreve, e mostra a relação entre o jeito de escrever, o índice e o desempenho. Cada recomendação passa por uma medida antes de ser aceita.

O SQL Server foi escolhido porque tem ferramentas próprias de diagnóstico, como o Query Store, que guarda o histórico dos planos de execução.

## 3. Conceitos (slides 8–9, \~2 min)

Só o que a banca precisa para entender os resultados.

**Slide 8 — Leitura lógica: a régua do trabalho** (1 min)

- O banco guarda os dados em páginas; cada página lida conta 1 leitura lógica.
- Por que contar páginas em vez de cronometrar: o número não depende da máquina e saiu igual em 138 de 150 grupos medidos. O que muda a contagem é o caminho que o banco escolhe (plano).
- Analogia (sugestão): contar quantas páginas do livro você folheou, em vez de cronometrar a leitura.

**Fala:** No meu trabalho, usei a leitura lógica como unidade de medida. Entre o tempo de resposta de uma consulta e a quantidade de páginas lidas, a quantidade de páginas é menos sensível ao ambiente em que o banco de dados roda. O tempo de resposta muda de acordo com a máquina e com o que mais está rodando nela.&#32;

**Slide 9 — Índice e antipadrão** (1 min)

- Sem índice: ler a tabela inteira (varredura). Com índice: ir direto ao trecho (busca), como o índice remissivo de um livro.
- Antipadrão: um jeito de escrever a consulta que faz o banco trabalhar mais do que precisa.
- Figura: os dois caminhos lado a lado.

**Fala:** A segunda ideia é o índice. Sem índice na coluna que a consulta filtra, o banco só tem um caminho: ler a tabela inteira e testar linha por linha. Isso é a varredura. O índice funciona como o índice remissivo no fim de um livro, uma lista em ordem que diz onde está cada assunto. Com ele, o banco vai direto ao trecho que interessa. Numa das consultas, a tabela de postagens tem mais de 800 mil páginas. Com a consulta reescrita e o índice certo, ela passou a ler 47 somente.

E o antipadrão é um jeito de escrever a consulta que faz o banco trabalhar mais do que precisa. Às vezes ele até impede o uso do índice.

## 4. Materiais e métodos (slides 10–13, \~4 min)

**Slide 10 — O framework de 4 camadas** (1 min 30 s)

- Figura: Diagnóstico → Análise → Prescrição → Validação, com seta de volta ao início.
- Uma frase por camada: achar o problema no plano de execução; ver os índices que já existem; reescrever a consulta, criar um índice ou os dois; medir antes e depois.
- Se a melhora ficou abaixo de 20% ou algo piorou, o processo volta para a camada 1.
- Analogia (sugestão): médico — exame, diagnóstico, receita, retorno.

**Fala:** Agora o método. O *framework* tem quatro camadas e funciona parecido com uma consulta médica.

- O diagnóstico é o exame. Eu olho o plano de execução do SQL Server, que mostra o que o banco realmente fez, e procuro os sinais de antipadrão.&#32;
- A análise é entender a causa: se falta um índice, ou existe um que a consulta não consegue usar o indices existentes?
- A prescrição é a receita: reescrever a consulta, criar um índice ou os dois, com a ordem das colunas justificada.&#32;
- E a validação é o retorno: medir antes e depois e comparar com o índice que o próprio SQL Server sugere.

Se a redução  das leituras lógicas ficou abaixo de 20%, ou se algo piorou, o processo volta ao diagnóstico. Isso aconteceu com uma consulta no experimento, e eu mostro nos resultados.

**Slide 11 — Os 4 antipadrões** (1 min)

- F: função na coluna filtrada (ex.: `YEAR(CreationDate) = 2010`).
- S: subconsulta correlacionada no lugar de junção.
- C: `SELECT *`, pedir todas as colunas.
- V: varredura por falta de índice.
- 19 consultas no total (17 principais + 2 de controle).

**Fala:**&#32;

F é função aplicada na coluna do filtro, como pedir que o ano da data seja 2010. O banco calcula a função linha por linha e não consegue ir direto ao trecho do índice.&#32;

S é a subconsulta correlacionada, uma consulta dentro da outra que, roda de novo para cada linha da consulta de fora. É como, para cada cliente de uma lista, abrir de novo o arquivo inteiro de pedidos só para contar os pedidos dele.

C é o SELECT asterisco, pedir todas as colunas quando só algumas são usadas. Isso pesa mais em tabelas com colunas grandes.

E V é a varredura por falta de índice. No exemplo do slide, a consulta procura os votos da postagem de número 1 milhão. Sem índice na coluna PostId, o banco não sabe onde estão esses votos e lê a tabela inteira, mais de 10 milhões de votos. Com o índice, ele vai direto ao grupo de dados que contém o PostID, como no índice remissivo do livro.

**Slide 12 — Ambiente e dados** (45 s)

- Stack Overflow 2010: dados reais, 9 tabelas, 19,3 milhões de linhas, \~9 GB.
- SQL Server 2022 em Docker; ferramenta própria em Python que mede e grava tudo em SQLite.
- Figura: arquitetura (consulta → SQL Server → 3 canais de medida → SQLite → tabelas/gráficos).

**Fala:**&#32;

- Os dados reais são de uma cópia do banco do Stack Overflow, o site de perguntas e respostas de programação, com dados de 2008 a 2010.&#32;
- O banco é o SQL Server 2022, num contêiner Docker.&#32;
- Foi usada uma ferramenta própria em Python. Ela executa cada consulta, coleta as medidas por três caminhos diferentes: o relatório que o próprio SQL Server mostra ao rodar a consulta, com páginas lidas e tempo; o plano de execução real; e o Query Store, o histórico de desempenho que o banco guarda. Tudo fica gravado num arquivo SQLite. As tabelas e as figuras do artigo foram geradas desses arquivos.

**Slide 13 — Como foi medido** (45 s)

- Cada consulta foi medida antes e depois, e serve de comparação para ela mesma.
- 20 repetições com os dados já na memória (cache quente), 8 com a memória limpa (cache frio).
- Regras e limiar escritos em 25/10/2026, antes da coleta.

**Fala:** Cada consulta foi medida antes e depois e serve de comparação para ela mesma. Foram 20 repetições com os dados já na memória, o cenário quente, e 8 com a memória limpa, o cenário frio. O experimento completo rodou duas vezes. No cenário quente, as medianas das leituras lógicas deram iguais nas duas rodadas, em todos os 56 pares de consulta e variante. E os critérios, inclusive o limiar de 20%, estão num documento datado de 25 de outubro, escrito antes da coleta.

**Slide 13 — Demonstração ao vivo** (4 a 5 min)

- No slide: "Demonstração" e os três passos: Painel → uma consulta do catálogo → uma consulta nova, ao vivo.
- **Ideia central:** "O *framework* não ficou no papel. Ele roda numa ferramenta, e qualquer consulta passa pelas quatro camadas."
- Dica: no app as classes aparecem como AP1 a AP4. AP1 = F (função), AP2 = S (subconsulta), AP3 = C (colunas demais), AP4 = V (falta de índice).

**Antes da banca (15 min antes)**

- [ ] Mac na tomada. No terminal: `colima start`, depois `pratica/infra/scripts/up.sh`, depois `cd pratica/interface && TCCLAB_AO_VIVO=1 ./run.sh`.
- [ ] Abrir http://127.0.0.1:5173 no tema claro, na rodada r2-compat160, e abrir o Painel uma vez: ele leva alguns segundos calculando.
- [ ] Rodar a consulta das medalhas uma vez para aquecer o banco. Depois excluir a consulta salva, para que a da banca seja a N1.
- [ ] Deixar a consulta da demonstração copiada (está no passo 3).

**Passo 1 — Painel: os resultados (1 min)**

- Clique: **Painel**.
- Toque nisto: o "−99,9%" das leituras lógicas (aponte o número grande); o anel "16 de 17 atingiram o critério"; a faixa "Hipótese confirmada".
- No gráfico "Páginas lidas antes e depois": cada linha é uma consulta, um ponto é o antes e o outro o depois. A escala é logarítmica: cada marca é 10 vezes menos. Aponte a S2, a única abaixo do critério.
- Ponte: "Vamos abrir uma dessas consultas."

**Passo 2 — Uma consulta do catálogo, camada por camada (1 min 30 s)**

- Clique: **Consulta → F1** (YEAR e MONTH sobre a data das postagens). Use "Esconder lista" para ampliar.
- ① Diagnóstico: o achado "confirmado". O texto da consulta (função na coluna) e o plano (Clustered Index Scan, a tabela inteira) dizem a mesma coisa.
- ② Análise: a consulta usa 0,52% da tabela, mas lê a tabela inteira.
- ③ Prescrição: a reescrita (intervalo de datas) e o índice, cada um com o porquê. Aponte o "800.856 → \~46 páginas".
- ④ Validação: agora medido, não estimado. De 800.856 para 47 páginas (−99,994%), com o mesmo resultado (selo de equivalência).
- Ponte: "Essas são as 19 consultas do experimento. E se eu escrever uma agora?"

**Passo 3 — Uma consulta nova, ao vivo (2 min)**

- Clique: **+ Nova consulta** → colar a consulta → nome (opcional) → **Diagnosticar ao vivo**.

```sql
SELECT u.Id, u.DisplayName,
  (SELECT COUNT(*) FROM dbo.Badges b WHERE b.UserId = u.Id) AS Medalhas,
  (SELECT MAX(b.Date) FROM dbo.Badges b WHERE b.UserId = u.Id) AS UltimaMedalha
FROM dbo.Users u
WHERE YEAR(u.CreationDate) = 2008 AND MONTH(u.CreationDate) = 8
```

- Em português: os usuários que entraram em agosto de 2008, com quantas medalhas cada um ganhou e quando ganhou a última.
- Enquanto o console roda (uns 25 s), narre as etapas: valida que é só leitura, conecta ao banco, pede ao SQL Server o plano sem executar a consulta, procura os antipadrões, gera as correções e confere no banco se a correção devolve as mesmas linhas.
- A tela volta sozinha para a lista, com a consulta salva como N1. Toque nisto: ① seis problemas, de três classes (F, S e V); ③ a reescrita junta as duas correções, e cada índice vem com o porquê; ④ "sim: as mesmas 2.815 linhas" e o ganho esperado (Badges −95,4%, Users −99,2%), marcado como estimativa.
- Ponte: "Voltando aos slides, o resumo dos resultados."

**Se perguntarem**

- "Os números da consulta nova são medidos?" Não: o ganho é uma estimativa do módulo. A medição com 20 repetições foi feita nas 19 consultas do catálogo.
- "A ferramenta altera o banco?" Não. O diagnóstico só pede o plano, e a conferência executa as duas consultas, que são de leitura.

**Plano B (se o app não abrir ou travar)**

- Não insista mais de 30 segundos. Diga "vou mostrar pelos slides" e siga para o slide de resultados. Os slides ocultos (por classe, reescrita × índice, custo de gravação) voltam com um clique no deck.

(Acho que podemos tirar esse slide da apresentação. se os professores perguntarem eu falo.)

## 5. Resultados (slides 14–18, \~5 min)

Cada gráfico: título que já é a conclusão → o que é cada eixo e cor → onde olhar → a frase final.

**Slide 14 — A hipótese foi confirmada: 99,9% menos leituras** (1 min)

- 17 consultas principais: redução mediana de 99,9% (meta era 20%).
- 16 de 17 passaram da meta; a exceção foi S2 (6,4%).
- Tempo de processamento e de execução: −99,0% (valores relativos, ambiente emulado).
- Gráfico: redução por consulta, com a linha dos 20% marcada.

**Fala:** Agora, os resultados. A pergunta era: o *framework* reduz pelo menos 20% da mediana das leituras lógicas? Neste gráfico, cada barra é uma consulta, e a altura mostra quantos por cento das leituras deixaram de ser feitas. A linha tracejada marca os 20%. Nas consultas, a redução mediana foi de 99,9%.

Separando por classe, três das quatro ficaram praticamente no máximo: função, o SELECT, e a falta de índice, com valores acima de 99%. Porém a linha da subconsulta ficou bem abaixo das outras.

A consulta típica passou a ler cerca de um milésimo das páginas que lia antes. 16 das 17 passaram do limiar.&#32;

**Slide 15 — Resultado por antipadrão** (1 min)

| Classe | Redução mediana das leituras |
| --- | --- |
| F — função na coluna | 99,9% |
| S — subconsulta | 63,1% |
| C — SELECT \* | 100% |
| V — falta de índice | 100% |

- Onde olhar: a subconsulta é a única bem abaixo das outras.

**Fala:**

A exceção é a barra vermelha, a S2, com 6,4%. Esse número pede cuidado. A classe tem só quatro consultas. Duas reduziram mais de 97%, e duas reduziram pouco, 28,9% e 6,4%. Neste caso, reiniciamos o processo e na segunda analise obtivemos um ganho de 95,9%.

**Slide 16 — Só reescrever não basta** (1 min)

- Reescrita sozinha: mediana de 0%. Índice sozinho: 88,5%. Os dois juntos leram menos que o índice sozinho em 11 de 12 consultas.
- Frase final: o ganho vem da combinação consulta + índice.

**Fala:** Aqui eu separo o efeito de cada recomendação, nas 12 consultas que têm reescrita. Só reescrever, sem criar índice, deu mediana zero. Nas classes de função e de SELECT asterisco, não mudou uma página sequer. Faz sentido: sem índice, o único caminho continua sendo ler a tabela inteira. O melhor caso foi a subconsulta S1, em que a reescrita sozinha reduziu 66,5%.

Só criar o índice deu 88,5%. E os dois juntos leram menos que o índice sozinho em 11 das 12 consultas. A exceção foi a S4. Na maioria dos casos, reescrita e índice não são alternativas: um completa o outro.

**Slide 17 — Índice errado pode piorar** (1 min)

- S1: com um índice que não tem todas as colunas que a consulta pede, ela leu 2,06× as páginas da original e levou \~40 s contra 7 s.
- V4: ordem das colunas invertida leu 75× as páginas da ordem certa (825 contra 11).
- Frase final: por isso a camada de validação existe.

**Fala:** O experimento também mediu de propósito dois índices mal escolhidos, para mostrar por que a validação existe.

Na S1, o índice acha as linhas certas mas não tem todas as colunas que a consulta pede. Para cada linha, o banco voltou à tabela buscar o resto. A consulta leu 2,06 vezes as páginas da original e passou de 7 para cerca de 40 segundos. O índice existia, foi usado e piorou.

Na V4, são as mesmas duas colunas, só que em ordem invertida. Na ordem certa, a consulta leu 11 páginas. Na invertida, 825: 75 vezes as da ordem certa, embora ainda bem abaixo da consulta sem índice. Sem medir, os dois índices pareceriam boas ideias.

(podemos tirar esse slide pois vou mostrar na demonstração)

**Slide 18 — O preço do índice e o caso S2** (1 min)

- Custo de escrita dos índices do framework: 1 a 3× no log na maioria (exceção: INSERT em Badges e Users, 4,6 a 14,1×); os nativos para `SELECT *`: até 28×.
- S2 não passou na 1ª volta; o framework mandou voltar. Na 2ª volta, pós-hoc e não prevista antes da coleta: 95,9%.
- Frase final: o método manual e a sugestão nativa se complementam.

**Fala:** Índice não sai de graça: toda gravação na tabela também atualiza o índice. Esse custo foi medido pelo volume gravado no log. Nos índices do *framework*, ficou entre 1 e 3 vezes na maioria dos casos. A exceção foi o INSERT em quatro índices de duas tabelas de linha estreita, Badges e Users, de 4,6 a 14 vezes. Já o índice que o SQL Server sugere para SELECT asterisco em Posts copia as demais colunas, e o UPDATE chegou a quase 28 vezes.

E a S2. A prescrição indexou a tabela que não era o gargalo. A maior parte das leituras vinha do filtro na tabela de postagens, e o índice nativo cobriu esse filtro. Como a S2 ficou abaixo de 20%, a regra do *framework* manda voltar ao diagnóstico. A segunda volta não estava prevista antes da coleta: ela foi medida depois de ver esse resultado, como análise pós-hoc. Nela, a S2 chegou a 95,9%, e o tempo de execução caiu de 2,9 segundos para 34 milissegundos.

(podemos tirar esse slide pois vou mostrar na demonstração)

## 6. Discussão (slides 19–20, \~2 min 30 s)

**Slide 19 — Onde cada trabalho atua** (1 min 30 s)

- Figura: linha do tempo da consulta (escrever → executar → ajustar) com os 8 correlatos posicionados.
- Infraestrutura: Leis e Kuschewski (2021). Otimizador: Gretscher e Dittrich (2025).
- Automação de índices/sintonia: Wu et al. (2024), Brucato et al. (2024), Marins et al. (2021), Perciliano et al. (2021), Oliveira et al. (2022).
- Reescrita automática: Araújo et al. (2014), sem ligação com índice.
- Este trabalho: entra enquanto a consulta é escrita, é manual e mede cada mudança.

**Fala:** Agora, a comparação com os oito trabalhos correlatos, organizados pelo ponto em que cada um atua.

Leis e Kuschewski, de 2021, atuam na infraestrutura: que máquina contratar na nuvem. Gretscher e Dittrich, de 2025, olham por dentro do otimizador, do ponto de vista de quem constrói o banco. O grupo maior automatiza a escolha de índices e a sintonia. São o levantamento de Wu e colegas e o trabalho de Brucato e colegas, os dois de 2024, e três trabalhos brasileiros de sintonia, de Marins, Perciliano e Oliveira. O mais próximo do meu é o de Araújo e colegas, de 2014, que reescreve consultas automaticamente, mas sem ligar a reescrita à estratégia de indexação.

Em todos eles, a consulta já está escrita quando a solução entra. Entre esses oito, não encontrei um método manual, para quem escreve, que junte antipadrão, índice e medida.

(resumir a fala, não preciso focar muito nos trabalhos correlatos)

**Slide 20 — O que os resultados dizem a eles** (1 min)

- Wu et al.: parte dos métodos automáticos não considera as modificações. Aqui, a sugestão nativa custou até 27,7× no log.
- Gretscher e Dittrich: o otimizador converteu S5 e aproveitou o índice em F5, mas não converteu `YEAR`, `DATEDIFF`, `UPPER` nem subconsultas múltiplas.
- Leis e Kuschewski: mesmo hardware, e as leituras mudaram de 800.856 para 3 páginas só mudando consulta e índice.
- Araújo et al.: até 92,5% lá; aqui, a reescrita isolada deu 0% em duas classes e 66,5% no melhor caso (S1). Comparar só a ordem de grandeza.

**Fala:** E o que os meus resultados dizem a esses trabalhos. Wu e colegas mostram que parte dos métodos automáticos não considera o impacto das modificações. Aqui, a sugestão nativa do SQL Server também não informa esse custo, e um índice sugerido para SELECT asterisco custou quase 28 vezes no log do UPDATE. Com Gretscher e Dittrich, a pergunta é o que o otimizador já resolve sozinho. Ele converteu a subconsulta única do controle S5, e no controle F5 aproveitou o índice mesmo com a conversão da coluna. Mas não resolveu funções como YEAR e DATEDIFF na coluna, nem várias subconsultas sobre a mesma tabela. Com Leis e Kuschewski, o contraste é que a máquina ficou a mesma, e as leituras caíram de 800.856 para 3 páginas só mudando a consulta e o índice. Araújo e colegas relataram até 92,5% com reescrita automática. Aqui, a reescrita sozinha chegou a 66,5% no melhor caso e a zero em duas classes. Eles podem ter usado outra métrica, então comparo só a ordem de grandeza.

## 7. Conclusão e fechamento (slides 21–23, \~2 min)

**Slide 21 — Conclusão** (1 min)

- Objetivo geral atingido: redução mediana de 99,9% nas leituras lógicas (meta: 20%).
- Achado: sozinha, a reescrita não reduziu as leituras em duas das três classes com reescrita, e um índice mal escolhido chegou a piorar a consulta.
- Contribuições: framework, catálogo de 19 consultas, protocolo de medição e evidência experimental.
- Limitações (1 linha): ambiente emulado, um só conjunto de dados e um só sistema gerenciador, sem usuários simultâneos, aplicação pelo próprio autor.

**Fala:** Voltando ao objetivo: propor um *framework* de quatro camadas, com o critério de reduzir em pelo menos 20% a mediana das leituras lógicas. O objetivo foi atingido. A redução mediana foi de 99,9% nas 17 consultas principais, com uma ressalva: a S2 só passou do limiar na segunda volta, que foi pós-hoc.

O que eu levo para a prática: sozinha, a reescrita não reduziu as leituras nas classes de função e de SELECT asterisco. E um índice mal escolhido chegou a 2,06 vezes as leituras da original. As contribuições são o *framework*, o catálogo com 19 consultas, o protocolo de medição, com o custo de escrita incluído, e a evidência do experimento.

As limitações principais: o banco rodou emulado, usei um só conjunto de dados e um só sistema gerenciador, não testei com vários usuários ao mesmo tempo, e o framework foi aplicado por mim mesmo.

**Slide 22 — Trabalhos futuros** (30 s)

- Testar com desenvolvedores reais.
- Relação entre seletividade e ganho; outros dados, sistemas e usuários simultâneos.
- Combinar o método manual com a sugestão nativa de índices.

**Fala:** Como trabalhos futuros, o primeiro é testar com outros desenvolvedores, porque fui eu quem aplicou o *framework*. O segundo é estudar a relação entre a seletividade das colunas e o tamanho do ganho. Depois, levar o catálogo para outros dados, outros sistemas e cargas com vários usuários ao mesmo tempo. E estudar como combinar o método manual com a sugestão nativa de índices, que nos meus resultados se complementaram.

**Slide 23 — Obrigado** (30 s)

- Agradecer banca, orientadora, público (e família, se quiser). Depois voltar à capa.

**Fala:** Agradeço à professora Ana Cláudia pela orientação, aos professores Allan e Cristiano pela leitura do trabalho e a todos que vieram \[e à minha família, se quiser\]. Fico à disposição para as perguntas.

## 8. Tempo e pendências

O roteiro soma cerca de 21 min 30 s em 23 slides, perto da meta de 20 min (18 a 22 min está bom). Com a demonstração, chega a \~24 min. As falas escritas somam 2.365 palavras sem o slide 3: cerca de 17 min a 140 palavras por minuto. Com a motivação, as pausas e a leitura dos gráficos, deve ficar perto de 20 min. Confirme cronometrando o primeiro ensaio.

| Bloco | Slides | Tempo |
| --- | --- | --- |
| Abertura | 1–2 | 1 min |
| Introdução | 3–7 | 5 min |
| Conceitos | 8–9 | 2 min |
| Métodos | 10–13 | 4 min |
| Resultados | 14–18 | 5 min |
| Discussão | 19–20 | 2 min 30 s |
| Conclusão | 21–23 | 2 min |

Se precisar cortar: juntar os slides 12 e 13, e o 18 vira slide de reserva para perguntas.

- [ ] Escrever a motivação pessoal (slide 3), com suas palavras
- [ ] Decidir se entra a demonstração da interface web
- [ ] Confirmar as titulações da banca para a capa
- [ ] Revisar as analogias (livro e índice remissivo, consulta médica)
- [ ] Depois do roteiro fechado: refazer o deck seguindo esta ordem
