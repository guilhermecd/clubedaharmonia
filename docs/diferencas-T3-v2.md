# T3 v2.0 · diferenças em relação à ficha revisada

Ficha: `docs/trilha/T3-pauta-e-clave-de-sol/revisao-v2.0/FICHA.md` (e o `CONFIGURACAO.yaml` da mesma pasta). A versão 2.0 está **desligada para alunos** (`ACTIVE_CONTENT_VERSION.T3 = '1.0'`); o professor a experimenta com `?version=2.0` na rodada de experimentar, só onde `PREVIEW_PARTS` está ligado.

## Pedaço 3A · T3.1 a T3.3 (O01 a O05)

Fotos em 390×844, 360×800 e 1280×800 (`docs/telas/`):
- `t3v2-lm-erro-*.png`: LM na pauta sem clave, depois do erro, sem "Ouvir";
- `t3v2-ct-*.png` e `t3v2-ct-erro-*.png`: CT, antes da resposta e depois do erro;
- `t3v2-dr-erro-*.png`, `t3v2-ci-erro-*.png`, `t3v2-tr4-erro-*.png`: DR, CI e TR de 4 notas, depois do erro;
- `t3v2-vz-*.png`: VZ da T3.3, antes da resposta.

| Ponto | Como ficou | Por quê / alternativa |
|---|---|---|
| Gabarito equilibrado | **Família a família**: cada família de uma rodada tem o gabarito equilibrado (diferença máxima de 1), e a posição com uma questão a mais troca a cada rodada. | A ficha da T3 manda equilibrar "por conjunto de opções compatível" (§7). Linha/Espaço e Nota 1/Nota 2 são conjuntos diferentes. Na T4, o equilíbrio era entre todas as questões com o mesmo número de alternativas, como decidido para ela; **não foi levado para a T3**. |
| Pauta sem clave (T3.1) | Nada soa, nem depois da resposta, e o retorno fica sem o botão "Ouvir" (campo `silent` na questão). | §3: "não reproduzir uma altura arbitrária". **Muda em relação à 1.0**, que toca a nota. Só na 2.0. |
| LI | 4 das 5 linhas, de baixo para cima; as 3 que não são a resposta saem de toda a pauta, não só as vizinhas. | Na 1.0, as 4 opções eram sempre vizinhas. |
| LM | 4 das 9 posições, de baixo para cima, sempre com linhas **e** espaços; as outras 3 também saem de toda a pauta. Todas as 9 posições aparecem como resposta ao longo das rodadas. | §5: "misturando linhas/espaços". |
| PS | A outra nota fica a 1–3 posições da certa. No O01, a posição pedida é sempre uma linha; no O02, qualquer posição. | O O01 é das linhas; o O02 acrescenta os espaços. |
| CP (O03) | Três perguntas, em partes iguais: "Qual nota é mais aguda?", "Qual nota é mais grave?" e "A Nota 2 é mais grave ou mais aguda que a Nota 1?". Pares a 4 posições ou mais. | §5 ("mais grave/aguda ou relação da segunda com a primeira"). |
| Pares sem repetir | Um par de notas nunca se repete na mesma rodada (CP, CT, DR, CI). | §7: "evitar repetições de exemplos". |
| DR (O03) | "A melodia sobe ou desce?", respostas **Sobe** e **Desce**, com pares a 4 posições ou mais. | O O03 é de "posições distantes"; a ficha não dá distância própria para a DR. |
| CT (nova) | A pauta com a Nota 1 e a Nota 2; duas alternativas **lado a lado**, cada uma com o mesmo teclado em miniatura, **Dó4 a Sol5** (todo o alcance da T3), com as teclas das duas notas acesas e numeradas "1" e "2": numa, na ordem certa; na outra, trocadas. O texto ("O 1 à esquerda", "O 1 à direita") fica só para leitor de tela. | §5: "não exige nome nem altura exata; duas alternativas distintas; referência gráfica consistente". As teclas acesas são as das notas, mas nada pede para reconhecê-las. Uma em cima da outra não cabia no celular (passava 176 px antes da resposta); o teclado Dó4–Si5 (14 brancas) ficava apertado demais lado a lado. |
| CT (O04) | Notas vizinhas (1 posição). | **Escolha minha:** a ficha não dá distância para a CT no O04. O objetivo é "posições vizinhas, iguais e trajetórias". Alternativa: até 3 posições. |
| CI (O04) | "A Nota 2 é igual, mais grave ou mais aguda que a Nota 1?", três respostas; vizinhas ou iguais. Com 4 CI e 3 respostas, cada rodada tem 2–1–1, e a resposta com 2 troca a cada rodada; toda rodada tem pelo menos um "Igual". | §5 e §6.1 ("mesma altura só com resposta igualdade"). |
| TR (O04) | 3 ou 4 notas vizinhas ou repetidas, nunca todas iguais; "Como a melodia andou?", 4 alternativas na ordem fixa (subiu, repetiu, desceu). Com 4 notas, a resposta tem 3 movimentos ("Subiu, repetiu, desceu"). As 3 erradas saem de todos os outros movimentos possíveis. | §5. A ficha não diz quantas alternativas: 4, como a REL da T4. **Alternativa:** distratores só com um movimento diferente (mais difíceis). |
| TR: retorno sem nomes | Na T3.2, o retorno diz o movimento e "Compare cada nota com a seguinte.", sem os nomes das notas (ensinados só na T3.3). | Ordem da trilha. |
| NM e VZ (T3.3) | Alternativas sempre **Fá, Sol, Lá, Si**; as duas notas da VZ ficam em Fá4–Si4. | §6.1 ("Em O05 as quatro opções são Fá/Sol/Lá/Si"). |
| SG (T3.3) | Só a forma "Qual delas é o Sol?": Sol4 e outra nota de Fá4–Si4. | §5 permite "selecionar Sol4 entre duas notas **ou** identificar a segunda linha". Usei só a primeira, que lê a nota na pauta. **Alternativa:** metade das SG perguntando a linha do Sol. |
| Modo `tight` depois da resposta | Na CT e na TR, a linha "Modo professor" e a etiqueta da etapa saem no celular depois da resposta, como já acontecia na T4. | O retorno de erro de 2 linhas não cabia em 360 px. |

