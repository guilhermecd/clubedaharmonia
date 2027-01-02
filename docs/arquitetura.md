# Diretriz arquitetural oficial — Clube da Harmonia

Padrão obrigatório para desenvolvimento e manutenção, consolidado após as fases 6.1 e 6.2 (21/12/2026). O `CLAUDE.md` resume as regras; este documento é a referência normativa de arquitetura. A auditoria e o registro dos contratos preservam o histórico das decisões.

- [Auditoria da Fase 6.1](auditoria-fase-6-1.md)
- [Contratos da Fase 6.2](implementacao-v2/fase-6-2-contratos.md)
- [Integração contínua](ci.md)

## 0. Princípios e autoridade

- Aplicar SOLID, responsabilidade única, alta coesão, baixo acoplamento, DRY, KISS e YAGNI. Extrair responsabilidades por benefício concreto, não por contagem de linhas ou componentes.
- Manter o monorepo pnpm e a separação entre API NestJS, frontend React e pacotes compartilhados. `packages/theory` concentra regras musicais; `packages/games`, sorteio, correção e contratos; `packages/i18n`, textos de interface.
- A API é a autoridade para sorteio, correção, autorização, evidências, pontuação e progresso. O frontend apresenta estímulos e envia respostas; não decide resultados oficiais.
- FICHA e CONFIGURACAO.yaml oficiais definem o comportamento pedagógico. Arquitetura não autoriza mudar conteúdo, critérios de domínio ou ativar experimentos. Divergências devem ser registradas e resolvidas antes da implementação.
- Preferir composição, tipos explícitos e dependências direcionadas. Evitar ciclos de execução, abstrações especulativas e duplicação de regras. Exceções existentes são documentadas, não precedentes automáticos.
- O padrão vale para código novo e alterações relevantes. Mudanças arquiteturais materiais exigem justificativa, avaliação de impacto, testes e revisão do responsável pelo projeto.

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

### Laboratório musical (em construção)

Lugar livre, sem pergunta, nota nem progresso ([especificação](laboratorio/ESPECIFICACAO.md)). **O cálculo fica no navegador**, exceção à regra de calcular na API: não há sorteio, correção, pontuação nem registro, e nada do que o aluno faz ali vira resultado oficial. As regras ficam em `packages/theory`, com testes, e a tela só as usa. A exceção não vale para jogo nenhum.

| Módulo (`packages/theory/src`) | Responsabilidade |
|---|---|
| `spelled-above.ts` | a nota acima de outra, com oitava e até dois sinais |
| `built-chord.ts` | acorde por partes: o que combina, por que uma opção fica indisponível (código tipado), notas |
| `built-chord-symbol.ts` | cifra do Laboratório e as partes do nome |
| `chord-voicing.ts` | notas do grave ao agudo para cada baixo, oitava, papel do baixo |
| `wide-interval.ts` | os 42 intervalos, da 1ª à 15ª |
| `scale-spelling.ts` | as 8 notas da escala, grafia menos usual e equivalente, modos |

Eles não mudam o que a trilha usa: `formatChordSymbol`, `written-interval.ts` e `minor-scale.ts` continuam iguais. A cifra do Laboratório difere da de `formatChordSymbol` em três acordes (tabela na especificação).

**Tela** (`apps/web/src/lab/`): `LabFrame` é a moldura comum (resultado, teclado, ouvir, opções, Limpar), e cada aba tem a sua tela e o seu estado em funções puras (`KeyboardTab`, `ScalesTab`, `IntervalsTab` e os `*-state.ts`). `LabPage` guarda o estado das três, para trocar de aba não apagar nada; no computador, a grade dela põe as abas sobre o resultado e os botões de ouvir do `LabFrame` sobre as opções; `useLabPlayer` toca por todas, e as frases ficam em `game-text/lab-text.ts`. `Staff` (`room`, `row`, `bare`, `upperLabel`, `between`, `framed`, `narrow`), `PianoKeyboard` (`keyInfo`, `sounding`, `keyName`, `narrowestKey`, `follow`, `lowOnWide`), `SegmentedControl` (`fitText`), `OptionButton` (`detail`, `label`, `muted`, `disabled`) e o áudio (`highPiano`) só mudam por opção nova. A classe `font-note-names` dá a ♯, ♭ e ♮ a mesma largura em todo aparelho, só nas abas Escalas e Intervalos. Dois testes comparam as peças sem essas opções com o que a `main` desenhava antes: `PianoKeyboard.reference.test.tsx` e `staff-drawing.spec.ts`. Uma mudança proposital nessas peças pede regravar a referência no mesmo PR.

**Trava de produção:** `VITE_LAB_ENABLED`, lida só em `lab/enabled.ts` na hora do build. Só o valor `true` liga; sem ela, o site não tem cartão, item de menu nem rota, e a tela fica fora dos arquivos (passo "No Laboratório without its variable" do CI). Os textos do `packages/i18n` continuam no arquivo, sem nada que leve a eles.

| Onde | Como |
|---|---|
| Desenvolvimento | `apps/web/.env.development` (no git, sem segredo) |
| Testes do navegador | `apps/web/playwright.config.ts` |
| Homologação | `.do/app.yaml` e o painel da DigitalOcean, em Build time |
| Produção | não se define |

## 3. Áudio: relógio do som

`apps/web/src/audio/sound-clock.ts`. As esperas do som (fim de um som, intervalo, repetir) passam por
`soundMs`. Os testes de rodada inteira no navegador encurtam essas esperas com
`window.__clubeSoundTime`, **só** no build do Playwright (`VITE_TEST_SOUND_CLOCK=true`, em
`playwright.config.ts`) e nos testes unitários. No app publicado, o valor é `false` em tempo de
build e o minificador tira o atalho; o CI confere que `apps/web/dist/assets` não contém
`__clubeSoundTime` (passo "No test shortcut in the app"). Os testes da escuta em si (melodia até o
fim, som desligado, som que falha) rodam em tempo real.

