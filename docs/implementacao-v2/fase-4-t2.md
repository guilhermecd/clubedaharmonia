# Fase 4 · T2 v2.0 (ativação desligada)

Branch `feat/t2-v2`, criada a partir da `main` **depois** da integração do PR #35 (T3 v2.0) · Fonte: `docs/trilha/T2-notas-no-teclado/revisao-v2.0/` (ficha, configuração, conferência e registro: T2-D01–D12, T2-P01–P05). `ACTIVE_CONTENT_VERSION.T2` continua `1.0`. Fichas e configurações oficiais não mudam sem autorização específica. Commits locais por bloco; relatório e aprovação ao fim de cada bloco; um push e um PR no fim da fase. Sem merge, ativação ou migração real sem autorização.

Documentos transversais vigentes na conferência (18/12/2026): metodologia v3.3, matriz v0.9, contrato v1.2, plano de validação v1.3, registro geral v3.3, plano de compatibilização; Laboratório de Escalas (PR #34, conceitual, fora do escopo).

## Diagnóstico (resumo)

A estrutura da 1.0 e da 2.0 é a mesma (8 partes, 18 níveis, mesmos códigos; `STRUCTURE_V2.T2` já confere). O conteúdo muda: T2.3 sem nomes nas teclas e recortes Mi/Fá/Si (a 1.0 usa uma oitava fixa e nomes nas questões 1–5); T2.4 com opções por nível e N3 com origem; T2.5 com V5 (montagem sem pauta); T2.6 com R1 "próximo", R2 em visão geral e R3 de seleção livre com "Pronto" (a 1.0 fixa o número de toques, o que revela a resposta, e dá ~ mesmo com tecla errada); T2.7 inteiramente nova (A1–A5).

Reaproveitado: motor `v2/rounds.ts`, `KeyboardView` (`lit`, `reference`, `confirm`, minimapa, 15 brancas a partir da ponta esquerda), `keyChoice`, `name`, prompt `octave`, `SequenceQuestion` (`reusableCards`, `partialFromOne`, `components`), `ListenQuestion` (`startLetter`, `melodyKeys`, `mustHear`, `replayAfterAnswer`), experimentar com `?version=2.0`, `planMigration`/`simulateMigration`, `e2e/support/trial.ts`. **Não** transferidos: regra AX, condições auditivas e durações da T3, início do PN, gabarito família a família.

## Plano em blocos (aprovado em 18/12/2026)

| Bloco | Partes e objetivos | Famílias | Novo |
|---|---|---|---|
| 4A | T2.1–T2.2 (O01–O02) | G1, G2, G3, D1, D2, D3 | `keyboard/t2-v2.ts`; recortes de 8 brancas Dó3–Si5; exceção específica do alvo fixo do O02; G3 com 1ª/2ª e 2ª/3ª pretas; tecla preta nas tarefas de nota natural (✗ com a mensagem da ficha); tabela de competências |
| 4B | T2.3–T2.4 (O03–O08) | L1, L2, L3, N1, N2, N3 | opções por nível; N3 com origem O03/O04/O05; todas as ocorrências válidas pelo nome |
| 4C | T2.5 (O09–O11) | V1–V5 | direção explícita; V5 só com texto, distrator, primeira casa fixa fora da pontuação |
| 4D | T2.6 (O12–O13) | R1, R2, R3 | 15 brancas; R1 "próximo" (7 brancas); R2 em visão geral sem toque; R3 com seleção múltipla e "Pronto" |
| 4E | T2.7 (O14–O16) | A1–A5 | áudio da T2; ouvir até o fim; A4 com banco e primeira nota fixa; A5 com teclas candidatas; testes de acerto sem ouvir |
| 4F | T2.8 (O17–O18) e fechamento | revisões herdadas | origem gravada; migração simulada; Trilha da turma; cartões; fotos; conferência final |

## Decisões de 18/12/2026 (aprovação do plano)

### 1. Competências gravadas

| Objetivo | Família → competências gravadas | Modalidade |
|---|---|---|
| O01 | G1, G2, G3: C06 (**preparatória**: orientação espacial, não conhecimento dos nomes) | visual |
| O02 | D1, D2, D3: C06 | visual |
| O03–O05 | L1, L2, L3: C06 | visual |
| O06–O08 | N1, N2: C06 · N3: C06 com origem O03/O04/O05 | visual |
| O09–O11 | V1–V5: C06 | visual |
| O12–O13 | R1, R2, R3: C07; C06 complementar só quando o conhecimento nominal é efetivamente exigido (a definir item a item no 4D e levar para aprovação) | visual |
| O14–O16 | A1–A4: C02+C06 · A5: C02+C06 (ficha) | auditiva |
| O17–O18 | competências, modalidade e condições da origem | da origem |

- Nenhum C01 automático. Não atribuir competência só por ser possível na família; acerto não é domínio automático.
- **R2 isolada não demonstra domínio de C07** (contagem é evidência complementar).
- **A5 e C07:** a seleção exige altura exata; registrado como questão de harmonização da matriz (v0.9 dá C07 só a O12/O13). Grava C02+C06 até lá.
- **G1–G3 preparatórias:** documentar a natureza preparatória. A representação técnica será avaliada no 4A **sem** reutilizar indevidamente o `preparatory` da T3, que qualifica só o C08 (decisão 5 do 3A). Proposta a apresentar no relatório do 4A.
- **Origem da conferência:** o YAML da T2 não tem tabela de competências possíveis por família. Os testes separam o que é conferido contra o YAML (partes, níveis, objetivos, receitas, famílias, jogos, origens das revisões, competência do nível) do que é conferido contra esta tabela aprovada.

### 2. Faixa auditiva

Estímulos auditivos em **Dó4–Si5**, provisório e condicionado à validação. Tarefas instrumentais mantêm Dó3–Si5.

### 3. Duração

Cerca de **0,45 s por nota e 0,10 s de intervalo** (ficha T2): hipótese de calibração, não valor homologado. Ataques distinguíveis nas repetições.

### 4. Escuta

O estímulo toca inteiro uma vez antes de liberar a resposta; depois, replay e resposta livres, sem penalidade. Falha de áudio não conta como erro nem como questão válida. Alternativas e escolhas silenciosas na reconstrução até a confirmação.

### 5. Interação

Toque direto nas tarefas simples (uma tecla); confirmação ("Pronto") nas seleções múltiplas (R3), montagens (V5, A4) e na A5. Seleção preservada durante a rolagem; rolar nunca vale como resposta. **Diferença de interação entre T2, T3 (T3.6 com "Pronto") e T4 registrada para validação futura de usabilidade.**

### 6. Laboratório do teclado

Implementação completa **adiada**; a função pedagógica continua vigente (não revogada). Os cartões guiados dão as referências visuais, sem criar níveis ou rodadas obrigatórias:

- T2.3: Dó/Ré/Mi em relação ao grupo de duas pretas; Fá/Sol/Lá/Si em relação ao grupo de três; os nomes saem antes das questões avaliativas;
- T2.6: a repetição dos nomes em registros diferentes.

Também adiadas: as atividades guiadas direcionadas após dificuldade (1–3 itens). Uma arquitetura transversal de laboratórios (teclado, escalas — PR #34) pode ser estudada depois, fora desta fase.

### 7. Migração

Códigos das partes e conclusões da 1.0 mantidos, inclusive da T2.7 (não é parte substituída). **Nenhuma conclusão antiga vale como evidência das habilidades novas** (reconstrução melódica e demais). Registrada a possibilidade de oferecer depois as atividades novas como recuperação opcional, sem apagar conclusões nem criar bloqueio. Preservar histórico, desbloqueios, tentativas abertas e versões; testar idempotência e reversão. Só migração simulada.

### 8. Substituição de itens

Mecanismo automático de substituição de itens revelados ou inválidos **adiado**. Garantia: nenhum item revelado ou inválido conta como evidência independente válida; sem substituto, a rodada fica inconclusiva, sem penalidade. **Limitação técnica a registrar antes da ativação.**

### 9. Plano e testes

- Blocos 4A–4F, testes por bloco e suíte completa no fim.
- Exceção do alvo fixo do O02 **específica** do nível, sem enfraquecer as regras gerais do motor.
- T2.7: estratégias de acerto sem escuta medidas com os geradores reais, incluindo pistas das alternativas, do recorte do teclado e da posição inicial.
- Nenhuma cota, condição ou gabarito relaxado em silêncio; impossibilidades registradas e levadas para aprovação.

## Testes previstos

Por bloco: geradores reais (400 rodadas por nível: receita e família contra o YAML, competências contra a tabela aprovada, gabarito pela representação musical, equilíbrio, recortes sem grupo de pretas cortado, alvo existente, cobertura dos nomes); API (rodadas da 2.0, parte seguinte recusada na 2.0 e jogada na 1.0); front (unidade); navegador Chromium Linux em 390, 360 e computador (rodadas inteiras, todas erradas, o que for novo) e regressão do que for compartilhado (`FindView`, `SequenceBoard`, `ListenView`: T2/T3/T4 1.0 e T3/T4 2.0).

Específicos: O02 sorteável (4A); ocorrências múltiplas e alvo sem posição fixa na tela (4B); Si–Dó nas duas direções (4C); seleção fora da área visível, rolagem sem resposta, R3 todas erradas e ~ (4D); acerto sem ouvir e falha de som (4E); migração simulada idempotente e reversível (4F).

Final: theory, i18n, games, web, API, API ponta a ponta, Playwright, lint, formatação, tipos e build; a T2 1.0 continua ativa e passando nos testes antigos.

## Pendências transversais (registradas, fora desta fase)

Validação com César, Renan e alunos; calibração e audibilidade do áudio; harmonização da matriz (inclusive A5/C07); divergências documentais da T3/T4; "Pronto" × toque direto entre etapas; esquema canônico YAML; ativação das versões revisadas; migração real com backup e reversão; substituição automática de itens; laboratório do teclado e recuperação guiada. Acrescentadas em 19/12/2026: uma forma única, para todas as etapas, de identificar competências preparatórias item a item (hoje `answers.preparatory` só qualifica o C08 da T3); e a correção da execução duplicada do CI (depois da T2, com diagnóstico dos gatilhos antes de alterar).

## Divergências documentais identificadas no diagnóstico

1. A pasta `revisao-v2.0` da T2 aponta para matriz v0.3, metodologia v2.1 e registro v2.1; a ficha diz "D17 pendente" e o YAML `nao_especificada_D17`, mas a v3.3 dá a D17 como resolvida (acumulativa). O código já acumula.
2. O YAML não tem competências possíveis por família (só uma por nível).
3. Matriz v0.9: C06 em O14–O16 "conforme item"; YAML: só C02; ficha: C02 primária, C06 tradução nominal, C01 fundamento.
4. A5: ficha C02+C06, mas a tarefa exige altura exata (C07; matriz só em O12/O13).
5. Parâmetros de áudio da T2 diferentes dos da T3 (esperado: etapas separadas).
6. "Ouvir até o fim" não está na ficha T2; adotado pela decisão 4 de 18/12/2026, coerente com o contrato v1.2.
7. T2.7 muda de conteúdo inteiro mantendo o código da parte (decisão 7).

## Bloco 4A · T2.1 e T2.2 (feito)

| Objetivo | Receita (YAML) | Competências gravadas | Teclado |
|---|---|---|---|
| O01 | G1 3, G2 3, G3 4 | C06 (preparatória: orientação pelos grupos, documentada) | 8 brancas começando em Dó, Mi, Fá ou Si, oitavas 3 e 4 |
| O02 | D1 4, D2 4, D3 2 | C06 | 8 brancas começando em Mi, Fá ou Si, oitavas 3 e 4 (um Dó só) |

- **Arquivo novo** `packages/games/src/keyboard/t2-v2.ts`; a T2 1.0 (`keyboard/t2.ts`) não mudou.
- **Recortes:** de Dó3 a Si5; cada recorte tem exatamente um grupo de 2 e um de 3 inteiros (o gerador recusa o contrário), nenhum grupo cortado, sem nomes nas teclas. Os inícios e as oitavas se revezam por família (cada um antes de repetir), então a resposta muda de lugar na tela: o Dó da D1 cai na 2ª, 5ª ou 6ª tecla em partes iguais (teste).
- **G1:** qualquer preta do grupo pedido vale; os dois tamanhos em toda rodada. **G2:** o grupo inteiro aceso, opções 2 e 3; com 3 G2, 2–1 com a sobra alternando por rodada (motor). **G3:** 7 lugares sem nomes (esquerda e direita de cada grupo, entre as 2 pretas, entre a 1ª e a 2ª e entre a 2ª e a 3ª do grupo de 3); por rodada 2 laterais e 2 internas; os 7 aparecem (teste). Texto novo: "Toque a branca entre a 1ª e a 2ª preta do grupo de 3".
- **D1/D2/D3:** o Dó; a branca logo antes ou logo depois dele (2 de cada por rodada); "Esta tecla é o Dó?" com um Sim e um Não por rodada, o Não acendendo Ré, Si ou Fá.
- **Tecla preta onde se pede nota natural** (D1, D2): ✗, com o texto da ficha ("Nesta atividade, procure a nota natural nas teclas brancas. As pretas também têm nomes, que veremos depois."). Campo `naturalOnly` na questão (DTO, Swagger, `openapi.json`, conversor do front). A 1.0 mantém o texto dela ("Essa tecla preta ainda não tem nome…"), que contradiz a v2.0 mas fica até a ativação.
- **Exceção do O02:** `LevelSpec.fixedTargetName`, só para o objetivo listado em `fixedTargetNameException` do YAML (teste). Ela retira apenas a regra "mesmo nome no máximo 2 vezes seguidas"; as demais (família, gabarito, Sim/Não) continuam. Teste: sem a exceção, o O02 não sorteia.
- **Toque direto** (decisão 5): uma tecla responde, como na 1.0 e na T4.
- **Preparatória (G1–G3):** registrada em `T2_PREPARATORY_FAMILIES` e na documentação; a coluna `answers.preparatory` fica `false` (ela qualifica só o C08 da T3). Ver proposta no relatório.

| Teste | Resultado |
|---|---|
| Geradores reais (400 rodadas por nível): contra o YAML (objetivo, receita, família e jogo, competência do nível, exceção do alvo fixo, Sim/Não); contra as decisões (competências da tabela, modalidade, preparatório falso); recortes, grupos, G1/G2/G3, D1/D2/D3, tecla preta ✗, O02 sem a exceção | 16 de 16 |
| `packages/games` inteiro | 646 de 646 |
| API: rodadas da 2.0 de T2.1 e T2.2 gravando objetivo, família, competências, modalidade; `naturalOnly`; tecla preta ✗; T2.3 recusada na 2.0 e jogada na 1.0; T3 v2, T4 v2, trilha; health (`openapi.json`) | 46 + 3 de 49 |
| Front, unidade (textos novos e o da 1.0 preservado) | 204 de 204 |
| Navegador Chromium Linux, 3 tamanhos: T2.1 e T2.2 da 2.0 inteiras (2 sementes), todas erradas, G3 interna do grupo de 3, tecla preta na D1; `keyboard.spec` (T2 1.0). Na 1ª passada o teste da tecla preta falhou nos 3 tamanhos: o conversor do front descartava `naturalOnly`; corrigido | 27 de 27 |
| Navegador Linux em 360 px, regressão: `t3-v2.spec`, `t4.spec` | 108 de 108 |
| ESLint, Prettier, tipos | sem erros |

O teste da T3 v2 que usava a T2.1 como "parte ainda sem 2.0" passou a usar a T1.1.

## Decisões de 19/12/2026 (aprovação do 4A)

1. **Competências preparatórias, opção A (provisória):** sem migração. G1–G3 são evidência preparatória de C06, identificável pelo objetivo (O01) e pela família (`T2_PREPARATORY_FAMILIES`). `preparatory = false` nas respostas da T2 **não** é evidência plena de conhecimento dos nomes; a distinção vale também nas revisões O17/O18 (a origem é preservada). Pendência transversal registrada acima.
2. **Área de toque ampliada dos grupos:** implementar agora (feito no 4B).
3. **Dica da D1** ("Procure o grupo de 2 pretas."): mantida. O Dó nunca é destacado antes da resposta.
4. **CI duplicado:** tarefa técnica separada, depois da T2, com diagnóstico e proposta antes de alterar.

## Bloco 4B · T2.3 e T2.4 (feito)

| Objetivo | Receita (YAML) | Nomes | Competência gravada |
|---|---|---|---|
| O03 | L1 4, L2 3, L3 3 | Dó, Ré, Mi | C06 |
| O04 | L1 4, L2 3, L3 3 | Fá, Sol, Lá, Si | C06 |
| O05 | L1 4, L2 3, L3 3 | os 7 | C06 |
| O06 | N1 6, N2 2, N3 2 (origem O03) | Dó, Ré, Mi; N1 com as 3 opções fixas | C06 |
| O07 | N1 6, N2 2, N3 2 (origem O04) | Fá, Sol, Lá, Si; N1 com as 4 fixas | C06 |
| O08 | N1 6, N2 2, N3 2 (origem O05) | os 7; N1 com 4 nomes seguidos em volta do aceso | C06 |

- **Recortes:** 8 brancas, sem nomes, começando em Mi, Fá ou Si (oitavas 3 e 4), **nunca no nome perguntado**: o nome aparece uma vez só, com seu grupo inteiro ao lado. Inícios e oitavas revezam por família e por nome; o mesmo nome cai em lugares diferentes da tela (teste).
- **L1:** "Toque o …"; vale toda tecla com o nome (nos recortes sorteados há uma; o teste de correção confere duas ocorrências num recorte Fá–Fá).
- **L2:** "entre o X e o Z", "logo depois do X" ou "logo antes do Z", só com nomes já ensinados (no O03, só Dó, Ré e Mi; no O04 e no O05, os 7). "Depois" é sempre para o agudo, na ordem dos nomes. Os três tipos aparecem (teste).
- **L3 / N3:** duas brancas acesas, de nomes diferentes, **exatamente uma** com o nome pedido, no máximo 3 brancas de distância; "Tecla 1" é a da esquerda e o lado certo é equilibrado na rodada.
- **N1:** uma branca acesa. Opções fixas no O06/O07 (na ordem dos nomes, então o nome aceso segue o lugar equilibrado da resposta); no O08, 4 nomes seguidos em volta do aceso (os vizinhos, confusões comuns), com o certo nos 4 lugares (teste).
- **N2:** "Esta tecla é o …?" com **um Sim e um Não por rodada** (equilíbrio próprio da família, separado da N3, que também tem 2 opções); o Não acende um vizinho dentro do nível.
- **N3:** grava `originObjectiveId` O03/O04/O05, com as competências da origem; não conta como nomeação.
- **Mesmo nome no máximo 2 vezes seguidas** (§3), pelo nome de que a questão trata.
- **Tecla preta** onde se pede nota natural (L1, L2): o retorno da 4A.
- **Área ampliada dos grupos (G1):** faixa de 48 px acima de cada grupo inteiro, da largura do grupo, sem cobrir nenhuma branca; as duas faixas sempre aparecem (nenhuma revela a resposta); o toque vale pelo grupo; depois da resposta o grupo inteiro fica marcado e as faixas se desligam. Campo `groupArea` na questão (só G1 da 2.0); dica "Toque nas pretas ou na faixa em cima delas.". A 1.0 não muda.
- **Cartão da T2.3 na 2.0:** teclado de Fá a Fá com os nomes (não começa no Dó, então o nome vem dos grupos, não do lugar), e o texto acrescenta "O nome vem dos grupos de pretas, não do lugar na tela. Nas perguntas, os nomes saem das teclas.". Textos em `trail.cardV2`; o cartão e o caminho de experimentar passaram a levar `?version=2.0`. Para os alunos (1.0), o cartão é o de antes.

| Teste | Resultado |
|---|---|
| Geradores reais (400 rodadas por nível): contra o YAML (receita, família e jogo, origem da N3) e contra as decisões (C06, modalidade, nomes do nível, relações, uma das duas teclas, Sim e Não, opções fixas e plausíveis, lugar da resposta, repetição de nomes) | 32 de 32 |
| `packages/games` inteiro | 662 de 662 |
| API: rodadas da 2.0 dos 8 níveis (T2.1 a T2.4) gravando objetivo, origem da N3, competências, modalidade; `naturalOnly`, `groupArea`; T2.5 recusada na 2.0; T3 v2; health | 34 de 34 |
| Front, unidade (cartão por versão; faixa dos grupos) | 208 de 208 |
| Navegador Chromium Linux, 3 tamanhos: T2.1 a T2.4 da 2.0 inteiras (2 sementes), todas erradas, faixa do grupo (toque 3 px dentro da borda direita vale o grupo; toque abaixo da borda esquerda é a branca de baixo; grupo inteiro marcado; faixas desligadas), L1 sem nomes, N1 com 3 e 4 opções | 87 de 87 |
| Regressão: `keyboard.spec` e `trial.spec` (3 tamanhos); `t3-v2.spec` e `t4.spec` em 360 | 3 e 108 |
| ESLint, Prettier, tipos | sem erros |

Fotos em `docs/telas/t2v2-*-360.png` e `-1280.png`: `g1-area`, `g3-interna-3`, `d1`, `d1-preta`, `cartao-T2.3`, `l1`, `l3`, `n1-3-opcoes`, `n1-4-opcoes`.

## Decisões de 19/12/2026 (aprovação do 4B)

1. **Teclado em 360 px:** ficam as teclas de 44 px, com rolagem (provisório). Garantido no 4C: as teclas acesas ficam inteiras (o teclado centraliza entre a primeira e a última acesa, o que vale também na 1.0); a dica "Arraste o teclado para os lados." aparece; rolar não registra resposta; a tecla certa fica pelo menos meio visível. **Questão de validação de usabilidade:** 44 px com rolagem × cerca de 40 px sem rolagem.
2. **Opções do N1 no O08:** 3 questões com vizinhos (4 nomes seguidos) e 3 com nomes de mesmo lugar nos grupos (Dó/Fá, Mi/Si, Ré com Sol ou Lá) mais o vizinho de cada um, do mesmo lado. Sol e Lá, por serem vizinhos, formam par só com o Ré. Quatro nomes diferentes, resposta única, lugar da resposta equilibrado, os 7 nomes cobertos. A ordem é a dos nomes, em roda, girada para pôr a resposta no lugar sorteado, então nem a composição nem a ordem indicam a resposta. As confusões são hipótese, ainda não observadas com alunos.
3. **Ocorrência única:** a geração continua preferindo um lugar só, com o grupo inteiro ao lado, sem que isso vire regra pedagógica. A correção nominal continua aceitando todas as ocorrências (o teste permanece).

## Bloco 4C · T2.5 (feito)

| Objetivo | Receita (YAML) | O que varia | Competência |
|---|---|---|---|
| O09 | V1 4, V2 4, V3 2 | nomes dados; V3 só para o agudo; nunca cruza Si–Dó | C06 |
| O10 | V1 4, V2 4, V3 2 | toda rodada tem "antes do Dó" (Dó→Si), "depois do Si" (Si→Dó) e uma V3 que cruza; V3 nos dois sentidos | C06 |
| O11 | V4 4, V1 2, V2 1, V5 3 | tamanho 3–5, direção e travessia revezam por família; início em qualquer nome que sirva | C06 |

- **V1/V2:** "Na ordem das notas naturais, qual vem antes do Sol?" (ordem crescente dos nomes, dita). **V3:** "Indo para o agudo/grave, qual nota natural fica entre…", direção dita e resposta única. **V4:** 3 a 5 nomes, uma lacuna interna, direção dita ("Os nomes vão para o grave"). Opções: 4 nomes seguidos em volta da resposta, com a resposta num lugar equilibrado.
- **Sem teclado nem pauta antes da resposta.** Depois dela aparece um teclado com nomes: nas questões de antes/depois e entre, o da 1.0; na lacuna, a sequência inteira acesa, com a nota que faltava marcada.
- **V5 (montagem):**
  - A 1ª nota é dada e fica fixa, com visual de casa preenchida. Ela não é cartão, não tem ✓ nem ✗ e não conta.
  - Os cartões são as outras notas mais uma que não cabe: a seguinte ao fim ou a anterior ao começo. Todos são diferentes.
  - Pode tirar e trocar antes do Pronto.
  - Correção: ✓ se todas as casas avaliadas estão certas, ~ se algumas, ✗ se nenhuma. Os componentes são gravados à parte (`components: { right, total }`, sem a nota dada).
  - O som (Dó4–Si5) toca só depois do Pronto, aceso nota a nota num teclado com nomes.
  - A API **não manda as notas** da V5, porque elas diriam a resposta: manda só a nota dada, a direção e o número de casas. A resposta passou a aceitar até 5 nomes.
- **Acerto sem saber:**
  - Pôr os cartões na ordem a partir do Dó acerta 242 de 1.200 montagens (20%); o teste exige menos de 25%.
  - Subir sempre a partir da nota dada, sem olhar a direção, acerta 596 de 1.200 (50%). É exatamente o erro de direção que a V5 deve flagrar.
- **Repetição:** o mesmo nome no máximo 2 vezes seguidas, pelo nome de que a questão trata.
- **Sem C02:** a sequência tocar no retorno não grava evidência auditiva. Fica só C06, modalidade visual.
- **Cartão da T2.5 na 2.0:**
  - Explica a ordem dos nomes, o Dó depois do Si e a ordem invertida indo para o grave.
  - Diz que "o nome se repete; a altura, não".
  - Mostra um teclado de Mi a Mi com nomes.

| Teste | Resultado |
|---|---|
| Geradores reais (400 rodadas por nível): receita, família e jogo (YAML); O09 sem travessia; O10 com travessia nos dois sentidos em toda rodada; gabarito único das questões de texto; lacunas (tamanho, lacuna interna, sentido, travessia em 2 de 4, os 7 inícios); montagens (subindo e descendo, 3–5, com e sem travessia: as 12 combinações; cartões; nota fora; sons em Dó4–Si5); correção ✓/~/✗ sem a nota dada; ordenar a partir do Dó; N1 do O08 (3 + 3, lugares, os 7 nomes) | 44 de 44 |
| `packages/games` inteiro | 674 de 674 |
| API: rodadas da 2.0 da T2.1 à T2.5 (11 níveis); V5 sem as notas na tela, ~ com as duas últimas trocadas, componentes sem a nota dada; T3 v2, T4 v2, health | 38 de 38 |
| Front, unidade (textos da T2.5, sequência no teclado, casa fixa) | 213 de 213 |
| Navegador Chromium Linux, 3 tamanhos: T2.1 a T2.5 da 2.0 inteiras (2 sementes) e todas erradas; V5 parcial; teclado em 360 (teclas acesas inteiras, dica de arrastar, rolar sem responder); `keyboard.spec`, `trial.spec` | 121 de 121 |
| Regressão em 360 px: `t3-v2.spec`, `t4.spec` | 108 de 108 |
| ESLint, Prettier, tipos | sem erros |

Na 1ª passada, as rodadas da T2.5 não cabiam em 360 px depois da resposta (32 px a mais): o enunciado mais longo e o teclado do retorno. Corrigido com o layout compacto depois da resposta, só nas questões da 2.0.

Fotos em `docs/telas/t2v2-*-360.png` e `-1280.png`: `v1`, `v1-erro`, `v3-grave`, `v4`, `v4-certo`, `v5`, `v5-parcial`, `cartao-T2.5`.

## Decisões de 19/12/2026 (aprovação do 4C)

1. **Alternativas do O09:** 4 nomes seguidos **dentro de Dó…Si**, sem a roda, então "Si, Dó" nunca aparecem lado a lado. A resposta é sorteada entre as que cabem no lugar equilibrado da rodada (V1: Dó a Lá; V2: Ré a Si; V3: Ré a Lá). Refinamento pedagógico, não correção de erro conceitual. O10 e O11 continuam em roda, porque lá a travessia é o assunto.
2. **Nota a mais da V5:** meio a meio na amostra (seguinte ao fim / anterior ao começo), sem igualdade dentro de cada rodada. Proteção do gabarito na API e testes de correção parcial mantidos.

## Bloco 4D · T2.6 (feito)

| Objetivo | Receita (YAML) | Nomes | Competência do objetivo |
|---|---|---|---|
| O12 | R1 6, R2 2, R3 2 | Dó e Sol | C07 |
| O13 | R1 4, R2 3, R3 3 | os 7 | C07 |

**Teclado:** 15 brancas, nos recortes Dó3–Dó5, Mi3–Mi5, Fá3–Fá5 e Si3–Si5, sem nomes. Em 360 px ele rola (teclas de 44 px), com a dica "Arraste o teclado para os lados.". Rolar não responde. Na R1, o teclado se posiciona na tecla acesa, que é a referência, e nunca no alvo. Na R3, que não tem tecla acesa, começa do início.

**R1, próxima repetição** ("Toque o próximo Sol mais grave que a tecla marcada"):
- O alvo está exatamente a 7 brancas da tecla acesa, no sentido pedido. Só se pede um sentido em que exista alvo.
- Toda rodada tem os dois sentidos.
- **Metade dos itens tem outra tecla com o mesmo nome além do alvo**, no sentido pedido: a referência fica numa ponta do teclado e o nome é o do início do recorte. Assim, "o próximo" se distingue de "qualquer outro", e tocar a tecla do nome na ponta do teclado não acerta sempre.
- Essa outra tecla vale ✗, com o retorno "Esse também é um Sol, mas não é o próximo. O próximo fica 7 teclas brancas para a esquerda.".
- Sem semitons. O retorno certo diz "uma oitava para o lado pedido: 8 teclas brancas contando as duas".

**R2, contagem** ("Quantos Dós tem este teclado?", opções 2 e 3):
- As 15 brancas inteiras na tela, sem toque no teclado (visão geral, como na 1.0). Responde-se pelos botões.
- **O12:** em toda rodada, um 2 e um 3. O 3 só para o Dó em Dó3–Dó5; o 2 para o Dó nos outros recortes ou para o Sol.
- **O13:** 2–1 alternando entre as rodadas, pelo equilíbrio do gabarito. O 3 é o nome do início do recorte. Por isso Dó, Mi, Fá e Si aparecem ora com 2, ora com 3, e Ré, Sol e Lá sempre com 2.
- O nome sozinho não diz a quantidade: o chute "Dó, Mi, Fá e Si têm 3" acerta menos de 80% (medido sobre os geradores reais).
- **Limite conhecido:** o chute "o nome do início do teclado tem 3" acerta 100%. É da geometria: em 15 brancas, só o nome do início aparece 3 vezes. Não há como evitar sem mudar o recorte da ficha.
- R2 grava C07 + C06 e fica marcada como complementar (`T2_COMPLEMENTARY_FAMILIES`, só no código e na documentação). Sozinha, nunca basta para C07.

**R3, seleção múltipla** ("Selecione todos os Dós deste teclado"):
- Toque marca ou desmarca, sem som e sem retorno.
- A marcação continua depois de rolar, inclusive nas teclas fora da área visível.
- Nada diz quantas são (o enunciado e a dica não têm número), e não há confirmação automática.
- "Pronto" fica desligado com zero marcadas, e a API recusa a seleção vazia (400).
- Correção: ✓ se o conjunto é exato; ~ se é parte dele sem nenhuma errada; ✗ se há qualquer tecla errada, mesmo junto com as certas.
- Componentes gravados à parte: `{ right, missed, wrong, total }`. Não viram questões separadas nem pontos a mais.
- Depois do Pronto, as certas não marcadas aparecem como perdidas.
- A resposta passou a aceitar até 25 teclas, todas as de 15 brancas.

**Competências gravadas** (proposta, para confirmar):
- R1: **C07**. A tecla acesa já mostra o nome, então achar a próxima é oitava, não nomeação.
- R2 e R3: **C07 + C06**. O nome é pedido sem nenhuma tecla dele marcada, então reconhecer o nome é efetivamente exigido.
- A competência do objetivo continua só C07, como no YAML. Modalidade visual, porque o som do retorno não é evidência auditiva.

**Cartão da T2.6 na 2.0:**
- Teclado de Dó4 a Dó5 com nomes, os dois Dós acesos e as 8 brancas numeradas de 1 a 8.
- O texto cobre: mesmo nome em alturas diferentes; "8 teclas brancas, contando os dois: 7 passos"; o nome oitava; o próximo mais grave 7 brancas para a esquerda; arrastar para ver as 15 teclas.
- Sem intervalos formais nem semitons.

**Layout:** depois da resposta, a pergunta com 15 brancas usa o layout compacto (some a linha de contexto). Sem isso, em 360 px o retorno cobria até 57 px da parte de baixo das teclas. Vale também para teclados de 15 brancas da 1.0, só na posição.

**Acerto sem saber (geradores reais, 400 rodadas por nível):**
- R1, tocar a tecla do nome na ponta do teclado, no sentido pedido: menos de 60%. Antes de criar os itens com uma tecla mais distante, era 93%.
- R2 pelo nome: menos de 80%. R2 pelo início do teclado: 100% (limite conhecido, acima).

## Bloco 4E · T2.7 (feito, sem aprovação do 4D: noite de 19/12)

| Objetivo | Receita (YAML) | O que se ouve | Competência do objetivo |
|---|---|---|---|
| O14 | A1 6, A2 4 | 3 notas sempre no mesmo sentido, a 1ª dita; os dois sentidos possíveis a partir dela | C02 |
| O15 | A1 6, A3 4 | 3–4 notas, vizinhas ou repetidas; cada uma repete ou volta; os dois tipos em toda rodada | C02 |
| O16 | A4 4, A1 4, A5 2 | 4–5 notas, vizinhas ou repetidas; nas A4 de cada rodada há uma repetição, uma volta e o Si–Dó | C02 |

**Som:**
- Teclas brancas de Dó4 a Si5 (faixa aprovada provisoriamente). Cada nota dura 0,45 s, com 0,10 s entre elas, então a nota repetida tem ataque próprio. São hipóteses de calibração.
- Piano. A 1ª nota é a da própria melodia, sem som extra antes.

**Escuta (decisão 4):**
- As respostas, os cartões e as teclas só abrem depois de a melodia tocar inteira uma vez. Depois disso, o aluno ouve de novo quantas vezes quiser.
- Se o som falha, aparece "O som não tocou. Toque em Ouvir para tentar de novo." e nada pode ser respondido: a falha nunca vira erro nem questão válida.
- Depois de qualquer resposta, a melodia toca de novo, acesa tecla a tecla num teclado com os nomes.

**Famílias:**
- **A1** ("Começa no Ré. Qual sequência você ouviu?"):
  - O14: duas opções, os dois sentidos.
  - O15 e O16: três melodias de mesmo começo e tamanho, todas diferentes e válidas.
  - Duas das opções compartilham pelo menos as 2 primeiras notas, como pede a ficha.
  - No O15, as três repetem e voltam do mesmo jeito: com 3 notas, todas repetem; com 4, todas voltam. Assim, nem "a que repete" nem "a que volta" indicam a resposta.
  - A melodia ouvida é sorteada entre as três, então "a que mais se parece com as outras" também não indica.
- **A2** ("Começa no Fá. Qual foi a última nota?"): os dois finais possíveis. As opções nunca tocam.
- **A3** ("Começa no Mi. Ouça e escolha o nome que falta."):
  - Os nomes aparecem com uma lacuna depois do 1º ("Mi, Fá, ___, Mi"), e as 3 opções são os nomes em volta do anterior.
  - A lacuna fica onde os 3 nomes formam uma melodia válida: a última nota, ou entre duas notas iguais. Assim, toda opção é plausível.
  - A lacuna é preenchida depois da resposta.
- **A4** ("Começa no Lá. Monte os nomes da melodia que você ouviu."):
  - 1ª casa fixa e banco dos 7 nomes, que podem se repetir. Os cartões não tocam nada antes do Pronto.
  - Correção: ✓ todas, ~ algumas, ✗ nenhuma, sem contar a 1ª. Componentes `{ right, total }`.
  - A API manda o som e o número de casas, sem as notas.
- **A5** ("Ouça a melodia. Qual tecla é a última?"):
  - Teclado de 8 brancas (Dó, Mi, Fá ou Si; dentro de Dó4–Si5), com a 1ª tecla acesa.
  - 3 teclas numeradas, que são finais possíveis da melodia. A escolha é silenciosa e vai com o Pronto, e só as numeradas respondem.
  - A resposta é a mais grave, a do meio ou a mais aguda (equilibrado). É a mais próxima da 1ª tecla em só 1 de cada 3.

**Competências:**
- A1–A5 gravam C02 + C06, com modalidade auditiva. Nenhum C01.
- A5 continua com C07 só como questão de harmonização, como decidido.

**Cartão da T2.7 na 2.0:** explica o 1º nome dito, a vizinha ou a repetição ("soa de novo, na mesma altura"), e ouvir até o fim antes de responder. O título da parte na 2.0 é "Ouça e descubra as notas" (`trail.substagesV2`).

**Chute sem ouvir (geradores reais, 400 rodadas por nível; acaso = 33% com 3 opções):**
- A1, maior número de repetições, de voltas, maior e menor extensão, terminar perto do começo, 1ª opção: entre 25% e 40% (o teste exige menos de 42%).
- Antes do ajuste das opções iguais no O15, "a que volta" acertava 50%, e "a que mais compartilha o começo", 48%.
- A3, o nome repetido: 33%.
- A5, a tecla mais próxima da acesa: cerca de 40%. A mais aguda: 33%.
- A4, montar subindo a partir do nome dado: 4%.

**Layout:** depois da resposta, a pergunta fica compacta e o teclado da melodia mais baixo. Sem isso, em 360 e 390 px o retorno cobria até 103 px das opções.

## Bloco 4F · T2.8 e fechamento (feito, noite de 19/12)

**T2.8, revisão:**
- O17 e O18 têm uma questão de cada família da receita do YAML, e cada questão guarda o objetivo de origem (`familyOriginOverrides`, conferido contra o YAML no teste).
- Cada uma grava as competências da família e a modalidade da origem: A1, A2, A4 e A5 auditivas, o resto visual. A competência do objetivo é a da origem, porque a revisão é "transversal" e não cria competência nova.
- G1 e G3 continuam evidência preparatória de C06, só documentada (decisão 1 de 19/12).
- **O17** usa os mesmos geradores da origem (L1 e N1 com os 7 nomes, V1 em roda, R1 com os 7 nomes, A1 do O15).
- **O18** usa a versão mais difícil de cada família: 7 nomes, 15 brancas na R1 e na R3, 4–5 notas na A1, a A4 e a A5. Cada item é sorteado na hora e nenhum é cópia de um item de treino. Mas "inédito" não é garantido contra o que o aluno já viu: o sorteio não sabe o histórico dele.
- O mesmo nome nunca vem mais de 2 vezes seguidas. As 7 partes aparecem em toda rodada.
- Cartão da T2.8 na 2.0: retomar tudo em situações novas, "a resposta só aparece depois que você escolher".

**Migração simulada (`pnpm migration:simulate T2`, transação sempre desfeita):**
- O mapa é de identidade (8 partes, 18 níveis), e nada é substituído.
- Teste com 4 alunos: um concluiu tudo, um está na T2.7 com rodada aberta, um está no começo da T2.4, um só tem partes liberadas pela turma.
- Resultado: 2 partes movidas para o mesmo nível sem rodadas boas da 1.0; conclusões mantidas como 1.0; nenhuma parte aberta perdida; rodada aberta continua 1.0; nenhuma resposta antiga ganha objetivo da 2.0; a segunda execução não move nada; a volta para a 1.0 funciona.
- No banco de desenvolvimento: 4 partes, 2 mantidas, 2 movidas, nada perdido.
- **T2.7 (decisão 7):** o código e as conclusões da 1.0 ficam. Nenhuma conclusão antiga vira evidência da reconstrução melódica nova (O16), e nada é oferecido nem bloqueado agora. A recuperação opcional fica registrada para depois.

**Correção encontrada na regressão:** os cartões da T2.5 (feito no 4C) e da T2.6 citavam "agudo" antes de "grave", contra a regra de uma ordem só por tela. O teste de traduções (`packages/i18n`) apontou, e os dois textos foram reescritos.

## Revisão de 20/12/2026 (relatórios 4D–4F)

A estrutura da Fase 4 foi aprovada, condicionada aos ajustes abaixo (sem refazer a implementação).

**Decisões registradas:**
- **R1** C07; **R2** e **R3** C07 + C06. C07 é primária, e a R2 é evidência complementar que, sozinha, não demonstra C07. Modalidade visual e origem preservadas nas revisões.
- **R1:** conferir a distribuição de nomes, posições e direções sem sacrificar cobertura para manter 50% de itens com tecla mais distante.
- **R2:** manter os recortes de 15 brancas e as condições. Achar o nome do início do teclado é estratégia estrutural válida, mas não mostra a localização de cada ocorrência. Reduzir a previsibilidade pelo nome quando possível.
- **O14:** 2 opções mantidas. A direção pode bastar. C02 é a evidência auditiva primária, e o C06 não demonstra a identificação independente de todas as notas (limitação registrada, sem mudar matriz nem YAML).
- **O15 A1:** comprimento e tipo de movimento soltos (3 ou 4 notas; repetição, volta ou as duas). 2 ou 3 opções conforme a viabilidade, e o tipo da certa nunca é pista.
- **O15 A3:** lacunas internas e finais, com pelo menos 2 opções válidas. 2 ou 3 opções, e posição equilibrada à parte por quantidade.
- **A4** aprovada como está. **A5** com 3 teclas. Distribuição de posição e distância conferida, e C07 só como questão de harmonização documental.
- **Áudio:** título "Ouça e descubra as notas" aprovado. Dó4–Si5, piano, 0,45 s + 0,10 s, ainda não homologados. A calibração com o César, o Renan e alunos é obrigatória antes da ativação.
- **O17/O18** aprovados. Ineditismo por sorteio, sem consulta ao histórico. Repetições ocasionais são possíveis, e novidade sorteada não comprova transferência: a avaliação de transferência usará exemplos com exposição controlada. Sem sistema de exclusão de itens vistos agora.
- **Migração simulada** aprovada, para executar de novo depois dos ajustes. As conclusões antigas da T2.7 valem para a progressão, nunca como evidência da reconstrução melódica nova.

**Ajustes feitos (commit `7307b02`):**

| Família | Antes | Depois |
|---|---|---|
| R1 | Itens com tecla mais distante sempre do nome do início (Dó, Mi, Fá, Si); no O12, o Dó em ~75% | Nome sorteado primeiro, equilibrado (O12: Dó e Sol meio a meio). Para o nome do início, um terço cada: tecla mais distante, referência no meio (direção decide) e qualquer recorte |
| R2 | Pelo nome: 81% (O12) e 80% (O13) | Item de resposta 2 pergunta, em ~2 de 3, um nome que também pode ser 3: 72% e 67%. Ré, Sol e Lá continuam no terço restante |
| O15 A1 | 3 notas sempre repetem, 4 sempre voltam; 3 opções | 5 planos (3 rep., 3 volta, 4 rep., 4 volta, 4 ambos). Opções todas do mesmo tipo da ouvida; 2 só quando não existe terceira desse tipo a partir daquela tecla (teste enumera todas) |
| O15 A3 | Lacuna só no fim ou entre iguais; 3 opções | Interna ou final; opções = todos os nomes que cabem (2 ou 3); posição equilibrada por quantidade; nunca lacuna na borda da faixa (um nome possível não tocaria) |
| A1 do O16/O18 | "Mais começo em comum" 38%, "maior extensão" 38% | Opções do mesmo tipo e a ouvida qualquer uma: 33–34% |
| A5 | "A mais perto" 41%, "a mais longe" 17% | Mais perto, do meio ou mais longe da acesa, um terço cada, sem empate: 32,6% e 33,6% |

A revisão O17 usa o mesmo gerador A1 do O15, então herda os ajustes. O O18 usa o A1 e a A5 do O16, também ajustados.

**R1, limitação registrada:** com 2 teclas de um nome (a maioria dos itens), a outra é a resposta. Por isso, "a mais perto com o nome, sem olhar a direção" acerta cerca de 90% (antes, 98%), e "a tecla do nome na ponta" sobe de ~70% para ~80%. Troquei uma pista pela outra de propósito: agora a direção decide em cerca de 1 de cada 5 itens (há uma tecla com o nome de cada lado), antes em 1 de cada 33. Mudar isso exige outros recortes na ficha.

**Itens inválidos ou revelados:** o sorteio só devolve itens que passam nas regras. Quando não acha um item válido, a rodada não abre (erro no sorteio) e nada é gravado. Por isso, nenhum item inválido chega ao aluno nem conta como evidência. A correção usa a cópia gravada, e o gabarito nunca vai para a tela (teste da API em todos os níveis). Resposta fora das opções é recusada com 400 (testado, inclusive item de 2 opções). Não existe ainda um caminho de "rodada inconclusiva" para um item que se revele inválido depois de gravado: pendência antes da ativação.

**Totais conferidos** (YAML e código; `versions.test.ts`): 8 partes, 18 níveis, 18 objetivos, 4 mecânicas (find, lightning, sequence, listen), 27 rodadas D11, 19 no piloto híbrido. O modelo ativo continua D11, e o piloto não foi ativado.

## Aprovação do relatório final (20/12/2026)

O relatório final foi aprovado, incluindo os ajustes da R1, R2, O15 e A5 e a correção das pistas da A1 no O16 e no O18. As limitações diagnósticas da R1 ficam aceitas provisoriamente, sem mudar recortes nem geradores nesta fase. Ficam registradas estas ressalvas:
- A R1 não demonstra sozinha o domínio da direção nem o C07.
- A R2 continua como evidência complementar.
- As limitações serão investigadas durante a validação pedagógica.
- Estratégias sem escuta com acerto perto do acaso não comprovam que não exista nenhuma pista.
- O tratamento de itens que se revelem inválidos depois de gerados continua pendente antes da ativação.

O push e o PR estão autorizados. Merge, ativação e migração real continuam dependendo de autorização. A otimização do CI vai numa branch à parte, depois da integração da T2.

## Pendências antes da ativação da T2 2.0

1. **Validação V1–V5** com o César, o Renan e alunos: textos, cartões, dificuldade do O15 e do O16, distratores do O08, R2.
2. **Calibração auditiva** (obrigatória): Dó4–Si5, piano, 0,45 s + 0,10 s, ataques da nota repetida, em aparelhos reais.
3. **Substituição de itens inválidos ou revelados** (decisão 8): ainda não existe. Hoje nenhum item inválido chega a ser gravado, mas falta o caminho de rodada inconclusiva, sem penalização, para um item que se revele inválido depois.
4. **Identificação transversal de competências preparatórias** (G1–G3 na T2, C08 na T3).
5. **Harmonização da matriz:** C07 na A5; C06 complementar na R2 e na R3.
6. **Limitações diagnósticas registradas:** R2 (nome do início), O14 (direção basta), R1 (2 ocorrências).
7. **Ineditismo controlado** para avaliar transferência (O18).
8. **Usabilidade:** 44 px com rolagem × ~40 px sem rolagem; toque direto × botão Pronto entre T2, T3 e T4.
9. **Laboratório completo do teclado** e **atividades guiadas direcionadas após dificuldade:** adiados, sem revogar as decisões.
10. **Esquema canônico YAML.**
11. **Títulos e cartões da 2.0** (T2.3, T2.5–T2.8) só aparecem na pré-visualização; na ativação, passam a valer para os alunos.
12. **Ativação e migração real**, com backup e procedimento de volta, só com autorização.
13. **CI duplicado** (push e PR): tratado à parte, depois da integração da Fase 4.
