-- AlterTable
ALTER TABLE "Coupon" ADD COLUMN "farmerId" TEXT;

-- CreateIndex
CREATE INDEX "Coupon_farmerId_idx" ON "Coupon"("farmerId");
