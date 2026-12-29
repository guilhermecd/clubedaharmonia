# Fase 6.1: auditoria e consolidação da arquitetura (21/12/2026)

Branch `refactor/fase-6-1`, a partir da `chore/remove-v1-listen` (PR próprio). O padrão que saiu
daqui está em `docs/arquitetura.md` e resumido no `CLAUDE.md`. Avaliação anterior:
`docs/avaliacao-codigo-2026-12-21.md` (no histórico do Git).

## 1. Diagnóstico de antes

O código seguia bem a maior parte dos princípios (Swagger e DTO em toda rota, nenhuma regra de negócio
no front, cores e textos centralizados, 647 testes de navegador). Os problemas reais eram poucos e
concentrados:

| # | Problema | Gravidade | Por que importava para a T5–T12 |
|---|---|---|---|
| P1 | **A última resposta de uma rodada não era atômica.** A resposta e o fechamento da rodada iam numa transação; a Revisão e o progresso da trilha vinham depois, fora dela. Uma falha entre os dois fechava a rodada sem o progresso: o aluno perdia a rodada e não podia reenviar (409 "rodada fechada"). | Alta (dado do aluno) | Cada etapa nova passa por esse caminho |
| P2 | **Rodada boa perdida em corrida.** Duas rodadas da mesma parte terminadas ao mesmo tempo (dois aparelhos) liam `goodRounds = 0` e gravavam 1. Confirmado por um teste que força a corrida. | Média | Idem |
| P3 | Item da Revisão criado com `findUnique` + `create`: dois erros simultâneos do mesmo assunto davam P2002, devolvido como "pergunta já respondida". | Baixa | |
| P4 | Sem camada de acesso a dados: 61 chamadas ao Prisma espalhadas em 11 serviços e 4 arquivos de `common/` (o `CLAUDE.md` pedia controller, service e acesso a dados). Serviços impossíveis de testar sem banco. | Média | Cada etapa traz consultas novas |
| P5 | Serviços grandes misturando assuntos: `games.service.ts` (725 linhas: correção, montagem do DTO das perguntas, evidências, Revisão), `teaching.service.ts` (512: tarefas, trilha da turma, relatório, desafio), `trail.service.ts` (496: trilha do aluno e liberações do professor). | Média | `questionDto` cresce a cada mecânica |
| P6 | `window.__clubeSoundTime` valia em qualquer build: qualquer um encurtava as esperas do som pelo console. | Média (produto) | T5–T6 (ritmo) e T10–T11 (escuta) dependem das esperas |
| P7 | Teste da T2.7 perto do limite de 5 s (falhava às vezes): cada teste sorteava de novo 400 rodadas por nível. | Baixa | O mesmo padrão se repetiria nas etapas novas |
| P8 | `TrailRound` com uma cadeia de `if` por tipo de pergunta e 70 linhas de cálculo dos erros do fim; um tipo novo sem tela caía em silêncio no Relâmpago. | Média | 8 etapas novas |
| P9 | `ListenView.tsx` (425 linhas): o mesmo bloco dos sons duas vezes, o estado "escolha desta pergunta" duas vezes, o desenho das respostas e o texto do retorno juntos. | Média | T10–T11 usam muito o Ouça e responda |
| P10 | Ciclo de imports entre `staff-text.ts` e `treble-reading-text.ts`; o nome das notas (Dó-Ré-Mi até a T11, letras na T12) morava num arquivo de leitura da clave de sol. | Baixa | A troca da T12 tinha de ser achada |
| P11 | Cópias nas páginas: o "Carregando…" em 10 telas (sem `role="status"`), o cartão de rádio em 2. | Baixa | |
| P12 | Código morto: `pnpm pilot:open` ("até a parte E", que já existe). | Baixa | |

O que **não** era problema, e ficou como está: páginas que usam átomos e moléculas direto (título,
aviso, um botão): o Atomic não proíbe, e criar organismos só para isso seria artificial. A pasta
`src/games/` fora de `components/`: as telas de pergunta preenchem o `RoundTemplate`, papel de página;
movê-las para organismos seria errado no próprio Atomic. Ficou documentada (`apps/web/README.md`).

