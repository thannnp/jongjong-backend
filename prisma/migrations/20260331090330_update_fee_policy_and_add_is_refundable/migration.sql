/*
  Warnings:

  - The values [DEDUCTIBLE,NON_REFUNDABLE] on the enum `FeePolicy` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `sort_order` on the `seat_types` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "FeePolicy_new" AS ENUM ('DEDUCT_FROM_BILL', 'ADDITIONAL_FEE');
ALTER TABLE "booking_types" ALTER COLUMN "fee_policy" TYPE "FeePolicy_new" USING ("fee_policy"::text::"FeePolicy_new");
ALTER TYPE "FeePolicy" RENAME TO "FeePolicy_old";
ALTER TYPE "FeePolicy_new" RENAME TO "FeePolicy";
DROP TYPE "public"."FeePolicy_old";
COMMIT;

-- AlterTable
ALTER TABLE "booking_types" ADD COLUMN     "is_refundable" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "seat_types" DROP COLUMN "sort_order";
