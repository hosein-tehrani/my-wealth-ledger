-- Fund lifecycle: ACTIVE -> CANCELLED | COMPLETED (both terminal).
-- Funds are never deleted; the timestamps below make the terminal event auditable.
ALTER TABLE "Fund" ADD COLUMN "cancelledAt" DATETIME;
ALTER TABLE "Fund" ADD COLUMN "completedAt" DATETIME;
