# Proposta · esquema canônico dos `CONFIGURACAO.yaml` revisados

18/12/2026 · Decisão 8. **Aprovada conceitualmente em 18/12/2026**, com as decisões do §5. A conversão espera a aprovação deste PR documental. Nenhum YAML foi alterado. Os YAML ativos (versão 1.0) ficam fora.

**Esta padronização não altera nenhuma especificação pedagógica, regra de progressão ou configuração ativa.**

## 1. Por que padronizar

Os seis arquivos revisados (T1–T6) dizem as mesmas coisas de jeitos diferentes, e cada teste precisa de um leitor próprio para cada um. Exemplos:

| O quê | T1 | T2 | T3 | T4 | T5 | T6 |
|---|---|---|---|---|---|---|
| Formato | YAML | YAML | YAML | YAML | **JSON** em `.yaml` | YAML |
| Versão | `contentVersion` | `version` | `version` | `version` | `version` | `version` (no fim) |
| Objetivos | dentro da parte (`substages[].objectives[]`) | `substages[].levelSpecs[]` | lista à parte (`objectives[]`) | lista à parte | `levels[]` | rótulos na parte (`substages[].objectives[]`) |
| ID do objetivo | `T1-O01` | `objectiveId: T2-O01` | `T3-O01` | `T4-O01` | `objective: T5-O01` | `integrar_compasso` (snake_case) |
| Receita | mapa `{AG: 4}` | mapa | mapa, revisão `O06.PN: 1` | lista `[{id, count, origin}]` | mapa | lista por nível, revisão com variantes `A/B/C` |
| Rodadas | por nível (`legacyGoodRounds`, `pilotGoodRounds`) | por nível (`D11Rounds`, `pilotRounds`) | por parte (`roundsD11`, `roundsPilot`) | por parte | por nível (`roundsD11`, `roundsPilot`) | por parte (`minimumRounds`, `minimumRoundsPilot`) |
| Competência | família: `competency` (uma) | nível: `competence` (uma) | família: `competencies[]` | objetivo: texto `C08; C06` | nível: `competencies[]` | tabela à parte, com dimensões `C14.a–f` |
| Origem na revisão | implícita pela família | `familyOriginOverrides` | prefixo da chave `O06.` | `origin` | — | `originLevelQuotasAdapted` |

## 2. Princípios

1. **Nada pedagógico muda.** Objetivos, receitas, quantidades, gabaritos, IDs e decisões passam como estão. Um texto que não cabe num campo estruturado vai inteiro para `notes`, nunca resumido.
2. **IDs verbatim.** `T4-O12`, `integrar_compasso`, `SEQ-N`, `PAR-H` ficam como estão. O esquema não exige o padrão `Tn-Onn`.
3. **Nada some.** Um campo próprio da etapa que o esquema não prevê vai para `stageSpecific`, sem alteração. A equivalência confere isso (§6).
4. **Inferência só com aprovação.** Onde o original deixa algo implícito (a origem de uma questão de revisão, a competência "conforme item"), o canônico registra `pending` com o texto original, e a lista do §5 pede sua decisão.
5. **Versão do esquema ≠ versão do conteúdo.** `schema: clube-trilha/1` diz o formato do arquivo; `content.version: '2.0'` diz a versão pedagógica. Uma muda sem a outra.
6. **Competência sem papel inventado.** O esquema guarda a lista declarada e o texto original. Nenhum documento diz "primária" ou "secundária", então o esquema não tem esses papéis: a ordem em que as competências aparecem não vira hierarquia.
7. **Competência no nível certo.** Quando a competência depende da questão ou do objetivo ("conforme item"), ela não fica fixa na família: fica no objetivo, com o texto original, e por item só quando a ficha diz qual.
8. **Pendência não se resolve sozinha.** O conversor não decide nada pedagógico; o que o original não diz fica `pending`.
9. **Um formato para ler, outro para conferir.** O código continua repetindo os dados (como hoje). Os testes passam a ler um formato só, e cada etapa tem um teste de equivalência contra o original até a substituição.

## 3. O esquema

Campos marcados `?` são opcionais. Comentários em português explicam cada bloco.

