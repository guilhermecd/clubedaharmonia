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
| 6H · Ajustes antes da integração (20/12/2026) | Branch atualizada com a `main` (T12 e matriz v0.13 preservadas, sem conflito). Cartão da T4.8 a partir da ficha oficial. Conferência dos 17 testes de tela retirados e 8 testes novos onde havia lacuna real. Os 3 testes da API que falharam no CI corrigidos. Implantação coordenada e reversão ensaiadas num banco de rascunho, com a migração de reversão pronta. O script deixa de imprimir `run id` quando não move nada. |

## 3. Decisões técnicas tomadas nesta fase

1. **Uma versão só no código.** A chave por etapa (decisão 3 de 18/12) cumpriu seu papel na construção. Com a 2.0 oficial, manter as duas dobraria testes e telas. A volta à 1.0 é pela tag `v1.0-final` mais o `--revert` (seção 6), não por uma chave.
2. **Nada de migração automática.** `prisma migrate deploy` (que roda a cada implantação) só muda o **padrão** das colunas. As linhas existentes não mudam. A migração dos dados é o script, com autorização.
3. **Até a migração, a 1.0 em andamento espera.** Antes da migração, uma parte da 1.0 em andamento não abre rodada (409 `this part is waiting for the move to content 2.0`) e o aluno vê um aviso. Alternativa descartada: migrar a linha "na hora" ao abrir a rodada, porque isso seria migração de dados sem autorização.
4. **Rodada 1.0 aberta é rodada abandonada.** Responder a ela dá 409. Ela fica gravada como está e não conta (rodada abandonada nunca conta, regra da trilha).
5. **Conclusões da 1.0 ficam 1.0.** Uma parte concluída na 1.0 continua concluída e continua abrindo a seguinte (`keptCompleted`). Nenhuma competência ou objetivo retroativo.
6. **T4.8:** quem concluiu as hastes na 1.0 mantém a conclusão. A "Ouça nas duas claves" é oferecida, não exigida (`newContentOffered` no relatório da migração). A tela que oferece a parte nova ainda não existe (seção 8).
7. **Revisão:** erros antigos de perguntas que saíram do app (hastes) não são apagados. Ficam no histórico e não são oferecidos (`isCurrentQuestion`). Os demais erros da 1.0 continuam na Revisão, porque o tipo de pergunta existe na 2.0.
8. **Cartão da T4.8, escrito a partir da ficha oficial** (T4-O12, "Cartão e prática guiada: Ouvir a referência; comparar a escrita do Dó central e melodias em cada clave"). Título "Ouça nas duas claves" (o da parte). Texto: "Comece pelo Dó central: na clave de sol, ele fica embaixo da pauta; na de fá, em cima. A mesma melodia pode ser escrita nas duas claves. Ouça e siga as notas." O exemplo toca Dó, Ré, Mi, Ré a partir do Dó central, escrita nas duas claves, com as notas acendendo. A melodia fica dentro de Lá3–Mi4 (a faixa em que a ficha admite as duas claves juntas) e só usa vizinhas e repetição. Não revela resposta de nenhuma pergunta e não usa número de oitava. É texto novo: entra na validação V1–V5 com o resto da etapa.
9. **`lightning/treble-reading.ts` fica:** é o Relâmpago anterior à trilha, usado pela semente de demonstração e por textos do front, não exclusivo da 1.0.

## 4. Testes

| Onde | Resultado |
|---|---|
| `packages/games` (Vitest) | 11 arquivos, 610 testes passando (inclui o som obrigatório nas famílias auditivas e o cartão da T4.8 contra o i18n) |
| `apps/api` (Vitest + Supertest, banco `clube_test`) | Suíte inteira: 28 arquivos, 233 testes passando. Os 3 que falharam no primeiro CI do PR supunham a primeira pergunta da 1.0 (T1.1 começando por som, T3.7 por `staffMelody`, Revisão da T3.4 só com `staff`); agora procuram a pergunta pelo tipo. |
| `apps/web` (Vitest) | 38 arquivos passando no CI; `TrailRound.test.tsx` com 35 testes e `Trail.test.tsx` com o cartão da T4.8, rodados de novo localmente. Typecheck, ESLint e Prettier sem erros. |
| Playwright | specs sem `?version=2.0`; o teste das hastes saiu. Roda no CI, em 3 partes. |
| Ensaio do procedimento (banco de rascunho local) | Esquema main → PR → volta (seção 6) e o script real com dados no formato da 1.0: simulação, `--apply`, segunda execução, verificação, `--revert` e segunda volta (seção 5). |

