-- Add orderType to Order (delivery | pickup | pos). Other columns may already exist.
ALTER TABLE "Order" ADD COLUMN "orderType" TEXT DEFAULT 'delivery';
