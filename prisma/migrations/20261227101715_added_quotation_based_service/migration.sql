-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('FLAT', 'QUOTATION', 'QUANTITY');

-- CreateEnum
CREATE TYPE "CallbackReason" AS ENUM ('QUOTATION', 'MERCHANT_REGISTRATION', 'GENERAL_QUERY', 'ORDER_SUPPORT', 'OTHER');

-- CreateEnum
CREATE TYPE "CallbackStatus" AS ENUM ('PENDING', 'SCHEDULED', 'FOLLOW_UP', 'COMPLETED', 'CANCELLED', 'UNREACHABLE');

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "quantity" INTEGER NOT NULL DEFAULT 1,
ALTER COLUMN "priceId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "type" "ServiceType" NOT NULL DEFAULT 'FLAT';

-- CreateTable
CREATE TABLE "callback_requests" (
    "id" TEXT NOT NULL,
    "requestNumber" SERIAL NOT NULL,
    "reason" "CallbackReason" NOT NULL,
    "status" "CallbackStatus" NOT NULL DEFAULT 'PENDING',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "businessName" TEXT,
    "message" TEXT,
    "preferredAt" TIMESTAMP(3),
    "requesterId" TEXT,
    "serviceId" TEXT,
    "orderId" TEXT,
    "assignedToId" TEXT,
    "internalNotes" TEXT,
    "nextCallAt" TIMESTAMP(3),
    "lastCalledAt" TIMESTAMP(3),
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "callback_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "callback_requests_requestNumber_key" ON "callback_requests"("requestNumber");

-- CreateIndex
CREATE INDEX "callback_requests_status_createdAt_idx" ON "callback_requests"("status", "createdAt");

-- CreateIndex
CREATE INDEX "callback_requests_reason_status_createdAt_idx" ON "callback_requests"("reason", "status", "createdAt");

-- CreateIndex
CREATE INDEX "callback_requests_assignedToId_status_nextCallAt_idx" ON "callback_requests"("assignedToId", "status", "nextCallAt");

-- CreateIndex
CREATE INDEX "callback_requests_requesterId_createdAt_idx" ON "callback_requests"("requesterId", "createdAt");

-- CreateIndex
CREATE INDEX "callback_requests_phone_createdAt_idx" ON "callback_requests"("phone", "createdAt");

-- CreateIndex
CREATE INDEX "callback_requests_serviceId_idx" ON "callback_requests"("serviceId");

-- CreateIndex
CREATE INDEX "callback_requests_orderId_idx" ON "callback_requests"("orderId");

-- AddForeignKey
ALTER TABLE "callback_requests" ADD CONSTRAINT "callback_requests_requesterId_fkey" FOREIGN KEY ("requesterId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "callback_requests" ADD CONSTRAINT "callback_requests_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "services"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "callback_requests" ADD CONSTRAINT "callback_requests_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "callback_requests" ADD CONSTRAINT "callback_requests_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
