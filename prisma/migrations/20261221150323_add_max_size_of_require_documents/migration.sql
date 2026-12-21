/*
  Warnings:

  - Added the required column `maxSizeBytes` to the `document_requirements` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "document_requirements" ADD COLUMN     "maxSizeBytes" INTEGER NOT NULL;
