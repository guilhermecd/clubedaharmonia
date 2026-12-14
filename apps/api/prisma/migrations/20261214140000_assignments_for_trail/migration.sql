-- DropIndex
DROP INDEX "assignments_classrooms_id_idx";

-- AlterTable
ALTER TABLE "assignments" ADD COLUMN     "all_students" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "opens_stage" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "substages" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "assignments_has_users" (
    "assignments_id" UUID NOT NULL,
    "student_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "assignments_has_users_pkey" PRIMARY KEY ("assignments_id","student_id")
);

-- CreateIndex
CREATE INDEX "assignments_has_users_student_id_idx" ON "assignments_has_users"("student_id");

-- CreateIndex
CREATE INDEX "assignments_classrooms_id_created_at_idx" ON "assignments"("classrooms_id", "created_at");

-- AddForeignKey
ALTER TABLE "assignments_has_users" ADD CONSTRAINT "assignments_has_users_assignments_id_fkey" FOREIGN KEY ("assignments_id") REFERENCES "assignments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments_has_users" ADD CONSTRAINT "assignments_has_users_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
