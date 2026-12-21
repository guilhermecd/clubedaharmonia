# Arquitetura do código

Padrão obrigatório para todo código novo, decidido na Fase 6.1 (21/12/2026). O `CLAUDE.md` resume;
aqui estão o porquê e o como. A auditoria que levou a ele está em `docs/auditoria-fase-6-1.md`.

## 1. API (NestJS): Controller → Service → Repository

```
HTTP ─▶ Controller ─▶ Service ─▶ Repository ─▶ Prisma ─▶ Postgres
         DTO, Swagger   regras,      consultas e
         validação      orquestração gravações
```

| Camada | Faz | Não faz |
|---|---|---|
| **Controller** (`*.controller.ts`) | Recebe a requisição, valida o DTO de entrada (class-validator), chama um serviço, devolve o DTO de saída, documenta no Swagger, escolhe o código HTTP | Regra de negócio; acessar repositório ou Prisma (o ESLint barra) |
| **Service** (`*.service.ts`) | Regras de negócio e pedagógicas, validação de negócio (404/409), orquestração, transações (`TransactionHost.run`), montagem dos DTOs de saída (direto ou por um `*.mapper.ts`) | Importar o cliente do Prisma; consultar o banco sem repositório (o ESLint barra; tipos do banco podem ser importados com `import type`) |
| **Repository** (`apps/api/src/repositories/*.repository.ts`) | Consultas e gravações com o Prisma, filtros de "não apagado", `skipDuplicates`, travas otimistas | Regra de negócio, decisão pedagógica, exceção HTTP |

### Repositórios

Um por tipo de dado, com métodos nomeados pelo que fazem (`countFinishedInStage`, `advance`,
`addIfAbsent`), nunca uma cópia genérica da API do Prisma. Ficam todos em
`apps/api/src/repositories/`, num módulo global (`RepositoriesModule`), porque o mesmo dado serve a
vários módulos (as matrículas de uma turma servem ao login, à trilha, aos relatórios).

| Repositório | Tabela | Responsabilidade |
|---|---|---|
| `UsersRepository` | `users` | Professores e alunos, segredos (senha, PIN, bloqueio), configurações |
| `SchoolsRepository` | `schools`, `schools_has_users` | Escola com o dono, onde cada um trabalha |
| `ClassroomsRepository` | `classrooms` | Turmas, quem gerencia cada uma (`findManaged`), código de convite, modelo de passagem |
| `EnrollmentsRepository` | `enrollments` | Quem está em cada turma; login do aluno (código + apelido) |
| `GameSessionsRepository` | `game_sessions` | Rodadas: criar, contagens, rodadas da semana, Desafio do dia |
| `AnswersRepository` | `answers` | Respostas com evidências; última atividade de cada aluno |
| `ReviewItemsRepository` | `review_items` | Revisão dos erros: incluir sem corrida, contar erro e acerto, tirar da lista |
| `StageProgressRepository` | `stage_progress` | Progresso de cada parte; `advance` com trava otimista |
| `TrailReleasesRepository` | `trail_releases` | Partes liberadas para a turma inteira |
| `AssignmentsRepository` | `assignments`, `assignments_has_users` | Tarefas do professor |
| `HealthRepository` | — | `select 1` do `/health` |

Ao criar um repositório: um arquivo `<tabela>.repository.ts`, `@Injectable()`, recebe só o
`TransactionHost`, usa sempre `this.db.client`, e entra na lista do `RepositoriesModule`.

### Transações: `TransactionHost`

`apps/api/src/prisma/transaction-host.ts`. Um serviço que precisa gravar várias coisas juntas faz:

```ts
return this.transaction.run(async () => {
  await this.answers.create(...);
  await this.sessions.update(...);
  await this.review.recordAnswer(...);       // outro serviço, mesma transação
  return this.trail.applyFinishedRound(...); // idem
});
```

- Dentro de `run`, todo repositório recebe a mesma transação por `AsyncLocalStorage`, sem passá-la
  de mão em mão. Fora de `run`, cada consulta vale sozinha.
- `run` dentro de `run` entra na transação aberta (nunca abre outra): um serviço pode chamar outro
  que também usa `run`.
- Qualquer erro desfaz tudo. Erro de unicidade (P2002) dentro da transação também desfaz: trate-o
  fora do `run` (`isUniqueViolation`, em `apps/api/src/prisma/prisma-errors.ts`).
- Uma operação com novas tentativas por colisão (código de convite da turma) fica **fora** de uma
  transação: no Postgres, um erro aborta a transação inteira.

Onde há transação hoje:

| Operação | O que vai junto |
|---|---|
| `GamesService.submitAnswer` | resposta, contagem da rodada, Revisão e, na última resposta da trilha, o progresso e as partes que se abrem |
| `AuthService.joinClassroom` | aluno e matrícula |
| `AssignmentsService.createAssignment` | tarefa e as partes que ela abre ("abrir a etapa") |
| `TrailReleaseService.unlock` | linhas novas e as que passam de "liberada" a "aberta pelo professor" |
| `TrailReleaseService.setReleased` | as três gravações da liberação |

