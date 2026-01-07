-- AlterTable
ALTER TABLE "pending_users" ADD COLUMN     "aid" TEXT,
ADD COLUMN     "birthday" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "student_list" (
    "id" SERIAL NOT NULL,
    "full_name" TEXT NOT NULL,
    "birthday" TIMESTAMP(3) NOT NULL,
    "aid" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_list_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "student_list_aid_key" ON "student_list"("aid");

-- CreateIndex
CREATE INDEX "student_list_aid_idx" ON "student_list"("aid");

-- CreateIndex
CREATE INDEX "student_list_full_name_idx" ON "student_list"("full_name");

-- CreateIndex
CREATE INDEX "pending_users_aid_idx" ON "pending_users"("aid");
