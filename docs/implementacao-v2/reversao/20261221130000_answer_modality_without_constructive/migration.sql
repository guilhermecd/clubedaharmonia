-- Reversão da migração 20261221120000_answer_modality_constructive (T5, Complete os tempos).
-- Veja docs/trilha/T5-figuras-e-pausas/IMPLEMENTACAO.md, seção "Banco de dados".
-- Copiar para apps/api/prisma/migrations/ SÓ na branch de reversão, junto com o código sem a T5;
-- a migração de ida fica, para o histórico do Prisma bater.
-- O Postgres não apaga um valor de um enum: o tipo é recriado sem 'constructive'. Se houver
-- respostas com essa modalidade, a reversão para sem mudar nada: decidir antes o que fazer com elas.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "answers" WHERE "modality" = 'constructive') THEN
    RAISE EXCEPTION 'Há respostas com modality = constructive: a reversão não apaga evidência sozinha';
  END IF;
END $$;
ALTER TYPE "evidence_modality" RENAME TO "evidence_modality_with_constructive";
CREATE TYPE "evidence_modality" AS ENUM ('visual', 'auditory', 'conceptual');
ALTER TABLE "answers"
  ALTER COLUMN "modality" TYPE "evidence_modality" USING "modality"::text::"evidence_modality";
DROP TYPE "evidence_modality_with_constructive";
