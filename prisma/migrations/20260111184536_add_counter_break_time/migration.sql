-- AlterTable
ALTER TABLE "counters" ADD COLUMN     "breakEndTime" TIMESTAMP(3),
ADD COLUMN     "breakReason" TEXT,
ADD COLUMN     "breakStartTime" TIMESTAMP(3),
ADD COLUMN     "isOnBreak" BOOLEAN NOT NULL DEFAULT false;
