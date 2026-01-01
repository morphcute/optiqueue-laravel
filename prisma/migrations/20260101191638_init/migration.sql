-- CreateTable
CREATE TABLE "users" (
    "UserID" SERIAL NOT NULL,
    "Name" TEXT NOT NULL,
    "Username" TEXT NOT NULL,
    "Password" TEXT NOT NULL,
    "Email" TEXT NOT NULL,
    "Role" TEXT NOT NULL,
    "AssignedCounterID" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "LoggedIn" TEXT NOT NULL DEFAULT 'No',
    "reset_token" TEXT,
    "student_id" TEXT,
    "total_queues_created" INTEGER NOT NULL DEFAULT 0,
    "total_no_shows" INTEGER NOT NULL DEFAULT 0,
    "total_canceled" INTEGER NOT NULL DEFAULT 0,
    "is_suspended" BOOLEAN NOT NULL DEFAULT false,
    "suspended_until" TIMESTAMP(3),
    "suspension_reason" TEXT,
    "queue_credits" INTEGER NOT NULL DEFAULT 10,

    CONSTRAINT "users_pkey" PRIMARY KEY ("UserID")
);

-- CreateTable
CREATE TABLE "customers" (
    "CustomerID" SERIAL NOT NULL,
    "PhoneNumber" TEXT NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("CustomerID")
);

-- CreateTable
CREATE TABLE "department" (
    "departmentId" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "datecreated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,

    CONSTRAINT "department_pkey" PRIMARY KEY ("departmentId")
);

-- CreateTable
CREATE TABLE "services" (
    "ServiceID" SERIAL NOT NULL,
    "departmentId" INTEGER NOT NULL,
    "Name" TEXT NOT NULL,
    "DefaultNumber" INTEGER NOT NULL DEFAULT 0,
    "Prefix" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "Instructions" TEXT,
    "datecreated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "services_pkey" PRIMARY KEY ("ServiceID")
);

-- CreateTable
CREATE TABLE "counters" (
    "CountersID" SERIAL NOT NULL,
    "Name" TEXT NOT NULL,
    "AssignedService" INTEGER NOT NULL,
    "AssignedService1" INTEGER NOT NULL,
    "AssignedService2" INTEGER NOT NULL,
    "AssignedService3" INTEGER NOT NULL,
    "AssignedService4" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "counters_pkey" PRIMARY KEY ("CountersID")
);

-- CreateTable
CREATE TABLE "queues" (
    "QueueID" SERIAL NOT NULL,
    "ServiceID" INTEGER NOT NULL,
    "TransferredServiceID" INTEGER NOT NULL,
    "CustomerID" INTEGER NOT NULL,
    "TicketNumber" TEXT NOT NULL,
    "Called" INTEGER NOT NULL DEFAULT 0,
    "PreferredPrefix" TEXT NOT NULL,
    "TransferredTicket" INTEGER NOT NULL,
    "DefaultNumber" INTEGER NOT NULL,
    "Missed" INTEGER NOT NULL DEFAULT 0,
    "CreatedDateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "token" TEXT NOT NULL,
    "user_id" INTEGER,
    "created_from" TEXT DEFAULT 'station',
    "was_no_show" BOOLEAN NOT NULL DEFAULT false,
    "canceled_by_user" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "queues_pkey" PRIMARY KEY ("QueueID")
);

-- CreateTable
CREATE TABLE "calls" (
    "CallID" SERIAL NOT NULL,
    "QueueID" INTEGER NOT NULL,
    "CountersID" INTEGER NOT NULL,
    "UsersID" INTEGER NOT NULL,
    "CalledDateTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "AnnouncedDateTime" TIMESTAMP(3),

    CONSTRAINT "calls_pkey" PRIMARY KEY ("CallID")
);