```yaml
schema: clube-trilha/1            # versão do formato (não do conteúdo)
stage: T4
title: Clave de fá e linhas suplementares
content:
  version: '2.0'                  # versão pedagógica
  status: especificacao-pedagogica-aprovada-validacao-pendente
  approvedOn?: 2026-12-17
  active: false                   # só documenta; quem ativa é ACTIVE_CONTENT_VERSION no código
  implementationCompatible?: false
  sources: { sheet: FICHA.md, decisions?: REGISTRO-DE-DECISOES.md, check?: CONFERENCIA.md }
games: [lightning, spot, pairs, place, find, sequence, listen]

# ---- passagem (D11 é o padrão; o piloto é experimental)
progression:
  questionsPerRound: 10
  passScore: 8
  partialCountsForPass: false
  goodRoundsAccumulate: true      # D17
  models:
    d11:   { perLevel: 1, lastLevel: 2, lastLevelOfReview: 3, totalRounds: 24 }
    pilot: { perLevel: 1, lastLevel: 1, lastLevelOfReview: 2, totalRounds: 15,
             authorized: true, deployed: false }
  teacherRelease: separate-from-evidence

# ---- regras de toda rodada, e exceções sempre ligadas a objetivos e a uma decisão
rounds:
  maxConsecutiveFamily: 3
  maxYesNo: 2
  maxPerFamilyGroup?: { clef: { families: [CLV], max: 3 } }
  maxLongPerGame?: 3
  answerPlaces: { balanceByOptionCount: true, rotateRemainders: true, keepSemanticOrder: true }
  exceptions:
    - objectives: [T4-O06, T4-O07]
      rule: maxLongPerGame
      value: { pairs: 4 }
      decision: T4-P05
    - objectives: [T4-O08, T4-O09]
      rule: maxLongPerGame
      value: { place: 10 }
      decision: T4-P02

# ---- independência e ajuda (iguais nas etapas, mas cada uma declara)
independence:
  replay: free
  revealingHelp: guided-attempt-then-equivalent-independent-item
  invalidItem: replace-without-penalty

# ---- famílias: o que cada uma pergunta e como corrige
families:
  NOM:
    title: Nomeação
    game: lightning
    evidence: Nome da nota
    modality: reading             # reading | writing | instrument | listening | mixed
    competencies?: [C08]          # só quando o original fixa na família (T1, T3); senão fica no objetivo
    dimensions?: [C14.e]          # T6
    answer:
      kind: choice                # choice | yesNo | spot | pairs | sequence | place | find | fill
      options: 4
      order: semantic             # semantic (ordem fixa) | free
    grading:
      correct: nome certo
      partial: none               # none | anyComponent | oneOfThreePairs | sameNameOtherOctave | fillRule
      wrong: outro nome
    notes?: texto da ficha que não cabe nos campos

# ---- partes e níveis: estrutura e passagem
parts:
  - id: T4.1
    title: A clave de fá
    game?: lightning              # T5/T6 dizem o jogo principal e os extras
    extraGames?: [spot]
    review: false                 # true na revisão da etapa (3 boas na D11)
    levels:
      - level: 1
        objective: T4-O01
        rounds: { d11: 2, pilot: 1 }  # mínimas do nível (T3/T4/T6 dão por parte: a parte confere a soma)
    rounds: { d11: 2, pilot: 1 }

# ---- objetivos: o que se avalia, com a receita
objectives:
  - id: T4-O01
    part: T4.1
    level: 1
    title?: ...
    goal: Identificar a referência da clave de fá e deduzir as notas vizinhas
    prerequisites: [T3-O05, C06]
    competencies:
      declared: "C08; C02/C06 conforme item"   # texto original, sempre
      list: [C08, C02, C06]                     # as citadas, sem papel nem ordem de importância
      byItem: pending                           # ou { NOM: [C08], REL: [C02] } quando a ficha disser
      fromOrigin?: true                         # revisões: vale a do objetivo de origem (decisão 3)
    scope: bass D3–G3; determinações de clave em posições 4–7   # texto, como está
    diagnosticError: ...
    guided?: ...
    evidenceMoment: learning      # learning | review | transfer | retention
    recipe:
      - family: NOM
        count: 4
        origin?: T4-O02           # só nas revisões; ausente = o próprio objetivo. A resposta grava os dois IDs
        example?: Terceira linha em fá → Ré.
    recipeVariants?:              # T6.9 N2: receitas A/B/C alternadas
      A: [{ family: B2, count: 1 }, ...]
    exceptions?: [ ... ]          # a exceção aprovada deste objetivo (T1 varietyException)

# ---- parâmetros de geração, por objetivo ou família, quando a ficha os dá
parameters:
  staff?:    { clefs: [...], positions: [...] }        # T3/T4
  keyboard?: { windows: {T4-O11: ...}, anchor: ... }   # T2–T4
  placement?: { initialDistance: [2, 5], ... }         # T3/T4
  audio?:    { instrument: piano, replay: free, bpm?: 80, countInBeats?: 2, ... }
  rhythm?:   { durationUnit: sixteenth, unitsPerBeat: 4,
               values: { whole: 16, half: 8, quarter: 4, eighth: 2, sixteenth: 1 },
               timeSignatures?: [2/4, 3/4, 4/4], measureUnits?: { 2/4: 8, 3/4: 12, 4/4: 16 } }  # T5/T6
  catalogs?: { fill?: [...], pairBoards?: [...] }      # T5/T6

# ---- versões, evidência experimental e retenção
migration?:   { from: '1.0', levelMap?: { T1.2: [1, 2, 3, 4, 5, 5] }, rules: {...} }
mastery?:     { experimental: true, blocking: false, minItems: 10, minMoments: 2, minPerMoment: 5, minAccuracy: 0.8 }
retention?:   { experimental: true, blocking: false, days: [1, 3, 7, 14] }

stageSpecific?: { ... }           # o que a etapa tem e o esquema não prevê, sem alteração
```