**Contexto de áudio no celular** (`apps/web/src/audio/audio-context.ts`): todo som passa por
`startAudio`, nunca por `Tone.start()` direto. O Safari do iOS suspende o áudio da página (tela
bloqueada, outro app, gravação de tela) e o `resume()` pode nunca terminar: o botão ficava aceso,
em silêncio, até recarregar a página. Por isso todo toque retoma o contexto dentro do próprio toque
(`installAudioWake`), a espera tem limite (`START_TIMEOUT_MS`) e um contexto travado ou
interrompido é trocado por um novo no toque seguinte; o que era do contexto antigo (samplers) se
recarrega por `onContextReplaced`. Depois que a página sai da tela (tela bloqueada, outro app), o primeiro toque na volta também troca o contexto: o iOS pode dizer `running` sem que nada saia.

### O som vive enquanto a questão vive (diretriz permanente, 30/12/2026)

**O ciclo de vida do áudio acompanha o da questão.** Ao avançar, para na hora todo som da questão anterior: o que toca, as notas agendadas, os temporizadores (acender teclas) e o que ainda carregava. O mesmo ao pausar (diálogo de saída aberto), sair ou concluir a rodada. Repetir um som troca o anterior. O aluno nunca espera o retorno sonoro para avançar. As notas de um acorde ou intervalo harmônico são um som só e continuam simultâneas.

- **Cada reprodução é dona do que usa** (`apps/web/src/audio/playback.ts`): saída, notas e temporizadores próprios. Cortar uma cala tudo o que é dela e não encosta na seguinte. As gravações são carregadas uma vez e compartilhadas. Não usar um `Sampler` comum nem `releaseAll()`: o Tone.js esquece a nota assim que `triggerAttackRelease` a agenda, e nada a para depois (causa do defeito de 30/12/2026).
- **Um som por vez:** `playSound` toma o lugar do que tocava; a tela não precisa parar antes. Tecla tocada (`playKey`, `playNote`) interrompe o som e a mesma tecla, mas as outras teclas continuam soando, como num piano. `stopSounds` é síncrono.
- **`playSound` devolve `false` quando foi cortado.** Quem toca vários em seguida para ali (`playInARow`), e som cortado nunca conta como ouvido: a escuta obrigatória continua valendo.
- **Num lugar só:** `useSoundLifecycle` (`apps/web/src/audio/useSoundLifecycle.ts`), na rodada (`TrailRound`), nos cartões e na conferência do volume. Mecânica nova não faz nada; tela nova com som fora da rodada usa o mesmo hook.
- **Testes:** `sound-lifecycle.test.ts` (sequência, melodia, acorde, sons em seguida, cliques rápidos, carregamento atrasado, pausa) e `e2e/sound-lifecycle.spec.ts`, que mede no navegador o que chega à saída de som.

### Som conferido contra a música (diretriz permanente, 28/12/2026)

**Toda atividade que reproduz som tem teste que confere a correspondência entre o estímulo musical, o gabarito e as alturas efetivamente encaminhadas ao sistema de áudio.** O teste compara os eventos que chegam ao player (`playSound`, `playNote`, `playKey`, `playStaffNotes`) com o resultado musical esperado, calculado pela regra de `packages/theory` a partir do que o aluno vê (pauta, armadura, acidentes, oitava) ou escrito à mão, nunca a partir do próprio código que monta o som. Conforme a atividade, confere:

- alturas, registros (oitava) e alterações efetivas;
- sequência temporal, duração e pausas;
- ligaduras e quantidade de ataques (nota ligada não soa de novo);
- o som depois da resposta certa, parcial e errada, quando a tela toca algum.

Não basta testar os nomes das notas, os símbolos, o resultado da correção, a existência de uma chamada ao player ou a estrutura do objeto de áudio: os defeitos da EM25 (T8) e da AC40, AC43 e AC44 (T9) passavam em todos esses testes e tocavam a nota errada. Testes parametrizados e funções compartilhadas evitam duplicação (exemplos: `packages/games/src/keysig/t9-v2.test.ts`, bloco "the sound the player receives"; `apps/web/src/games/TrailRound.test.tsx`, "Ponha na pauta: the pitch sent to the audio"; `PitchCardExample.test.tsx`). Vale para toda etapa nova a partir da T9 (T10 Intervalos, T11 Escalas menores, T12 Tríades e cifras) e para todo som novo ou alterado; não obriga a reescrever a suíte histórica, cuja auditoria retroativa, se necessária, é decisão à parte.

## 4. Etapa nova e mecânica nova

### Etapas plug and play (diretriz permanente, 29/12/2026)

**Uma etapa nova entra, antes de tudo, por configuração, parâmetros e conteúdo pedagógico.** Vale para todas as etapas, as de hoje e as que vierem:

- **Compartilhado:** mecânicas, componentes visuais, responsividade, áudio, correção, progressão, persistência e geração de rodadas são os mesmos para toda etapa.
- **Extensão, não cópia:** o que uma etapa precisa e outra pode vir a usar entra na arquitetura compartilhada, com nome do que faz.
- **Características, não identificador:** o comportamento se decide pelo tipo e pelos campos da pergunta (`kind`, `ask`, `prompt`, `visual`...), não pelo nome da etapa. O identificador só decide o que é mesmo de uma parte: o conteúdo (cartão, objetivos, figurinha) e as poucas falas que dependem do que já foi ensinado.
- **Mecânica nova** só quando as existentes não atendem à ficha.
- **Sem duplicação** de código, configuração ou regra; **sem abstração especulativa**: extrair quando há um segundo uso real.
- **Regra musical é código.** Não transformar algoritmo em configuração artificial.

**Fonte única: o `CONFIGURACAO.yaml`.** Partes, níveis, jogos, famílias, objetivos, receitas (cotas) e origens das revisões são escritos só nele. `pnpm sheets` (`packages/games/scripts/sheets.ts`) gera `packages/games/src/trail/generated/tN.ts`, dados tipados (`StageSheet`) que vão para o git e nunca se editam à mão; o app não lê YAML ao rodar. `trail/generated.test.ts` falha se o arquivo gerado não for o do YAML, também na faixa `yaml` do CI. A ordem das linhas de uma receita no YAML alimenta o sorteio: trocá-la muda as rodadas.

