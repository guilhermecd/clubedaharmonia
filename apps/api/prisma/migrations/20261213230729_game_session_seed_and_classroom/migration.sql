-- AlterTable
ALTER TABLE "game_sessions" ADD COLUMN     "classrooms_id" UUID,
ADD COLUMN     "is_teacher_trial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "seed" INTEGER;

-- CreateIndex
CREATE INDEX "game_sessions_classrooms_id_started_at_idx" ON "game_sessions"("classrooms_id", "started_at");

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;
