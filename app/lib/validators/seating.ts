import { z } from 'zod';

// ==================================================
// 1. Schema for [Create Seating]
// ==================================================
export const createSeatingSchema = z.object({
  bookingTypeId: z.string().uuid('Invalid booking type ID'),
  name: z.string().min(1, 'Seating name is required'),
  minCapacity: z.number().int().min(1, 'Minimum capacity must be at least 1'),
  maxCapacity: z.number().int().min(1, 'Maximum capacity must be at least 1'),
  totalTables: z.number().int().min(0, 'Total tables must be at least 0'),

  // ── Per-seating pricing overrides (null = Use default from BookingType)
  feeAmount: z.number().min(0).optional().nullable(),
  depositAmount: z.number().min(0).optional().nullable(),
  depositPercent: z.number().min(0).max(100).optional().nullable(),
  minimumSpend: z.number().min(0).optional().nullable(),

  status: z.enum(['active', 'inactive']).default('active'),
}).refine((data) => data.maxCapacity >= data.minCapacity, {
  message: 'maxCapacity must be greater than or equal to minCapacity',
  path: ['maxCapacity'],
});

// ==================================================
// 2. Schema for [Update Seating] (PATCH)
// ==================================================
export const updateSeatingSchema = z.object({
  name: z.string().min(1, 'Seating name is required').optional(),
  minCapacity: z.number().int().min(1).optional(),
  maxCapacity: z.number().int().min(1).optional(),
  totalTables: z.number().int().min(0).optional(),

  // ── Per-seating pricing overrides (null = Use default from BookingType)
  feeAmount: z.number().min(0).optional().nullable(),
  depositAmount: z.number().min(0).optional().nullable(),
  depositPercent: z.number().min(0).max(100).optional().nullable(),
  minimumSpend: z.number().min(0).optional().nullable(),

  status: z.enum(['active', 'inactive']).optional(),
});

export type CreateSeatingInput = z.infer<typeof createSeatingSchema>;
export type UpdateSeatingInput = z.infer<typeof updateSeatingSchema>;
