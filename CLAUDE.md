# Clube da Harmonia

App de jogos para estudar teoria musical e harmonia no celular, **vendido para escolas de música e professores**. O aluno joga e segue uma trilha entre uma aula e outra; o professor cria a turma, passa desafios e acompanha quem estudou. O cliente é a escola ou o professor (o professor particular é uma escola de um professor só); a escola pode repassar o custo ao aluno. Aluno sem escola fica para a versão 2.

**Público:** alunos de 8 a 15 anos, a maioria de 8 a 11. Nenhum texto que o aluno vê fica abaixo de 16px (14px só no painel do professor).

Dono do projeto: Guilherme (desenvolvedor, estuda violão e harmonia). Converse em **português do Brasil**. Ele prefere sinceridade a elogio: aponte riscos e diga quando algo é exagero de escopo.

Documentos de referência:
- **Clube da Harmonia: documento completo** (principal: público, trilha, jogos, painel, preço, conversas com professores; aba "Fase 1: teoria elementar"): https://claude.ai/artifact/SdSL1rwPnGQ7MCEsGFBKKn
- Versão 2 (ideias para depois: gamificação, aluno avulso, materiais): https://claude.ai/artifact/CkWbiAqMR7dxP13YuqT6oB
- **Gamificação:** a **v1** ([docs/metodologia/gamificacao/V1.md](docs/metodologia/gamificacao/V1.md): dias da semana, trilha como ação principal do Início, figurinha por parte concluída) está autorizada para implementação desde 23/12/2026. Todo o resto do estudo em [docs/metodologia/gamificacao/](docs/metodologia/gamificacao/README.md) é pesquisa e continua exigindo autorização específica.
- Substituídos pelo documento completo: Projeto para escolas (https://claude.ai/artifact/KXJYUjDhMCefotWuLhsk94), Tecnologias do app (https://claude.ai/artifact/NeWnTP3Qt2vsMv9TC3ZmbL) e Ideias originais (https://claude.ai/artifact/3Vf5SpsA47SXaudVE3ipYB).

Livros de referência ficam em `referencias-trilhas/` e conversas com professores em `audios-professores/`; os dois **nunca vão para o git** (direitos autorais e dados de terceiros).

## Regras de harmonia (não negociáveis)

Um erro de harmonia derruba a credibilidade do app com professores. Toda regra nova vira teste em `packages/theory`.

- **Notas valem pelo nome, não pelo som.** A♯ e B♭ são notas diferentes. Compare sempre a grafia (`sameNote`), nunca a altura (`pitchClassOf` é só para som).
- **Grafia vem do intervalo:** um intervalo tem passos (letras) e semitons. De C, terça menor é E♭, nunca D♯.
- **Graus na notação brasileira:** `1 3 5 7`, `b3`, `b5`, `#5`, `b7`, `bb7`, `6`. Exibição com ♭ ♯ 𝄫 via `formatDegree`.
- **Cifra sempre em letras** (Cm7, F♯7M), mesmo com o usuário vendo as notas em Dó-Ré-Mi. Estilo configurável (`ChordStyle`): `brazilian` (`7M`, `m7(b5)`, `°7`, `7(4)`) ou `american` (`maj7`, `m7b5`, `dim7`).
- **Grafia usual** (`hasUsualSpelling`) para acordes sorteados: sem dobrados, exceto o 𝄫7 do °7; F♭/C♭ só como ♭5 ou ♭7; E♯/B♯ só como 7ª maior. Por isso aparece C♯m e não D♭m, G♯m e não A♭m.
- **Jogo "Acordei"** (adivinhe o acorde): verde = mesma nota **e exatamente** o mesmo grau (5 ≠ #5); listrado = mesma nota, outro grau; cinza = nota fora do acorde. Tônica escolhida por letra + acidente. Botão Dica mostra quantos acordes ainda batem com as pistas; aviso quando o chute contradiz uma pista. O pool de acordes sorteados é testado contra o do protótipo. Protótipo antigo (HTML único): https://claude.ai/artifact/6Jh1uDnkssYj9imsWYQmi5

## Produto

- Do início saem 4 caminhos do aluno, todos levando à mesma rodada de jogo e ao mesmo resultado: **Trilha**, **Treino livre** (assunto + tipo de jogo), **Desafio do dia** (igual para a turma, só com o que todos já têm; resultado para colar no WhatsApp) e **Revisão dos erros**. Rodada interrompida continua de onde parou. O professor vai para o **Painel do professor** (turmas, desafios, relatórios).
- **Trilha em 4 fases:** 1. teoria elementar; 2. vocabulário harmônico; 3. harmonia funcional e progressão; 4. modalismo (depois). A espinha das fases 2 a 4 é *Harmonia: método prático*, de Ian Guest (etapas 5 a 29); a fase 1 mistura Osvaldo Lacerda, Marisa Ramires e Ian Guest. Usar só a sequência de assuntos; **nunca copiar textos ou exercícios dos livros**. O conteúdo da fase 1 está definido em **12 etapas (T1 a T12)**, ainda a validar com o César e o Renan.
- **Fichas das etapas em `docs/trilha/`** (uma pasta por etapa: `T1-o-som/`, `T2-notas-no-teclado/`...), cada uma com `FICHA.md` (regras pedagógicas e perguntas) e `CONFIGURACAO.yaml` (partes, jogos e níveis). O YAML é a **fonte única** de partes, níveis, jogos, famílias, objetivos, receitas e origens das revisões (T1 à T12): `pnpm sheets` gera `packages/games/src/trail/generated/tN.ts`, que nunca se edita à mão, e um teste (`generated.test.ts`) falha se estiver desatualizado. Mudou a configuração, muda a ficha e roda `pnpm sheets`. Da T1 à T4, a **v2.0 é a única versão** desde a fase 6 (`docs/implementacao-v2/fase-6-ativacao.md`); a 1.0 fica só no Git (tag `v1.0-final`) e nos dados já gravados (`content_version`).
- **Etapa e parte:** cada etapa (T1, T2...) se divide em **partes** (T2.3). Na tela do aluno, a palavra é sempre "parte" ("parte 3 de 8"), nunca "subetapa". No código e no banco, `substage`.
- **Regra de passagem:** rodada de 10 perguntas; **8 ou mais** passa para o nível seguinte da parte. No último nível, são **2 rodadas boas** (não precisam ser seguidas), ou o `finalRoundsToPass` da ficha (3 na revisão da etapa). Abaixo de 8, fica no mesmo nível e não perde nada; rodada abandonada não conta. A parte concluída abre a seguinte e fica encerrada para a progressão, mas aberta para treino pelo Treino livre (botão "Treinar"; `docs/arquitetura.md`); a etapa termina quando todas as partes prontas (`assetsReady`) terminam, e aí abre a primeira parte da etapa seguinte. Quem decide o nível e a passagem é a API (`applyRound`); o professor pode liberar partes para a turma toda (fica guardado na turma, vale para quem entrar depois, e fechar não apaga nada) ou abrir uma parte só para um aluno. O que está aberto para um aluno se lê sempre por `openParts` (`apps/api/src/common/open-parts.ts`), nunca só da tabela `stage_progress`.
- **Variedade na rodada:** cada rodada mistura os tipos de pergunta do nível (tabela "Tipos de pergunta" de cada ficha; no código, `T1…T3_TYPES`/`LISTEN_TYPES` em `packages/games`). Mesmo tipo no máximo 3 vezes seguidas, Sim/Não no máximo 2 por rodada, e o teclado nunca corta um grupo de pretas. `variety.test.ts` confere 1.000 rodadas de cada nível. **Diversidade das questões:** toda nova receita deve ser avaliada quanto à diversidade efetiva das questões, à capacidade dos geradores e à repetição dentro e entre rodadas antes de sua aprovação; dentro da rodada, o motor evita a mesma questão (mesmo rearrumada) quando a família tem outra, e na Trilha evita as questões das 3 últimas rodadas do aluno no nível (preferência, nunca proibição; a rodada depende do histórico, a correção usa a cópia gravada) (`docs/arquitetura.md`, seção 4, "Diversidade das questões"; auditoria em `docs/auditorias/repetitividade/`).
- **As perguntas ficam gravadas com a rodada** (`game_sessions`): a correção usa a cópia gravada, não o sorteio, então mudar o sorteio não estraga rodada aberta. Tudo o que vem gravado é lido validado (`@clube/games/stored`, zod): registro que não cabe nunca é corrigido nem mostrado por palpite, e nunca é alterado ao ler.
- **Contrato das perguntas num lugar só** (`packages/games/src/contracts/`): o aparelho recebe `PublicQuestion` (o interno sem os campos de `SECRET_FIELDS`, por `publicQuestion`), com os nomes do domínio; os DTOs do Swagger são conferidos contra ele na compilação e o cliente gerado também. Sem conversão campo a campo nem padrão escondido. Veja `docs/implementacao-v2/fase-6-2-contratos.md`.
- **Teoria, não violão:** referências e jogos servem a qualquer instrumento. Teclado é o padrão; violão é opção. Cada assunto pode aparecer em três formas: no instrumento, na pauta e de ouvido.
- **Jogos planejados:** Relâmpago, Monte a sequência, Acordei (protótipo antigo), Dominó de cadências, Qual é o tom?, O intruso, Transponha, Ache no instrumento, Ouça e responda, Cruzadinha, Labirinto de modulação, Condução de vozes.
- **Primeira versão:** fase 1 (teoria elementar) com **4 jogos**: Relâmpago, Monte a sequência (com a variação Monte o compasso), Ache no instrumento e Ouça e responda. Pilotos com as etapas **T1 a T8**. Também: Desafio do dia, login (professor por e-mail; aluno por código da turma + apelido + PIN) e painel do professor (turma e relatório). Ligas, medalhas e loja ficam para depois.
- **Concorrente a ter em mente:** Musicca (grátis, com turma e painel de professor, sem cifra nem harmonia popular).
- **Configurações da 1ª versão:** tons liberados (até N acidentes, `keysUpTo`), modo daltônico (símbolo além da cor) e estilo da cifra. Nome das notas: **Dó-Ré-Mi da T1 até a T11**; letras só na T12, junto com acordes e cifra, e "Dó (C)" (`formatNoteDual`) só nessa passagem.
- **Uma ordem só por tela:** título, explicação e botões citam as coisas na mesma ordem (grave e depois agudo; altura, duração, força, instrumento).
- **Sem anúncios** (app usado em escolas, por crianças).

## Identidade visual

Tudo em `identidade-visual/` (veja `identidade-visual/MANUAL.md`). Logos em SVG e PNG, fonte Manrope, animação do símbolo.
- **Cores no código:** importe `identidade-visual/tokens/cores.css` e use só os nomes por função (`--cor-texto`, `--cor-destaque`, `--cor-acerto`, `--cor-parcial`, `--cor-fora`...), nunca códigos de cor soltos. O tema escuro vem pronto.
- Laranja `#E07A1F` nunca em texto pequeno sobre branco (contraste 3:1); em botão laranja, o texto é azul.
- Cores do jogo: acerto = verde, parcial = âmbar, erro = vermelho (desde 23/12/2026; metodologia §7), fora = cinza (só no Acordei). O laranja da marca não é cor de resposta.
- `cores.css` e `cores.json` são gerados por `identidade-visual/fonte/paleta.py` (`python fonte/paleta.py .` dentro de `identidade-visual`): mude o script, nunca o CSS à mão. Tamanhos das peças em `tokens/tamanhos.css`.
- ✓ e ✗ aparecem sempre junto da cor de resposta, não só no modo daltônico. Ícones de traço em SVG com `currentColor`, nunca emoji.
- **Layout do professor** (`TeacherTemplate`): fluido, alinhado à esquerda, sem largura máxima nem centralização. Só parágrafos e formulários têm limite, em caracteres (`max-w-prose`). Cartões lado a lado em grid com `minmax`, para a quantidade de colunas mudar sozinha.
- Design System (peças dos jogos e regras): https://claude.ai/artifact/7dm2zofWjUupYL7dwNquur · telas no canvas: https://claude.ai/artifact/2azoZbi5TDKkwmu58ecRRa (mockups: referência visual, não código).

## Padrões de arquitetura (decididos pelo Guilherme)

A referência normativa é [docs/arquitetura.md](docs/arquitetura.md). Aplicar SOLID, DRY, KISS, YAGNI, coesão e responsabilidade única; não criar abstrações apenas para reduzir linhas. Mudanças arquiteturais materiais exigem justificativa, testes e revisão. Preservar contratos discriminados, validação de dados persistidos e projeção pública centralizada; não reintroduzir conversões ou defaults silenciosos.

- **Etapas plug and play (diretriz permanente, todas as etapas):** etapa nova entra primeiro por configuração, parâmetros e conteúdo pedagógico; mecânicas, componentes, responsividade, áudio, correção, progressão, persistência e geração de rodadas são compartilhados. O que pode servir a outra etapa entra como extensão da arquitetura compartilhada, com nome do que faz. Decidir pelas características da pergunta (tipo, `ask`, `prompt`), nunca só pelo identificador da etapa. Mecânica nova só quando as existentes não atendem; sem duplicar código, configuração ou regra; sem abstração especulativa nem algoritmo musical virando configuração. Arquivo de etapa não importa o de outra. Caminho e exemplo em `docs/arquitetura.md`, seção 4.
- **Backend e frontend separados.** O backend é uma API; o frontend só consome a API.
- **O backend faz os cálculos e o processamento:** sorteio das rodadas, correção, pontuação, progresso e relatórios. O front exibe e envia; nenhuma regra de negócio vive só no front.
- **Swagger com todas as rotas**, atualizado a cada rota nova.
- **DTO de entrada e de saída em toda rota**, com validação, e organização em módulos.
- **Camadas obrigatórias na API: Controller → Service → Repository** (`docs/arquitetura.md`). Controller: HTTP, DTO, validação, Swagger; nunca acessa repositório nem Prisma. Service: regras de negócio e pedagógicas, orquestração, transações; nunca importa o cliente do Prisma (só `import type` dos modelos). Repository (`apps/api/src/repositories/`, um por tipo de dado, métodos nomeados pelo que fazem): só consultas e gravações, sem regra de negócio nem exceção HTTP. O ESLint barra as violações.
- **Transações pelo `TransactionHost`** (`apps/api/src/prisma/transaction-host.ts`): o serviço chama `transaction.run(async () => ...)` e todo repositório dentro usa a mesma transação; `run` dentro de `run` entra na aberta. O que precisa ser gravado junto vai num `run` (a resposta inteira de uma rodada: resposta, contagem, Revisão e progresso). Concorrência por trava otimista no repositório (`StageProgressRepository.advance`) e `skipDuplicates`, não por ler-e-depois-gravar.
- **Frontend em Atomic Design** (átomos, moléculas, organismos, templates, páginas): componentes reutilizáveis e interface responsiva (celular primeiro). As telas de pergunta ficam em `apps/web/src/games/` (preenchem o `RoundTemplate`); cada tipo de pergunta tem sua tela em `question-views.tsx`, e o TypeScript aponta o tipo sem tela. Caminho de uma mecânica nova: `docs/arquitetura.md`, seção 4.
- **Relógio do som:** esperas do som só por `soundMs` (`apps/web/src/audio/sound-clock.ts`). O atalho dos testes (`__clubeSoundTime`) vale só no build do Playwright (`VITE_TEST_SOUND_CLOCK`); o CI confere que o app publicado não o contém.
- **Som conferido contra a música:** toda atividade que toca som tem teste que compara as alturas enviadas ao player (registro, alteração, tempo, duração, pausas, ligaduras, quantidade de ataques) com o resultado musical esperado; nomes, símbolos, correção ou "o player foi chamado" não bastam. Regra em `docs/arquitetura.md` (seção 3).
- **Tudo em inglês:** código, rotas, DTOs, banco e nomes de arquivos. Só os textos de interface ficam em pt-BR, no `packages/i18n`.
- **Testes em dois níveis:** unitários (funções e classes isoladas, `*.spec.ts` / `*.test.ts`; serviços com repositórios falsos, sem banco) e de ponta a ponta (rotas da API com Supertest no banco `clube_test`; telas do front com Playwright, em celular e computador). Toda regra de acesso tem teste de ponta a ponta; toda gravação em várias tabelas tem teste de integridade em `apps/api/test/transactions.e2e.test.ts`.
- **Lint e formatação:** ESLint + Prettier na raiz (`eslint.config.ts`, `.prettierrc.json`). Código novo passa em `pnpm lint` e `pnpm format:check`.
- **CI no GitHub Actions** (`.github/workflows/ci.yml`): uma execução por atualização de Pull Request, a cada push na `main`, toda noite às 3h (se a `main` mudou) e à mão. Escolhe as verificações pelos arquivos mudados (só docs, YAML pedagógico, uma etapa ou tudo; na dúvida, tudo); o navegador roda em 3 partes ao mesmo tempo. O check obrigatório é o `check`. Veja `docs/ci.md`.
- **Documentação do código** com TSDoc (comentários `/** */` nas funções e classes públicas), gerada pelo TypeDoc (`pnpm docs`). Rotas documentadas no Swagger.

## Tecnologia

Decidido em 2026-12-11: **API em NestJS + Prisma + Postgres, login próprio (JWT)**; **front em React + Vite + Tailwind + TanStack Query + React Router**, com tipos gerados do Swagger (orval). Monorepo pnpm. Os itens abaixo que conflitarem com isso estão superados.

- TypeScript em tudo; React + Vite; Tailwind CSS; app web instalável (PWA) primeiro, lojas depois com Capacitor.
- Som: Web Audio/Tone.js (piano e violão).
- Traduções: i18next. **Nenhum texto de interface escrito direto no código**; tudo em arquivos de tradução, começando por pt-BR. Nomes de notas e estilo de cifra ficam no `packages/theory` (`formatNote`, `formatChordSymbol`).
- Testes: Vitest (regras) e Playwright (ponta a ponta). Métricas: PostHog; erros: Sentry.
- Ambientes: desenvolvimento (Postgres no Docker), homologação (DigitalOcean App Platform + Supabase, publicada a cada merge na `main`; passo a passo em `docs/publicar.md`) e produção. Dados reais de alunos, muitos menores de idade, só em produção (LGPD).

## Banco de dados

Um banco só (monolito), Postgres. Modelo em `apps/api/prisma/schema.prisma`, migrações pelo Prisma. Supabase serve só como hospedagem do Postgres (projeto `kytuojtcrcweanruehma`, homologação).
- **Nomes do banco em inglês**, como todo o código. Tabelas no plural (`@@map`), colunas em snake_case (`@map`); chave estrangeira `<tabela>_id` (`schools_id`), ou pelo papel (`teacher_id`, `student_id`); ligação `x_has_y`.
- **Toda tabela** tem `created_at`, `updated_at` e `deleted_at`. Dados de aluno (menores, LGPD) se apagam de verdade quando pedido.
- **Acesso decidido pela API** (o professor só vê alunos das turmas dele), com teste para cada regra.
- **Conteúdo da trilha fica no código**, não no banco: o banco guarda só chaves de texto (`stage = 'T4'`, `game = 'relampago'`). O Desafio do dia usa a data como semente.
- Senhas e chaves nunca no código, no git ou no chat.

## Estrutura

```
apps/api/            backend NestJS: controllers, services, repositories (Prisma), Swagger em /docs (veja docs/arquitetura.md)
apps/web/            frontend React: app do aluno e painel do professor (Atomic Design; veja apps/web/README.md)
packages/theory/     regras de música: notas, graus, acordes, cifra, escalas, campo harmônico, ciclo
packages/games/      regras de cada jogo, separadas das telas: sortear (com semente), conferir, explicar, contar acertos
packages/i18n/       textos de interface (pt-BR)
docker-compose.yml   Postgres de desenvolvimento (porta 5433)
```

Pacotes compartilhados expõem o código-fonte pela condição `source` (front e tipos) e o build em `dist` (API no Node); rode `pnpm build` antes de subir a API.

Código novo em inglês (veja Padrões de arquitetura).

## Comandos

```bash
pnpm install
pnpm db:up              # Postgres de desenvolvimento no Docker
pnpm build              # pacotes compartilhados, API e front
pnpm test               # testes unitários e da API (a API precisa do banco no ar)
pnpm test:e2e           # ponta a ponta: rotas da API e telas do front (Playwright)
pnpm sheets             # gera os dados das etapas a partir dos CONFIGURACAO.yaml (rode ao mudar um YAML)
pnpm docs               # documentação do código em docs/code (abra docs/code/index.html)
pnpm typecheck          # checagem de tipos
pnpm lint               # ESLint (regras de código, acessibilidade, hooks do React)
pnpm format             # Prettier formata tudo (pnpm format:check só confere)
pnpm dev:api            # API em http://localhost:3000 (Swagger em /docs)
pnpm dev:web            # front em http://localhost:5173
```

Node 24 (`.node-version`, via `fnm`). Se `pnpm` não estiver no PATH, use `npx -y pnpm@10.28.0 <comando>`. TypeScript fica na 5.9 (o Nest CLI ainda não funciona com o 7).

## Próximos passos

1. ~~Login na API~~ (feito: professor por e-mail; aluno por código da turma + apelido + PIN; escolas e turmas).
2. ~~Front: base em Atomic Design e telas de login~~ (feito; veja `apps/web/README.md`).
3. ~~Painel do professor: criar escola e turma, ver alunos, gerar novo PIN~~ (feito). Relatórios de estudo vêm com os jogos.
4. ~~Tela de rodada e o Relâmpago T3 (ler a nota na clave de sol)~~ (feito em 13/12/2026: `RoundTemplate`, VexFlow, piano Salamander; a rota própria saiu, hoje é uma parte da trilha).
5. ~~Gravar as partidas e o relatório do professor~~ (feito em 13/12/2026: a API corrige cada resposta pela semente; `GET /classrooms/{id}/weekly-report`).
6. Trilha (`docs/prompt_claude_code_trilha.md`, em 5 partes): **A** motor da trilha e telas do aluno (feito); **B** Ache no instrumento e Relâmpago sem pauta (feito); **C** Ouça e responda e sons (feito; voz da T1.6 aprovada); **D** Treino livre, Desafio do dia e Revisão (feito e revisado; antes da E, teste no celular com o César e o Renan, veja o README); **E** telas do professor: tarefa, trilha da turma, relatório do aluno (feito e revisado). **T3 completa** (`docs/trilha/T3-pauta-e-clave-de-sol/FICHA.md`, 8 partes): feita em 14/12/2026 e revisada.
7. ~~Configurações: tema e som~~ (feito em 14/12/2026, em revisão). ~~Experimentar qualquer parte da trilha como professor~~ (feito em 14/12/2026, em revisão: `POST /classrooms/{id}/trail/trial-rounds`, a partir da Trilha da turma; nunca conta para a turma).
   ~~Variedade nas rodadas da T1 à T3~~ (feito em 14/12/2026, em revisão). ~~Celular deitado~~ (feito em 26/12/2026, em revisão: teclado que não cabe em pé pede para virar o celular; deitado, layout de celular compacto; `docs/arquitetura.md`, seção 4).
   **Menu do professor** (`docs/prompt_claude_code_menu_professor.md`): **Parte 1** feita em 14/12/2026 (`TeacherTemplate`); a Parte 2 foi trocada pela **Trilha da turma em tabela** (`docs/prompt_claude_code_trilha_tabela.md`), feita em 15/12/2026, em revisão: a caixinha libera ou fecha para a turma toda (`PUT /classrooms/{id}/trail/released`, tabela `trail_releases`). A Trilha da turma se abre dentro da turma; "Trilhas", no menu, é para consultar e experimentar, mesmo sem turma (`POST /trail/trial-rounds`); criar trilhas fica para o futuro.
   **Tabela, busca e botão de criar** (`docs/prompt_claude_code_tabela_busca.md`): partes 1 a 4 (`DataTable`, `SearchField`, `CreateButton`, tela Turmas) feitas e aprovadas em 14/12/2026; parte 5 (alunos, tela Tarefas e rodadas do aluno, com `SearchableTable`) feita em 14/12/2026 e aprovada.
8. Monte a sequência na mesma casca.
9. **T4 em 4 partes** (branch `t4`): parte A (clave de fá, linhas suplementares, Relâmpago da T4.1 à T4.4) feita em 15/12/2026 e aprovada; parte B (Ache o erro na T4.2, T4.3 e T4.4) feita em 15/12/2026 e aprovada; parte C (Ponha na pauta, T4.6, e Pares nível 1, T4.5) feita em 15/12/2026 e aprovada; **T4.5 nível 2 e T4.8 (hastes)**, liberadas sem esperar os professores, feitas em 15/12/2026 e aprovadas; parte D (Monte a sequência, T4.7, T4.9, Treino livre e Trilha da turma preparada) feita em 15/12/2026 e aprovada. **T4 aberta** em 15/12/2026. **Etapas por ambiente** (`docs/arquitetura.md`): o código traz as etapas construídas (`STAGES`); a produção abre só as de `AUTHORIZED_STAGES` (T1–T4); a homologação e o desenvolvimento (`STAGE_AVAILABILITY=implemented` na API) abrem todas as construídas, em todos os fluxos. A API lê a trilha só pelo `StageCatalog`; o front pergunta a ela (`GET /trail/availability`). Aberta na homologação não é aprovada.
   **Fase 6 (v2.0 oficial da T1 à T4, 1.0 removida):** integrada (PR #47). A migração dos dados (`pnpm migration:v2`, simulação por padrão; `--apply` e `--revert` só com autorização) não roda sozinha.
   **Fase 6.1 (qualidade e arquitetura):** integrada (PR #51). Camada Repository, `TransactionHost`, resposta da rodada numa transação, telas por tipo de pergunta, relógio do som protegido. Auditoria, dívidas e preparação da T5–T12 em `docs/auditoria-fase-6-1.md`.
   **Fase 6.2 (contratos de questões):** integrada (PR #52). Contrato único das perguntas, leitura validada do que está gravado, override do `effect` (alerta do Prisma; tirar quando o Prisma depender de `effect` ≥ 3.22.1). Veja `docs/implementacao-v2/fase-6-2-contratos.md`.
10. **Fase 7 (T5 Figuras e pausas):** feita em 21/12/2026, em revisão (branch `feat/t5-figuras-e-pausas`). 8 partes, 19 níveis, 34 famílias, a mecânica nova Complete os tempos (`fill`) e Monte a sequência de ouvido (`rhythmSequence`); integrada; aberta na homologação como as demais etapas e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V2. Registro, decisões, migração (`constructive`) e reversão em `docs/trilha/T5-figuras-e-pausas/IMPLEMENTACAO.md`. Depois: T6 a T12 conforme as fichas e configurações oficiais vigentes, sem ativar conteúdo experimental sem autorização. A arquitetura de referência está em `docs/arquitetura.md`.
11. **Fase 7.1 (continuar a rodada interrompida e Desafio do dia revisto):** feita em 22/12/2026, em revisão (branch `feat/fase-7-1-round-recovery-daily-challenge`). Rodada interrompida continua de onde parou em todos os fluxos, sem duplicar resposta; Desafio do dia só com o que toda a turma já tem, alternando etapa atual e anteriores. Regras em `docs/arquitetura.md` (seções "Rodada interrompida" e "Desafio do dia").
12. **Gamificação v1** ([docs/metodologia/gamificacao/V1.md](docs/metodologia/gamificacao/V1.md)): documentação (Parte A, PR #64) integrada. Parte B (branch `feat/gamificacao-v1`, PR #65), em revisão: **dias da semana** no lugar da sequência (`weekDays` em `GET /students/me/summary`; `streakDays` removido); **trilha como ação principal do Início** (único botão laranja, "Continuar"; Desafio do dia em "Outros caminhos", cartão de superfície); **carimbo por parte concluída** (`GET /trail/stamps`, lido de `stage_progress.completedAt`, sem tabela nova; `stampEarned` no resultado da rodada só para a rodada que concluiu a parte; tela "Meus carimbos" a partir do mapa). Desde a Fase 9.2 o carimbo se chama **figurinha** para o aluno (no código continua `stamp`); cada etapa nova traz a sua entrada no catálogo de figurinhas (`apps/web/src/components/atoms/stickers/catalog.ts`) no PR que a constrói.
13. **Fase 8 (T6 Compasso simples):** feita em 26/12/2026, em revisão (branch `feat/t6-compasso-simples`). Implementa a candidata v2.1 da ficha: 9 partes, 20 níveis, 46 famílias, o tipo de pergunta `meter` (Relâmpago e Ache o erro) e Monte o compasso (o `fill` com fórmula e começo fixo), sem migração. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Registro e pendências em `docs/trilha/T6-compasso-simples/IMPLEMENTACAO.md`.
14. **Fase 9 (T7 Tom e semitom):** feita em 26/12/2026, em revisão (branch `feat/t7-tom-e-semitom`). Implementa a v2.0 da ficha: 11 partes, 23 níveis, 58 famílias, 25 receitas, os tipos de pergunta `pitch`, `notePairs` e `pathSequence`, o Caminho das notas (`pitch_path`, prompt `path` do Ache no instrumento) e o sinal escolhido na pauta (P4), sem migração. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Registro e pendências em `docs/trilha/T7-tom-e-semitom/IMPLEMENTACAO.md`.
15. **Fase 9.1 (resposta a caminho):** feita em 26/12/2026, em revisão (branch `feat/feedback-processamento`). Toda rodada diz a espera da resposta ("Conferindo sua resposta…" após 0,8 s, "Ainda conferindo…" após 3 s) na faixa do retorno, desiste da requisição em 15 s e reenvia pelo caminho da Fase 7.1; a resposta não confirmada fica marcada e travada. Medições, causas e limitações em `docs/arquitetura.md` (seção "Resposta a caminho").
16. **Fase 9.2 (figurinhas e Meu álbum musical):** feita em 26/12/2026, em revisão (branch `feat/album-musical`). Carimbo vira figurinha, "Meus carimbos" vira "Meu álbum musical" (uma página por etapa alcançada, com espaços vazios discretos); bronze por parte, com um desenho do conteúdo de cada parte da T1 à T7, e prata por etapa concluída, lida do progresso sem tabela nova; ouro e diamante só como desenho de referência. Regras e pendências em [docs/metodologia/gamificacao/V1.md](docs/metodologia/gamificacao/V1.md).
17. **Fase 10 (T8 Escala maior):** feita em 27/12/2026, em revisão (branch `feat/t8-escala-maior`). Implementa a v1.1 da ficha (52 decisões da v1.0 preservadas; T8-R02 EM11, R03 EM25 e R05 origens da revisão aprovadas em 27/12/2026): 10 partes, 22 níveis, 61 famílias, 24 receitas, o tipo de pergunta `scaleSequence`, a escala inteira no Caminho das notas (`scalePath`) e as figurinhas da etapa, sem migração. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Registro e pendências em `docs/trilha/T8-escala-maior/IMPLEMENTACAO.md`.
18. **Fase 11 (T9 Armaduras de clave):** feita em 27/12/2026, em revisão (branch `feat/t9-armaduras-de-clave`). Implementa a v1.1 da ficha sobre a base v1.0 aprovada, sem ajuste pedagógico candidato: 9 partes, 22 níveis, 25 objetivos, 62 famílias (AC58 inativa), 24 receitas, a armadura em `packages/theory` (`key-signature.ts`: posições separadas do significado, acidente local, barra e ligadura numa regra só), os tipos `keySignature` (construção, Regra P) e `keyPairs`, e as figurinhas da etapa, sem migração. Decisões técnicas aprovadas pelo Guilherme em 28/12/2026 (modo compacto no celular e crescimento da pauta, provisórios até a validação); na mesma revisão, o som da AC40, AC43 e AC44 foi corrigido e nasceu a diretriz "som conferido contra a música". Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Registro e pendências em `docs/trilha/T9-armaduras-de-clave/IMPLEMENTACAO.md`.
19. **Fase 11.1 (diversidade dentro das rodadas):** feita e integrada em 28/12/2026 (PR #82). Frente A da [auditoria de repetitividade](docs/auditorias/repetitividade/README.md): assinatura da questão, resposta por valor, posição sem reposição e até 8 candidatas por lugar, sem mudar receitas, correção, progressão nem banco.
20. **Fase 11.2 (diversidade entre rodadas):** feita e integrada em 28/12/2026 (PR #83); Frente B encerrada. Frente B: a Trilha (revisões A/B/C incluídas) evita as questões das 3 últimas rodadas do aluno no nível, lidas de `game_sessions` sem migração. Desafio do dia, Treino livre, Revisão dos erros e rodada interrompida ficam como estavam. Resultados em [COMPARATIVO-FASE-11-2.md](docs/auditorias/repetitividade/COMPARATIVO-FASE-11-2.md).
21. **Fase 11.3 (receitas sem repetição forçada):** feita e integrada em 28/12/2026 (PR #84); Frente C encerrada. Frente C, decidida pelo Guilherme nível a nível: cotas novas na T6.2 N1, T8.1 N1, T8.1 N2, T9.2 N2 e T9.3 N2 (a família pedia mais questões do que tem); 11 níveis registrados como fluência, sem mudar a receita; T5.7 N1 mantida, T3.4/T3.5 adiadas para a validação, T4.1 rejeitada. Decisões `Tn-FCx` no registro de cada etapa; resultados em [COMPARATIVO-FASE-11-3.md](docs/auditorias/repetitividade/COMPARATIVO-FASE-11-3.md). T10 só depois.
22. **Correções de consistência (T6.8, T8.10 B, T9.9 B):** feitas e integradas em 28/12/2026 (PR #85). T6.8 N1 e N2 com 10 questões distintas em toda rodada (timbre por compasso, T6-CS1); T8.10 B com EM05 no lugar da EM04 (T8-CS1); T9.9 B mantida, com a incompatibilidade entre "novo item" e o universo da AC13/AC20 registrada, sem chamar de fluência (T9-CS1). Números em [DECISOES-PEDAGOGICAS.md](docs/auditorias/repetitividade/DECISOES-PEDAGOGICAS.md), seção 6.
23. **Motor da rodada inteira e guarda permanente de diversidade:** feito e integrado em 29/12/2026 (PR #86); ciclo de evolução do motor encerrado. Evolução do motor compartilhado, sem mudar receitas: a rodada que repete uma questão em si dá lugar à que menos repete entre até 4 rodadas válidas inteiras (`ROUNDS_TRIED`), e `v2/diversity.test.ts` cobre sozinho todo nível e variante de `STAGES`, separando repetição evitável, comprovadamente inevitável (universo declarado com decisão) e indeterminada. Corrigiu a EQ da T5.4 N1 (T5-CS1). Resultados em [COMPARATIVO-MOTOR-GLOBAL.md](docs/auditorias/repetitividade/COMPARATIVO-MOTOR-GLOBAL.md).
24. **Fase 12 (T10 Intervalos):** feita em 29/12/2026, em revisão (branch `feat/t10-intervalos`). Implementa a ficha aprovada em 20/12/2026: 11 partes, 28 níveis, 79 famílias, 30 receitas, os intervalos escritos em `packages/theory` (`written-interval.ts`), o tipo de pergunta `noteInterval` e as figurinhas da etapa, sem migração. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Decisões a revisar, auditorias, dependências não validadas e pendências em `docs/trilha/T10-intervalos/IMPLEMENTACAO.md`.
25. **Arquitetura plug and play:** feita em 29/12/2026, em revisão (branch `refactor/arquitetura-plug-and-play`), sem mudar currículo nem comportamento: `CONFIGURACAO.yaml` como fonte única da T1 à T10 (a T11 já nasceu assim), funções musicais por assunto e telas que escolhem pelo que a pergunta mostra. Diretriz e exemplo em `docs/arquitetura.md`, seção 4.
26. **Fase 13 (T11 Escalas menores):** feita e aprovada em 29/12/2026 (PR #90). Implementa a ficha aprovada em 20/12/2026: 10 partes, 23 níveis, 48 famílias, 25 receitas, as escalas menores em `packages/theory` (`minor-scale.ts`) e as figurinhas da etapa, sem tipo de pergunta, tela nem migração novos. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Decisões T11-I01 a I06 (repetição entre rodadas aceita provisoriamente, até a V3) no registro de decisões da etapa; diversidade, balanço da arquitetura e pendências em `docs/trilha/T11-escalas-menores/IMPLEMENTACAO.md`.
27. **Fase 14 (T12 Tríades e cifras):** feita em 30/12/2026 (PR #93). Implementa a v2.1 da ficha: 11 partes, 25 níveis, 73 famílias, 27 receitas, as tríades em `packages/theory` (`triads.ts`), o tipo de pergunta `chord`, acordes no teclado e na pauta e as figurinhas da etapa, sem migração. Aberta na homologação e fechada em produção (fora de `AUTHORIZED_STAGES`) até a validação V1–V5. Decisões T12-I01 a I10 e C24 (matriz v0.13) aprovadas em 30/12/2026, no registro de decisões da etapa; diversidade e pendências em `docs/trilha/T12-triades-e-cifras/IMPLEMENTACAO.md`. Com ela a Trilha 1 está toda construída, **não validada**: `docs/trilha/T12-triades-e-cifras/ENCERRAMENTO-TRILHA-1.md`.

Trabalhe em pedaços pequenos e só avance quando o anterior estiver funcionando e testado.

**Revisão de telas:** ao terminar uma tela, tire fotos em celular 390×844 (e 360×800) e computador 1280×800 e anexe ao PR. Elas não vão para o git: salve em `docs/telas/`, que fica no `.gitignore`. O que ficou diferente do pedido vai na descrição do PR ou, se for decisão que precisa durar, no documento oficial correspondente.

## Documentação

- **No repositório, só documentação vigente, relevante e usada.** O histórico das versões substituídas é o Git: um documento novo substitui o anterior no mesmo PR, e o anterior sai (com link para a versão atual onde ele era citado).
- **Sempre preservar:** fichas e `CONFIGURACAO.yaml`, metodologia, matriz, contrato, plano de validação e registros de decisões (com a fundamentação bibliográfica e o histórico que eles declaram preservado), evidências de validação, registros de implementação com decisões aprovadas ou pendências abertas, e instruções operacionais ainda necessárias (publicação, CI, migração e reversão, como `docs/implementacao-v2/fase-6-ativacao.md` e `reversao/`).
- **Não criar por obrigação** `diferencas-*.md` nem `revisao-*.md` a cada implementação. Registre o que importa no documento oficial (ficha, registro de decisões, registro da fase) ou na descrição do PR.
- **Sem duplicação e sem documento sem finalidade:** cada informação tem um lugar; os outros apontam para ele.
- **Antes de remover um documento,** confira quem o cita (links, comentários do código, CLAUDE.md), o que depende dele, as pendências abertas e o que só existe nele; consolide o que for único no documento oficial ou mantenha o arquivo. `node tools/ci/src/links.ts $(git ls-files '*.md')` precisa terminar sem link quebrado.
- **Critério de conclusão de toda etapa ou fase:** a documentação fica organizada no mesmo PR (oficial atualizado, versões substituídas retiradas, nada de fotos no git, links conferidos).

