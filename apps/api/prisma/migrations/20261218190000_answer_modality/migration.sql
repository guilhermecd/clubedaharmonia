-- Content 2.0: whether each answer was given by eye or by ear (T4.8 is by ear). Only adds:
-- answers already given keep null (content 1.0, or 2.0 before T4.8, all visual).
-- CreateEnum
CREATE TYPE "evidence_modality" AS ENUM ('visual', 'auditory');

-- AlterTable
ALTER TABLE "answers" ADD COLUMN     "modality" "evidence_modality";