Testes novos: `apps/api/test/migration-apply.e2e.test.ts` (409 antes da migração; migração real com cópia e idempotência; volta com o que foi concluído depois mantido; LGPD apaga as cópias), `variety.test.ts` "questions to hear" e "places of the right answer from round to round". Os testes da 1.0 (`keyboard.test.ts`, `listen.test.ts`, `t3.test.ts`, `t4.test.ts`, `yaml-files.test.ts`, hastes na API e no front) saíram com o código que testavam.

**Os 17 testes de tela retirados de `TrailRound.test.tsx`**, conferidos um a um contra a 2.0:

| Comportamento | Situação na 2.0 | Cobertura |
|---|---|---|
| "Toque todos os Dós" com 2 toques | substituído pelo R3 (selecionar e "Pronto") | Playwright `t2-v2` "T2.6 R3" |
| nomes nas teclas da T2.3 N1 | não existe: a 2.0 pergunta sem nomes | Playwright `t2-v2` "T2.3" |
| tecla acesa e nomes (T2.4); antes/depois (T2.5) | continua | **novo** em `TrailRound.test.tsx` |
| contar pretas do grupo e Dós do teclado | continua | **novo** |
| "mora entre" | continua | `keyboard-text.test.ts` e Playwright (rodadas inteiras) |
| "Você está ouvindo?" uma vez, depois os sons sozinhos | continua | **novo** |
| sair entre dois sons: o segundo não toca | continua | **novo** |
| figuras dos instrumentos (T1.6); setas com palavras (T1.3) | continua com outras famílias | "T1 v2.0" (BR, BC, DO) e Playwright `t1-v2` |
| toda pergunta de escuta tem texto, antes e depois da resposta | continua | **novo**, sobre todas as perguntas de escuta da T1 à T4 |
| T2.7: depois do erro, a melodia volta com as teclas acesas | continua (com os nomes) | **novo** |
| "Em que linha suplementar…?" (T4.3) | não existe: virou `whichOutside` | `staff-game-text.test.ts` |
| Dó central marcado no teclado (T4.6) | continua | Playwright `t4` (`data-middle-c`) |
| Monte a sequência: ordem certa soa; troca é ~ com as casas marcadas | continua | **novo** (2 testes) e `SequenceBoard.test.tsx` |
| oitava errada na T4.7, dita com a clave | continua | `staff-game-text.test.ts` |

Na mesma revisão, o falso servidor do teste passou a mandar as perguntas como a API manda (`confirm`, `naturalOnly`, `mustHear`, `written`, `reusable`...). Seis testes antigos só passavam porque esses campos faltavam: agora tocam em "Pronto", esperam o som acabar e conferem o texto real da 2.0 (por exemplo, tecla preta: "procure a nota natural nas teclas brancas").

## 5. Implantação coordenada e migração dos dados (só com autorização)

Ambiente: homologação (DigitalOcean + Supabase). Produção ainda não existe. **Nada disso foi executado em homologação.** Ensaio feito num banco local de rascunho.

**Por que a migração vem depois do merge, e não antes:** o código da 1.0 sorteia a rodada na 1.0 e não deixa rodada de outra versão mexer no progresso. Com os dados já na 2.0 e o código antigo no ar, as rodadas dos alunos não contariam. Então a ordem é: código novo no ar e, logo em seguida, os dados. O intervalo entre os dois é o tempo de digitar um comando.

**O que o aluno vê nesse intervalo:** a parte aberta na 1.0 e não concluída mostra "Esta parte está sendo atualizada…" (409), e a rodada da 1.0 deixada aberta fecha como abandonada. Partes concluídas, Treino livre, Desafio e partes novas funcionam. Um professor com a página antiga aberta pode receber erro ao experimentar uma parte (o front antigo manda `contentVersion`); recarregar resolve.

### Antes do merge

1. **CI verde** neste PR.
2. **Escolher a janela:** horário sem aula nem estudo (noite ou fim de semana cedo). Conferir no Supabase (SQL Editor, só leitura) que ninguém está jogando:
   ```sql
   select count(*) from game_sessions where finished_at is null and created_at > now() - interval '30 minutes';
   ```
