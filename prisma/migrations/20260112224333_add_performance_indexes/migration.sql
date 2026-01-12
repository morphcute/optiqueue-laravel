-- 🚀 CRITICAL PERFORMANCE INDEXES FOR POSTGRESQL QUEUE SYSTEM
-- Fixed for Prisma's PascalCase column names
-- ================================================================================

-- ==========================================
-- 1. QUEUE TABLE INDEXES (MOST CRITICAL)
-- ==========================================

-- Index for finding next ticket to call (MOST IMPORTANT)
CREATE INDEX "idx_queue_next_ticket" 
ON "queues"(
  "ServiceID",
  "Called",
  "Missed",
  "canceled_by_user",
  "QueueID"
)
WHERE "Called" = 0 AND "Missed" = 0 AND "canceled_by_user" = false;

-- Partial index for today's tickets
CREATE INDEX "idx_queue_today_waiting" 
ON "queues"("CreatedDateTime", "QueueID")
WHERE "Called" = 0 AND "Missed" = 0 AND "canceled_by_user" = false;

-- Index for transferred tickets lookup
CREATE INDEX "idx_queue_transferred" 
ON "queues"(
  "TransferredServiceID",
  "TransferredTicket",
  "Called",
  "Missed",
  "QueueID"
)
WHERE "TransferredTicket" = 1;

-- Composite index for ticket lookup by prefix + number
CREATE INDEX "idx_queue_ticket_lookup" 
ON "queues"("PreferredPrefix", "TicketNumber");

-- Index for service status queries
CREATE INDEX "idx_queue_service_status" 
ON "queues"("ServiceID", "Called", "Missed", "CreatedDateTime");

-- Index for token-based lookups
CREATE INDEX "idx_queue_token" 
ON "queues"("token");

-- ==========================================
-- 2. CALL TABLE INDEXES
-- ==========================================

-- Index for display-calls query
CREATE INDEX "idx_call_counter_recent" 
ON "calls"("CountersID", "CalledDateTime" DESC);

-- Index for call statistics by user
CREATE INDEX "idx_call_user_stats" 
ON "calls"("UsersID", "CalledDateTime");

-- Index for queue relationship
CREATE INDEX "idx_call_queue" 
ON "calls"("QueueID");

-- ==========================================
-- 3. COUNTER TABLE INDEXES
-- ==========================================

-- Index for counter lookup with all assigned services
CREATE INDEX "idx_counter_services" 
ON "counters"(
  "CountersID",
  "AssignedService",
  "AssignedService1",
  "AssignedService2",
  "AssignedService3",
  "AssignedService4"
);

-- Index for break status queries
CREATE INDEX "idx_counter_break_status" 
ON "counters"("CountersID", "isOnBreak", "breakEndTime")
WHERE "isOnBreak" = true;

-- ==========================================
-- 4. SERVICE TABLE INDEXES
-- ==========================================

-- Index for department queries
CREATE INDEX "idx_service_department" 
ON "services"("departmentId", "status");

-- Index for active services
CREATE INDEX "idx_service_active" 
ON "services"("ServiceID", "status")
WHERE "status" = 'Active';

-- ==========================================
-- 5. USER/CUSTOMER INDEXES
-- ==========================================

-- Index for student ticket tracking
CREATE INDEX "idx_queue_user_tracking" 
ON "queues"("user_id", "CreatedDateTime")
WHERE "user_id" IS NOT NULL;

-- Index for user suspension checks
CREATE INDEX "idx_user_suspension" 
ON "users"("UserID", "is_suspended", "suspended_until")
WHERE "is_suspended" = true;