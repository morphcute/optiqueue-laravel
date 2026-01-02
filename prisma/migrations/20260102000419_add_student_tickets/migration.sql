-- CreateTable
CREATE TABLE "student_tickets" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "queueId" INTEGER NOT NULL,
    "ticketNumber" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "departmentName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "student_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "student_tickets_userId_idx" ON "student_tickets"("userId");

-- CreateIndex
CREATE INDEX "student_tickets_queueId_idx" ON "student_tickets"("queueId");

-- AddForeignKey
ALTER TABLE "student_tickets" ADD CONSTRAINT "student_tickets_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("UserID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_tickets" ADD CONSTRAINT "student_tickets_queueId_fkey" FOREIGN KEY ("queueId") REFERENCES "queues"("QueueID") ON DELETE RESTRICT ON UPDATE CASCADE;