3. **Backup:** `pg_dump "$DATABASE_URL" -Fc -f antes-v2-AAAAMMDD.dump`, com o endereço do Session pooler (porta 5432) e um `pg_dump` da mesma versão do Postgres do Supabase ou mais nova. Guarde fora do servidor. Para não deixar a senha no histórico do terminal: `read -rs DATABASE_URL && export DATABASE_URL`.
4. **Simulação (opcional, recomendada):** nesta branch, com o mesmo `DATABASE_URL` exportado (o `.env` local não sobrescreve uma variável já definida): `pnpm build && pnpm --filter @clube/api migration:v2`. Nada é gravado. Precisa terminar com `SIMULATION: nothing would be lost.` A linha `N part(s) would move` diz quantas partes vão esperar a migração depois do merge.

### Na janela

5. **Merge do PR.** A DigitalOcean publica a API (o `prisma migrate deploy` só muda o padrão das colunas para `'2.0'`) e o site. Espere a publicação ficar ativa e `/api/health` responder `ok`.
6. **Migração dos dados, imediatamente:** no painel da DigitalOcean, componente **api** › **Console** (o contêiner já tem o `DATABASE_URL`, nenhuma senha passa pela sua máquina):
   ```sh
   MIGRATION_AUTHORIZED=yes node dist/scripts/migrate-v2.js --apply
   ```
   Uma transação só para a T1 à T4: se alguma etapa perderia algo, nada é gravado (`UnsafeMigration`). **Anote o `run id`** da linha `APPLIED: N part(s) moved`. Uma execução repetida responde `APPLIED: nothing to move (already done)` e não cria `run id`.

### Verificação

7. No mesmo Console: `node dist/scripts/migrate-v2.js` (simulação) precisa dizer `0 part(s) would move` e `nothing would be lost`.
8. No SQL Editor do Supabase (só leitura):
   ```sql
   -- nenhuma parte em andamento da T1 à T4 ficou na 1.0 (esperado: nenhuma linha)
   select stage, count(*) from stage_progress
   where deleted_at is null and completed_at is null and content_version = '1.0'
     and stage in ('T1','T2','T3','T4') group by stage;
   -- as cópias guardadas para a volta, por execução
   select run_id, count(*) from stage_progress_history where deleted_at is null group by run_id;
   -- os padrões das colunas: '2.0'
   select table_name, column_default from information_schema.columns
   where column_name = 'content_version' and table_name in ('game_sessions','stage_progress');
   ```
9. Entrar como aluno de teste, abrir uma parte que estava em andamento e jogar uma rodada com som; conferir a Trilha da turma como professor; abrir o cartão da T4.8.

Mapa usado: `LEVEL_MAP_V1_TO_V2` (T1.2 N6 → N5, T1.4 N2 → N1, T1.6 N4 → N3; o resto no mesmo nível), sem rodadas boas da 1.0. Conclusões feitas na 1.0 ficam como estão.

## 6. Reversão (ensaiada no banco de rascunho)

**A armadilha, confirmada no ensaio:** voltar só o código (tag `v1.0-final` ou `git revert` do merge) faz o `prisma migrate deploy` passar sem erro, mas os padrões das colunas **continuam `'2.0'`**. O código da 1.0 cria rodadas e progresso sem dizer a versão: as rodadas novas nasceriam `'2.0'` e não moveriam o progresso da 1.0. Por isso a volta leva uma migração própria, já pronta em `docs/implementacao-v2/reversao/20261220130000_content_version_default_v1/migration.sql`.

Ordem (a volta dos dados usa o script, que só existe no código da 2.0):

1. **Dados, com o código da 2.0 ainda no ar:** no Console da api, `MIGRATION_AUTHORIZED=yes node dist/scripts/migrate-v2.js --revert <run id>`. Cada parte movida volta à cópia (versão, nível e rodadas boas); uma parte concluída na 2.0 depois da migração continua concluída (`keptFinished`). Repetir não faz nada (`restored: 0`).
2. **Código e esquema:** numa branch a partir da `main`:
   ```sh
   git revert -m 1 <commit do merge deste PR>
   git checkout <commit do merge deste PR> -- apps/api/prisma/migrations/20261220120000_content_version_default_v2
   cp -r docs/implementacao-v2/reversao/20261220130000_content_version_default_v1 apps/api/prisma/migrations/
   ```
   A pasta `..._default_v2` fica (o Prisma confere o histórico); a `..._default_v1` devolve o padrão `'1.0'` no próximo `migrate deploy`. PR, CI e merge: a publicação aplica a migração sozinha.
