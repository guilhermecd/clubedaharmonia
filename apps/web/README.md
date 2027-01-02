# Front (React)

App do aluno e painel do professor. Só conversa com a API (`apps/api`).

## Rodar

```bash
cp .env.example .env.local   # uma vez: VITE_API_URL=http://localhost:3000
pnpm dev                     # http://localhost:5173 (a API precisa estar no ar: pnpm dev:api na raiz)
```

## Testes

```bash
pnpm test       # unitários: componentes e telas com a API simulada (Vitest + Testing Library)
pnpm test:e2e   # ponta a ponta: API e front de verdade, num navegador, em celular e computador (Playwright)
```

Os testes de ponta a ponta sobem a API num banco próprio (`clube_web_test`), zerado a cada execução. Precisam do Postgres no ar (`pnpm db:up` na raiz).

## Cliente da API

`src/api/generated.ts` é gerado pelo orval a partir de `apps/api/openapi.json`: uma função e um hook do TanStack Query por rota (`useLoginTeacher`, `useListMyClassrooms`...), com os tipos dos DTOs. Ele é gerado sozinho em `dev`, `build`, `test` e `typecheck`. Quando uma rota muda na API: `pnpm openapi` em `apps/api`.

Toda chamada passa por `src/api/http.ts`, que põe o endereço da API e o token de acesso.

## Organização (Atomic Design)

```
src/
  components/
    atoms/        peças mínimas: Button, TextInput, Select, Label, Alert, Card, Logo, TextLink,
                  Icon (ícones de traço), AnswerKey (tecla de resposta), ListenButton (ouvir)
    molecules/    combinações de átomos: FormField, SelectField, SegmentedControl, CopyButton,
                  RoundBar (sair, progresso, tempo), Staff (pauta com VexFlow), AnswerGrid (4 opções, teclas 1–4)
    organisms/    blocos com comportamento: formulários de login, escola e turma; lista de turmas e de alunos;
                  código da turma; Feedback (retorno depois da resposta); RoundResult (fim da rodada)
    templates/    esqueletos de tela: AuthTemplate, StudentTemplate (telas do aluno),
                  TeacherTemplate (menu lateral ou gaveta, turma atual e conta do professor),
                  RoundTemplate (a tela de rodada dos 4 jogos: barra, pergunta, estímulo, respostas, retorno)
  pages/          telas ligadas às rotas, montadas com templates e organismos
  games/          a rodada: TrailRound (conduz a rodada) e uma tela por tipo de pergunta
                  (question-views.tsx), cada uma preenchendo o RoundTemplate; partes de uma tela
                  numa subpasta (listen/)
  lab/            Laboratório musical: a moldura comum, uma tela por aba e a trava (enabled.ts)
  game-text/      frases dos jogos montadas com os textos do i18n ("Sol fica na 2ª linha...")
  audio/          som de piano (Tone.js + gravações do Salamander em public/audio/piano)
  auth/           sessão (token no aparelho), AuthProvider/useAuth, RequireAuth
  api/            cliente gerado, http.ts e mensagens de erro
  router.tsx      rotas (caminhos em inglês: /teacher/login, /student/access...)
```

### Por que `games/` fica fora de `components/`

As telas de pergunta (`ListenView`, `FindView`...) preenchem o `RoundTemplate` com o conteúdo de uma
pergunta: no Atomic Design, isso é o papel da página, não de um organismo (organismo não monta
template). Elas não viraram organismos nem páginas de rota: são o conteúdo da tela de rodada, que
as 4 entradas do aluno (Trilha, Treino livre, Desafio do dia, Revisão) e o modo professor usam
pelo `TrailRound`. O que serve a mais de um jogo desce para as camadas: peças visuais em
`components/` (`PianoKeyboard`, `Staff`, `AnswerGrid`, `Feedback`), frases em `game-text/`, som
em `audio/` e `heard-sounds.tsx`.

**Mecânica nova (T5 à T12):** o tipo da pergunta nasce em `packages/games`; a API o manda em
`questionDto` (`apps/api/src/games/question-dto.mapper.ts`); aqui, `to-question.ts` o lê, uma tela
nova entra em `games/` e uma linha em `question-views.tsx` (o TypeScript aponta o tipo sem tela);
o erro do fim da rodada vai em `round-mistakes.ts`.

## Regras

- Componente novo entra na camada certa e é reutilizável: telas não estilizam campos e botões por conta própria, usam os átomos. Página pode usar átomos e moléculas direto (títulos, avisos, `LoadingText`); um bloco que se repete em duas telas vira molécula ou organismo (`RadioCard`).
- Listas do professor usam `SearchableTable` (`SearchField` + `DataTable`; as colunas são ditas pela tela, sempre com uma de data) e `CreateButton` para criar algo novo. Até 700px, cada linha vira cartão.
- Responsivo, celular primeiro: cada tela é testada no Playwright em celular e computador.
- Nenhum texto escrito no código: tudo em `packages/i18n` (pt-BR).
- Cores só pelos nomes por função da identidade visual (`bg-destaque`, `text-texto`...). Em botão laranja, o texto é azul.
- Nenhuma regra de negócio no front: cálculos e validações finais são da API. Nos jogos, a API sorteia a rodada e o front dá o retorno na hora com as mesmas regras (`packages/games`).
- VexFlow e Tone.js só carregam quando a rodada abre (import dinâmico), para não pesar nas outras telas.
