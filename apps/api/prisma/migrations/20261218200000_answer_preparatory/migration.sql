-- Content 2.0: whether the evidence of an answer is preparatory (T3-O01 to O04: places and
-- relations on the staff, not the reading of a given pitch). Only adds: answers already given
-- keep false, which is right for them (no preparatory level was ever played).
-- AlterTable
ALTER TABLE "answers" ADD COLUMN     "preparatory" BOOLEAN NOT NULL DEFAULT false;