3. **Conferir** com a terceira consulta da seção 5: `'1.0'` nas duas colunas.
4. **Último recurso:** restaurar o `pg_dump` do passo 3 (`pg_restore --clean --if-exists`), que perde tudo o que foi jogado depois do backup.

Para reativar a 2.0 depois de uma volta, será preciso uma migração nova com o padrão `'2.0'` (a de hoje já fica registrada como aplicada).

## 7. Elementos da 1.0 removidos

- **Pacote de jogos:** `keyboard/t2.ts`, `staff/t3.ts`, `staff/t4.ts`, `staff/stems.ts`, `listen/draw.ts`; em `keyboard/rounds.ts`, os tipos e o sorteio por partes da 1.0 (`TYPES`, `REVIEWS`, `drawRound`, `drawTrailRound`, `drawMixedRound`, `levelsOf`, `isPlayableSubstage` da 1.0); em `trail/versions.ts`, `ACTIVE_CONTENT_VERSION`, `activeVersionOf`, `STRUCTURE_V2`, `findPartV2`, `levelsInVersion`; `T4_OPEN`; `LightningStimulus`, `stimulus` e `octaves` das partes; a pergunta `stemSpot` e as perguntas de haste com palavras (`stemDirection`, `stemSide`, `whichStem`).
- **API:** campo `contentVersion` na experimentação; `StemDto`, `StemCardDto`, `stemCards`, `stems`, `direction` (hastes); `simulate-migration.ts` (substituído por `migrate-v2.ts`).
- **Front:** `StemSpotView`, `stem-text.ts`, o cartão das hastes, a animação `stems-grow`, o `?version=` da experimentação, os textos `substagesV2`, `levelsV2`, `cardV2` (fundidos nos principais) e os textos de hastes.
- **Testes:** os da 1.0 citados na seção 4.
- **Documentos:** `FICHA.md` e `CONFIGURACAO.yaml` da 1.0 das quatro etapas, substituídos pelos da 2.0 (a 1.0 continua no Git).

**Preservado:** dados e histórico de aprendizagem (rodadas, respostas e progresso da 1.0 com a sua versão), `stage_progress_history`, `planMigration`, `LEVEL_MAP_V1_TO_V2`, o modelo híbrido (experimental, inativo), D11, `PREVIEW_PARTS` e semente fixa só para testes, o mecanismo de etapa em construção (`STAGES_IN_PROGRESS`), o Relâmpago pré-trilha (`treble-reading.ts`) e as pastas `revisao-v2.0/` da T5 à T7.

## 8. Pendências

**Dependem só de decisão ou ação humana:**

1. **Autorizar e executar a implantação coordenada** em homologação (seção 5): backup, merge e, logo em seguida, a migração dos dados pelo Console da DigitalOcean. Até lá, toda parte aberta na 1.0 e não concluída (inclusive a parte seguinte que abriu sozinha, sem rodada jogada) mostra "Esta parte está sendo atualizada…".
2. **Merge do PR** e acompanhamento da implantação automática.
3. **V1–V5** (validação com o César, o Renan e alunos), incluindo as frases do CC da T1.
4. **Calibração auditiva em aparelhos reais:** níveis das amostras e ondas (`SYNTH_TRIM_DB`), 12 dB e 6 dB, 2 semitons, durações, timbres. Os valores são relativos, nunca dB SPL.

Na validação V1–V5 da T4 entra também o texto novo do cartão da T4.8 (decisão 8).

**Técnicas, registradas para depois (fora do escopo autorizado):**

5. Tela que oferece a T4.8 nova a quem concluiu as hastes na 1.0 (`newContentOffered`). Hoje a parte aparece concluída e o aluno não é convidado a jogar a 2.0.
6. Enter para enviar no computador (hoje, toque ou clique em Pronto).
7. Laboratório dos sons, recuperação guiada e substituição de questões (D8, D9).
8. CI: cenários 6 e 7 de `docs/ci.md`.
9. Perguntas de escuta da 1.0 da T2.7 (`melodyDirection`, `whichMelody`): nenhum sorteio da 2.0 as usa, mas ficam no DTO e no texto do front porque erros antigos delas ainda podem estar na Revisão. Para tirá-las, primeiro incluí-las em `isCurrentQuestion` como perguntas que saíram, como foi feito com as hastes.