### Como o esquema cobre T5 e T6 (sem implementá-las)

| Necessidade de T5/T6 | Onde fica |
|---|---|
| Unidade de duração, valores das figuras e pausas, compassos e capacidade (T5 `durationUnits`, T6 `measureUnits`) | `parameters.rhythm` |
| Andamento, contagem inicial, cliques neutros, metrônomo (T5 `details.audio`, T6 `bpm`, `countInBeats`) | `parameters.audio` |
| Correção de "complete o compasso" (soma exata, composição, erro máximo em unidades) | família `answer.kind: fill`, `grading.partial: fillRule` com os números do original |
| Pares de figuras (tabuleiros, razões) | `parameters.catalogs.pairBoards` |
| Revisão com receitas A/B/C (T6.9 N2) | `objectives[].recipeVariants` |
| Rótulos de objetivo em snake_case (T6) | `objectives[].id` aceita qualquer ID estável |
| Dimensões C14.a–f | `families[].dimensions` e `objectives[].competencies` |
| Experimento de feedback e retenção (T5, T6) | `stageSpecific`, até haver decisão que os torne comuns |

## 4. Para onde vai cada campo (resumo por etapa)

| Etapa | Mudanças de lugar (sem mudar valor) |
|---|---|
| T1 | `contentVersion` → `content.version`. Objetivos saem de `substages[].objectives[]` para `objectives[]` com `part`. `legacyGoodRounds` e `pilotGoodRounds` → `parts[].levels[].rounds`. `families.X.competency` → `families.X.competencies: [X]`. `varietyException` → `objectives[].exceptions`. `longSequenceException` → `rounds.exceptions`. `audioItems` e `constructionItems` → `stageSpecific` (contagens de conferência). |
| T2 | `levelSpecs[]` → `objectives[]` e `parts[].levels[]`. `competence` → `competencies: { declared, list: [competence] }`. `familyOriginOverrides` → `recipe[].origin`. `families.X.purpose` → `families.X.evidence`. `sequenceException`, `fixedTargetNameException` e `mixedReviewFamilyCountException` → `rounds.exceptions`. |
| T3 | Chave `O06.PN: 1` → `{ family: PN, count: 1, origin: T3-O06 }`. `familyCountExceptions` → `rounds.exceptions`. `staff`, `placement`, `keyboard`, `audio` → `parameters`. `constructionLimits` → `parameters.placement.limits`. `experimentalMastery` → `mastery`. |
| T4 | Já está mais próximo. `competencies: "C08; C06"` (texto) → `{ declared: "C08; C06", list: [C08, C06] }`; "conforme item" → `byItem: pending`. `equivalences`, `sequences`, `pairs`, `spot` e `supplementary` → `parameters` ou `families[].grading`. `migration` → `migration`. |
| T5 | JSON → YAML (mesmos valores). `levels[]` → `objectives[]` e `parts[].levels[]`. `details.O05…O17` → `parameters` por objetivo. `details.fill`, `details.pairs` → `families[].grading`. `details.retention` → `retention`. |
| T6 | `substages[].recipes[]` → `objectives[].recipe` (pela ordem dos níveis). `recipes[1].A/B/C` → `recipeVariants`. Tabela de objetivos e competências (OBJETIVOS-DE-APRENDIZAGEM.md) continua sendo a fonte das competências; o YAML passa a citá-las. |

## 5. Decisões (18/12/2026)

