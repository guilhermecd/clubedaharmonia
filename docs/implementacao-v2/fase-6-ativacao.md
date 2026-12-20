# Fase 6 · Oficialização da v2.0 (T1–T4) e remoção da 1.0

Branch `feat/v2-oficial`, a partir da `main` em `a5efb05` (20/12/2026). A v2.0 da T1 à T4 passa a ser a **única versão jogada** por alunos, professores e turmas. A 1.0 sai do código e continua no histórico do Git (tag `v1.0-final`, em `a5efb05`) e nos dados já gravados.

**O que esta fase não faz:** não faz merge, não migra dados em produção nem em homologação e não liga o modelo híbrido. Também não declara validadas V1–V5 nem a calibração auditiva. A migração dos dados é um script que só roda com autorização (seção 5).

## 1. Diagnóstico (estado da `main` em 20/12/2026)

- As quatro etapas já tinham a 2.0 construída (fases 2 a 5, PRs #31, #35, #37 e #43), mas desligada: `ACTIVE_CONTENT_VERSION` em `'1.0'` para todas. A 2.0 só abria pela experimentação do professor (`?version=2.0`, com `PREVIEW_PARTS`).
- Duas estruturas conviviam: as partes e os níveis da 1.0 (`t1.ts`…`t4.ts`) e a `STRUCTURE_V2`, além de `levelsInVersion`, `activeVersionOf`, `findPartV2` e `T4_OPEN`. A T1 muda o número de níveis (1, 6, 4, 4, 3, 4, 2 → 1, 5, 4, 3, 3, 3, 3), e a T4.8 troca de assunto (hastes → Ouça nas duas claves).
- Os sorteios da 1.0 (`keyboard/t2.ts`, `staff/t3.ts`, `staff/t4.ts`, `staff/stems.ts`, `listen/draw.ts`) ainda serviam ao Treino livre, ao Desafio do dia e à Revisão, inclusive para as partes que só tinham 2.0.
- Dados: `game_sessions.content_version` e `stage_progress.content_version` com padrão `'1.0'`. Havia `stage_progress_history` (com `run_id`), `planMigration` e `simulateMigration`, mas nenhuma migração real.
- Pendências transversais herdadas da fase 5 (seção "Pendências reais ao fim da fase"): contagem de níveis da 2.0 em `applyRound` e no `trail.service`; Trilha da turma com a 2.0; posição previsível do gabarito em famílias de um item só (`fillBalanced`); som desligado liberando respostas auditivas na T2 e na T3; Enter para enviar; migração real com backup e reversão.

## 2. Blocos

| Bloco | O que foi feito |
|---|---|
| 6A · Motor e estrutura | `t1.ts`…`t4.ts` com a estrutura da 2.0 (partes, níveis, jogos, cartões); `CONTENT_VERSION = '2.0'`; `T4_OPEN` e `STAGES_IN_PROGRESS` vazios (o mecanismo de etapa em construção fica para a T5); `versions.ts` só com `LEVELS_V1` (a tabela da 1.0, usada pela migração e pela volta). Os sorteios da 1.0 saíram; o que era comum foi para `staff/staff-notes.ts` e `listen/pitch.ts`. |
| 6B · Treino, Desafio e Revisão | `drawMixedRound` novo, sobre as rodadas da 2.0 (mesmas regras de rodada: tipo até 3 seguidas, Sim/Não no limite, resposta e nota sem repetir demais), com evidência em cada questão. O Desafio do dia usa `plannedTrailRound`; a Revisão usa o sorteio da 2.0. |
| 6C · Pendências transversais | Níveis da 2.0 em toda a API (aluno, professor, relatório, Trilha da turma); posição do gabarito em ordem embaralhada por rodada (`extraOrder` em `fillBalanced`); `soundRequired` em toda família auditiva da T1 à T4 (`needsSound`), inclusive a melodia ouvida da T2.7 (`HeardSequenceView`). |
| 6D · API e dados | Rodada 1.0 deixada aberta: fechada (409, conta como abandonada). Parte da 1.0 em andamento: espera a migração (409, com aviso na tela). Padrão das colunas `content_version` passa a `'2.0'` (migração de esquema, sem tocar em dados). Pergunta de hastes (`stemSpot` e as perguntas de haste com palavras) saiu dos DTOs; os erros antigos dela ficam no banco, mas não aparecem mais na Revisão nem no relatório (`isCurrentQuestion`). |
| 6E · Migração real preparada | `applyMigration` e `revertMigration` (API) e o script `pnpm migration:v2` (simulação por padrão; `--apply` e `--revert <run id>` só com `MIGRATION_AUTHORIZED=yes`). Testes de ponta a ponta: cópia, idempotência, volta e LGPD. |
| 6F · Front | Sem `?version=`, sem `activeVersionOf`; títulos, níveis e cartões da 2.0 direto do i18n (`substagesV2`, `levelsV2` e `cardV2` fundidos); tela de hastes removida; aviso "Esta parte está sendo atualizada…" quando a API responde que a parte espera a migração. |
| 6G · Documentação | `revisao-v2.0/` da T1 à T4 promovida para a pasta principal; README de cada etapa reescrito; índice da trilha, matriz v0.12 (nota de implementação), este registro e `docs/diferencas-ativacao-v2.md`. |

## 3. Decisões técnicas tomadas nesta fase

1. **Uma versão só no código.** A chave por etapa (decisão 3 de 18/12) cumpriu seu papel na construção. Com a 2.0 oficial, manter as duas dobraria testes e telas. A volta à 1.0 é pela tag `v1.0-final` mais o `--revert` (seção 6), não por uma chave.
2. **Nada de migração automática.** `prisma migrate deploy` (que roda a cada implantação) só muda o **padrão** das colunas. As linhas existentes não mudam. A migração dos dados é o script, com autorização.
3. **Até a migração, a 1.0 em andamento espera.** Antes da migração, uma parte da 1.0 em andamento não abre rodada (409 `this part is waiting for the move to content 2.0`) e o aluno vê um aviso. Alternativa descartada: migrar a linha "na hora" ao abrir a rodada, porque isso seria migração de dados sem autorização.
4. **Rodada 1.0 aberta é rodada abandonada.** Responder a ela dá 409. Ela fica gravada como está e não conta (rodada abandonada nunca conta, regra da trilha).
5. **Conclusões da 1.0 ficam 1.0.** Uma parte concluída na 1.0 continua concluída e continua abrindo a seguinte (`keptCompleted`). Nenhuma competência ou objetivo retroativo.
6. **T4.8:** quem concluiu as hastes na 1.0 mantém a conclusão. A "Ouça nas duas claves" é oferecida, não exigida (`newContentOffered` no relatório da migração). A tela que oferece a parte nova ainda não existe (seção 8).
7. **Revisão:** erros antigos de perguntas que saíram do app (hastes) não são apagados. Ficam no histórico e não são oferecidos (`isCurrentQuestion`). Os demais erros da 1.0 continuam na Revisão, porque o tipo de pergunta existe na 2.0.
8. **`lightning/treble-reading.ts` fica:** é o Relâmpago anterior à trilha, usado pela semente de demonstração e por textos do front, não exclusivo da 1.0.

## 4. Testes

| Onde | Resultado |
|---|---|
| `packages/games` (Vitest) | 11 arquivos, 540 testes passando, mais o teste novo de som obrigatório nas famílias auditivas (70 casos, um por nível) |
| `apps/api` (Vitest + Supertest, banco `clube_test`) | Rodada completa: 28 arquivos. Os 15 testes que esperavam a 1.0 foram corrigidos e os 6 arquivos deles rodados de novo, todos passando. Os testes da migração passaram já na primeira rodada. |
| `apps/web` (Vitest) | 38 arquivos, todos passando (rodados um a um; `TrailRound.test.tsx` com 31 testes). Typecheck, ESLint e Prettier sem erros no repositório. |
| Playwright | specs sem `?version=2.0`; o teste das hastes saiu. Roda no CI, em 3 partes. |

Testes novos: `apps/api/test/migration-apply.e2e.test.ts` (409 antes da migração; migração real com cópia e idempotência; volta com o que foi concluído depois mantido; LGPD apaga as cópias), `variety.test.ts` "questions to hear" e "places of the right answer from round to round". Os testes da 1.0 (`keyboard.test.ts`, `listen.test.ts`, `t3.test.ts`, `t4.test.ts`, `yaml-files.test.ts`, hastes na API e no front) saíram com o código que testavam. Em `TrailRound.test.tsx` saíram 17 testes de tela que dependiam de perguntas ou tamanhos que só a 1.0 tinha: o bloco "Ouça e responda" da 1.0, "Toque todos os Dós" com 2 toques, nomes nas teclas da T2.3, teclado de 7 teclas da T2.4, contagens e "mora entre" da 1.0, linhas suplementares da T4.3, o Dó central da T4.6 e Monte a sequência e oitava da T4.7. As mesmas telas na 2.0 são testadas no bloco "T1 v2.0" desse arquivo e nos specs do Playwright (`t1-v2`, `t2-v2`, `t3-v2`, `t4`). A busca de semente do teste passou a ter limite: uma pergunta que o nível não sorteia faz o teste falhar, em vez de travar o arquivo.

## 5. Migração dos dados: procedimento (só com autorização)

Ambiente: homologação (DigitalOcean + Supabase). Produção ainda não existe. **Nada disso foi executado.**

1. **Backup:** `pg_dump` completo do banco (Supabase: Database → Backups, ou `pg_dump "$DATABASE_URL" -Fc -f antes-v2.dump`). Guarde fora do servidor.
2. **Simulação:** `pnpm --filter @clube/api migration:v2`. Roda T1–T4 numa transação sempre desfeita e imprime, por etapa, quantas partes muda, mantém e oferece. Também mostra se alguma parte aberta, conclusão, resposta ou rodada se perderia e se uma segunda execução mudaria algo. Precisa terminar com `SIMULATION: nothing would be lost.`
3. **Conferência do mapa:** as partes movidas seguem `LEVEL_MAP_V1_TO_V2` (T1.2 N6 → N5, T1.4 N2 → N1, T1.6 N4 → N3; o resto no mesmo nível), sem rodadas boas da 1.0.
4. **Execução:** `MIGRATION_AUTHORIZED=yes pnpm --filter @clube/api migration:v2 --apply`. É uma transação só para as quatro etapas: se alguma perderia algo, nada é gravado (`UnsafeMigration`). Anote o `run id` impresso.
5. **Idempotência:** rodar `--apply` de novo não move nada (testado).
6. **Volta:** `MIGRATION_AUTHORIZED=yes pnpm --filter @clube/api migration:v2 --revert <run id>`. Cada parte movida volta à cópia (versão, nível e rodadas boas). Uma parte concluída na 2.0 depois da migração continua concluída. As cópias ficam marcadas como desfeitas, e rodar de novo não faz nada. Para jogar a 1.0 de novo, implante também a tag `v1.0-final`.

## 6. Reversão completa

- **Código:** a tag `v1.0-final` (`a5efb05`) é a última `main` com a 1.0 jogável e o `stage_progress_history`. Reverter o merge deste PR também volta o código.
- **Esquema:** a migração `20261220120000_content_version_default_v2` só muda o padrão das colunas, mas **precisa ser desfeita junto com o código**: o código da 1.0 cria linhas de progresso sem dizer a versão e conta com o padrão `'1.0'`. Com o padrão em `'2.0'`, as rodadas da 1.0 não moveriam o progresso novo. Antes de implantar a tag, rode:

  ```sql
  ALTER TABLE "game_sessions" ALTER COLUMN "content_version" SET DEFAULT '1.0';
  ALTER TABLE "stage_progress" ALTER COLUMN "content_version" SET DEFAULT '1.0';
  ```

  O mesmo motivo explica por que a migração de esquema existe: sem ela, cada parte que um aluno abrisse depois do merge nasceria `'1.0'` e ficaria esperando a migração.
- **Dados:** `--revert <run id>` (seção 5), ou o `pg_dump` do passo 1.

## 7. Elementos da 1.0 removidos

- **Pacote de jogos:** `keyboard/t2.ts`, `staff/t3.ts`, `staff/t4.ts`, `staff/stems.ts`, `listen/draw.ts`; em `keyboard/rounds.ts`, os tipos e o sorteio por partes da 1.0 (`TYPES`, `REVIEWS`, `drawRound`, `drawTrailRound`, `drawMixedRound`, `levelsOf`, `isPlayableSubstage` da 1.0); em `trail/versions.ts`, `ACTIVE_CONTENT_VERSION`, `activeVersionOf`, `STRUCTURE_V2`, `findPartV2`, `levelsInVersion`; `T4_OPEN`; `LightningStimulus`, `stimulus` e `octaves` das partes; a pergunta `stemSpot` e as perguntas de haste com palavras (`stemDirection`, `stemSide`, `whichStem`).
- **API:** campo `contentVersion` na experimentação; `StemDto`, `StemCardDto`, `stemCards`, `stems`, `direction` (hastes); `simulate-migration.ts` (substituído por `migrate-v2.ts`).
- **Front:** `StemSpotView`, `stem-text.ts`, o cartão das hastes, a animação `stems-grow`, o `?version=` da experimentação, os textos `substagesV2`, `levelsV2`, `cardV2` (fundidos nos principais) e os textos de hastes.
- **Testes:** os da 1.0 citados na seção 4.
- **Documentos:** `FICHA.md` e `CONFIGURACAO.yaml` da 1.0 das quatro etapas, substituídos pelos da 2.0 (a 1.0 continua no Git).

**Preservado:** dados e histórico de aprendizagem (rodadas, respostas e progresso da 1.0 com a sua versão), `stage_progress_history`, `planMigration`, `LEVEL_MAP_V1_TO_V2`, o modelo híbrido (experimental, inativo), D11, `PREVIEW_PARTS` e semente fixa só para testes, o mecanismo de etapa em construção (`STAGES_IN_PROGRESS`), o Relâmpago pré-trilha (`treble-reading.ts`) e as pastas `revisao-v2.0/` da T5 à T7.

## 8. Pendências

**Dependem só de decisão ou ação humana:**

1. **Autorizar e executar a migração dos dados** em homologação (seção 5), com backup, **logo depois da implantação**. Até lá, toda parte aberta na 1.0 e não concluída (inclusive a parte seguinte que abriu sozinha, sem rodada jogada) mostra "Esta parte está sendo atualizada…".
2. **Merge do PR** e acompanhamento da implantação automática.
3. **V1–V5** (validação com o César, o Renan e alunos), incluindo as frases do CC da T1.
4. **Calibração auditiva em aparelhos reais:** níveis das amostras e ondas (`SYNTH_TRIM_DB`), 12 dB e 6 dB, 2 semitons, durações, timbres. Os valores são relativos, nunca dB SPL.
5. **Texto do cartão da T4.8** (a 2.0 não tem; a parte abre sem cartão).

**Técnicas, registradas para depois (fora do escopo autorizado):**

6. Tela que oferece a T4.8 nova a quem concluiu as hastes na 1.0 (`newContentOffered`). Hoje a parte aparece concluída e o aluno não é convidado a jogar a 2.0.
7. Enter para enviar no computador (hoje, toque ou clique em Pronto).
8. Laboratório dos sons, recuperação guiada e substituição de questões (D8, D9).
9. CI: cenários 6 e 7 de `docs/ci.md`.
