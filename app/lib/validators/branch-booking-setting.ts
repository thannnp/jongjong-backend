import { z } from 'zod';

// ==================================================
// 1. Schema for [Upsert Branch Booking Setting] (PUT)
// ==================================================
export const upsertBranchBookingSettingSchema = z.object({
  slotIntervalMinutes: z.number().int().min(5).max(240).default(30),
  minAdvanceDays: z.number().int().min(0).default(0),
  maxAdvanceDays: z.number().int().min(1).max(365).default(30),
  maxBookingPerSlot: z.number().int().min(1).optional().nullable(),
  autoConfirm: z.boolean().default(false),
});

// ==================================================
// 2. Schema for [Update Branch Booking Setting] (PATCH)
// ==================================================
export const updateBranchBookingSettingSchema = z.object({
  slotIntervalMinutes: z.number().int().min(5).max(240).optional(),
  minAdvanceDays: z.number().int().min(0).optional(),
  maxAdvanceDays: z.number().int().min(1).max(365).optional(),
  maxBookingPerSlot: z.number().int().min(1).optional().nullable(),
  autoConfirm: z.boolean().optional(),
});

export type UpsertBranchBookingSettingInput = z.infer<typeof upsertBranchBookingSettingSchema>;
export type UpdateBranchBookingSettingInput = z.infer<typeof updateBranchBookingSettingSchema>;