| O quê | Onde |
|---|---|
| Etapa e partes a partir da ficha | `trail/stage-from-sheet.ts` (`stageFrom`) |
| Receitas, níveis, revisões, competências e objetivos | `v2/from-sheet.ts` |
| Regras de uma rodada (repetição de resposta, registro da família) | `v2/level-rules.ts` |
| Notas, teclado, escalas, armaduras, pauta com som, som de piano | `pitch/`, `keyboard/`, `scale/`, `keysig/`, `listen/` (arquivos sem número de etapa) |
| O que se diz de uma pergunta de ouvido, por assunto | `apps/web/src/game-text/listen-subjects.ts` |

**Dependências:** arquivo de etapa (`tN-*.ts`) não importa o de outra; o que as duas usam mora num arquivo do assunto (`trail/stage-modules.test.ts` confere).

**Valores gravados não mudam de nome.** Os `prompt` `t5…` a `t10…` estão no contrato e nas rodadas gravadas; o nome é histórico e não diz a etapa em jogo. Valor novo leva o nome do assunto.

**Exemplo: criar uma etapa que só usa mecânicas existentes**

1. Ficha e `CONFIGURACAO.yaml` aprovados em `docs/trilha/TN-.../`; a etapa entra em `BUILT` (`scripts/sheets.ts`) e `pnpm sheets` gera os dados.
2. `trail/tN.ts`: `stageFrom(TN_SHEET, { block, games })`, e a etapa em `STAGES`.
3. `<assunto>/tN-v2.ts`: uma tabela que liga cada família ao gerador do assunto com os seus parâmetros, e os níveis montados por `v2/from-sheet.ts`; registro em `v2/index.ts`. Só o estímulo que ainda não existe pede função nova, com teste.
4. Conteúdo: textos (`packages/i18n`), objetivos (`GOAL_SOURCES`), cartões e figurinhas.
5. Rodam sozinhos para a etapa nova: diversidade, variedade, contratos, API, telas, responsividade, retomada e memória.

Se faltar uma mecânica, vale também o caminho abaixo.

### Mecânica nova: o caminho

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

Uma etapa nova traz também os seus objetivos para o aluno (`trail.goals` e `GOAL_SOURCES`, veja
[docs/trilha/README.md](trilha/README.md)) e a entrada da etapa no catálogo de figurinhas (`apps/web/src/components/atoms/stickers/catalog.ts`: silhueta, símbolo e um desenho por parte); sem os objetivos,
`goals.test.ts` falha.

Se faltar uma peça, a compilação ou um teste aponta: `switch` exaustivo em `publicQuestion`,
`contract.check.ts` (classe ≠ tipo público), `contract.spec.ts` (o que sai não cabe no Swagger),
`contracts.test.ts` (zod ≠ domínio, segredo vazando) e `apps/web/src/api/contract.test.ts` (cliente
≠ domínio). Detalhes em `docs/implementacao-v2/fase-6-2-contratos.md`.

### Diversidade das questões (diretriz permanente, Fases 11.1 e 11.2)

**Toda nova receita deve ser avaliada quanto à diversidade efetiva das questões, à capacidade dos geradores e à repetição dentro e entre rodadas antes de sua aprovação.** A avaliação usa os geradores reais e os scripts da [auditoria de repetitividade](auditorias/repetitividade/README.md): quantas questões diferentes cada família consegue dar, quantas a receita pede por rodada e quanto uma rodada repete a anterior. Uma família com menos questões do que a cota repete por construção; isso se decide na ficha (cota, estímulos permitidos ou repetição aceita como fluência), não no motor.

O motor (`drawLevel`, `packages/games/src/v2/rounds.ts`) aplica seis regras, as mesmas para toda etapa, nível, mecânica e variante de revisão, as de hoje e as que vierem (uma etapa nova não faz nada para tê-las):

- **Assinatura da questão** (`questionSignatures`, `v2/signature.ts`). A **arrumada** é a mesma para a mesma questão com cartões, banco ou opções em outra ordem (embaralhar não faz questão nova). A **musical** é a mesma para o mesmo estímulo e a mesma resposta com outros distratores. Continuam diferenças: o trecho do teclado mostrado, os sons ou notas comparados por rótulo ("Som 1", "Som 2") e o outro lado de uma escolha entre duas. A assinatura não depende da ordem dos campos de nenhum objeto (o `jsonb` do Postgres e o leitor validado reordenam o que foi gravado), mas guarda a ordem dos itens de uma lista, que numa sequência ou num ritmo é música (`signature-stability.e2e.test.ts`, no banco de teste).
- **Resposta por valor:** `rightAnswerKey` compara notas, sons, passos e pares, nunca a posição de um cartão; assim "a mesma resposta no máximo 3 vezes seguidas" vê a mesma escala montada de bancos embaralhados.
- **Posição sem reposição** (`eachPlaceOnce`, `recipe.ts`) nas famílias em que o lugar da resposta decide o estímulo (FN, NF, FV, VF, RN, NR, AI, EM02; A4, A5 e A6 na T6.2 N2): com duas ou mais questões da família, cada lugar uma vez antes de repetir.
- **Candidatas por lugar** (`CANDIDATES_PER_PLACE` = 8): cada lugar da rodada sorteia até 8 candidatas, cada uma a partir de uma cópia do `DrawState`, e fica a primeira que não repete a rodada; sem nenhuma, a que menos repete (repetir a mesma questão na rodada pesa 1.000.000; a mesma musical na rodada, 1.000; ter saído numa rodada recente, de 3 a 1, abaixo). É preferência, nunca proibição: nenhuma rodada fica impossível, nenhuma regra da ficha é relaxada, e a mesma semente dá a mesma rodada (o Desafio do dia continua igual para a turma). Por isso **todo estado de uma rodada fica no `DrawState`** (contadores em `turns`, baralhos em `halves`); um `WeakMap` indexado pelo estado escaparia da cópia (`variety.test.ts` confere).

