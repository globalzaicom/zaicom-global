/*
  Warnings:

  - You are about to drop the column `orderId` on the `checkout_details` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[checkoutId]` on the table `orders` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `checkoutId` to the `orders` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "checkout_details" DROP CONSTRAINT "checkout_details_orderId_fkey";

-- DropIndex
DROP INDEX "checkout_details_orderId_key";

-- AlterTable
ALTER TABLE "checkout_details" DROP COLUMN "orderId";

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "checkoutId" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "orders_checkoutId_key" ON "orders"("checkoutId");

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_checkoutId_fkey" FOREIGN KEY ("checkoutId") REFERENCES "checkout_details"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
