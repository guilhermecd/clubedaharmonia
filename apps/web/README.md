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
    atoms/        peças mínimas: Button, TextInput, Select, Label, Alert, Card, Logo, TextLink
    molecules/    combinações de átomos: FormField, SelectField, SegmentedControl, CopyButton
    organisms/    blocos com comportamento: formulários de login, escola e turma; lista de turmas e de alunos; código da turma
    templates/    esqueletos de tela: AuthTemplate, SignedInTemplate
  pages/          telas ligadas às rotas, montadas com templates e organismos
  auth/           sessão (token no aparelho), AuthProvider/useAuth, RequireAuth
  api/            cliente gerado, http.ts e mensagens de erro
  router.tsx      rotas (caminhos em inglês: /teacher/login, /student/access...)
```

## Regras

- Componente novo entra na camada certa e é reutilizável: telas não estilizam campos e botões por conta própria, usam os átomos.
- Responsivo, celular primeiro: cada tela é testada no Playwright em celular e computador.
- Nenhum texto escrito no código: tudo em `packages/i18n` (pt-BR).
- Cores só pelos nomes por função da identidade visual (`bg-destaque`, `text-texto`...). Em botão laranja, o texto é azul.
- Nenhuma regra de negócio no front: cálculos e validações finais são da API.
