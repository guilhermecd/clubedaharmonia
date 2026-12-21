# T5 · Implementação (fase 7)

Registro da implementação da T5 v2.0 (branch `feat/t5-figuras-e-pausas`). A fonte é a [FICHA](FICHA.md) e o [CONFIGURACAO.yaml](CONFIGURACAO.yaml) vigentes; nada pedagógico foi mudado para caber no código. **A T5 está em pré-visualização:** só o professor a experimenta (`PREVIEW_PARTS`); não abre para alunos, não entra em tarefa, liberação, Desafio do dia nem Treino livre.

## O que existe

| Parte | Níveis (objetivos) | Mecânicas |
|---|---|---|
| T5.1 O pulso | O01 | Ouça e responda |
| T5.2 As figuras e suas partes | O02, O03, O04 | Relâmpago, Ache o erro |
| T5.3 Quanto vale | O05, O06, O07 | Relâmpago, Ache o erro |
| T5.4 Dobro e metade | O08, O09 | Relâmpago, Pares |
| T5.5 As pausas | O10, O11 | Relâmpago, Pares, Ache o erro |
| T5.6 Complete os tempos | O12, O13, O14 | Complete os tempos (nova), Relâmpago |
| T5.7 Ouça o ritmo | O15, O16, O17 | Ouça e responda, Monte a sequência |
| T5.8 Revisão | O18, O19 (3 rodadas boas) | todas |

19 níveis, 19 objetivos, 34 famílias, 6 mecânicas e 19 cartões. No D11 são 28 rodadas boas no mínimo (uma por nível, duas no último nível de cada parte e três na O19); o piloto híbrido (20) fica só como dado, inativo.

### Famílias no código

Todas em `packages/games/src/rhythm/` (tabela `T5_FAMILIES` em `t5-v2.ts`, receitas em `T5_RECIPES`, iguais às do YAML; `t5-v2.test.ts` confere os dois).

| Famílias | Tipo de pergunta (`kind`) | Arquivo |
|---|---|---|
| PC, PI, PR, REG | `listen` (`t5CountBeats`, `t5WhichLasts`, `t5CompareLength`, `t5Regular`) | `t5-figures.ts` |
| FN, NF, FB, FG, HD, HL, FV, VF, VC | `rhythm` (Relâmpago) | `t5-figures.ts` |
| FE, HE, VE, RE | `rhythmSpot` (Ache o erro) | `t5-figures.ts`, `t5-proportions.ts` |
| EQ, DM, GC, RN, NR, RV, RC | `rhythm` | `t5-proportions.ts` |
| EP, RP | `rhythmPairs` (Pares) | `t5-proportions.ts` |
| FILL | `fill` (Complete os tempos) | `t5-fill.ts` |
| SUM, GAP | `rhythm` | `t5-fill.ts` |
| AI, AS, AL, LA | `listen` (`t5WhichFigure`, `t5WhichSound`, `t5WhichLine`, `t5SoundOfLine`) | `t5-listen.ts` |
| RS | `rhythmSequence` (Monte a sequência de ouvido) | `t5-listen.ts` |

Teoria em `packages/theory/src/rhythm.ts`: durações em semicolcheias (semibreve 16 … semicolcheia 1; a semínima vale 1 tempo), figuras, pausas, assinatura rítmica (`rhythmSignature`, só os eventos de som) e haste (`stemOf`).

### Som

80 BPM, 4 cliques de preparação neutros (ruído curto), sons em lá 4 (onda triangular) com 60 ms de respiro antes do próximo ataque. Toda janela tem a mesma duração dentro de uma pergunta, para a duração total nunca denunciar a resposta. A resposta só abre depois de ouvir até o fim com o som ligado (`mustHear`, `soundRequired`). Esperas pelo relógio do som (`soundMs`), como no resto do app. O teste confere que o ritmo ouvido é o escrito.

### Tela

Figuras desenhadas com VexFlow (`RhythmLine`, `rhythm-drawing.ts`): sem pauta, salvo as pausas de mínima e de semibreve, em cinco linhas sem clave; hastes na pauta com clave (`Staff` com `figure`). Uma tela por tipo em `apps/web/src/games/` (`RhythmView`, `RhythmSpotView`, `RhythmPairsView`, `FillView`, `RhythmSequenceView`); o Pares reaproveita o `PairsBoard` e as duas montagens reaproveitam o `useSequenceBoard` com banco reutilizável. Os cartões (`RhythmCardExample`) mostram, em cada parte, um cartão por nível: texto, exemplo resolvido, desenho e, nos de ouvido, o som.

## Decisões de implementação

