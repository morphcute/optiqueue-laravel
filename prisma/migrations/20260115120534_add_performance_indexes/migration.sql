-- CreateIndex
CREATE INDEX "chat_messages_conversationId_isRead_idx" ON "chat_messages"("conversationId", "isRead");

-- CreateIndex
CREATE INDEX "chat_messages_createdAt_idx" ON "chat_messages"("createdAt");

-- CreateIndex
CREATE INDEX "queues_ServiceID_Called_Missed_idx" ON "queues"("ServiceID", "Called", "Missed");

-- CreateIndex
CREATE INDEX "queues_user_id_CreatedDateTime_idx" ON "queues"("user_id", "CreatedDateTime");

-- CreateIndex
CREATE INDEX "users_last_credit_reset_idx" ON "users"("last_credit_reset");
