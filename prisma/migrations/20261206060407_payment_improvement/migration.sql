/*
  Warnings:

  - You are about to drop the column `providerPaymentId` on the `payments` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[provider,txnId]` on the table `payments` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "payments_provider_providerPaymentId_key";

-- DropIndex
DROP INDEX "payments_txnId_key";

-- AlterTable
ALTER TABLE "payments" DROP COLUMN "providerPaymentId";

-- CreateIndex
CREATE INDEX "payments_txnId_idx" ON "payments"("txnId");

-- CreateIndex
CREATE UNIQUE INDEX "payments_provider_txnId_key" ON "payments"("provider", "txnId");
