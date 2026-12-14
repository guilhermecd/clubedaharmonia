-- Configurações: the theme of the app and whether it plays sounds, kept in the account.
CREATE TYPE "theme" AS ENUM ('auto', 'light', 'dark');

ALTER TABLE "users"
  ADD COLUMN "theme" "theme" NOT NULL DEFAULT 'auto',
  ADD COLUMN "sound_on" BOOLEAN NOT NULL DEFAULT true;
