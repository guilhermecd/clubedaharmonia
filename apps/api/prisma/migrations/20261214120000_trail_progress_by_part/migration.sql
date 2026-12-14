-- Trail progress becomes one row per student, class and part ("parte").
-- stars and best_score were never used and stage_progress has no rows, so nothing is lost:
-- the NOT NULL columns are added to an empty table.

-- CreateEnum
CREATE TYPE "trail_unlock" AS ENUM ('trail', 'teacher');

-- DropIndex
DROP INDEX "stage_progress_student_id_stage_key";

-- AlterTable
ALTER TABLE "game_sessions" ADD COLUMN     "level" SMALLINT,
ADD COLUMN     "substage" TEXT;

-- AlterTable
ALTER TABLE "stage_progress" DROP COLUMN "best_score",
DROP COLUMN "stars",
ADD COLUMN     "card_seen_at" TIMESTAMPTZ,
ADD COLUMN     "classrooms_id" UUID NOT NULL,
ADD COLUMN     "good_rounds" SMALLINT NOT NULL DEFAULT 0,
ADD COLUMN     "level" SMALLINT NOT NULL DEFAULT 1,
ADD COLUMN     "substage" TEXT NOT NULL,
ADD COLUMN     "unlocked_by" "trail_unlock" NOT NULL DEFAULT 'trail',
ADD COLUMN     "unlocked_by_user_id" UUID;

-- CreateIndex
CREATE INDEX "stage_progress_classrooms_id_stage_idx" ON "stage_progress"("classrooms_id", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "stage_progress_student_id_classrooms_id_substage_key" ON "stage_progress"("student_id", "classrooms_id", "substage");

-- AddForeignKey
ALTER TABLE "stage_progress" ADD CONSTRAINT "stage_progress_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress" ADD CONSTRAINT "stage_progress_unlocked_by_user_id_fkey" FOREIGN KEY ("unlocked_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