| # | Ponto | Decisão |
|---|---|---|
| 1 | Origem nas revisões da T1 (T1-O21) | Montar a tabela família → objetivo de origem **para aprovação** (abaixo). Até aprovar, `origin: pending`. |
| 2 | Competências "conforme item" | Preservar a granularidade: nada de competência fixa na família quando depende da questão ou do objetivo. Fica `byItem: pending` com o texto original. |
| 3 | Transversal e revisões | A evidência vai para a origem e para a competência efetivamente avaliada. O ID do objetivo de revisão também fica gravado (`objective` = revisão, `origin_objective` = origem). |
| 4 | IDs da T6 | Mantidos integralmente (`integrar_compasso`...). Nenhum `T6-Onn` criado. |
| 5 | T5 em JSON | Converter para YAML, com equivalência integral dos dados. |
| — | Ordem | T4 → T3 → T2 → T1 → T5 → T6. |

### Proposta para aprovação · T1-O21, família → objetivo de origem

A condição da T1-O21 diz: "Condições herdadas de O01/O04/O10/O11/O15/O19/O20/O06/O13". A tabela liga cada família da receita ao objetivo **dessa lista** que a usa. Nenhuma família ficou com dois candidatos dentro da lista.

| Família | Questões | Objetivo de origem proposto | Outros objetivos que usam a família (fora da lista da condição) | Competência da família no original |
|---|---|---|---|---|
| CL | 1 | T1-O01 | T1-O22 | C15 |
| AG | 1 | T1-O04 | T1-O02, T1-O03, T1-O05 | C01 |
| DO | 1 | T1-O10 | T1-O22 | C02 |
| TC | 1 | T1-O11 | — | C03 |
| II | 1 | T1-O15 | T1-O22 | C04 |
| B4 | 1 | T1-O19 | T1-O18, T1-O22 | C05 |
| X1 | 1 | T1-O20 | — | C16 |
| ATO | 1 | T1-O06 | — | C01 |
| DC | 1 | T1-O10 | — | C02 |
| TO | 1 | T1-O13 | — | C03 |

Para você conferir:
- **O10 aparece duas vezes** (DO, construção, e DC, de ouvido), e a lista da condição o cita uma vez. As duas famílias pertencem à T1-O10 no original.
- **AG e B4:** a ficha lista O04 e O19, não O02, O03, O05 nem O18. A proposta segue a lista.
- **Competência:** a O21 diz "transversal". Pela decisão 3, cada resposta grava a competência da família (a coluna da direita, que no original da T1 fica fixa na família) e as duas IDs (T1-O21 e a origem).

## 6. Como demonstrar a equivalência

1. **Os originais ficam.** O canônico nasce ao lado, como `revisao-v2.0/CONFIGURACAO.canonico.yaml`. O original só sai depois da sua aprovação de cada etapa.
2. **Forma normal.** Um leitor por formato original (os que os testes já têm) e um leitor do canônico produzem a mesma forma normal: partes, níveis, objetivos, rodadas por modelo, receita com (família, quantidade, origem), famílias com jogo e competências, regras e exceções.
3. **O teste de equivalência,** por etapa, confere:
   - forma normal do original = forma normal do canônico, item por item, em: **receitas e variantes, gabaritos e critérios de parcial, exceções (com objetivos e decisão), alcances e janelas, modalidades, condições de geração, competências (texto original e lista), rodadas D11 e piloto, IDs**;
   - cada valor que foi para `parameters`, `stageSpecific` ou `notes` é igual, valor a valor, à subárvore original;
   - contagens: 10 questões por receita, totais D11 e piloto e número de objetivos iguais aos da ficha.
4. **Um conversor gera o canônico.** O arquivo não é escrito à mão: um script lê o original e gera o canônico, para não haver erro de cópia. Os pontos `pending` do §5 ficam marcados no arquivo gerado.
5. **Pendências ficam visíveis:** o teste lista cada `pending` e falha se o número de pendências mudar sem atualização do documento, para nenhuma ser resolvida em silêncio.
6. **Substituição** (só depois da aprovação individual de cada conversão): os testes passam a ler o canônico e o original sai no mesmo PR, com a equivalência verde no CI.

## 7. O que não muda

- Os YAML ativos (versão 1.0), as fichas aprovadas, as regras de progressão e as particularidades de cada etapa (o que não cabe no esquema vai inteiro para `stageSpecific`).
- O código continua repetindo os dados da trilha (`packages/games`); os testes conferem que batem.
- Nenhuma etapa é ativada para alunos.

## 8. Custo e risco

- **Esforço:** médio. São um conversor, um leitor canônico e seis testes de equivalência, em um PR por etapa ou um só.
- **Risco:** baixo para o conteúdo, porque a equivalência é automática. Há um risco real de o esquema ficar grande demais. `stageSpecific` existe para não forçar tudo para dentro dele.
- **Sugestão de ordem:** T4 primeiro (é a que está sendo implementada), depois T3, T2 e T1, e T5 e T6 por último, sem implementá-las.