### Competências (tabela aprovada em 18/12/2026)

Cada questão grava só o que a família dela pede (`answers.competencies`), sempre dentro das "competências possíveis" da família (§5; o sorteio recusa a rodada se uma família gravasse fora delas). Nenhum acerto é atribuído competência a competência: a resposta grava o resultado da questão inteira.

| Objetivo | Família → competências gravadas | Evidência preparatória |
|---|---|---|
| O01 | LS, LI, PS: C08 | sim |
| O02 | ES, LM, PS: C08 | sim |
| O03 | CP, CT: C08+C01 · DR: C08+C02 | sim |
| O04 | CI, CT: C08+C01 · TR: C08+C02 | sim |
| O05 | NM, VZ: C08+C06 · SG: C08 | não |

- **Três camadas separadas no código:** as competências **associadas ao objetivo** (`T3_OBJECTIVE_COMPETENCIES`, tiradas da matriz v0.7, §4; a ficha da T3 não dá uma lista por objetivo. É informação técnica derivada, para relatório, **não uma definição pedagógica oficial**, e não é gravada); as **possíveis da família** (`T3_POSSIBLE_COMPETENCIES`, iguais às do YAML, conferidas por teste); e as **exigidas pelo item** (gravadas).
- **Evidência preparatória:** coluna nova `answers.preparatory` (migração só aditiva; as respostas antigas ficam `false`). O01 a O04 gravam `true`: o C08 delas é preparação espacial e relacional (pauta sem clave, posições e relações), não leitura de altura determinada, e não serve sozinho como prova de leitura. Nas revisões (T3.8), a marca segue o objetivo de origem.
- **C01 e C02 visuais** (O03, O04) ficam com a modalidade `visual`: aplicação da relação gráfica, não evidência auditiva (matriz §4).
