-- RenameTable: seat_types -> seatings
ALTER TABLE "seat_types" RENAME TO "seatings";

-- RenameTable: seat_type_images -> seating_images
ALTER TABLE "seat_type_images" RENAME TO "seating_images";

-- RenameColumn: seat_type_id -> seating_id in seating_images
ALTER TABLE "seating_images" RENAME COLUMN "seat_type_id" TO "seating_id";

-- RenameIndex: seat_types indexes
ALTER INDEX "seat_types_branch_id_idx" RENAME TO "seatings_branch_id_idx";
ALTER INDEX "seat_types_booking_type_id_idx" RENAME TO "seatings_booking_type_id_idx";

-- RenameIndex: seat_type_images index
ALTER INDEX "seat_type_images_seat_type_id_idx" RENAME TO "seating_images_seating_id_idx";

-- RenamePrimaryKey
ALTER INDEX "seat_types_pkey" RENAME TO "seatings_pkey";
ALTER INDEX "seat_type_images_pkey" RENAME TO "seating_images_pkey";

-- RenameForeignKey: seatings
ALTER TABLE "seatings" RENAME CONSTRAINT "seat_types_branch_id_fkey" TO "seatings_branch_id_fkey";
ALTER TABLE "seatings" RENAME CONSTRAINT "seat_types_booking_type_id_fkey" TO "seatings_booking_type_id_fkey";

-- RenameForeignKey: seating_images
ALTER TABLE "seating_images" RENAME CONSTRAINT "seat_type_images_seat_type_id_fkey" TO "seating_images_seating_id_fkey";
