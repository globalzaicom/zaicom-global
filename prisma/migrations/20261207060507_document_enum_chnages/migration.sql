/*
  Warnings:

  - The values [CUSTOMER_UPLOAD,MERCHANT_DELIVERABLE] on the enum `OrderDocumentType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "OrderDocumentType_new" AS ENUM ('CUSTOMER_DOCUMENT', 'SUPPORTING_DOCUMENT', 'SERVICE_DELIVERABLE', 'INVOICE', 'INTERNAL_DOCUMENT');
ALTER TABLE "public"."order_documents" ALTER COLUMN "type" DROP DEFAULT;
ALTER TABLE "order_documents" ALTER COLUMN "type" TYPE "OrderDocumentType_new" USING ("type"::text::"OrderDocumentType_new");
ALTER TYPE "OrderDocumentType" RENAME TO "OrderDocumentType_old";
ALTER TYPE "OrderDocumentType_new" RENAME TO "OrderDocumentType";
DROP TYPE "public"."OrderDocumentType_old";
ALTER TABLE "order_documents" ALTER COLUMN "type" SET DEFAULT 'CUSTOMER_DOCUMENT';
COMMIT;

-- AlterTable
ALTER TABLE "order_documents" ALTER COLUMN "type" SET DEFAULT 'CUSTOMER_DOCUMENT';