- **Rodada inteira** (`ROUNDS_TRIED` = 4). As candidatas de um lugar não veem os lugares seguintes: o lugar da resposta (`placesOfAnswers`) e os turnos de uma família (`halves`, `turns`) são fixados antes, e às vezes deixam a um lugar só questões que a rodada já tem, embora a família tenha outras. Por isso a primeira rodada válida que não repete nada em si é a rodada (a mesma de antes, sem custo); uma que repete fica guardada enquanto se sorteiam outras rodadas inteiras, até 4 válidas, e fica a que menos repete dentro de si (no empate, a primeira encontrada). A memória não entra nessa escolha nem aumenta as tentativas: ela continua só na escolha da candidata. Todas as regras da ficha valem em cada tentativa, e a mesma entrada dá a mesma rodada. Na auditoria (186 unidades, 1.000 rodadas cada, com memória), a repetição evitável caiu de 3.860 para 141 questões em 1.860.000, e as unidades com 1% ou mais, de 14 para 0 (com a T5.4 N1, defeito do gerador, corrigida à parte: T5-CS1); toda rodada que não repetia saiu idêntica (fora a T5.4 N1, cujo gerador mudou); o sorteio ficou cerca de 0,3 ms mais lento em média ([COMPARATIVO-MOTOR-GLOBAL.md](auditorias/repetitividade/COMPARATIVO-MOTOR-GLOBAL.md)).

- **Memória das últimas rodadas** (Fase 11.2, `MEMORY_ROUNDS` = 3). Ao abrir uma rodada da Trilha, revisões A/B/C incluídas, a API (`GamesService.recentRounds`) lê as 3 últimas rodadas do aluno no mesmo nível da mesma parte e na mesma `content_version` (`GameSessionsRepository.latestAtLevel`: só do próprio aluno, terminadas ou deixadas no meio, nunca o teste do professor nem rodada apagada) pelo leitor validado; rodada gravada que não cabe fica de fora, nunca é adivinhada. De uma rodada terminada contam as 10 questões; de uma deixada no meio, as respondidas e a que estava na tela (aproximação aceita: a da tela é tomada como vista, sem confirmação de que o aluno a viu). O sorteio recebe essas questões (`plannedTrailRound(..., recent)`), e cada candidata que repete a assinatura musical de uma delas custa 3 (rodada anterior), 2 ou 1 (três rodadas atrás): sem inédita, vem a menos recente. A ordem de prioridade é a da ficha primeiro (as regras e o `check` decidem se a rodada vale), depois não repetir dentro da rodada, depois não repetir as recentes. É preferência, nunca proibição: a memória só escolhe entre as candidatas de um lugar, nunca recusa uma rodada (a volta ao sorteio sem memória depois de 100 tentativas saiu: em 186.000 rodadas, nenhuma passou de 21 tentativas).
  - **Onde não entra:** Desafio do dia (igual para a turma), Treino livre, Revisão dos erros, teste do professor e a rodada interrompida, que continua com as questões gravadas (Fase 7.1).
  - **Custo:** a consulta usa o índice `(student_id, started_at desc)` e só lê o JSON das 3 linhas devolvidas (1,4 ms num aluno com 5.000 rodadas, pior caso); o sorteio com memória leva em média 2 ms, até cerca de 100 ms no nível mais pesado (T5.6 N1).
  - **Reprodução:** a rodada passa a depender também do histórico. As mesmas entradas (parte, nível, semente, rodada, rodadas boas e histórico) dão sempre a mesma rodada, e sem histórico ela é a mesma da Fase 11.1; mas a semente gravada sozinha não refaz uma rodada antiga. A correção nunca dependeu disso: usa a cópia gravada em `game_sessions.questions`.

**Guarda permanente** (`packages/games/src/v2/diversity.test.ts`): percorre `STAGES`, então todo nível e toda variante de revisão construídos entram sozinhos, e sorteia 100 rodadas de cada (rodadas 0 a 9), registrando as candidatas de cada família. Cada repetição dentro da rodada (assinatura musical) é:

- **evitável**, quando a família deu, na amostra, questões diferentes em número suficiente para os seus lugares: a prova é a existência da questão, não uma estimativa;
- **comprovadamente inevitável**, quando a família deu menos questões do que os seus lugares e o universo dela está declarado (`PROVEN_UNIVERSES`) com a decisão que o fixa, e a amostra encontrou exatamente esse universo;
- **indeterminada**, quando faltam questões mas nada prova que não existam outras: não ter aparecido na amostra nunca basta para chamar de inevitável.

