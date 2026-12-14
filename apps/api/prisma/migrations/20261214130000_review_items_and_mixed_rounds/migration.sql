-- AlterTable
ALTER TABLE "game_sessions" ADD COLUMN     "questions" JSONB;

-- CreateTable
CREATE TABLE "review_items" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "classrooms_id" UUID NOT NULL,
    "stage" TEXT NOT NULL,
    "substage" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "source" "game_mode" NOT NULL,
    "question" JSONB NOT NULL,
    "last_answer" JSONB NOT NULL,
    "misses" SMALLINT NOT NULL DEFAULT 1,
    "hits" SMALLINT NOT NULL DEFAULT 0,
    "resolved_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "review_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_items_student_id_classrooms_id_resolved_at_idx" ON "review_items"("student_id", "classrooms_id", "resolved_at");

-- CreateIndex
CREATE UNIQUE INDEX "review_items_student_id_classrooms_id_substage_target_key" ON "review_items"("student_id", "classrooms_id", "substage", "target");

-- AddForeignKey
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_items" ADD CONSTRAINT "review_items_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
