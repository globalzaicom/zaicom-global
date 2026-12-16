/*
  Warnings:

  - A unique constraint covering the columns `[txnId]` on the table `payments` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[provider,providerPaymentId]` on the table `payments` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "payments_provider_txnId_key";

-- DropIndex
DROP INDEX "payments_txnId_idx";

-- AlterTable
ALTER TABLE "payments" ADD COLUMN     "providerPaymentId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "payments_txnId_key" ON "payments"("txnId");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_providerPaymentId_key" ON "payments"("provider", "providerPaymentId");
