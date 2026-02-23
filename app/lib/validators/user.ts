import { z } from 'zod';

// ==================================================
// 1. Schema for [Create User]
// ==================================================
export const createUserSchema = z.object({
  email: z.email('Invalid email format').optional(),
  phone: z.string().min(9, 'Phone number must be at least 9 characters').optional(),
  fullName: z.string().min(1, 'Full name is required').optional(),
  password: z.string().min(6, 'Password must be at least 6 characters').optional(),
  platformRoleIds: z.array(z.number().int().positive()).optional(),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone is required',
  path: ['email'],
});

// ==================================================
// 2. Schema for [Update User] (PATCH)
// ==================================================
export const updateUserSchema = z.object({
  email: z.email('Invalid email format').optional().nullable(),
  phone: z.string().min(9, 'Phone number must be at least 9 characters').optional().nullable(),
  fullName: z.string().min(1, 'Full name is required').optional().nullable(),
  avatarUrl: z.string().url('Invalid URL format').optional().nullable(),
  platformRoleIds: z.array(z.number().int().positive()).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
