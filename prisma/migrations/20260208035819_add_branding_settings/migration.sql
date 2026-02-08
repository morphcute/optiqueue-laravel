-- AlterTable
ALTER TABLE "call_logs" ADD COLUMN     "answeredBy" INTEGER;

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "attachments" JSONB,
ADD COLUMN     "reactions" JSONB;

-- AlterTable
ALTER TABLE "login_settings" ADD COLUMN     "kioskTitle" TEXT NOT NULL DEFAULT 'OptiQueue - Optimize Your Flow',
ADD COLUMN     "kioskWelcomeSubtext" TEXT NOT NULL DEFAULT 'We are committed to providing efficient and courteous service.',
ADD COLUMN     "kioskWelcomeText" TEXT NOT NULL DEFAULT 'Welcome to the Manuel S. Enverga University Foundation - Candelaria Inc. Queuing System.',
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "newsFlashEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "publicQueueUrl" TEXT NOT NULL DEFAULT 'optiqueue.online/public-queue',
ADD COLUMN     "ticketHeaderLine1" TEXT NOT NULL DEFAULT 'MANUEL S. ENVERGA UNIVERSITY',
ADD COLUMN     "ticketHeaderLine2" TEXT NOT NULL DEFAULT 'FOUNDATION',
ADD COLUMN     "ticketHeaderLine3" TEXT NOT NULL DEFAULT 'CANDELARIA INC';

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "queue_credits" SET DEFAULT 5;

-- CreateTable
CREATE TABLE "news_flash_items" (
    "id" SERIAL NOT NULL,
    "message" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "news_flash_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "call_logs_answeredBy_idx" ON "call_logs"("answeredBy");

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_answeredBy_fkey" FOREIGN KEY ("answeredBy") REFERENCES "users"("UserID") ON DELETE SET NULL ON UPDATE CASCADE;
