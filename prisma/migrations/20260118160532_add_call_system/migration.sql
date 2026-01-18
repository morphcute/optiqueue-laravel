-- CreateTable
CREATE TABLE "call_logs" (
    "id" SERIAL NOT NULL,
    "conversationId" INTEGER NOT NULL,
    "callerId" INTEGER NOT NULL,
    "callerType" TEXT NOT NULL,
    "roomName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'calling',
    "duration" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "answeredAt" TIMESTAMP(3),
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "call_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "call_logs_roomName_key" ON "call_logs"("roomName");

-- CreateIndex
CREATE INDEX "call_logs_conversationId_idx" ON "call_logs"("conversationId");

-- CreateIndex
CREATE INDEX "call_logs_callerId_idx" ON "call_logs"("callerId");

-- CreateIndex
CREATE INDEX "call_logs_roomName_idx" ON "call_logs"("roomName");

-- CreateIndex
CREATE INDEX "call_logs_status_idx" ON "call_logs"("status");

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "chat_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_logs" ADD CONSTRAINT "call_logs_callerId_fkey" FOREIGN KEY ("callerId") REFERENCES "users"("UserID") ON DELETE CASCADE ON UPDATE CASCADE;
