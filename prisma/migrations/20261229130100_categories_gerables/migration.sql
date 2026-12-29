/*
  Warnings:

  - You are about to drop the column `confirmedType` on the `documents` table. All the data in the column will be lost.
  - You are about to drop the column `proposedType` on the `documents` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "documents" DROP COLUMN "confirmedType",
DROP COLUMN "proposedType",
ADD COLUMN     "confirmedCategoryId" UUID,
ADD COLUMN     "proposedCategoryId" UUID;

-- DropEnum
DROP TYPE "DocumentType";

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "strongKeywords" TEXT[],
    "weakKeywords" TEXT[],

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_code_key" ON "categories"("code");

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_proposedCategoryId_fkey" FOREIGN KEY ("proposedCategoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_confirmedCategoryId_fkey" FOREIGN KEY ("confirmedCategoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;
