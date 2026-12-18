# Fase 1 · Infraestrutura transversal da v2.0

18/12/2026 · Branch `feat/v2-infra` · Índice: `docs/implementacao-v2/README.md`.

Nada muda para o aluno: todas as etapas continuam na versão 1.0, todas as turmas na D11, nenhum domínio atribuído, nenhum bloqueio novo.

## Requisitos atendidos (decisões de 18/12/2026)

| Requisito | Onde |
|---|---|
| Versão de conteúdo separada da abertura da etapa, desligada por etapa | `ACTIVE_CONTENT_VERSION` em `packages/games/src/trail/versions.ts` (T1 a T4 em `1.0`); `T4_OPEN` continua só abrindo a etapa |
| Modelo de progressão por turma, D11 padrão, híbrido só com autorização | `classrooms.progression_model` (`d11` padrão). **Nenhuma rota troca o modelo**: só por banco, com autorização |
| Versão e modelo gravados em cada tentativa | `game_sessions.content_version` e `progression_model` |
| Trocar o modelo não apaga rodadas boas nem conquistas (D17) | `applyRound(..., model)` soma as rodadas boas nos dois modelos; teste de ida e volta |
| Não misturar tentativas de versões diferentes | `stage_progress.content_version`; rodada de outra versão não move o progresso (`repeat`) |
| Migração testável, idempotente e recuperável; histórico por versão; nada de domínio automático | `migrateProgress` e `LEVEL_MAP_V1_TO_V2` (mapa do registro T1 v2.0); tabela `stage_progress_history` com `run_id` para desfazer uma execução inteira |
| Objetivo, origem, família, competências, resultado integral/parcial, prática guiada/independente, ajuda, validade | `answers.objective_id`, `origin_objective_id`, `family`, `competencies`, `result` (✓/~/✗), `components`, `independent`, `help`, `valid` |
| Momento da avaliação e intervalos de recuperação, transferência e retenção | `game_sessions.evidence_kind` (`learning` padrão) e `interval_days` |
| Testes lendo os YAML de `revisao-v2.0` (sem mexer nos YAML ativos) | `versions.test.ts` (partes, níveis, objetivos, rodadas D11 e piloto de T1–T4: 30/23, 27/19, 25/17, 24/15; total 106/74) e `recipe.test.ts` (as 70 receitas) |
| Receitas com cotas exatas, sequência máx. 3, Sim/Não máx. 2, gabarito equilibrado, origem nas revisões | `packages/games/src/recipe.ts`; receita impossível vira `RecipeError`, nunca relaxamento silencioso |

## Reaproveitado

`applyRound`, `minimumRounds` e `roundsNeededOnLastLevel` ganharam só um parâmetro opcional (padrão D11): nenhum chamador mudou. O ✓/~/✗ já ficava no JSON da resposta; a migração copia de lá para a coluna nova (respostas antigas sem ele: certo/errado por `is_correct`).

## Arquivos

- `packages/games/src/trail/`: `types.ts`, `stages.ts`, `progress.ts`, `index.ts`, novos `versions.ts`, `migration.ts` e testes
- `packages/games/src/recipe.ts` e `recipe.test.ts`; `index.ts`
- `apps/api/prisma/schema.prisma` e migração `20261218123620_v2_versions_and_evidence` (só acrescenta)
- `apps/api/src/trail/trail.service.ts`, `apps/api/src/games/games.service.ts`, `apps/api/src/scripts/seed-demo-report.ts`
- `apps/api/test/trail.e2e.test.ts` (3 testes novos)

## Testes executados (só o que mudou)

| Teste | Resultado |
|---|---|
| `packages/games`: `src/trail` (versões, migração, regra de passagem) | 36 de 36 |
| `packages/games`: `recipe.test.ts` | 15 de 15 |
| API: testes novos e o de nível da trilha (versão/modelo/resultado gravados; piloto; versões não se misturam) | 4 de 4 |
| Tipos da API, ESLint e Prettier nos arquivos mudados | sem erros |
| Migração no banco de desenvolvimento (4.910 respostas preenchidas) e no `clube_test` | aplicada |

A suíte completa fica para a validação integrada (fase 7), como combinado.

## Divergências e pendências

- **Layouts diferentes nos YAML revisados:** cada etapa escreveu a revisão com uma estrutura (T1 com objetivos dentro das partes; T2 com `levelSpecs`; T3 com `objectives` à parte e chaves `O06.PN` nas revisões; T4 com receitas em lista e sem catálogo de famílias). Os testes leem cada formato **sem alterar os arquivos aprovados**. Alternativa, se você quiser: padronizar os quatro num só formato (mudaria as fichas, por isso não fiz).
- **Script de migração dos dados** (aplicar `migrateProgress` às linhas reais, gravando o histórico com `run_id`) só faz sentido quando uma etapa for ativada na v2.0: entra na fase de cada etapa, com teste no banco. As funções e a tabela já estão prontas.
- **Preencher objetivo, família e competências** nas respostas depende dos geradores da v2.0 de cada etapa (fases 3 a 6). Hoje ficam vazios (conteúdo 1.0).
- **Semente fixa na rodada de experimentar** (pendência da fase 0, para testar o Si5 da T4.7 sem sorteio): não feita aqui, para não mexer em rota sem necessidade. Entra na fase da T4, se você aprovar.

## Riscos

- `ACTIVE_CONTENT_VERSION` é constante no código: trocar de versão pede uma publicação. É de propósito (a autorização vira commit revisável), mas não permite ativar por escola.
- O modelo híbrido só se liga pelo banco. Quando houver turma piloto, vale uma rota de administrador com registro de quem autorizou.