1. **Cinco tipos de pergunta novos** (`rhythm`, `rhythmSpot`, `rhythmPairs`, `fill`, `rhythmSequence`) no contrato único de `packages/games/src/contracts/`, com DTOs, Swagger e cliente gerado. As de ouvido reaproveitam `listen`, com três tipos de opção novos (`beats`, `figure`, `rhythm`).
2. **Complete os tempos (FILL) corrige por soma, quantidade e pausas**, em qualquer ordem: ✓ tudo exato; ~ até 1 tempo de diferença, ou o total certo com as pausas erradas; ✗ o resto. Nada é secreto; depois da resposta aparece "um jeito certo" (`fillExample`).
3. **Monte a sequência de ouvido (RS) corrige pelo que soa** (`rhythmSignature`), não pela soma: ✓ o mesmo ritmo; ~ ao menos um lugar certo; ✗ nenhum. Os cartões não tocam antes do "Pronto"; depois, dá para ouvir o que se montou.
4. **Modalidade `constructive`** para as respostas montadas (FILL): é uma evidência diferente de escolher uma opção. Exige migração (veja Banco de dados).
5. **Variantes da O19 (A, B, C)** escolhidas pelas rodadas boas já feitas no nível (0 → A, 1 → B, 2 → C): cada uma das 3 rodadas finais é inédita. A experimentação do professor joga sempre a variante A (não guarda rodadas boas).
6. **FG fixa posições** (grupos com barra) e por isso é a única exceção ao equilíbrio de posições por grupo de opções (desvio de até 2 em vez de 1), como a ficha permite.
7. **HE erra só o lado** em mínima e semínima, e a direção nas outras figuras: o erro tem de ser visível na figura desenhada.
8. **REG não tem preparação:** os próprios cliques são a pergunta; os outros itens de ouvido têm os 4 cliques.
9. **Pré-visualização pela convenção existente:** `STAGES_IN_PROGRESS` + `assetsReady: false` em todas as partes (`packages/games/src/trail/t5.ts`, `READY`). Liberar para a turma, abrir para um aluno, passar tarefa e jogar como aluno são recusados pela API; o professor experimenta com `PREVIEW_PARTS=true`.
10. O campo `status` do YAML continua `consolidacao-documental-proposta-nao-implementada`: mudar o texto da fonte pedagógica fica com o responsável por ela.

## Banco de dados

Uma migração: `apps/api/prisma/migrations/20261221120000_answer_modality_constructive` acrescenta `constructive` ao enum `evidence_modality`. Só acrescenta um valor; respostas antigas não mudam.

- **Ensaio:** aplicada no banco de testes local (`clube_test`, pela preparação dos testes da API) e num banco descartável, onde também se ensaiou a reversão. **Não executada em homologação nem produção.**
- **Reversão:** o Postgres não apaga valor de enum; o tipo é recriado sem `constructive`. O SQL pronto está em [`docs/implementacao-v2/reversao/20261221130000_answer_modality_without_constructive/`](../../implementacao-v2/reversao/20261221130000_answer_modality_without_constructive/migration.sql): copiar para `apps/api/prisma/migrations/` só na branch de reversão, junto com o código sem a T5. Se houver respostas com `constructive`, ele para sem mudar nada (decidir antes o que fazer com elas). Ensaiado em 21/12/2026: com uma resposta construtiva, recusou; sem ela, o tipo voltou a `visual, auditory, conceptual` e as outras respostas ficaram.

## Testes

- `packages/theory`: durações, figuras, assinatura e hastes.
- `packages/games` (`t5-v2.test.ts`): partes, jogos, receitas, competências, 34 famílias, variantes e totais de rodadas iguais ao YAML; catálogos e bancos; 400 rodadas por nível (regras da rodada, repetição, equilíbrio de posições); correção musical de cada pergunta; som igual ao escrito; pré-visualização. Contratos: todos os níveis da T5 passam pela projeção pública e pela leitura validada.
- API (`t5.e2e.test.ts`): rotas fechadas para aluno e turma, experimentação dos 19 níveis, evidência e modalidade de cada resposta, correção do FILL, variantes A/B/C da O19 pelo fluxo do aluno.
- Navegador (`apps/web/e2e/t5.spec.ts`, celular 412, 360×800 e computador): uma rodada toda certa por parte (cabe na tela), erro no Complete os tempos (~ e "um jeito certo") e no Monte o ritmo, cartões da T5.7.

## Pendências

- **Validação pedagógica V1–V5** ([protocolo](VALIDACAO-PEDAGOGICA.md)): nenhuma feita. A T5 não abre para alunos antes da V1 e da V2.
- **CP experimental:** não implementada (nem como bloqueio, nem como diagnóstico); fica para depois da validação.
- **Calibração do som:** 80 BPM, envelope e volume do clique foram escolhidos e testados só em computador; falta conferir em celulares (latência, alto-falante pequeno), como pede a V3.
- **Tamanho das figuras:** legíveis em 360 px, mas as peças dentro dos lugares de montagem (52 px de altura) são pequenas; observar na V3.
- **Abrir a T5:** `READY = true` em `t5.ts`, T5 fora de `STAGES_IN_PROGRESS` e dentro de `TRAIL`, com os testes de pré-visualização trocados pelos de etapa aberta. Só com autorização.

## Preparação da T6

Nada da T6 foi implementado. O que ela vai reaproveitar: as durações e a assinatura rítmica de `packages/theory/src/rhythm.ts`, o desenho de figuras (`RhythmLine`, que hoje não desenha barras de compasso de propósito), o som com preparação (`rhythmSound`) e a mecânica Complete os tempos, que na T6 passa a completar compassos. A pausa de semibreve como compasso inteiro é uso novo da T6 ([transição](TRANSICAO-T6.md)).