## 2. O que foi feito

| Commit | Problema | O quê |
|---|---|---|
| `test(games): sortear uma vez cada nível nos testes da T2` | P7 | Sorteio guardado por nível no arquivo (depende só da semente). Sem mexer no tempo limite. |
| `fix(web): esperas do som encurtadas só no build dos testes` | P6 | `VITE_TEST_SOUND_CLOCK` só no build do Playwright; no app publicado o atalho some no minificador; passo novo no CI confere o `dist`. |
| `refactor(api): camada Repository e transação compartilhada` | P1–P5 | 11 repositórios, `TransactionHost`, serviços por assunto, a resposta inteira numa transação, trava otimista, Revisão sem corrida, tarefa e "abrir a etapa" juntas. |
| `test(api): transações e serviços sem banco` | P1–P4 | 3 testes de integridade (falha no meio, resposta duplicada, corrida forçada) e 8 unitários de serviço com repositórios falsos. |
| `chore(lint): regras das camadas da API` | P4 | ESLint impede service com Prisma e controller com repositório. |
| `chore(api): tirar o pnpm pilot:open` | P12 | Script e documentação. |
| `refactor(web): telas de jogo por tipo de pergunta e ListenView em partes` | P8, P9 | `question-views.tsx` (o TypeScript exige uma tela por tipo), `round-mistakes.ts`, `to-answer-dto.ts`, `listen/`, `useQuestionChoice`, `listenAnswerFeedback`. |
| `refactor(web): LoadingText e RadioCard…` | P11 | Átomo e molécula novos; `README` do front com a regra das páginas e o caminho de uma mecânica nova. |
| `refactor(web): nome das notas num lugar só` | P10 | `game-text/note-name.ts`; ciclo desfeito. |

Nada mudou em rotas, DTOs, `openapi.json`, banco (nenhuma migração), textos ou regras pedagógicas.

## 3. Estrutura final

### API

```
controllers ──▶ services ──────────────────────────▶ repositories ──▶ Prisma
                 games/      GamesService (abrir rodada, corrigir)
                             ReviewService (Revisão)
                             question-dto.mapper, answer-record, stored-question
                 trail/      TrailService (trilha do aluno, passagem)
                             TrailReleaseService (o que o professor abre)
                             trail-map (funções puras do mapa)
                 modes/      ModesService (Treino livre, Revisão, início)
                             DailyChallengeService (Desafio do dia e o "Hoje" do professor)
                 teaching/   AssignmentsService, ClassTrailService, StudentReportService,
                             ClassProgressService (onde cada aluno da turma está)
                 classrooms/, auth/, schools/, users/, reports/, health/
                                              prisma/  PrismaService, TransactionHost, prisma-errors
```

Repositórios e transações: `docs/arquitetura.md`, seção 1.

### Front

`src/games/`: `TrailRound` (conduz) → `QuestionScreen` (`question-views.tsx`) → uma tela por tipo
→ `RoundTemplate`. Partes de tela em `listen/`; textos em `game-text/`.

## 4. Antes e depois

| Medida | Antes | Depois |
|---|---|---|
| Chamadas ao Prisma fora de repositórios, scripts e `prisma/` | 61 (11 serviços + 4 de `common/`) | 0 (o ESLint barra) |
| `games.service.ts` | 725 linhas | 240 (+ mapper 288, answer-record 150, review 69) |
| `trail.service.ts` | 496 | 306 (+ trail-release 101, trail-map 63) |
| `teaching.service.ts` | 512 | dividido em 4 serviços de 63 a 212 |
| `modes.service.ts` | 314 | 143 (+ daily-challenge 129) |
| `ListenView.tsx` | 425 | 325 (+ 4 peças em `listen/` e o texto em `game-text/`) |
| `TrailRound.tsx` | 237 | 130 |
| Gravações da última resposta numa transação | 2 de 4 | 4 de 4 |
| Serviços testáveis sem banco | 0 | todos (2 já com testes) |
| Testes da API (unitários / ponta a ponta) | 28 / 205 | 36 / 208 |
| Testes unitários do front | 226 | 230 |
| `t2-v2.test.ts` (arquivo inteiro) | ~28 s só a T2.7; teste de 4–6 s contra limite de 5 s | ~15 s o arquivo; nenhum teste acima de 2,5 s |
| Ciclos de import (fora do código gerado) | API 0; front 2; pacotes 2 | API 0; front 1 (só de tipos); pacotes 2 (só de tipos) |
| `__clubeSoundTime` no app publicado | sim | não (conferido no CI) |

