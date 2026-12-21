-- Reversão da fase 6 (docs/implementacao-v2/fase-6-ativacao.md, seção 6).
-- Copiar para apps/api/prisma/migrations/ SÓ na branch de reversão, junto com a pasta
-- 20261220120000_content_version_default_v2 (que fica, para o histórico do Prisma bater).
-- O código da 1.0 cria rodadas e progresso sem dizer a versão: conta com o padrão '1.0'.
ALTER TABLE "game_sessions" ALTER COLUMN "content_version" SET DEFAULT '1.0';
ALTER TABLE "stage_progress" ALTER COLUMN "content_version" SET DEFAULT '1.0';
