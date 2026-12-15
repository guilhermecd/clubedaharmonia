-- Parts released by the teacher to a whole class (Trilha da turma). Only adds: no row changes.

-- AlterEnum
ALTER TYPE "trail_unlock" ADD VALUE 'classroom';

-- CreateTable
CREATE TABLE "trail_releases" (
    "id" UUID NOT NULL,
    "classrooms_id" UUID NOT NULL,
    "stage" TEXT NOT NULL,
    "substage" TEXT NOT NULL,
    "released_by_user_id" UUID,
    "released_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "trail_releases_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "trail_releases_classrooms_id_substage_key" ON "trail_releases"("classrooms_id", "substage");

-- AddForeignKey
ALTER TABLE "trail_releases" ADD CONSTRAINT "trail_releases_classrooms_id_fkey" FOREIGN KEY ("classrooms_id") REFERENCES "classrooms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trail_releases" ADD CONSTRAINT "trail_releases_released_by_user_id_fkey" FOREIGN KEY ("released_by_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

