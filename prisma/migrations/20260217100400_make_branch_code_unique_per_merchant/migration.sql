/*
  Warnings:

  - A unique constraint covering the columns `[merchant_id,code]` on the table `branches` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "branches_code_key";

-- CreateIndex
CREATE UNIQUE INDEX "branches_merchant_id_code_key" ON "branches"("merchant_id", "code");
