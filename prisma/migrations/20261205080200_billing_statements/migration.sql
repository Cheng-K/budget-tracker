-- AlterTable
ALTER TABLE "PaymentMethod" ADD COLUMN     "isCreditCard" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "BillingStatement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paymentMethodId" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingStatement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BillingStatement_userId_startDate_endDate_idx" ON "BillingStatement"("userId", "startDate", "endDate");

-- CreateIndex
CREATE UNIQUE INDEX "BillingStatement_userId_paymentMethodId_startDate_endDate_key" ON "BillingStatement"("userId", "paymentMethodId", "startDate", "endDate");

-- AddForeignKey
ALTER TABLE "BillingStatement" ADD CONSTRAINT "BillingStatement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingStatement" ADD CONSTRAINT "BillingStatement_paymentMethodId_fkey" FOREIGN KEY ("paymentMethodId") REFERENCES "PaymentMethod"("id") ON DELETE CASCADE ON UPDATE CASCADE;
