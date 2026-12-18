-- Revision 2.0 of T1–T4 (docs/implementacao-v2): content version and passing model of each
-- attempt, the class's model, evidence data of each answer and the history of progress per
-- version. Only adds: every row keeps its meaning (version 1.0, model D11, learning, independent).
-- CreateEnum
CREATE TYPE "progression_model" AS ENUM ('d11', 'pilot');

-- CreateEnum
CREATE TYPE "evidence_kind" AS ENUM ('learning', 'recovery', 'transfer', 'retention');

-- CreateEnum
CREATE TYPE "answer_result" AS ENUM ('correct', 'partial', 'wrong');

-- CreateEnum
CREATE TYPE "help_used" AS ENUM ('none', 'neutral', 'revealing');

-- AlterTable
ALTER TABLE "answers" ADD COLUMN     "competencies" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "components" JSONB,
ADD COLUMN     "family" TEXT,
ADD COLUMN     "help" "help_used" NOT NULL DEFAULT 'none',
ADD COLUMN     "independent" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "objective_id" TEXT,
ADD COLUMN     "origin_objective_id" TEXT,
ADD COLUMN     "result" "answer_result",
ADD COLUMN     "valid" BOOLEAN NOT NULL DEFAULT true;

-- Answers already given: ✓/~/✗ was kept in the answer JSON since the partial answers came;
-- before that, only right or wrong.
UPDATE "answers"
SET "result" = CASE
  WHEN "answer"->>'result' IN ('correct', 'partial', 'wrong') THEN ("answer"->>'result')::"answer_result"
  WHEN "is_correct" THEN 'correct'::"answer_result"
  ELSE 'wrong'::"answer_result"
END;
ALTER TABLE "answers" ALTER COLUMN "result" SET NOT NULL;

-- AlterTable
ALTER TABLE "classrooms" ADD COLUMN     "progression_model" "progression_model" NOT NULL DEFAULT 'd11',
ADD COLUMN     "progression_model_since" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "game_sessions" ADD COLUMN     "content_version" TEXT NOT NULL DEFAULT '1.0',
ADD COLUMN     "evidence_kind" "evidence_kind" NOT NULL DEFAULT 'learning',
ADD COLUMN     "interval_days" SMALLINT,
ADD COLUMN     "progression_model" "progression_model" NOT NULL DEFAULT 'd11';

-- AlterTable
ALTER TABLE "stage_progress" ADD COLUMN     "content_version" TEXT NOT NULL DEFAULT '1.0';

-- CreateTable
CREATE TABLE "stage_progress_history" (
    "id" UUID NOT NULL,
    "stage_progress_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "classrooms_id" UUID NOT NULL,
    "stage" TEXT NOT NULL,
    "substage" TEXT NOT NULL,
    "content_version" TEXT NOT NULL,
    "level" SMALLINT NOT NULL,
    "good_rounds" SMALLINT NOT NULL,
    "completed_at" TIMESTAMPTZ,
    "unlocked_by" "trail_unlock" NOT NULL,
    "moved_to" TEXT NOT NULL,
    "run_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "stage_progress_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stage_progress_history_stage_progress_id_content_version_idx" ON "stage_progress_history"("stage_progress_id", "content_version");

-- CreateIndex
CREATE INDEX "stage_progress_history_run_id_idx" ON "stage_progress_history"("run_id");

-- AddForeignKey
ALTER TABLE "stage_progress_history" ADD CONSTRAINT "stage_progress_history_stage_progress_id_fkey" FOREIGN KEY ("stage_progress_id") REFERENCES "stage_progress"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress_history" ADD CONSTRAINT "stage_progress_history_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress_history" ADD CONSTRAINT "stage_progress_history_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
