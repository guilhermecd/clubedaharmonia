-- Content 2.0 is the official version: new rounds and new progress rows start in "2.0".
-- Only the default changes. No row is read or written here: the progress of 1.0 moves to 2.0
-- only by the migration the owner runs and authorizes (`pnpm migration:v2`, docs/implementacao-v2/fase-6-ativacao.md).
ALTER TABLE "game_sessions" ALTER COLUMN "content_version" SET DEFAULT '2.0';
ALTER TABLE "stage_progress" ALTER COLUMN "content_version" SET DEFAULT '2.0';
