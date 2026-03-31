/*
  Warnings:

  - You are about to drop the column `cancellation_policy` on the `booking_types` table. All the data in the column will be lost.
  - You are about to drop the column `deposit_amount` on the `booking_types` table. All the data in the column will be lost.
  - You are about to drop the column `deposit_percent` on the `booking_types` table. All the data in the column will be lost.
  - You are about to drop the column `fee_amount` on the `booking_types` table. All the data in the column will be lost.
  - You are about to drop the column `refund_rules` on the `booking_types` table. All the data in the column will be lost.
  - You are about to drop the column `auto_confirm` on the `branch_booking_settings` table. All the data in the column will be lost.
  - Changed the type of `type` on the `booking_types` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "BookingModelType" AS ENUM ('FREE', 'BOOKING_FEE', 'DEPOSIT');

-- CreateEnum
CREATE TYPE "FeePolicy" AS ENUM ('DEDUCTIBLE', 'NON_REFUNDABLE');

-- CreateEnum
CREATE TYPE "DepositCalcType" AS ENUM ('FIXED_AMOUNT', 'PERCENT');

-- AlterTable: booking_types - add new columns
ALTER TABLE "booking_types"
ADD COLUMN "default_deposit_amount" DECIMAL(10,2),
ADD COLUMN "default_deposit_percent" DECIMAL(5,2),
ADD COLUMN "default_fee_amount" DECIMAL(10,2),
ADD COLUMN "deposit_calc_type" "DepositCalcType",
ADD COLUMN "fee_policy" "FeePolicy",
ADD COLUMN "refund_policy" TEXT;

-- Migrate data from old columns to new columns
UPDATE "booking_types" SET
  "default_fee_amount" = "fee_amount",
  "default_deposit_amount" = "deposit_amount",
  "default_deposit_percent" = "deposit_percent",
  "refund_policy" = COALESCE("cancellation_policy", "refund_rules");

-- Convert type column: cast existing string values to enum
-- Map: 'free' -> FREE, 'booking_fee' -> BOOKING_FEE, 'deposit' -> DEPOSIT
ALTER TABLE "booking_types"
ALTER COLUMN "type" TYPE "BookingModelType"
USING (
  CASE "type"
    WHEN 'free' THEN 'FREE'::"BookingModelType"
    WHEN 'booking_fee' THEN 'BOOKING_FEE'::"BookingModelType"
    WHEN 'deposit' THEN 'DEPOSIT'::"BookingModelType"
    ELSE 'FREE'::"BookingModelType"
  END
);

-- Drop old columns
ALTER TABLE "booking_types"
DROP COLUMN "cancellation_policy",
DROP COLUMN "deposit_amount",
DROP COLUMN "deposit_percent",
DROP COLUMN "fee_amount",
DROP COLUMN "refund_rules";

-- AlterTable
ALTER TABLE "branch_booking_settings" DROP COLUMN "auto_confirm";

-- AlterTable
ALTER TABLE "seat_types"
ADD COLUMN "deposit_amount" DECIMAL(10,2),
ADD COLUMN "deposit_percent" DECIMAL(5,2),
ADD COLUMN "fee_amount" DECIMAL(10,2),
ADD COLUMN "minimum_spend" DECIMAL(10,2);
