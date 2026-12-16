-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "mediaId" TEXT;

-- AlterTable
ALTER TABLE "services" ADD COLUMN     "mediaId" TEXT;

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "services" ADD CONSTRAINT "services_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
