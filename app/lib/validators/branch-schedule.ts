import { z } from 'zod';

// Helper: validate time string "HH:mm" format
const timeString = z.string().regex(/^\d{2}:\d{2}$/, 'Time must be in HH:mm format');

// ==================================================
// 1. Schema for [Create Branch Schedule]
// ==================================================
export const createBranchScheduleSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6), // 0=Monday ... 6=Sunday
  openTime: timeString,
  closeTime: timeString,
  lastBookingTime: timeString.optional().nullable(),
  isClosed: z.boolean().default(false),
});

// ==================================================
// 2. Schema for [Update Branch Schedule] (PATCH)
// ==================================================
export const updateBranchScheduleSchema = z.object({
  openTime: timeString.optional(),
  closeTime: timeString.optional(),
  lastBookingTime: timeString.optional().nullable(),
  isClosed: z.boolean().optional(),
});

// ==================================================
// 3. Schema for [Bulk Upsert Branch Schedules] (PUT)
// ==================================================
export const bulkUpsertBranchScheduleSchema = z.object({
  schedules: z
    .array(createBranchScheduleSchema)
    .min(1)
    .max(7)
    .refine(
      (items) => {
        const days = items.map((i) => i.dayOfWeek);
        return new Set(days).size === days.length;
      },
      { message: 'Duplicate dayOfWeek values are not allowed' },
    ),
});

export type CreateBranchScheduleInput = z.infer<typeof createBranchScheduleSchema>;
export type UpdateBranchScheduleInput = z.infer<typeof updateBranchScheduleSchema>;
export type BulkUpsertBranchScheduleInput = z.infer<typeof bulkUpsertBranchScheduleSchema>;

// ==================================================
// Helper: Convert "HH:mm" string to Date for Prisma @db.Time()
// ==================================================
export function timeStringToDate(time: string): Date {
  const [hours, minutes] = time.split(':').map(Number);
  const date = new Date(1970, 0, 1, hours, minutes, 0, 0);
  return date;
}

// ==================================================
// Helper: Convert Date (from Prisma @db.Time()) to "HH:mm"
// ==================================================
export function dateToTimeString(date: Date): string {
  const d = new Date(date);
  return d.toISOString().slice(11, 16);
}
