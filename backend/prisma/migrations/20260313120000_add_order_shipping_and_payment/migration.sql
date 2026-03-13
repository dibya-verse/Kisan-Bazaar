-- AlterTable
ALTER TABLE "Order" ADD COLUMN "shippingAddressId" TEXT;
ALTER TABLE "Order" ADD COLUMN "paymentMethodId" TEXT;

-- CreateIndex (SQLite does not support adding FK via ALTER; Prisma handles relations in app)
-- Reference integrity for shippingAddressId -> Address(id) and paymentMethodId -> PaymentMethod(id) enforced in application layer.
