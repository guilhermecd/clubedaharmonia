# API (NestJS)

Regras, cálculos e dados do Clube da Harmonia. O frontend só conversa com esta API.

## Rodar

```bash
docker compose up -d          # na raiz: Postgres de desenvolvimento (porta 5433)
cp .env.example .env          # uma vez
pnpm exec prisma migrate dev  # aplica as migrações
pnpm dev                      # API em http://localhost:3000
```

- Swagger: http://localhost:3000/docs (JSON em `/docs-json`, usado para gerar os tipos do frontend). Na homologação, em `/api/docs`; em produção, fechado (`setup-app.ts`).
- Testes: `pnpm test` (precisa do banco no ar)
- Ver os dados: `pnpm db:studio`

## Testes

```bash
pnpm test:unit   # funções e classes isoladas (src/**/*.spec.ts), sem banco
pnpm test:e2e    # rotas de ponta a ponta (test/**/*.e2e.test.ts), no banco clube_test
pnpm test        # os dois
```

Os testes de ponta a ponta criam o banco `clube_test` (configurado em `.env.test`), aplicam as migrações e esvaziam as tabelas antes de cada teste. Eles se recusam a rodar num banco cujo nome não termine em `_test`.

## Rotas atuais

| Rota | Quem | O que faz |
|---|---|---|
| `GET /health` | todos | API e banco no ar |
| `POST /auth/teachers/register` | todos | cria conta de professor |
| `POST /auth/teachers/login` | todos | login do professor (e-mail e senha) |
| `POST /auth/students/join` | todos | aluno entra na turma: código + apelido + PIN de 4 dígitos |
| `POST /auth/students/login` | todos | aluno volta, em qualquer aparelho: código + apelido + PIN |
| `GET /users/me` | logado | o próprio usuário |
| `POST /schools`, `GET /schools` | professor | cria escola (vira dono) e lista as suas |
| `POST /classrooms` | professor | abre turma numa escola onde trabalha; gera o código de convite |
| `GET /classrooms` | logado | professor: turmas que administra; aluno: turmas em que está |
| `GET /classrooms/:id/students` | professor | alunos da turma |
| `POST /classrooms/:id/students/:studentId/reset-pin` | professor | novo PIN para o aluno e desbloqueio |

Cinco senhas ou PINs errados seguidos bloqueiam a conta por 15 minutos; o professor desbloqueia gerando um novo PIN.

## Organização

```
src/
  main.ts               sobe a API
  setup-app.ts          validação global, CORS e Swagger (igual na API e nos testes)
  config/env.ts         variáveis de ambiente validadas
  prisma/               o banco: PrismaService, TransactionHost (transação compartilhada), erros do Prisma
  repositories/         acesso a dados: um repositório por tipo de dado, o único código que consulta o banco
  common/               peças comuns: proteção de rotas (AuthGuard, @Public, @Roles, @CurrentUser), códigos,
                        regras puras (partes abertas, prazos das tarefas)
  <module>/             um módulo por assunto: auth, users, schools, classrooms, games, trail, modes, teaching...
    <module>.controller.ts   rotas, com decorators do Swagger; só chama serviços
    *.service.ts             regras e cálculos; usa repositórios por injeção
    *.mapper.ts              montagem dos DTOs de saída, quando é grande
    dto/                     DTOs de entrada (class-validator) e de saída
prisma/
  schema.prisma         modelo do banco
  migrations/           migrações em SQL, geradas pelo Prisma
test/                   testes de ponta a ponta das rotas (Vitest + Supertest)
```

## Regras

- Código, rotas e banco em inglês. Textos de interface ficam no `packages/i18n`.
- Toda rota tem DTO de entrada e de saída e aparece no Swagger (`@ApiTags`, `@ApiOperation`, `@ApiOkResponse`...).
- Toda rota exige login, exceto as marcadas com `@Public()`. `@Roles('teacher')` restringe por tipo de usuário.
- Cálculos (sorteio, correção, pontuação, progresso, relatórios) ficam nos services, nunca no frontend.
- Controller → Service → Repository, com transações pelo `TransactionHost`: veja `docs/arquitetura.md`. O ESLint barra service com Prisma e controller com repositório.
- Quem vê o quê é decidido aqui: o professor só acessa turmas que administra; o que não pode ver responde 404. Cada regra de acesso tem teste de ponta a ponta.
- Banco: tabelas no plural, `created_at`, `updated_at`, `deleted_at` em todas.
- Dados de aluno (menores, LGPD) se apagam de verdade quando pedido.
