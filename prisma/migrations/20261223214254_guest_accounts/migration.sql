-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isAnonymous" BOOLEAN DEFAULT false;

-- CreateIndex
CREATE INDEX "User_isAnonymous_createdAt_idx" ON "User"("isAnonymous", "createdAt");
