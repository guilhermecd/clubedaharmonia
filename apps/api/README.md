# API (NestJS)

Regras, cálculos e dados do Clube da Harmonia. O frontend só conversa com esta API.

## Rodar

```bash
docker compose up -d          # na raiz: Postgres de desenvolvimento (porta 5433)
cp .env.example .env          # uma vez
pnpm exec prisma migrate dev  # aplica as migrações
pnpm dev                      # API em http://localhost:3000
```

- Swagger: http://localhost:3000/docs (JSON em `/docs-json`, usado para gerar os tipos do frontend)
- Testes: `pnpm test` (precisa do banco no ar)
- Ver os dados: `pnpm db:studio`

## Organização

```
src/
  main.ts               sobe a API
  configurar-app.ts     validação global, CORS e Swagger (igual na API e nos testes)
  config/ambiente.ts    variáveis de ambiente validadas
  prisma/               acesso ao banco (PrismaService)
  <modulo>/             um módulo por assunto: controller, service, DTOs e testes
    <modulo>.controller.ts   rotas, com decorators do Swagger
    <modulo>.service.ts      regras e cálculos
    <modulo>.dto.ts          DTOs de entrada (class-validator) e de saída
prisma/
  schema.prisma         modelo do banco
  migrations/           migrações em SQL, geradas pelo Prisma
test/                   testes de ponta a ponta das rotas (Vitest + Supertest)
```

## Regras

- Toda rota tem DTO de entrada e de saída e aparece no Swagger (`@ApiTags`, `@ApiOperation`, `@ApiOkResponse`...).
- Cálculos (sorteio, correção, pontuação, progresso, relatórios) ficam nos services, nunca no frontend.
- Quem vê o quê é decidido aqui: o professor só acessa alunos das turmas dele. Cada regra de acesso tem teste.
- Banco em inglês (tabelas no plural, `created_at`, `updated_at`, `deleted_at` em todas); código em português.
- Dados de aluno (menores, LGPD) se apagam de verdade quando pedido.
