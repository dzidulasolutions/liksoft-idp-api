-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('invoice', 'receipt', 'id_card', 'other');

-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "confirmedType" "DocumentType",
ADD COLUMN     "proposedKeywords" TEXT[],
ADD COLUMN     "proposedType" "DocumentType";