O teste falha com mais de 1% de evitável ou de indeterminada numa unidade. O 1% é referência técnica contra regressão do motor, não critério pedagógico validado, e nunca afrouxa uma regra mais rigorosa da ficha (`STRICTER`, por exemplo o "não repetir item idêntico na rodada" da T1, limite 0). Exceção (`ACCEPTED`) só entra com a decisão registrada e o motivo; hoje não há nenhuma (a exceção provisória da T3.3 N1, da Fase 11.1, saiu: a unidade fica abaixo de 1%). Aprovações da Fase 11.1 em [COMPARATIVO-FASE-11-1.md](auditorias/repetitividade/COMPARATIVO-FASE-11-1.md#32-aprovações-técnicas-revisão-do-pr-82-28122026).

As cotas das receitas não mudam (Frente C, [decisões pedagógicas](auditorias/repetitividade/DECISOES-PEDAGOGICAS.md)): dependem de aprovação à parte. Resultados: [Fase 11.1](auditorias/repetitividade/COMPARATIVO-FASE-11-1.md) e [Fase 11.2](auditorias/repetitividade/COMPARATIVO-FASE-11-2.md).

### Etapas abertas por ambiente

**Vocabulário (diretriz permanente).** São cinco coisas diferentes, e uma nunca implica a outra. A situação de cada etapa fica no [índice da trilha](trilha/README.md#situação-por-etapa).

| Termo | Quer dizer | Onde se registra |
|---|---|---|
| **Ambiente publicado** | existe um site no ar com a API e o banco dele | [publicar.md](publicar.md) |
| **Implementação** | a etapa está construída no código | `STAGES` e o `IMPLEMENTACAO.md` da etapa |
| **Aprovação documental** | o Guilherme aprovou a especificação, ou autorizou implementá-la | registro de decisões da etapa |
| **Validação pedagógica** | V1–V5 feitas com professores e alunos; nem teste automatizado nem aprovação documental a substituem | protocolo de validação da etapa |
| **Autorização para produção** | decisão expressa do Guilherme de abrir a etapa a alunos reais | `AUTHORIZED_STAGES` |

Não escrever "em produção", "ativa" ou "oficial" para dizer uma dessas cinco coisas: usar o termo da tabela. "Oficial" só vale para a versão vigente de um documento.

**Política por ambiente (decidida em 30/12/2026).**

| Ambiente | Publicado | `STAGE_AVAILABILITY` | Etapas abertas |
|---|---|---|---|
| Desenvolvimento | na máquina de quem desenvolve | `implemented` | todas as implementadas |
| Homologação | sim, `teste.clubedaharmonia.com.br` | `implemented` | todas as implementadas (hoje T1 a T12) |
| Produção | **ainda não** | `authorized` (o padrão) | **nenhuma**, até decisão expressa |

- **O código traz as etapas construídas** (`STAGES` em `packages/games/src/trail/stages.ts`).
- **A produção, quando existir, abrirá só as autorizadas pelo dono** (`AUTHORIZED_STAGES`, hoje vazia). Autorizar uma etapa é acrescentá-la a essa lista, num PR próprio.
- **Quem escolhe a política é a configuração da API,** nunca o cliente: `STAGE_AVAILABILITY` = `authorized` ou `implemented`.
- **Nenhuma etapa aberta é um estado válido:** o aluno começa na primeira parte aberta (`firstOpenPart`) ou em nenhuma. As telas dizem que as etapas ainda não abriram, a API recusa a rodada com 404 ou 409, e nada é gravado no progresso.
- **Os testes nunca dependem de `AUTHORIZED_STAGES`:** usam uma lista própria (`createTestApp`, `OPEN_STAGES`, `TRAIL_T1_T4`). `availability.e2e.test.ts` confere nenhuma etapa, algumas e todas.
- **Uma etapa não aberta é "em breve"** (`trailFor`), sem partes. Assim nada dela pode ser liberado, passado como tarefa, jogado ou entrar em relatório, sem exceção por etapa.
- **A API lê a trilha só pelo `StageCatalog`** (`apps/api/src/trail/stage-catalog.ts`); o ESLint barra o acesso direto ao catálogo de `@clube/games`.
- **O front mostra o que a API diz** (`GET /trail/availability`, `useOpenTrail`); `findSubstage` sem trilha serve só para o conteúdo (título, jogo, níveis).
- **Trava contra engano:** `implemented` só é aceito se todas as origens de `WEB_ORIGIN` forem de desenvolvimento (localhost) ou da homologação (`HOMOLOGATION_ORIGINS` em `apps/api/src/config/env.ts`). Caso contrário, a API não sobe e a versão que está no ar continua.
- **Mudança de política** (uma etapa deixa de estar aberta): nada é apagado.
  - Os erros dela ficam gravados, mas saem da Revisão e da contagem até ela abrir de novo.
  - Uma rodada dela começada antes não aceita mais respostas (409) e conta como abandonada.
  - Se o Desafio do dia estava numa parte dela, o desafio passa a vir de uma etapa aberta; as tentativas já feitas ficam.
  - Uma rodada interrompida dela não é oferecida para continuar (fica "encerrada").
- **Um fluxo só por etapa:** a etapa funciona igual em qualquer ambiente onde está aberta, sem modo paralelo.
- **Aberta na homologação não é validada nem autorizada para produção.**

### Rodada interrompida: continuar de onde parou (Fase 7.1)

- **O servidor é a fonte:** a rodada (`game_sessions`, com as perguntas gravadas) e cada resposta confirmada (`answers`) já ficam no banco; nada novo na estrutura. `GET /games/sessions/resumable?flow=…` acha a rodada aberta do fluxo (trilha, experimentação do professor, Treino livre da etapa ou de uma parte, Revisão, Desafio do dia) e `GET /games/sessions/{id}` devolve o estado: as mesmas perguntas, na mesma ordem, e as respostas com a correção.
- **Só continua o que ainda vale** (`RoundRecoveryService.goesOn`): a mais recente do fluxo, aberta há menos de 24 h (`withinResumeWindow`, a mesma regra para achar, mostrar e responder: depois disso, nem resposta nova a API aceita), da versão vigente (`CONTENT_VERSION`), com todas as perguntas em etapas abertas, da turma do login e, na trilha, no nível em que o aluno está; no Desafio, só no mesmo dia. O resto aparece como encerrada, sem apagar nada.
- **Reenvio sem duplicar:** a mesma resposta na mesma posição devolve a mesma correção e não grava de novo (nem contagem, nem Revisão, nem progresso); outra resposta numa posição já respondida é recusada (409). Vale para duplo clique, duas abas e confirmação perdida.
- **No aparelho, só a resposta enviada e ainda não confirmada** (`apps/web/src/hooks/pending-answers.ts`): a chave tem o endereço da API, o usuário e a rodada; expira em 24 h; o login e a saída apagam as dos outros usuários. Nada de gabarito, pergunta ou progresso no aparelho. A resposta ainda não enviada (montagem pela metade) não é guardada.
- **Na tela:** com respostas já dadas, o aluno escolhe "Continuar a rodada" ou "Começar outra" (no Desafio, continua direto: uma tentativa por dia). Sem conexão, a resposta não é dada como salva até o servidor confirmar; o app tenta de novo sozinho (e ao voltar a internet) e oferece "Tentar novamente". Pergunta de escuta pede para ouvir de novo ao continuar.
- **O que não traz:** o resultado da trilha (subiu de nível etc.) de uma rodada terminada só no reenvio; a tela mostra o resultado comum, e o progresso já foi gravado no primeiro envio.

### Resposta a caminho: envio, espera e confirmação (Fase 9.1)

Vale para toda rodada (trilha, tarefa, Treino livre da etapa ou da parte, Revisão, Desafio do dia, experimentação do professor, rodada retomada) e para toda mecânica, porque todas passam por `useRound` (`apps/web/src/hooks/useRound.ts`) e pelo `RoundTemplate`. Uma etapa nova não faz nada para ter isso.

- **No toque:** a resposta enviada fica marcada (o mesmo azul de "escolhida", `AnswerKey` `pending`; a montagem fica como estava, travada), as respostas ficam `aria-busy` e nada mais vai até a API responder. Nunca uma cor ou um sinal de certo ou errado antes da correção da API. Escolher antes do "Pronto" não é enviar: não trava nem mostra espera.
- **Demora:** a faixa do retorno (`SendStatus`, no lugar onde o retorno vai aparecer) diz "Conferindo sua resposta…" a partir de 0,8 s e "Ainda conferindo sua resposta…" a partir de 3 s (`CHECKING_AFTER_MS`, `STILL_CHECKING_AFTER_MS`). A faixa fica embaixo das respostas, sem animação nem som, numa região `aria-live` sempre montada (o leitor de tela anuncia). Abaixo de 0,8 s não aparece nada: a maioria das respostas chega antes, e uma mensagem que pisca só distrai.
- **Confirmação:** o retorno aparece assim que a API responde, sem espera artificial.
- **Sem resposta em 15 s** (`ANSWER_TIMEOUT_MS`): a requisição é cancelada (uma conexão de celular travada não termina sozinha), e a resposta segue o caminho de "não enviada" da seção anterior, com a mensagem própria "A conexão está lenta e a resposta ainda não foi confirmada.": fica no aparelho, vai de novo sozinha (2, 5 e 10 s, e ao voltar a internet) ou pelo "Tentar novamente". A API pode já ter gravado: o reenvio recebe a mesma correção, sem gravar de novo. O limite é bem maior que uma resposta lenta para quase nunca reenviar a última resposta da rodada, cujo reenvio não traz o resultado da trilha (seção anterior).
- **Resposta não confirmada fica travada:** sem conexão, com erro do servidor ou sem resposta no prazo, a resposta enviada continua marcada e as outras fechadas até a API confirmar. Ela não pode ser trocada por outra, porque a API pode já ter a primeira. A recusa da API (4xx que não é 408, 409 nem 429) abre as respostas de novo, com "Não deu para conferir. Tente de novo."; o 409 (outra aba) mantém tudo fechado até a rodada ser relida.
- **Falha técnica não é erro musical:** nada conta como erro até a API corrigir.

**Medições (26/12/2026).** Na API local, uma resposta intermediária leva 9–13 ms, com 5 idas ao banco em sequência (leitura da rodada, `BEGIN`, resposta, contagem, `COMMIT`, e mais uma ou três na Revisão quando erra). A última leva 17–20 ms, com 8 a 11 idas (progresso da trilha). Na homologação, de São Paulo, com a conexão já aberta: a rota que nem chega ao banco responde em 324 ms (mediana de 24) e o `/health`, com um `select 1`, em 338 ms; cada consulta custa ~12 ms. A rede até a API em São Francisco é quase todo o tempo. No navegador (CPU 6× mais lenta, como um celular barato), o clique leva 13–70 ms até a requisição sair, e o retorno aparece 17–300 ms depois que a resposta chega (40–110 ms na maior parte). Conclusão: nem a API nem o front são o gargalo. Fica em ~0,4 s numa boa conexão, e a demora percebida vem da rede do aparelho (celular, Wi-Fi da escola). Faltava avisar o aluno, e uma requisição travada esperava para sempre.

**Limitações:** a distância até a API (São Francisco) não muda no código. Uma região mais perto do Brasil é decisão de hospedagem. Cortar idas ao banco economizaria só ~12 ms cada, por isso ficou de fora. As conexões do banco fecham após 10 s paradas (padrão do `pg`), mas o `/health` da DigitalOcean, a cada 10 s, mantém uma aberta, e não se mediu custo nisso.

### Desafio do dia (Fase 7.1)

- **Igual para a turma o dia todo:** a primeira tentativa do dia fixa as perguntas (copiadas para as outras), mesmo que alguém avance na trilha depois. Duas primeiras tentativas ao mesmo tempo esperam uma pela outra (trava da turma e do dia no Postgres, `lockChallengeDay`): a segunda recebe as perguntas da primeira. Uma tentativa por aluno por dia, pelo fuso de São Paulo; a interrompida continua (seção anterior) e não é sorteada de novo.
- **Só o que todos já têm** (`planDailyChallenge`, em `packages/games/src/modes/daily-challenge.ts`): partes abertas a todos os alunos da turma (`openParts`, com as liberadas), fora a revisão da etapa, nos níveis que todos já passaram (os dois últimos; nível 1 enquanto alguém não passou nenhum). Nunca cobra o que não foi aberto.
- **Variedade:** os dias alternam entre a etapa mais recente da turma e as anteriores (retomar o que foi aprendido); dentro de cada grupo, sai a parte pedida há mais tempo na turma (pelo histórico dos desafios dos últimos 120 dias), e as nunca pedidas primeiro. Assim todas as partes saem antes de alguma repetir, uma parte recém-aberta entra logo, e a de ontem não repete. As perguntas são as receitas da 2.0 da parte e dos níveis (`plannedTrailRound` ou, com dois níveis, `drawMixedRound`), com evidência; não há gerador próprio.
- **Simulação de 90 dias** em `daily-challenge.test.ts` (`challenge-simulation.ts`): turmas em pontos diferentes da trilha, nunca além do que todos têm, nunca a parte de ontem, e limites de variedade.
- **Não conta para a trilha:** o Desafio grava respostas e evidência, mas não mexe no progresso.

### Parte concluída: encerrada na trilha, aberta para treino

- **Decisão (26/12/2026):** a parte concluída fica encerrada para a progressão (a API recusa rodada da trilha nela, 409) e continua aberta para a prática voluntária pelo **Treino livre**. Na tela da etapa, cada parte concluída com jogo pronto mostra o ✓ e o botão contornado **"Treinar"**, que abre direto a rodada; "Continuar" segue como a ação principal. No Treino livre, o filtro opcional **"Parte"** treina uma parte aberta, concluída ou não; sem ele, a etapa por jogo, como antes.
- **Um fluxo só:** `POST /practice/rounds` com `substage` no lugar de `game` (os dois juntos, ou nenhum: 400). Só parte aberta ao aluno (`openParts`, com as liberadas), da etapa pedida, pronta e de etapa aberta no ambiente; senão, 409. Grava `mode = free_practice`, com `stage` e `substage`.
- **Perguntas:** todos os níveis já alcançados na parte, todos na concluída (`partPracticeLevels`), cada nível com a mesma parte das 10 perguntas (quando 10 não divide, a pergunta a mais muda de nível a cada rodada), pelas receitas da 2.0 (`drawMixedRound`, sem gerador próprio). O último nível sozinho não serve: na maioria das partes, cada nível tem objetivo próprio (a T1.2 vai do grave e agudo à ordem de vários sons), e só as revisões de etapa misturam os anteriores. Os jogos são os da parte (não se escolhe jogo).
- **Não mexe na trilha:** progresso, nível, rodadas boas, conclusão e figurinha ficam como estavam (a figurinha, `stamp` no código, vem só de `stage_progress.completedAt`). Conta como qualquer Treino livre: dia da semana, erros na Revisão, evidência e relatório do professor ("Treino livre · T1.6").
- **Rodada interrompida:** acha-se pela parte (`flow=free_practice&substage=…`); a rodada da etapa por jogo nunca pega uma de parte, nem o contrário.
- **Treino livre da etapa por jogo, sem um jogo no nível alcançado (Fase 10, 27/12/2026):** a etapa por jogo sorteia cada parte só no nível alcançado (o da parte concluída é o último). Um jogo que nenhuma parte aberta tem nesse nível aparece como "ainda não aberto" (`levelHasGame`) e a rodada responde 409, nunca 500; o progresso de uma etapa fechada no ambiente é ignorado.
- **Melhoria futura aprovada, não implementada (27/12/2026):** a etapa por jogo deve passar a ser cumulativa, como o filtro "Parte" (`partPracticeLevels`): níveis ainda não alcançados indisponíveis; o nível atual e os anteriores disponíveis; parte concluída com todos os níveis; etapa fechada indisponível. Avançar na trilha não deve tirar a prática do que já foi aprendido (hoje quem está no nível 2 da T6.7 não treina o "Ouça" do nível 1 por esse caminho). Antes de implementar, avaliar a distribuição das 10 perguntas entre partes e níveis, a disponibilidade dos jogos, a variedade, o equilíbrio pedagógico, o reaproveitamento de `drawMixedRound`/`partPracticeLevels` e o efeito na T1 à T8. PR próprio.

## 5. Contratos, segurança e histórico

- A fonte dos tipos internos e públicos é `packages/games`. Usar união discriminada por tipo de questão, composição de partes comuns e listas de valores compartilhadas. Não reintroduzir DTO universal com campos opcionais de tipos incompatíveis.
- DTOs Swagger e esquemas de validação são representações verificadas do domínio, não fontes independentes. O cliente Orval é gerado; não editar manualmente nem criar conversões de retorno ao domínio.
- Validar dados externos e persistidos em tempo de execução. Não usar casts ou valores padrão para ocultar campos obrigatórios ausentes. Defaults legítimos do domínio devem ser explícitos e testados.
- Centralizar a projeção pública em `publicQuestion` e revisar `SECRET_FIELDS` para cada tipo novo. Omitir respostas e metadados que as revelem indevidamente, preservando estímulos necessários. A proteção não é uma garantia contra inferência a partir de estímulos legítimos; avaliar esse risco conforme a modalidade pedagógica.
- Corrigir respostas pela questão persistida, não por novo sorteio. Preservar histórico, evidências e progresso. Questões aposentadas não voltam à Revisão; registros inválidos são tratados explicitamente, sem correção por palpite nem exclusão automática.
- Rodada inválida retorna 409 sem gravação; itens inválidos de Revisão ficam no histórico e geram aviso; notas inválidas do relatório ficam fora da contagem. A política detalhada e as limitações estão no registro da Fase 6.2.
- Mudanças incompatíveis de contrato exigem plano de publicação coordenada de API e frontend, considerando clientes antigos em cache, verificação de saúde e reversão. Não presumir que merge equivale a implantação validada.

## 6. Interface, acessibilidade e áudio

- Respeitar o Atomic Design e a exceção de telas de jogos da seção 2. Extrair componentes e hooks coesos quando houver reutilização ou responsabilidade independente; não criar camadas artificiais.
- Usar os tokens e o manual de identidade visual; não inserir cores avulsas. Centralizar textos em i18n, código e identificadores em inglês. Preservar a regra de tipografia do aluno (mínimo 16px) e do painel do professor (14px permitido).
- Feedback não depende apenas de cor; manter símbolos, contraste, foco, navegação e responsividade. Verificar celular de 360 e 390 px e desktop, sem cortes ou rolagem indevida.
- **Celular deitado:** o `md:` do Tailwind vale só com largura ≥ 768 px **e** altura > 480 px (`apps/web/src/styles.css`), então um celular deitado (844×390) fica com o layout de celular, nunca com o de computador. O variante `deitado:` (paisagem com até 480 px de altura) tira o que pode esperar (etiqueta da etapa, aviso do modo professor), baixa o teclado para 128 px e põe o retorno numa linha só. Teclado que não cabe em pé (as 15 teclas da T2.6) diz "Vire o celular ou arraste o teclado" e mostra uma seta em cada ponta com teclas escondidas (`PianoKeyboard`); deitado, as 15 teclas cabem sem arrastar. A orientação não é travada: o Safari do iPhone não permite.
- **Sinais inteiros na pauta:** a altura vista da pauta conta a nota **e o sinal** dela (`staffView` e `withSigns`, em `staff-drawing.ts`; `meterView`, na pauta com compasso). Ela cresce só quando um sinal não cabe, sem mudar o tamanho das notas. Onde o aluno escreve sinais, `signsBetween` guarda o espaço desde o começo, para a pauta não pular. `e2e/staff-drawing.spec.ts` confere ♯, ♭ e ♮ em cada lugar fora da pauta, nas duas claves.
- Separar representação musical, apresentação visual e reprodução. Grafia e altura sonora não são equivalentes em toda tarefa: avaliar conforme o objetivo pedagógico e testar regras musicais em `packages/theory`.
- Evidência auditiva exige reprodução efetiva do estímulo e condições de resposta previstas na ficha. Falha de áudio ou som desligado não deve ser tratado como evidência auditiva válida. Aceleração do relógio exclusivamente em builds de teste; manter cenários reais de escuta.
- Novas representações rítmicas, armaduras e respostas construtivas devem ser desenvolvidas quando a etapa exigir, reutilizando componentes e contratos sem antecipar funcionalidades especulativas.

### "Pronto" sempre inteiro na tela

O botão que envia a resposta cabe inteiro, sem rolar, em 360×800, 390×844, 844×390 (deitado) e 1280×800. Quem garante é o `RoundTemplate`: com `wideAnswers` (teclado na largura toda) o respiro no computador é menor, e com `beside` a pergunta fica ao lado das respostas no celular deitado. `apps/web/e2e/t12.spec.ts` confere o botão nos quatro tamanhos e, na T11.7 N1, no computador. Tela nova com "Pronto" usa essas opções, nunca espaçamento próprio.

## 7. Segurança, dados e operação

- Autorizar operações na API, incluindo acesso de professores às turmas e aos alunos. Testar regras de acesso; não confiar em controles visuais como proteção.
- Não versionar credenciais, dados pessoais, livros protegidos ou entrevistas privadas. Não expor dados sensíveis em logs. Respeitar exclusão de dados pessoais e as regras de retenção aplicáveis.
- Preservar atomicidade e concorrência conforme seção 1. Mudanças de esquema exigem migração testada, avaliação de compatibilidade, plano de backup e reversão; operações reais de migração de progresso dependem de autorização expressa.
- Avaliar alertas de dependências por versão, caminho, exposição e correção disponível. Overrides devem ter escopo mínimo, testes e condição de retirada. O override de `effect` e os avisos remanescentes estão registrados na Fase 6.2.
- Não confundir testes em banco descartável com validação de dados reais. Antes da publicação dos contratos da Fase 6.2, permanece recomendada a conferência somente leitura dos registros históricos em homologação.

## 8. Qualidade, testes e integração

- Toda regra musical nova tem teste; cada família pedagógica implementada deve ser rastreável à ficha e configuração oficiais. Manter testes de variedade, estímulos, correção, evidências, progressão e revisão pertinentes.
- Testar serviços isoladamente quando útil, repositórios e rotas com banco de teste, transações e concorrência, contratos e telas nos três tamanhos. Preservar testes de áudio em tempo real. Todo som tem teste das alturas enviadas ao player (seção 3, "Som conferido contra a música").
- Executar lint, formatação, tipos, build e testes aplicáveis. Manter OpenAPI atualizado e verificações de equivalência entre domínio, DTOs, esquemas persistidos e cliente gerado.
- Respeitar a seleção de CI descrita em [ci.md](ci.md). O check agregado deve passar; não afrouxar cobertura, aumentar timeouts sem diagnóstico ou desativar verificações para obter aprovação. Documentar pulos justificados.
- Desenvolver em branch específica, commits coesos e PR revisável. Não alterar diretamente a main, integrar sem aprovação ou executar migrações reais sem autorização. Registrar riscos e pendências; aprovação técnica não substitui validação pedagógica.

## 9. Governança e decisões

Este documento concentra as regras permanentes; o CLAUDE.md é o resumo operacional. Os registros de fase preservam contexto, evidências e alternativas. Não duplicar especificações pedagógicas, instruções de implantação ou detalhes do CI.

| Decisão | Situação | Registro |
|---|---|---|
| Controller → Service → Repository obrigatório | Consolidada | Fase 6.1, seção 1 deste documento |
| TransactionHost e atomicidade da resposta | Consolidada | Fase 6.1 |
| Telas de questões em games/ e registro exaustivo | Consolidada | Fase 6.1 |
| Relógio acelerado somente em testes | Consolidada | Fase 6.1 |
| Contrato discriminado e projeção pública única | Consolidada | Fase 6.2 |
| Validação de registros históricos sem alteração na leitura | Consolidada | Fase 6.2 |
| Override temporário de effect | Consolidada, com condição de retirada | Fase 6.2 |
| Resposta a caminho: espera dita na faixa do retorno, limite de 15 s, resposta não confirmada travada | Em revisão | Fase 9.1, seção 4 deste documento |
| Som conferido contra a música: teste das alturas enviadas ao player em toda atividade com som | Consolidada (28/12/2026) | Seção 3 deste documento; origem nos defeitos da EM25 e da T9 ([T9](trilha/T9-armaduras-de-clave/IMPLEMENTACAO.md#revisão-de-28122026-o-som)) |
| Diversidade das questões: receita nova avaliada quanto à diversidade antes da aprovação; assinatura, resposta por valor, posição sem reposição, candidatas por lugar e rodada inteira no motor; guarda permanente em todo nível e variante | Consolidada (Fase 11.1, PR #82; rodada inteira e guarda permanente, PR #86) | Seção 4 deste documento; [auditoria de repetitividade](auditorias/repetitividade/README.md) |
| Etapas plug and play: configuração antes de código, `CONFIGURACAO.yaml` como fonte única com TypeScript gerado, comportamento pelas características da pergunta | Em revisão (29/12/2026) | Seção 4 deste documento |
| Laboratório musical: cálculo no navegador, com as regras em `packages/theory` | Aprovada (01/01/2027) | Seção 2 deste documento; [especificação](laboratorio/ESPECIFICACAO.md) |
| Memória das 3 últimas rodadas do nível na Trilha: preferência, não proibição; a rodada depende do histórico, a correção da cópia gravada | Consolidada (Fase 11.2, PR #83; ressalvas no comparativo, seção 6) | Seção 4 deste documento; [comparativo](auditorias/repetitividade/COMPARATIVO-FASE-11-2.md) |

Pendências não são autorizações de implementação: observabilidade dos registros inválidos, formato histórico de answers.question, avisos de dependências de desenvolvimento e conferência de homologação permanecem no registro da Fase 6.2. As necessidades específicas da T5 à T12 devem ser confirmadas nas fichas vigentes, não inferidas exclusivamente da auditoria histórica.

Para mudanças arquiteturais futuras, registrar contexto, decisão, alternativas, consequências, testes, responsável pela aprovação e estado (proposta, aprovada ou substituída). Usar os registros existentes enquanto suficientes; criar registro separado apenas quando houver decisão material que o justifique.