**Desempenho.** A API faz as mesmas consultas de antes (os repositórios repetem as do serviço); a
última resposta agora espera a transação inteira, que já esperava antes em série. Não há passo novo
lento no CI: o passo do `grep` leva menos de 1 s; os testes da T2 ficaram mais rápidos.

## 5. Dívidas que ficam

> Atualização após a integração da Fase 6.2 (PR #52): os itens 1 (DTO único) e 2 (effect) foram resolvidos. A recomendação anterior de não aplicar override foi substituída pela decisão testada na Fase 6.2. O texto abaixo é o registro histórico da auditoria, não uma lista atualizada de pendências. Consulte [o registro da Fase 6.2](implementacao-v2/fase-6-2-contratos.md).

1. **`TrailQuestionDto` é um DTO único com campos opcionais** (707 linhas). Cada mecânica nova soma
   campos. Melhor seria uma união discriminada no Swagger (`oneOf` por `kind`), mas isso muda o
   cliente gerado (orval) e todas as telas: decidir antes da T5, não no meio dela.
2. **`effect` 3.20.0** (alerta "high" do `pnpm audit`, ReDoS) vem do Prisma CLI, que fixa a versão.
   Só roda na leitura do `prisma.config.ts` (build e migração), sem entrada de usuário: risco aceito
   até o Prisma atualizar. Não forçar a versão por `overrides`.
3. **Ciclos só de tipos** em `packages/games` (`keyboard/questions` ↔ `listen/questions`,
   `keyboard/rounds` ↔ `v2/rounds`) e no front (`api/http` → `auth/session` → `api/generated`).
   Não existem em execução; mexer neles muda a seleção de testes do CI (`tools/ci`).
4. **Páginas com estilo próprio de uso único** (os botões de etapa do Treino livre, o botão de
   abrir a lista de alunos da Trilha da turma). Viram molécula quando aparecerem em outra tela.
5. **`version-migration.ts`** fica em `trail/` com o Prisma direto: é ferramenta de operação.
   Quando a migração da v2 rodar em produção e sair de uso, pode ir para `scripts/`.
6. **Leituras com efeito**: abrir a trilha cria a primeira parte e as partes já conquistadas
   (`TrailService.progress`). É idempotente (`skipDuplicates`), mas um GET que grava; manter assim
   até haver motivo.
7. Atualizações de patch/minor disponíveis (Nest 12.7, Vite 8.4.4, Playwright 1.66.1...); nenhuma
   dependência obsoleta. Atualizar num PR próprio (o Playwright precisa trocar a imagem do CI junto).
8. **32 exports sem uso nos geradores e contratos das etapas** (prioridade baixa; achados na limpeza do motor, PR #86, e já sem uso antes da Fase 11.1, [comparativo](auditorias/repetitividade/COMPARATIVO-MOTOR-GLOBAL.md), seção 6). Tirar num PR próprio, junto de outra mudança na etapa, sem urgência:
   - `contracts/public-question.ts`: `PublicKind`;
   - `drawing.ts`: `MAX_WHICH_CLEF`, `MAX_LONG`, `MAX_LONG_MAIN`;
   - `keyboard/t2-v2.ts`: `T2_COMPLEMENTARY_FAMILIES`;
   - `keysig/questions.ts`: `drawnKey`;
   - `keysig/t9-common.ts`: `SHARP_KEYS`, `FLAT_KEYS`, `keyIdOf`, `namesOfKey`, `placedAt`, `tonicLetter`, `nameId`;
   - `keysig/t9-function.ts`: `T91_KEYS`;
   - `pitch/questions.ts`: `PitchVisualType`, `PitchOptionKind`;
   - `pitch/t7-distance.ts`: `classOfPair`;
   - `pitch/t7-measure.ts`: `stepOfWritten`, `nameOfKey`;
   - `pitch/t7-path.ts`: `pathsOf`;
   - `rhythm/meter-questions.ts`: `MeterOptionKind`;
   - `rhythm/questions.ts`: `RhythmOptionKind`, `RhythmPromptType`, `RhythmSpotCardType`;
   - `rhythm/t5-common.ts`: `figureKey`;
   - `rhythm/t6-common.ts`: `pickMeter`;
   - `scale/t8-build.ts`: `PREVIOUS`;
   - `scale/t8-common.ts`: `pitchOfWritten`, `signKey`, `soundOfRun`, `pickOne`;
   - `scale/t8-structure.ts`: `keysOfQuestion`.

## 6. Preparação para a T5–T12

Lido nos `CONFIGURACAO.yaml` das etapas (contagem de famílias por jogo; na T6 e na T7 as famílias ficam dentro das partes):

| Etapa | Jogos das famílias | O que já serve | O que falta (fazer na etapa, não antes) |
|---|---|---|---|
| T5 Figuras e pausas | Relâmpago 18, Ouça 8, Ache o erro 4, Pares 2, `fill` 1, Monte 1 | Motor v2, evidências, escuta, telas existentes | **Ritmo na teoria** (figuras, pausas, ponto, frações de tempo) e **na pauta** (`staff-drawing.ts` só desenha semibreve e semínima, sem pausa); o jogo `fill` (novo); a modalidade "construtiva" no banco |
| T6 Compasso simples | Relâmpago 32, Ouça 14, Ache o erro 4, `fill` 3, Monte 2 (famílias dentro das partes) | Monte o compasso (variação já planejada) | O mesmo `fill` da T5 (catálogo próprio no YAML); fórmula de compasso e barras na pauta; som com pulsação; laboratório e áudio contextual (seções novas do YAML) |
| T7 Tom e semitom | Relâmpago 29, Ache 14, Ouça 13, Ache o erro 7 | Teclado, Ache no instrumento, sustenidos e bemóis em `theory` | — (todos os jogos existem) |
| T8 Escala maior | Relâmpago 26, Ache 10, Ouça 9, Monte 7, Ache o erro 6 | Todos os jogos; `scales.ts` | — |
| T9 Armaduras | Relâmpago 25, Ponha na pauta 9, Ouça 8, Ache o erro 7 | Todos os jogos; `circle.ts` | **Armadura de clave na pauta** (o `Staff` desenha acidentes de nota, não armadura) |
| T10 Intervalos | Relâmpago 33, Ouça 18, Ponha 10, Ache o erro 9 | `intervals.ts` (grafia pelo intervalo) | Calibrar tempos de áudio (pendência T10 ≠ T11 já registrada) |
| T11 Escalas menores | Relâmpago 19, Ouça 9, Monte 8 | `scales.ts` | Idem |
| T12 Tríades e cifras | Relâmpago 37, Ouça 14, Monte 7, Ache 6 | `chords.ts`, `chord-symbols.ts`, `formatNoteDual` | **Letras no nome das notas** (só mudar `game-text/note-name.ts` por etapa); modalidade "produção" no banco |

Pontos transversais:
- **Os jogos da T7 à T12 já existem; só o `fill` (T5 e T6) é mecânica nova.** O registro `question-views.tsx` e o caminho
  em `docs/arquitetura.md` (seção 4) deixam claro onde cada mecânica nova encosta.
- **Modalidades de evidência**: o banco tem `visual`, `auditory`, `conceptual`; as fichas da T5 e
  da T12 pedem "construtiva" e "produção". É uma migração pequena, a fazer com a primeira etapa que
  precisar (antes seria especulação).
- **Uma pauta com ritmo** (T5, T6) é a maior peça nova do front: `Staff` hoje é altura sem duração.
  Vale desenhar a representação (`packages/theory`, duração como fração) antes das telas.
- **Testes por etapa**: o padrão de guardar o sorteio por nível (`t2-v2.test.ts`) deve ser copiado
  nos testes das etapas novas desde o começo.
- Nada foi implementado para a T5–T12 nesta fase.