-- CreateTable
CREATE TABLE "qr_scans" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "scanned" BOOLEAN NOT NULL DEFAULT false,
    "scanned_at" TIMESTAMP(3),

    CONSTRAINT "qr_scans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notice" (
    "id" SERIAL NOT NULL,
    "note" TEXT,
    "date" TIMESTAMP(3),

    CONSTRAINT "notice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "videos" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "isLoop" BOOLEAN NOT NULL DEFAULT false,
    "isSelected" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "videos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "abuse_logs" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "queue_id" INTEGER,
    "abuse_type" TEXT NOT NULL,
    "details" TEXT,
    "auto_detected" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "abuse_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "session_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "login_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL DEFAULT 'Welcome to OptiQueue',
    "description" TEXT NOT NULL DEFAULT 'Sign in to manage queues, counters, and analytics.',
    "backgroundUrl" TEXT NOT NULL DEFAULT 'https://images.pexels.com/photos/1181400/pexels-photo-1181400.jpeg',
    "bannerText" TEXT NOT NULL DEFAULT 'Smart, real-time queuing for modern schools.',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "login_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_student_id_key" ON "users"("student_id");

-- CreateIndex
CREATE INDEX "services_departmentId_idx" ON "services"("departmentId");

-- CreateIndex
CREATE INDEX "counters_AssignedService_idx" ON "counters"("AssignedService");

-- CreateIndex
CREATE UNIQUE INDEX "queues_token_key" ON "queues"("token");

-- CreateIndex
CREATE INDEX "queues_ServiceID_idx" ON "queues"("ServiceID");

-- CreateIndex
CREATE INDEX "queues_TransferredServiceID_idx" ON "queues"("TransferredServiceID");

-- CreateIndex
CREATE INDEX "queues_CustomerID_idx" ON "queues"("CustomerID");

-- CreateIndex
CREATE INDEX "calls_QueueID_idx" ON "calls"("QueueID");

-- CreateIndex
CREATE INDEX "calls_CountersID_idx" ON "calls"("CountersID");

-- CreateIndex
CREATE INDEX "calls_UsersID_idx" ON "calls"("UsersID");

-- CreateIndex
CREATE UNIQUE INDEX "qr_scans_token_key" ON "qr_scans"("token");

-- CreateIndex
CREATE INDEX "abuse_logs_user_id_idx" ON "abuse_logs"("user_id");

-- CreateIndex
CREATE INDEX "abuse_logs_abuse_type_idx" ON "abuse_logs"("abuse_type");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");

-- CreateIndex
CREATE INDEX "sessions_session_token_idx" ON "sessions"("session_token");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department"("departmentId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "counters" ADD CONSTRAINT "counters_AssignedService_fkey" FOREIGN KEY ("AssignedService") REFERENCES "services"("ServiceID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "queues" ADD CONSTRAINT "queues_ServiceID_fkey" FOREIGN KEY ("ServiceID") REFERENCES "services"("ServiceID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "queues" ADD CONSTRAINT "queues_TransferredServiceID_fkey" FOREIGN KEY ("TransferredServiceID") REFERENCES "services"("ServiceID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "queues" ADD CONSTRAINT "queues_CustomerID_fkey" FOREIGN KEY ("CustomerID") REFERENCES "customers"("CustomerID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "calls" ADD CONSTRAINT "calls_QueueID_fkey" FOREIGN KEY ("QueueID") REFERENCES "queues"("QueueID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "calls" ADD CONSTRAINT "calls_CountersID_fkey" FOREIGN KEY ("CountersID") REFERENCES "counters"("CountersID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "calls" ADD CONSTRAINT "calls_UsersID_fkey" FOREIGN KEY ("UsersID") REFERENCES "users"("UserID") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "abuse_logs" ADD CONSTRAINT "abuse_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("UserID") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abuse_logs" ADD CONSTRAINT "abuse_logs_queue_id_fkey" FOREIGN KEY ("queue_id") REFERENCES "queues"("QueueID") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("UserID") ON DELETE CASCADE ON UPDATE CASCADE;
