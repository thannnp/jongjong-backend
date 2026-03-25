-- CreateTable
CREATE TABLE "branch_schedules" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "open_time" TIME NOT NULL,
    "close_time" TIME NOT NULL,
    "last_booking_time" TIME,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_schedule_overrides" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "override_date" DATE NOT NULL,
    "label" TEXT,
    "open_time" TIME,
    "close_time" TIME,
    "last_booking_time" TIME,
    "is_closed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "branch_schedule_overrides_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch_booking_settings" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "slot_interval_minutes" INTEGER NOT NULL DEFAULT 30,
    "min_advance_days" INTEGER NOT NULL DEFAULT 0,
    "max_advance_days" INTEGER NOT NULL DEFAULT 30,
    "max_booking_per_slot" INTEGER,
    "auto_confirm" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_booking_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "booking_types" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fee_amount" DECIMAL(10,2),
    "deposit_amount" DECIMAL(10,2),
    "deposit_percent" DECIMAL(5,2),
    "cancellation_policy" TEXT,
    "free_cancel_hours" INTEGER,
    "cancel_fee_percent" DECIMAL(5,2),
    "refund_rules" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "booking_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_types" (
    "id" UUID NOT NULL,
    "branch_id" UUID NOT NULL,
    "booking_type_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "min_capacity" INTEGER NOT NULL,
    "max_capacity" INTEGER NOT NULL,
    "total_tables" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "seat_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_type_images" (
    "id" UUID NOT NULL,
    "seat_type_id" UUID NOT NULL,
    "image_url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seat_type_images_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "branch_schedules_branch_id_idx" ON "branch_schedules"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "branch_schedules_branch_id_day_of_week_key" ON "branch_schedules"("branch_id", "day_of_week");

-- CreateIndex
CREATE INDEX "branch_schedule_overrides_branch_id_idx" ON "branch_schedule_overrides"("branch_id");

-- CreateIndex
CREATE UNIQUE INDEX "branch_schedule_overrides_branch_id_override_date_key" ON "branch_schedule_overrides"("branch_id", "override_date");

-- CreateIndex
CREATE UNIQUE INDEX "branch_booking_settings_branch_id_key" ON "branch_booking_settings"("branch_id");

-- CreateIndex
CREATE INDEX "booking_types_branch_id_idx" ON "booking_types"("branch_id");

-- CreateIndex
CREATE INDEX "seat_types_branch_id_idx" ON "seat_types"("branch_id");

-- CreateIndex
CREATE INDEX "seat_types_booking_type_id_idx" ON "seat_types"("booking_type_id");

-- CreateIndex
CREATE INDEX "seat_type_images_seat_type_id_idx" ON "seat_type_images"("seat_type_id");

-- AddForeignKey
ALTER TABLE "branch_schedules" ADD CONSTRAINT "branch_schedules_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_schedule_overrides" ADD CONSTRAINT "branch_schedule_overrides_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "branch_booking_settings" ADD CONSTRAINT "branch_booking_settings_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "booking_types" ADD CONSTRAINT "booking_types_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_types" ADD CONSTRAINT "seat_types_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_types" ADD CONSTRAINT "seat_types_booking_type_id_fkey" FOREIGN KEY ("booking_type_id") REFERENCES "booking_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_type_images" ADD CONSTRAINT "seat_type_images_seat_type_id_fkey" FOREIGN KEY ("seat_type_id") REFERENCES "seat_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;
