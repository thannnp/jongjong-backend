import { z } from 'zod';

// Helper: validate time string "HH:mm" format
const timeString = z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:mm format');

// Helper: validate date string "YYYY-MM-DD" format
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

// ==================================================
// 1. Schema for [Create Branch Schedule Override]
// ==================================================
export const createBranchScheduleOverrideSchema = z.object({
  overrideDate: dateString,
  label: z.string().max(255).optional().nullable(),
  openTime: timeString.optional().nullable(),
  closeTime: timeString.optional().nullable(),
  lastBookingTime: timeString.optional().nullable(),
  isClosed: z.boolean().default(false),
});

// ==================================================
// 2. Schema for [Update Branch Schedule Override] (PATCH)
// ==================================================
export const updateBranchScheduleOverrideSchema = z.object({
  overrideDate: dateString.optional(),
  label: z.string().max(255).optional().nullable(),
  openTime: timeString.optional().nullable(),
  closeTime: timeString.optional().nullable(),
  lastBookingTime: timeString.optional().nullable(),
  isClosed: z.boolean().optional(),
});

// ==================================================
// 3. Schema for [Bulk Upsert Branch Schedule Overrides] (PUT)
// ==================================================
export const bulkUpsertBranchScheduleOverrideSchema = z.object({
  overrides: z
    .array(createBranchScheduleOverrideSchema)
    .min(1)
    .refine(
      (items) => {
        const dates = items.map((i) => i.overrideDate);
        return new Set(dates).size === dates.length;
      },
      { message: 'Duplicate overrideDate values are not allowed' },
    ),
});

export type CreateBranchScheduleOverrideInput = z.infer<typeof createBranchScheduleOverrideSchema>;
export type UpdateBranchScheduleOverrideInput = z.infer<typeof updateBranchScheduleOverrideSchema>;
export type BulkUpsertBranchScheduleOverrideInput = z.infer<typeof bulkUpsertBranchScheduleOverrideSchema>;

// ==================================================
// Helper: Convert "YYYY-MM-DD" string to Date for Prisma @db.Date
// ==================================================
export function dateStringToDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// ==================================================
// Helper: Convert Date (from Prisma @db.Date) to "YYYY-MM-DD"
// ==================================================
export function dateToDateString(date: Date): string {
  const d = new Date(date);
  return d.toISOString().slice(0, 10);
}
