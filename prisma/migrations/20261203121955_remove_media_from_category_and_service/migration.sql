/*
  Warnings:

  - You are about to drop the column `mediaId` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `mediaId` on the `services` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "categories" DROP CONSTRAINT "categories_mediaId_fkey";

-- DropForeignKey
ALTER TABLE "services" DROP CONSTRAINT "services_mediaId_fkey";

-- AlterTable
ALTER TABLE "categories" DROP COLUMN "mediaId";

-- AlterTable
ALTER TABLE "services" DROP COLUMN "mediaId";
