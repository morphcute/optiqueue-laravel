DO $$
BEGIN
  ALTER TABLE "call_logs" ADD COLUMN IF NOT EXISTS "answeredBy" INTEGER;
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "chat_messages"
    ADD COLUMN IF NOT EXISTS "attachments" JSONB,
    ADD COLUMN IF NOT EXISTS "reactions" JSONB;
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;

DO $$
BEGIN
  ALTER TABLE "login_settings"
    ADD COLUMN IF NOT EXISTS "kioskTitle" TEXT NOT NULL DEFAULT 'OptiQueue - Optimize Your Flow',
    ADD COLUMN IF NOT EXISTS "kioskWelcomeSubtext" TEXT NOT NULL DEFAULT 'We are committed to providing efficient and courteous service.',
    ADD COLUMN IF NOT EXISTS "kioskWelcomeText" TEXT NOT NULL DEFAULT 'Welcome to the Manuel S. Enverga University Foundation - Candelaria Inc. Queuing System.',
    ADD COLUMN IF NOT EXISTS "logoUrl" TEXT,
    ADD COLUMN IF NOT EXISTS "newsFlashEnabled" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS "publicQueueUrl" TEXT NOT NULL DEFAULT 'optiqueue.online/public-queue',
    ADD COLUMN IF NOT EXISTS "ticketHeaderLine1" TEXT NOT NULL DEFAULT 'MANUEL S. ENVERGA UNIVERSITY',
    ADD COLUMN IF NOT EXISTS "ticketHeaderLine2" TEXT NOT NULL DEFAULT 'FOUNDATION',
    ADD COLUMN IF NOT EXISTS "ticketHeaderLine3" TEXT NOT NULL DEFAULT 'CANDELARIA INC';
EXCEPTION
  WHEN undefined_table THEN
    NULL;
END $$;

CREATE TABLE IF NOT EXISTS "news_flash_items" (
  "id" SERIAL NOT NULL,
  "message" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "news_flash_items_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "call_logs_answeredBy_idx" ON "call_logs"("answeredBy");

DO $$
BEGIN
  ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_answeredBy_fkey" FOREIGN KEY ("answeredBy") REFERENCES "users"("UserID") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
  WHEN duplicate_object THEN
    NULL;
  WHEN undefined_table THEN
    NULL;
END $$;
