import { z } from 'zod';

// ==================================================
// 1. Schema for [Create Branch]
// ==================================================
export const createBranchSchema = z.object({
  code: z.string().min(1, 'Branch code is required'),
  name: z.string().min(1, 'Branch name is required'),
  locationAddress: z.string().optional(),
  phoneContact: z.string().optional(),
  isDefault: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

// ==================================================
// 2. Schema for [Update Branch] (PATCH)
// ==================================================
export const updateBranchSchema = z.object({
  code: z.string().min(1, 'Branch code is required').optional(),
  name: z.string().min(1, 'Branch name is required').optional(),
  locationAddress: z.string().optional().nullable(),
  phoneContact: z.string().optional().nullable(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;
export type UpdateBranchInput = z.infer<typeof updateBranchSchema>;
