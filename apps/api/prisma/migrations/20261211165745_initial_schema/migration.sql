-- CreateEnum
CREATE TYPE "user_kind" AS ENUM ('student', 'teacher');

-- CreateEnum
CREATE TYPE "instrument" AS ENUM ('keyboard', 'guitar');

-- CreateEnum
CREATE TYPE "note_naming" AS ENUM ('solfege', 'letters');

-- CreateEnum
CREATE TYPE "chord_style" AS ENUM ('brazilian', 'american');

-- CreateEnum
CREATE TYPE "school_role" AS ENUM ('owner', 'coordinator', 'teacher');

-- CreateEnum
CREATE TYPE "game_mode" AS ENUM ('trail', 'free_practice', 'daily_challenge', 'review', 'assignment');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "kind" "user_kind" NOT NULL,
    "name" TEXT,
    "nickname" TEXT,
    "email" TEXT,
    "password_hash" TEXT,
    "instrument" "instrument",
    "note_naming" "note_naming" NOT NULL DEFAULT 'solfege',
    "chord_style" "chord_style" NOT NULL DEFAULT 'brazilian',
    "colorblind_mode" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schools" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "trade_name" TEXT,
    "tax_id" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "logo_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "schools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "schools_has_users" (
    "schools_id" UUID NOT NULL,
    "users_id" UUID NOT NULL,
    "role" "school_role" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "schools_has_users_pkey" PRIMARY KEY ("schools_id","users_id")
);

-- CreateTable
CREATE TABLE "classrooms" (
    "id" UUID NOT NULL,
    "schools_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "invite_code" TEXT NOT NULL,
    "max_accidentals" SMALLINT NOT NULL DEFAULT 7,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "classrooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "enrollments" (
    "id" UUID NOT NULL,
    "classrooms_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "nickname" TEXT NOT NULL,
    "nickname_key" TEXT NOT NULL,
    "joined_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "left_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "assignments" (
    "id" UUID NOT NULL,
    "classrooms_id" UUID NOT NULL,
    "created_by" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "game" TEXT NOT NULL,
    "stage" TEXT,
    "settings" JSONB NOT NULL DEFAULT '{}',
    "due_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_sessions" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "game" TEXT NOT NULL,
    "stage" TEXT,
    "mode" "game_mode" NOT NULL,
    "assignments_id" UUID,
    "daily_challenge_date" DATE,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ,
    "duration_seconds" INTEGER,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "wrong_count" INTEGER NOT NULL DEFAULT 0,
    "score" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "game_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "answers" (
    "id" UUID NOT NULL,
    "game_sessions_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "question" JSONB NOT NULL,
    "answer" JSONB,
    "is_correct" BOOLEAN NOT NULL,
    "time_ms" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_progress" (
    "id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "stage" TEXT NOT NULL,
    "stars" SMALLINT NOT NULL DEFAULT 0,
    "best_score" INTEGER NOT NULL DEFAULT 0,
    "completed_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "stage_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "schools_tax_id_key" ON "schools"("tax_id");

-- CreateIndex
CREATE INDEX "schools_has_users_users_id_idx" ON "schools_has_users"("users_id");

-- CreateIndex
CREATE UNIQUE INDEX "classrooms_invite_code_key" ON "classrooms"("invite_code");

-- CreateIndex
CREATE INDEX "classrooms_schools_id_idx" ON "classrooms"("schools_id");

-- CreateIndex
CREATE INDEX "classrooms_teacher_id_idx" ON "classrooms"("teacher_id");

-- CreateIndex
CREATE INDEX "enrollments_student_id_idx" ON "enrollments"("student_id");

-- CreateIndex
CREATE UNIQUE INDEX "enrollments_classrooms_id_student_id_key" ON "enrollments"("classrooms_id", "student_id");

-- CreateIndex
CREATE UNIQUE INDEX "enrollments_classrooms_id_nickname_key_key" ON "enrollments"("classrooms_id", "nickname_key");

-- CreateIndex
CREATE INDEX "assignments_classrooms_id_idx" ON "assignments"("classrooms_id");

-- CreateIndex
CREATE INDEX "game_sessions_student_id_started_at_idx" ON "game_sessions"("student_id", "started_at" DESC);

-- CreateIndex
CREATE INDEX "game_sessions_assignments_id_idx" ON "game_sessions"("assignments_id");

-- CreateIndex
CREATE UNIQUE INDEX "game_sessions_student_id_daily_challenge_date_key" ON "game_sessions"("student_id", "daily_challenge_date");

-- CreateIndex
CREATE UNIQUE INDEX "answers_game_sessions_id_position_key" ON "answers"("game_sessions_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "stage_progress_student_id_stage_key" ON "stage_progress"("student_id", "stage");

-- AddForeignKey
ALTER TABLE "schools_has_users" ADD CONSTRAINT "schools_has_users_schools_id_fkey" FOREIGN KEY ("schools_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "schools_has_users" ADD CONSTRAINT "schools_has_users_users_id_fkey" FOREIGN KEY ("users_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_schools_id_fkey" FOREIGN KEY ("schools_id") REFERENCES "schools"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_sessions" ADD CONSTRAINT "game_sessions_assignments_id_fkey" FOREIGN KEY ("assignments_id") REFERENCES "assignments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_game_sessions_id_fkey" FOREIGN KEY ("game_sessions_id") REFERENCES "game_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_progress" ADD CONSTRAINT "stage_progress_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
