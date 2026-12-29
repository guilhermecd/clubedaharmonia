# Auditoria de distribuição, variedade e repetitividade das questões

Clube da Harmonia · 28/12/2026 · **2ª versão, revisada** · auditoria diagnóstica, **sem nenhuma alteração no produto**.

**Referência auditada:** `main` em `4de5236` (merge do PR #81). O PR #81 (Fase 11, T9) está integrado: a T9 final revisada (`ee6213e`) é a mesma árvore da `main`. Etapas T1 a T9: **79 partes**, 176 níveis e 186 unidades, porque as revisões em variantes (T5.8 N2, T6.9 N2, T7.11 N2, T8.10, T9.9) foram analisadas por variante A/B/C.

**Nesta pasta do repositório** ([README](README.md)): este relatório, o [plano técnico](PLANO-TECNICO.md), as [decisões pedagógicas](DECISOES-PEDAGOGICAS.md), a [matriz](MATRIZ.md) (atualizada depois da Fase 11.1), os [exemplos](EXEMPLOS.md) e os `scripts/`. Os CSV brutos, a planilha e o relatório visual não são versionados: os scripts os geram em `dados/`. Os números deste relatório são do **diagnóstico, antes da Fase 11.1**; o efeito da Frente A está no [comparativo](COMPARATIVO-FASE-11-1.md).

---

## 0. O que mudou nesta revisão

| Ponto da revisão | Resultado |
|---|---|
| **85 × 79 partes** | Erro de digitação meu na 1ª versão: são **79 partes**. Nenhum cálculo usou 85; a simulação S4 rodou nas 79 (conferido: 79 linhas em `jornada-dificuldade-persistente.csv`). |
| **0,6% e 11% eram pisos, não resultados** | A 1ª versão escreveu "leva a no máximo 0,6%", o que estava errado. Os dois números são **limites inferiores teóricos**: o mínimo que se alcançaria evitando toda repetição evitável com as receitas atuais, estimado pelo tamanho observado de cada família. Nada garante que a implementação chegue a eles. Nesta versão, um protótipo mediu o que de fato se alcança: dentro da rodada, **0,71%** contra um piso de 0,43%; com a rodada anterior, **12,6%** contra um piso de 9,5%. Ainda são estimativas fora do produto (`PLANO-TECNICO.md`). |
| **T2: região visível do teclado** | Agora a janela do teclado **conta como diferença** (a ficha da T2 pede recortes Mi/Fá/Si: achar o Dó em outro recorte é o objetivo). Com isso, a R3 da T2 cai de 3,7% para 0,9%, a T2 deixa de ter unidade crítica e a T2.2 N1 sai de 70% para 95% de questões únicas. A medida sem janela continua na matriz (colunas `*_without_window`), para quem quiser comparar. |
| **Auditivos, rítmicos e de comparação** | Conferido campo a campo: a assinatura guarda altura, início, duração, ganho e dB, instrumento, ruído e síntese de todo som, os diagramas rítmicos e as linhas rítmicas inteiras. **Achei um defeito da 1ª versão:** nas comparações com referência ("Som 1 / Som 2" mais um som de referência), a K3 jogava fora os sons comparados e ficava só com a referência, juntando questões diferentes. Corrigido: sons ou notas comparados por rótulo ficam na assinatura. Efeito: a R3 da T1 vai de 0,7% para 0, e a T5.7 N1 de 8,3% para 4,1%. Limitação que fica: em questões de 2 opções, o distrator é metade da discriminação, mas sai da K3 quando há estímulo próprio. Isso responde por **9%** da R3 total (1,8 de 20,1 questões R3 somadas por rodada), concentrado em T5.7 AL, T3.3 SG e T5.3 VC; está registrado como caso de interpretação. |
| **Novo achado** | Em **20 famílias, a posição da resposta certa decide o estímulo**, porque as opções ficam sempre na mesma ordem (FN, NF, FV, VF, RN, NR, AI…). A repetição delas vem do balanceamento das posições, não do gerador. Ver `dados/estimulo-por-posicao.csv` e a frente A3 do plano. |
| **Ré a Ré com as notas de Dó** | Retirado. Foi um erro sugerir isso como variação de Dó maior: é outro modo (dórico), não a escala de Dó maior. |

Os números de todo o relatório foram recalculados com as assinaturas revisadas. Os da 1ª versão estão em `dados/v1/`.

## 1. Relatório executivo

**Diagnóstico:** o aplicativo quase não repete questões idênticas por acaso. Mas (a) **não tem memória nenhuma entre rodadas**; (b) **o controle dentro da rodada só evita repetir em sequência**; (c) **a regra "mesma resposta no máximo 3 seguidas" não enxerga sequências e Pares**, porque compara índices de cartões; (d) **várias famílias têm menos questões possíveis do que a receita pede**; (e) em 20 famílias, **o estímulo é decidido pela posição da resposta**, e o balanceamento de posições produz as repetições. A experiência da T8 se reproduz exatamente: na T8.1 N2, toda rodada tem 3 construções idênticas de Dó maior subindo, só com o banco embaralhado.

Números principais (186 unidades × 1.000 rodadas = 1.860.000 questões):

- **Dentro da rodada:** em média, 97,2% das questões são efetivamente diferentes (mediana 99,7%). Em 22 unidades, 10% ou mais repetem outra da mesma rodada. Piores: T5.3 N1 (24,2%), T8.1 N2 (20%, **todas embaralhadas**), T5.7 N1 (19,9%), T3.4 N1 (19,0%), T5.2 N1 (18,8%), T6.8 N1 (18,5%) e T3.5 N1 (17,9%).
- **R1, idêntica:** média de 1,2%; aparece em 47 unidades. Máximo na T5.3 N1 (21,2%).
- **R2, só embaralhada:** média de 0,5%; aparece em 28 unidades. Máximo na T8.1 N2 (20%), seguida da T6.2 N1 (10,8%) e da T9.2 N2 e T9.3 N2 (9,5%).
- **R3, semântica:** média de 1,1%. Máximo na T3.4 N1 (17,3%: mesma nota na mesma posição da pauta, com outros distratores).
- **Entre rodadas:** em média, 20,9% de uma rodada repete a anterior (mediana 12,4%; p95 64,8%). Contra as 3 anteriores, 34,0%; contra as 5 anteriores, 39,0%. Em 23 unidades, a sobreposição é de metade ou mais.
- **Capacidade dos geradores:** 16 unidades têm 20 ou menos questões diferentes no nível inteiro (T5.3 N1: 10).
- **Jornada:** com o mínimo de rodadas, a fração de questões que o aluno já tinha visto na etapa vai de 2,9% (T1) a 28,1% (T5). Com repetição de níveis (S3), vai de 7,3% a 41,5%. Na T8, ele monta Dó maior pelo EM04 7 vezes iguais (até 32 com dificuldade).
- **Criticidade diagnóstica** (limiares candidatos, não oficiais): 19 críticas, 16 altas, 23 médias e 128 baixas. Nenhuma crítica na T1, na T2 e na T7. Cinco na T5 e cinco na T9.

**Causas comprovadas:** cota maior que o banco da família; geradores sem nada a variar (escala, direção e tônica fixas); estímulo amarrado à posição da resposta; ausência de memória entre rodadas; controle limitado a "não 3 seguidas"; comparação por índice. **Não** é desbalanceamento do sorteio: onde a ficha permite várias tônicas, as cinco escalas saem 20% cada.

**Intervenção mínima com ganho significativo** (medida no protótipo, `PLANO-TECNICO.md`): a frente A, só no motor, sem banco e sem decisão pedagógica. Leva a repetição dentro da rodada de 2,75% para 0,71%, e as unidades com 10% ou mais de 22 para 7. As 7 que sobram são exatamente as de cota maior que o banco, e só a receita resolve (frente C).

### Respostas objetivas (seção 19 do pedido)

1. **Há questões exatamente iguais na mesma rodada?** Sim, em 47 das 186 unidades. Quase sempre em famílias com poucas questões possíveis ou com o estímulo amarrado à posição da resposta.
2. **Com que frequência?** Em média, 1,2% das questões. Em 16 unidades, metade ou mais das rodadas tem ao menos uma idêntica ou só reembaralhada. Pior caso: T5.3 N1, com 21,2% das questões idênticas a outra da mesma rodada.
3. **Quantas só mudam a ordem?** 0,5% em média. Na T8.1 N2, são 2 de cada 10 questões em toda rodada. Depois vêm a T6.2 N1, a T9.2 N2 e a T9.3 N2 (cerca de 10%).
4. **Partes e níveis mais repetitivos:** dentro da rodada, T5.3 N1, T8.1 N2, T5.7 N1, T3.4 N1, T5.2 N1, T6.8 N1 e T3.5 N1. Entre rodadas, T9.5 N2 (84%), T5.3 N1 (80%), T3.3 N1 (76%), T5.5 N1 (75%), T9.5 N1 (74%) e T5.2 N1 (73%).
5. **Quanto uma rodada muda em relação à anterior?** Na mediana, 88% das questões são novas. Em média, entram 5,8 questões inéditas por rodada numa sequência de 10. Nas 23 unidades com 50% ou mais de sobreposição, a rodada seguinte é, na maior parte, a mesma.
6. **Diversidade efetiva de cada gerador:** de 10 (T5.3 N1) a 6.744 (T6.6 N2) questões diferentes por nível; mediana de 383. Por família, em `dados/familias.csv`.
7. **As receitas contribuem?** Sim, em 7 níveis com cota maior que o banco (T8.1 N2, T8.1 N1, T6.2 N1, T9.2 N2, T9.3 N2, T5.3 N1 e T5.7 N1) e nos níveis curriculares de banco mínimo (T5, T9.5, T3.3), em que a repetição é de fluência.
8. **As regras de diversidade funcionam?** As que existem são cumpridas, mas não cobrem o que o contrato pede ("não considerar nova questão só por embaralhamento"). Nada impede repetir a rodada anterior, embora a metodologia peça "novos itens".
9. **A experiência da T8 se reproduz?** Sim, exatamente (seção 8).
10. **Existe nas demais etapas?** Sim, mais na T5, na T6, na T3 e na T9. A T1, a T2 (com a janela) e a T7 têm diversidade alta.
11. **Causas comprovadas:** seção 12.
12. **Intervenção mínima:** a frente A (`PLANO-TECNICO.md`). Depois, a frente B (memória das 3 últimas rodadas, lida de `game_sessions` sem migração). As receitas da frente C exigem decisão pedagógica (`DECISOES-PEDAGOGICAS.md`).

## 2. Referência e escopo

- `main` = `4de5236`; `feat/t9-armaduras-de-clave` = `ee6213e` (PR #81, integrado), sem diferença de árvore. Não houve merge, deploy, nem alteração de código, receita, ficha, banco ou dado. O `git status` do repositório continua limpo.
- Os geradores rodam pelo **código-fonte** (`packages/games/src`, `packages/theory/src`), com o `jiti` do repositório e Node 24.
- Fluxo auditado: **Trilha**. Treino livre, Desafio do dia e Revisão dos erros usam os mesmos geradores, mas não foram simulados.

## 3. Arquitetura atual de seleção das rodadas

Caminho real: `POST /trail/rounds` → `GamesService.openTrailRound` (`apps/api/src/games/games.service.ts`) → `TrailService.planRound` decide parte, nível e `goodRounds` → `plannedTrailRound` → `drawEvidencedRound` → **`drawLevel(spec, seed, round, goodRounds)`** (`packages/games/src/v2/rounds.ts`). As 10 questões são gravadas em `game_sessions.questions`, e a correção usa essa cópia.

| # | Pergunta | Implementado (código) | Documentado |
|---|---|---|---|
| 1 | Como a receita é escolhida | `levelSpec(parte, nível)`; nas revisões em variantes, `recipeOf(spec, goodRounds)`: A, B, C pelas rodadas boas acumuladas (D11/D17) | igual (fichas, D11/D17) |
| 2 | Como as famílias se distribuem | **cotas fixas** por família (`RecipeLine.count`, soma 10); `planRecipe` embaralha a ordem com no máximo 3 da mesma família seguidas (salvo exceção aprovada) | igual (contrato v1.3, item 3) |
| 3 | Como os estímulos são sorteados | cada família sorteia com `random` semeado; ferramentas em `drawing.ts`: `pick` (com reposição), `pickVaried` (evita a chave das **2 últimas** se forem iguais), `evenly` (cicla valores sem repetir até esgotar: direção, escala `anyScale`, grau), `pickNew` (não repete na rodada; **pouco usado**); `prepare` por nível (T8.4/5: graus que cobrem os acidentes; T8.7: claves 5/5; T8.6.N2: escalas 2 por rodada) | fichas pedem "variar a resposta de cada família", "não considerar nova questão só por embaralhamento" |
| 4 | Como as alternativas são escolhidas | cada família escolhe distratores (sorteio próprio); a posição da certa vem de `placesOfAnswers` (piso/teto por número de opções) | igual |
| 5 | Embaralhamento | `shuffle` (Fisher–Yates) de cartões, bancos e distratores; alguns bancos são fixos (EM25: as 21 grafias em ordem) | — |
| 6 | Controle de repetição | dentro da rodada: `longestRun(rightAnswerKey) ≤ 3`; `longestRun(noteAsked) ≤ 2`; `check` por nível (T8: `answerRunOk`, `threeTonics`, `clefCheck`). Até 300 tentativas; falha gera erro, sem relaxar | contrato: "não repetir gabarito/alvo semântico excessivamente nem considerar nova questão só por decoração/embaralhamento" |
| 7 | O que vem das rodadas anteriores | **só dois números**: `round` (rodadas terminadas no nível) e `goodRounds`. Nenhum conteúdo de rodada anterior é lido | metodologia v3.4 e ficha T8: "repetir receita com **novos itens**"; T8, revisão: "estímulos **inéditos**"; nova questão independente "**inédita**" na recuperação |
| 8 | Efeito do número de rodadas | `round` gira as posições extras da resposta certa (`fillBalanced`, `extraOrder`, `positions` de famílias) e algumas rotações previstas: EM34 da T8.6.N2 (Dó, Sol, Ré, Fá, Si♭ pela rodada), `p312Prepare` da T9 (armaduras reforçadas). **Não muda o banco de estímulos** | igual ("alternância prospectiva") |
| 9 | Efeito de acertos e erros | **nenhum** no sorteio: o resultado só muda o nível (`applyRound`) e o `goodRounds` (variante da revisão). Errar repete a mesma receita com semente nova | D17: "falha não apaga boas, repetir receita com novos itens" |
| 10 | Mecanismo adaptativo | **não existe** na Trilha. A Revisão dos erros é um modo à parte (uma questão nova por erro) | recuperação guiada 1–3 itens: experimental, não implantada |

**Diferença entre o documentado e o implementado (comprovada):** o "novos itens"/"inéditos" das fichas e da metodologia só acontece por probabilidade (semente nova), nunca por garantia. O "não considerar nova questão só por embaralhamento" do contrato não tem regra no motor. A chave usada para "não repetir gabarito" (`rightAnswerKey`) é a lista de **índices** dos cartões em `scaleSequence`, `pathSequence`, `soundSequence`, `rhythmSequence` e em todos os Pares (`matches`). Isso já está escrito no próprio código: `return q.answer.join('-')`.

## 4. Definições de repetição e assinaturas

### 4.1 Classes

R1 exata · R2 só embaralhamento · R3 semântica · R4 mesma operação cognitiva · R5 mesmo conteúdo com operações diferentes · R6 mesma mecânica.

### 4.2 Assinaturas (`scripts/lib/signatures.ts`)

| Assinatura | Mede | Como |
|---|---|---|
| **K1** | R1 | a questão inteira, sem metadados que o aluno não vê (`index`, `soundRequired`, `mustHear`, `confirm`, `evenTiming`, `reviewOf`); a ordem conta |
| **K2** | R2 | K1 com os **índices trocados pelos valores** (`correctIndex`, `correctSet`, `answer` → cartões, banco, sons, setas; `matches` → pares) e os rótulos de posição pelo que rotulam ("Som 1" → o som; "nota 1" → a nota). Coleções de escolha **ordenadas** (opções, banco, cartões, setas, pares) |
| **K3** | R3 | K2 **sem os distratores** quando a questão tem estímulo próprio. Também sem a posição inicial da nota móvel (`start`, `minStep`, `maxStep`) e sem a oitava dos cartões de nome que a tela não mostra. **Ficam:** a janela do teclado (revisão), os sons e as notas comparados por rótulo (revisão) e as alternativas que são o próprio estímulo (EM01, Ache o erro, frases da T1) |
| **K3 sem janela** | sensibilidade | K3 tirando a janela do teclado (`first`, `whiteKeys`, `minimap`), como na 1ª versão; só para comparação |
| **OP** | R4 | `kind:ask` / `kind:prompt.type` / `listen:prompt` (+ `:spot`) |
| **CT** | R5 | escala ou armadura; senão a nota perguntada; senão a resposta resumida |
| **jogo** | R6 | a mecânica da família |

Na rodada: R1 = (10 − K1 distintas)/10; R2 = (K1 − K2 distintas)/10; R3 = (K2 − K3 distintas)/10.

### 4.3 Validação manual

| Mecânica | Caso | Ferramenta | Leitura humana |
|---|---|---|---|
| Monte a sequência (T8) | T8.1 N2, EM04 ×3 | R2 | correto: mesma construção de Dó maior subindo, banco reembaralhado |
| Monte a sequência (T9) | T9.2 N2, AC13 ×2 | R2 | correto: "ponha Fá♯ e Dó♯ na ordem" |
| Relâmpago | T8.1 N1, EM02 | R1 | correto |
| Relâmpago | T3.4 N1, NM: Fá4 com {Dó, Mi, Fá, Lá} e com {Sol, Si, Dó, Fá} | R3 | correto: mesma nota na mesma posição; mudam só os distratores |
| Relâmpago | T9.4 N1, AC23: Sol maior → Fá♯ com outros distratores | R3 | correto |
| Relâmpago (opções = estímulo) | T8.1 N1, EM01 | não repetida | correto |
| Ouça e responda | T6.8 N1, O1/O2 | R1/R2 | correto: mesmo compasso e mesmo som |
| Ouça e responda (com referência) | T1.2, "qual dos dois é mais forte que a referência?" | **antes R3, agora diferente** | a 1ª versão errava: perdia os sons comparados |
| Ouça e responda (2 opções) | T5.7 N1, AL: mesmo áudio; o distrator é 2 mínimas numa e S M S na outra | R3 | **interpretação:** com 2 opções, trocar o distrator muda a discriminação pela metade. Conta como R3, mas pode ser variação legítima |
| Ache no instrumento | T4.7 N1, LOC | R1 | correto |
| Ache no instrumento | T2.2 N1, "toque o Dó" em outra janela | **agora diferente** | decisão da revisão: o recorte faz parte do problema |
| Pares | T9.2 N2, AC11 | não repetida | correto |

### 4.4 Limitações das assinaturas

- Em questões de 2 opções, a K3 pode **superestimar** a R3 (9% da R3 total).
- Em Ache o erro e em "escolha a certa entre desenhos", a K3 pode **subestimar** a R3: os distratores ficam, porque são o estímulo.
- Sons parecidos (o mesmo ritmo em outro andamento) contam como diferentes: a assinatura compara eventos, não percepção.
- O CT é heurístico: serve para T3, T4, T7, T8 e T9; na T5 e na T6 vale pouco.

## 5. Metodologia

- **A e B:** para cada unidade, 100 sequências × 10 rodadas = 1.000 rodadas e 10.000 questões. Rodada `r`: `round = r`, `goodRounds` = índice da variante e semente reproduzível `seedFor(unidade, sequência, r)` no lugar de `newSeed()`.
- **D:** cada variante A/B/C é uma unidade; uma sequência da mesma variante equivale a refazê-la depois de uma rodada abaixo de 8.
- **C:** 200 alunos por etapa e cenário, regra de passagem real (`applyRound`, D11). S1 passa sempre. **S2 = S1**, porque o sorteio não lê o acerto. S3 passa com probabilidade 0,6. S4 fica 5 rodadas abaixo de 8 em cada nível de uma parte (100 alunos × 79 partes).
- **Pisos teóricos:** na rodada, `max(0, cota − banco)` por família; entre rodadas, `min(cota, max(0, 2·cota − banco))`, com banco = formas K3 vistas em 10.000 sorteios. São **limites inferiores**: dizem o que é inevitável, não o que uma implementação alcança.
- **Protótipo das soluções** (`scripts/proto.ts`, retirado depois do motor da rodada inteira; no Git até `a3e1443`): uma cópia de `drawLevel` com as políticas A e B. Sem elas, reproduz o motor real rodada por rodada (930 rodadas conferidas). Avaliado em 186 unidades × 30 sequências × 10 rodadas, por política, mais uma referência de ruído (o motor atual com outras sementes).
- **Denominadores:** "% de questões" = sobre as 10 da rodada, média das rodadas; "% de rodadas" = rodadas com o evento, sobre 1.000; sobreposição = questões da rodada `r` cuja K3 apareceu em `r−1` (ou nas 3 ou 5 anteriores), sobre 10, média de `r ≥ 1`.

## 6. Resultados por etapa

| Etapa | Unidades | Únicas na rodada | R1 % | R2 % | R3 % | Sobreposição com a anterior | Críticas/altas | Jornada S1: já vista | Jornada S3: já vista | Revisão: já vista (S1) |
|---|---|---|---|---|---|---|---|---|---|---|
| T1 | 22 | 100,0 | 0,0 | 0,0 | 0,0 | 6,0 | 0/0 | 2,9 | 7,3 | 6,5 |
| T2 | 18 | 98,7 | 0,4 | 0,0 | 0,9 | 19,9 | 0/2 | 16,5 | 27,5 | 30,7 |
| T3 | 16 | 93,6 | 1,5 | 0,3 | 4,6 | 27,1 | 1/5 | 26,9 | 37,2 | 31,5 |
| T4 | 14 | 94,8 | 1,6 | 0,4 | 3,2 | 20,1 | 1/2 | 21,6 | 31,8 | 35,6 |
| T5 | 21 | 93,3 | 4,2 | 0,6 | 2,0 | 37,2 | 5/2 | 28,1 | 41,5 | 53,6 |
| T6 | 22 | 97,1 | 2,0 | 0,8 | 0,1 | 29,5 | 4/2 | 19,4 | 30,8 | 49,0 |
| T7 | 25 | 99,4 | 0,2 | 0,2 | 0,1 | 8,6 | 0/1 | 5,4 | 10,7 | 11,7 |
| T8 | 24 | 97,8 | 0,7 | 1,2 | 0,3 | 20,2 | 3/0 | 11,7 | 20,1 | 19,2 |
| T9 | 24 | 98,2 | 0,3 | 1,0 | 0,5 | 22,8 | 5/2 | 15,3 | 24,3 | 28,0 |

A média da T8 (97,8%) esconde a T8.1 N2, com 20% de questões reembaralhadas em toda rodada.

**Mecânicas (R6) e operações (R4):** a T1 é 93% Ouça e responda; da T2 à T9, o Relâmpago fica entre 36% e 55%. A concentração de uma operação na T8.3, na T8.7 N3 e na T8.8 é por desenho do objetivo. Detalhes em `mecanicas.csv`, `operacoes.csv` e no `relatorio-visual.html`.

## 7. Matriz consolidada

Completa em `MATRIZ.md` e na aba "Matriz níveis" da planilha. Críticas e altas:

| Unidade | Únicas % | R1 | R2 | R3 | Sobrep. ant. | Diferentes no nível | Crit. | Causa principal |
|---|---|---|---|---|---|---|---|---|
| T5.3 N1 | 75,9 | **21,2** | 0 | 3,0 | 79,6 | 10 | crítica | FV ×4 com 3 possíveis; posição decide a figura |
| T8.1 N2 | 80,0 | 0 | **20,0** | 0 | 44,3 | 119 | crítica | EM04 ×3 com 1 possível |
| T5.7 N1 | 80,1 | 12,4 | 3,4 | 4,1 | 67,6 | 14 | crítica | AI ×4 com 3; posição decide |
| T5.2 N1 | 81,2 | **17,0** | 0 | 1,8 | 72,8 | 12 | crítica | posição decide (NF, FN) |
| T6.8 N1 | 81,4 | 12,2 | 6,3 | 0 | 71,3 | 12 | crítica | O1/O2 ×4 com 4, sem controle |
| T5.3 N2 | 84,1 | 13,9 | 0 | 2,0 | 64,3 | 14 | crítica | posição decide (FV, VF) |
| T6.2 N2 | 87,0 | 13,0 | 0 | 0 | 57,0 | 16 | crítica | banco de 16 |
| T5.5 N1 | 87,0 | 13,0 | 0 | 0 | 75,0 | 12 | crítica | posição decide (RN, NR) |
| T4.7 N1 | 87,9 | 12,1 | 0 | 0 | 28,0 | 464 | crítica | LOC ×5 com 7 notas, sem controle |
| T8.1 N1 | 88,0 | 10,1 | 1,8 | 0 | 37,6 | 382 | crítica | EM02 ×3 com 2 |
| T6.2 N1 | 89,0 | 0,3 | **10,8** | 0 | 44,9 | 45 | crítica | A3 ×2 com 1 |
| T9.2 N2 | 90,0 | 0,5 | 9,5 | 0 | 46,5 | 63 | crítica | AC13 ×2 com 1 |
| T9.3 N2 | 90,0 | 0,5 | 9,5 | 0 | 47,6 | 59 | crítica | AC20 ×2 com 1 |
| T9.4 N1 | 91,1 | 0,1 | 0,9 | 7,9 | 62,2 | 17 | crítica | AC25 ×2 com 2; AC23 4 de 5 |
| T3.3 N1 | 93,2 | 2,2 | 1,3 | 3,4 | 76,0 | 14 | crítica | notas da T3.3 (curricular) |
| T8.2 N3 | 96,7 | 3,3 | 0 | 0 | 66,5 | 16 | crítica | EM15 e EM16 com 2 cada |
| T6.7 N1 | 98,4 | 0,6 | 1,0 | 0 | 64,8 | 20 | crítica | P1/P2 com 2 (curricular) |
| T9.5 N1 | 100 | 0 | 0 | 0 | 74,3 | 14 | crítica | 5 armaduras × claves (curricular) |
| T9.5 N2 | 100 | 0 | 0 | 0 | 84,1 | 18 | crítica | 8 conversões (curricular) |
| T3.4 N1 | 81,0 | 0,3 | 1,4 | **17,3** | 43,4 | 44 | alta | NM ×6 com 7, sem controle |
| T3.5 N1 | 82,1 | 0,3 | 0,9 | 16,7 | 53,9 | 50 | alta | NM ×5 com 5 |
| T4.1 N1 | 83,3 | 1,8 | 4,6 | 10,3 | 55,3 | 20 | alta | NOM, REF |
| T2.5 N1 | 84,1 | 0 | 0 | 15,9 | 56,0 | 17 | alta | banco de 17 |
| T5.2 N2 · T5.3 N3 · T3.1 N1 · T3.1 N2 · T3.4 N2 · T4.2 N1 · T2.5 N2 · T6.4 N1 · T6.8 N2 · T7.4 N2 · T9.2 N1 · T9.3 N1 | | | | | | | alta | ver `MATRIZ.md` |

**As mais diversas** (sobreposição até 1%, de 2.000 a 6.400 questões diferentes): T1.3 N4, T9.6 N2, T1.7 N1–N3, T7.10 N2, T1.2 N5, T2.7 N3 e T9.7 N2/N4.

## 8. Relatório detalhado da T8

### 8.1 Operações por nível (categorias da seção 10 do pedido; `dados/t8-operacoes.csv`)

| Nível | Mistura de operações (por rodada) |
|---|---|
| T8.1 N1 | reconhecer a ordem 4 · direção 3 · erro de ordem 3 — **tudo Dó maior** |
| T8.1 N2 | nota que falta 4 · **construir a escala inteira 3** · completar segmento 3 — **tudo Dó maior** |
| T8.2 N1 | estrutura T/ST 7 · completar segmento (deslocamento) 3 |
| T8.2 N2 | estrutura 5 · construir o padrão T/ST 3 · erro 2 |
| T8.2 N3 | completar segmento 5 · próxima nota/passo 4 · construir inteira no teclado 1 |
| T8.3 N1 / N2 | identificar graus 10 (três tônicas ou mais por rodada) |
| T8.4 / T8.5 (N1, N2) | nota que falta (grafia) 3 · construir com grafia 2 (1 inteira + 1 trecho) · completar segmento no teclado 2 · erro 2 · construir inteira no teclado 1 |
| T8.6 N1 | estrutura 3 · ordem 3 · graus 2 · construir inteira descendo 2 |
| T8.6 N2 | completar segmento 5 · próxima nota 4 · construir inteira no teclado 1 |
| T8.7 N1 / N2 / N3 | ler na pauta e graus / escrever, grafia e ler / erros 10 |
| T8.8 N1 / N2 / N3 | ouvir e comparar / corresponder / classificar 10 |
| T8.9 N1 / N2 | pertencimento 7 + erro 3 / produzir 6 + próxima nota 4 |

### 8.2 Construções da escala inteira (`dados/t8-niveis.csv`, 1.000 rodadas por nível)

| Nível | Construções inteiras por rodada | Diferentes entre si | Repetem a da rodada anterior |
|---|---|---|---|
| T8.1 N2 | 3 (EM04) | **1** | **100%** (só reembaralhada; idêntica 0,1%) |
| T8.2 N3 | 1 (EM16, teclado) | 1 | 49,4% (há só 2) |
| T8.4 N1 / T8.5 N1 | 2 (EM25 inteira + EM27) | 2 | **76%**, idênticas (o EM25 inteiro tem banco fixo: Sol maior é sempre a mesma questão) |
| T8.4 N2 / T8.5 N2 | 2 | 2 | 62% / 75% |
| T8.6 N1 | 2 (EM31, descendo) | 1,88 | 37,4% (reembaralhada) |
| T8.6 N2 | 1 (EM34) | 1 | 0% (rotação por rodada funciona) |
| T8.10 A / B | 2 / 3 | 2 / 3 | 36% / 53% na repetição da variante |

**Na jornada** (`dados/t8-jornada-construcoes.csv`, 200 alunos):

- **S1 (mínimo de rodadas, 33):** 29 construções inteiras, só **17,7 diferentes**. 11,3 são iguais a uma anterior reembaralhada, e 4,8 são idênticas até na ordem. **Dó maior pelo EM04: 7 vezes**, todas iguais (3 + 3 + 1 da revisão B). Sol maior (EM25 inteiro + EM27): 1 + 2. Si♭ maior (EM27): 3.
- **S3 (passa 60%, ~55 rodadas):** 47 construções inteiras, 21,3 diferentes, 25,8 reembaralhadas e 13,9 idênticas. Dó maior pelo EM04: em média 11 vezes, **no pior aluno 32 vezes**.

### 8.3 As perguntas específicas da T8

- **Quantas vezes o aluno constrói exatamente a mesma escala?** 7 (S1) a 32 (pior caso S3) só no EM04. No conjunto da T8, 11 de 29 construções (S1) repetem uma já feita.
- **Quantas vezes só muda a ordem dos cartões?** Na T8.1 N2, 2 em toda rodada (20% das questões) e 3 em toda rodada seguinte. Em `scaleSequence`, a assinatura por índice (`rightAnswerKey`) dá chaves diferentes em **100%** desses pares, por isso a regra "máximo três" nunca os detecta.
- **Quantas vezes a mesma escala aparece numa rodada?** 10 de 10 na T8.1, 8 a 10 na T8.4/T8.5 e 7 na T8.2 N1 e N3. Exigência da ficha: os níveis são sobre Dó maior, depois sobre Sol, Ré, Fá e Si♭. Onde a ficha permite várias tônicas, o máximo é 2 por rodada (T8.6, T8.9) e 1 a 4 na T8.7.
- **A mesma construção entre rodadas sucessivas?** T8.1 N2 100%; T8.4/T8.5 62–76%; T8.2 N3 49%; T8.6 N1 37%; T8.6 N2 0%.
- **O balanceamento das cinco escalas funciona onde é permitido?** **Sim.** T8.6 N2, T8.9 N1 e N2: 20% cada escala; T8.3 N1, T8.6 N1 e T8.7 N2: 13,7–14,5% cada (o resto são questões sem escala definida). Leve desvio na T8.7 N3 (Dó 15,7% contra 21%) e nas revisões, que herdam a escala fixa da origem (EM01 em Dó).
- **A concentração numa escala é curricular ou do sorteio?** **Curricular** na T8.1, T8.2, T8.4 e T8.5 (ficha: "T8.1.N1 Reconhecer a ordem de Dó maior"; "T8.4.N1 e T8.5.N1 concentram a escala atual"). O que **não** é curricular é haver 3 construções idênticas na mesma rodada: a ficha só registra "T8.1.N2 tem três EM04 integrais; medir duração", sem afirmar que podem ser iguais. E o contrato v1.3 diz que embaralhamento não faz questão nova.
- **Há estímulos diferentes para o mesmo objetivo sem antecipar conteúdo?** Para o EM04 (T8.1.N2), **não** encontrei variação legítima da própria construção: começar de outra nota com as notas de Dó maior (Ré a Ré, por exemplo) seria outro modo, não a escala de Dó maior. A construção descendente integral é reservada à T8.6 (EM31), e com casas já dadas a questão vira EM05. Por isso a saída é a receita: EM04×1 · EM05×4 · EM06×5, simulada em `DECISOES-PEDAGOGICAS.md` (seção 3).

## 9. Rodadas sucessivas (simulação B)

- Sobreposição K3 com a anterior: média 20,9%, mediana 12,4%, p95 64,8%, máximo 84,1%. Idênticas (K1): média 12,3%.
- Contra as 3 anteriores: 34,0% (p95 86,8%). Contra as 5 anteriores: 39,0% (p95 91,1%).
- Questões inéditas por rodada (contra todas as anteriores da sequência): média 5,8.
- O único elemento com memória é a rotação por `round` (posições, EM34, `p312Prepare` da T9). Onde ela existe, a sobreposição cai: a T8.6 N2 tem 0% nas construções.

## 10. Revisões (simulação D)

- **Dentro da rodada:** 100% de questões únicas em todas as variantes de T5.8 N2, T6.9 N2, T7.11 N2, T8.10 e T9.9.
- **Refazer uma variante depois de falhar:** de 1,8% (T7.11 B) a **23,9%** (T9.9 B) de sobreposição com a tentativa anterior. Na T8.10: A 10,4%, B 18,0%, C 4,0%. A ficha da T8 pede "repetir variante falhada com estímulos inéditos": **inconsistência comprovada**, pequena em valor absoluto. A frente B resolve.
- **Entre variantes A → B → C (S1):** de 0% (T8, T9) a 8,4% (T6). As receitas A/B/C usam famílias diferentes, e isso funciona.
- **Contra o que o aluno já viu na etapa (S1):** T1 6,5%, T7 11,7%, T8 19,2%, T9 28,0%, T2 30,7%, T3 31,5%, T4 35,6%, T6 49,0% e **T5 53,6%**. Na T5 e na T6, metade da revisão já foi respondida antes, por causa dos bancos pequenos das origens. **Pendente de validação** (recuperar é o objetivo; repetir o estímulo não é proibido).

## 11. Jornada (simulação C)

- **S1 = S2:** quem passa com 10/10 e quem passa com 8/10 veem a mesma distribuição.
- **S1, já vista antes na etapa:** T1 2,9%, T7 5,4%, T8 11,7%, T9 15,3%, T2 16,5%, T6 19,4%, T4 21,6%, T3 26,9% e T5 28,1%.
- **S3:** de 7,3% (T1) a 41,5% (T5). Máximo de exposições da mesma questão: 32 (T8), 31 (T3).
- **S4 (5 rodadas ruins por nível numa parte):** T5.3 (87% já vista; 19 rodadas com 24 questões diferentes; uma vista até 30 vezes), T9.5 (83%), T3.3 (80%), T4.1 (74%), T5.5 (74%), T6.2 (67%) e T3.1, T3.4, T3.5 (66%). Quem tem dificuldade recebe quase sempre as mesmas questões. **Pendente de validação com alunos:** pode ser prática útil ou decoreba do gabarito.

## 12. Problemas, causas e classificação

| # | Problema | Causa | Prova | Classificação |
|---|---|---|---|---|
| P1 | T8.1 N2: 3 construções idênticas de Dó maior por rodada | receita EM04×3 + gerador sem nada a variar; chave por índice esconde | comprovada | **excessiva comprovada**; contraria o contrato v1.3, item 3 |
| P2 | Cota maior que o banco: A3, AC13, AC20 (1 possível); EM02 (2); FV e AI na T5 (3) | cotas fixas; poucos estímulos | comprovada | **defeito de distribuição** |
| P3 | Estímulo decidido pela posição da resposta em 20 famílias; o balanceamento de posições repete a figura | opções em ordem fixa + `fillBalanced` agrupando famílias com o mesmo número de opções | comprovada (`estimulo-por-posicao.csv`) | **defeito de geração** (a ordem fixa é da ficha; a repetição não) |
| P4 | Repetição evitável dentro da rodada em 154 famílias | `pickVaried` só barra a mesma chave 3 vezes seguidas | comprovada | **defeito de distribuição** |
| P5 | A regra "mesma resposta no máximo 3 seguidas" não vê sequências e Pares | `rightAnswerKey` por índice | comprovada (100% na T8.1 N2) | **defeito** |
| P6 | Rodadas sucessivas repetem muito (23 unidades ≥ 50%) | sem memória entre rodadas + banco pequeno | comprovada | **inconsistência com a metodologia** onde o banco permite; **limitação curricular** onde não permite |
| P7 | Refazer uma variante de revisão repete até 24% | sem memória | comprovada | **inconsistência com a ficha da T8** |
| P8 | Bancos mínimos em níveis iniciais (T5, T9.5, T3.3, T6.7/8) | conteúdo curricular restrito | comprovada (tamanho); hipótese (se é demais) | **pendente de validação** |
| P9 | Dificuldade persistente = mesmas questões (até 87%) | sem memória; a mesma receita se repete | comprovada | **pendente de validação** |
| P10 | Concentração de operação ou escala por nível (T8.1, T8.3, T8.8, T1) | objetivo do nível | comprovada | **pedagógica necessária / aceitável** |
| P11 | Famílias redundantes entre si | não encontradas (EM04/05/06 são operações diferentes) | verificada | **R5 aceitável** |

**Hipóteses descartadas:** desbalanceamento do sorteio (o `evenly` funciona) e regra de passagem como causa (ela só decide quantas vezes a receita se repete).

## 13. Propostas

O plano completo, com o protótipo, está em **`PLANO-TECNICO.md`**; as decisões de receita, em **`DECISOES-PEDAGOGICAS.md`**. Resumo:

| Frente | O que faz | Medido no protótipo | Banco | Aprovação pedagógica |
|---|---|---|---|---|
| **A** | assinatura musical única; `rightAnswerKey` por valor; posições sem reposição nas 20 famílias amarradas; até 8 candidatas por lugar, com cópia do estado de sorteio | repetição na rodada 2,75% → **0,71%** (piso 0,43%); unidades ≥ 10%: 22 → **7** | nenhum | não |
| **B** | preferir o que não saiu nas **3 últimas** rodadas do nível (questões já gravadas em `game_sessions`) | com a anterior 20,9% → **12,6%** (mediana 12 → 0,9; piso 9,5%); com as 3 anteriores 34,0% → **25,5%** | sem migração; 1 leitura a mais | não |
| **C** | 7 mudanças de cota no mesmo objetivo; 11 repetições curriculares para confirmar; 3 opcionais | T8.1 N2 (EM04×1 · EM05×4 · EM06×5): 20% → 0 na rodada; 44% → 18% com a anterior (com B) | nenhum | **sim** |

Ordem: A primeiro (cumpre o contrato e destrava a T5.3 e a T5.7); C em paralelo como decisão; B depois de A.

## 14. Prioridades

| Prioridade | Achado | Escopo |
|---|---|---|
| **Crítica** | P1 (T8.1 N2) e P2 com banco de 1 (A3, AC13, AC20) | local (receita) |
| **Alta** | P3 (posição decide o estímulo), P4 (controle na rodada), P5 (chave por índice) | **transversal** (frente A) |
| **Alta** | P6 e P7 (sem memória) | **transversal** (frente B) |
| **Média** | P2 com banco de 2–3 (EM02, FV, AI); P9 revisões da T5 e da T6 | local |
| **Pendente de validação** | P8 bancos curriculares; P9 dificuldade persistente; distratores em questões de 2 opções | local |
| **Aceitável** | P10, P11; balanceamento das escalas; revisões diferentes entre A/B/C; T1, T2 e T7 | — |

Os limiares de criticidade (`scripts/lib_crit.py`) são diagnósticos, para ordenar a lista. Não são regra oficial.

## 15. Limitações

- As assinaturas são aproximações (seção 4.4). Os casos de interpretação estão marcados.
- "Banco" = formas vistas em 10.000 sorteios. Para geradores grandes, o espaço real é maior; 80 unidades esgotaram o espaço observado na metade da amostra.
- Os pisos são limites inferiores, e os números das frentes A e B vêm de um protótipo fora do produto: **estimativas, não garantias**. A implementação real precisa medir de novo com o teste de 1.000 rodadas por nível.
- Sem dados de alunos: S1–S4 são cenários sintéticos, com acerto independente da questão.
- Fluxos não simulados: Treino livre, Desafio do dia, Revisão dos erros e liberação pelo professor.
- Tempo e fadiga não foram medidos.
- A classificação pedagógica é proposta da auditoria; precisa do Guilherme e dos professores.

## 16. Reprodução

Comandos, pré-requisitos e o que não se versiona: [README.md](README.md#reproduzir). As sementes são reproduzíveis (`lib/seed.ts`); os mesmos argumentos, no mesmo código, dão os mesmos números.