**Concorrência.** Duas rodadas da mesma parte terminadas ao mesmo tempo (dois aparelhos) contam as
duas: `StageProgressRepository.advance` só grava se a linha ainda estiver como foi lida, e o
`TrailService` relê e tenta de novo (até 3 vezes; depois, 409 e nada gravado). A mesma resposta
enviada duas vezes grava uma (chave única rodada + posição). Um item novo da Revisão usa
`createMany` com `skipDuplicates`, então dois erros simultâneos do mesmo assunto não se chocam.

### Exceções registradas

- `apps/api/src/scripts/` (migração da v2, seeds, OpenAPI) e `apps/api/src/trail/version-migration.ts`
  são ferramentas de operação que rodam fora das rotas, com o Prisma direto e transações próprias.
- `apps/api/src/prisma/` é a infraestrutura do banco (cliente, transação, erros).

### Testes

| Nível | Onde | Para quê |
|---|---|---|
| Unitário do serviço | `src/**/*.service.spec.ts` | Regra de negócio com repositórios falsos, sem banco (`review.service.spec.ts`, `trail.service.spec.ts`) |
| Ponta a ponta da API | `test/*.e2e.test.ts` (Supertest, banco `clube_test`) | Rotas, regras de acesso, repositórios contra o banco real |
| Integridade transacional | `test/transactions.e2e.test.ts` | Falha no meio desfaz tudo; resposta duplicada; duas rodadas simultâneas (corrida forçada, determinística) |

### Verificação automática das camadas

`eslint.config.ts` (`pnpm lint`, roda no CI):
- `*.service.ts`, `*.mapper.ts` e `common/`: não importam `PrismaService`, `@prisma/client` nem o
  cliente gerado (só `import type`).
- `*.controller.ts`: o mesmo, e também não importam repositórios nem o `TransactionHost`.

## 2. Front (React): Atomic Design e a rodada

```
atoms → molecules → organisms → templates → pages
                                  RoundTemplate ◀── games/ (uma tela por tipo de pergunta)
```

- Camadas em `apps/web/README.md`. Página pode usar átomos e moléculas direto (título, aviso,
  `LoadingText`); um bloco que se repete em duas telas vira molécula ou organismo.
- **`src/games/`**: as telas de pergunta preenchem o `RoundTemplate`, papel de página no Atomic, por
  isso não viraram organismos. `TrailRound` conduz a rodada; `question-views.tsx` liga cada tipo de
  `PublicQuestion` à sua tela e o TypeScript aponta o tipo que ficar sem tela. Partes de uma tela
  grande vão numa subpasta (`listen/`).
- O front não sorteia nem corrige: a API sorteia e corrige; o front mostra e dá o retorno.
- As telas recebem a pergunta como o cliente gerado a entrega, que é o `PublicQuestion` de
  `@clube/games`; não há conversão nem valor padrão escondido.

## 3. Áudio: relógio do som

`apps/web/src/audio/sound-clock.ts`. As esperas do som (fim de um som, intervalo, repetir) passam por
`soundMs`. Os testes de rodada inteira no navegador encurtam essas esperas com
`window.__clubeSoundTime`, **só** no build do Playwright (`VITE_TEST_SOUND_CLOCK=true`, em
`playwright.config.ts`) e nos testes unitários. No app publicado, o valor é `false` em tempo de
build e o minificador tira o atalho; o CI confere que `apps/web/dist/assets` não contém
`__clubeSoundTime` (passo "No test shortcut in the app"). Os testes da escuta em si (melodia até o
fim, som desligado, som que falha) rodam em tempo real.

## 4. Mecânica nova (T5 à T12): o caminho

1. `packages/theory`: a música (regras, grafia), com teste.
2. `packages/games`: o tipo da pergunta (em `TrailQuestion` e `PublicQuestion`), o sorteio, a
   correção (`gradeAnswer`, `answerFits`), o assunto da Revisão (`reviewTarget`) e as evidências; a
   receita da etapa no motor v2 (`v2/rounds.ts`).
   O contrato (`src/contracts/`): o tipo público sai do interno (`PublicQuestion`, os campos secretos
   em `SECRET_FIELDS`, o ramo em `publicQuestion`) e o esquema do que fica gravado
   (`stored-question.ts`, zod). Valores possíveis numa lista `as const`, usada por tipo, zod e Swagger.
3. API: a classe do tipo em `games/dto/questions/questions.dto.ts` (peças comuns em `parts.dto.ts`),
   na lista `QUESTION_DTOS`, e a linha em `contract.check.ts`; `answerHelp` e `componentsOf`
   (`games/answer-record.ts`) se a resposta tiver partes; `pnpm openapi` (o CI confere que o
   `openapi.json` está em dia). Nada de conversão campo a campo: a API manda o que `publicQuestion`
   devolve.
4. Front: a tela em `src/games/`, uma linha em `question-views.tsx`, o erro do fim em
   `round-mistakes.ts`, os textos em `packages/i18n`. O cliente gerado já é o `PublicQuestion`.

Se faltar uma peça, a compilação ou um teste aponta: `switch` exaustivo em `publicQuestion`,
`contract.check.ts` (classe ≠ tipo público), `contract.spec.ts` (o que sai não cabe no Swagger),
`contracts.test.ts` (zod ≠ domínio, segredo vazando) e `apps/web/src/api/contract.test.ts` (cliente
≠ domínio). Detalhes em `docs/implementacao-v2/fase-6-2-contratos.md`.
