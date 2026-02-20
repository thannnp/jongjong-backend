import { z } from 'zod';
import { MerchantStatus } from '@/app/generated/prisma/enums';

const merchantStatuses = Object.values(MerchantStatus) as [string, ...string[]];

// ==================================================
// Shared Schema 
// ==================================================
const merchantBaseSchema = z.object({
  merchantName: z.string().min(1, "Merchant name is required"),
  taxId: z.string().optional(),
  status: z.enum(merchantStatuses, "Status must be 'ACTIVE', 'SUSPENDED', or 'PENDING'").default(MerchantStatus.ACTIVE),
  
  // Branch Info (Optional Defaults)
  branchName: z.string().default("Main Branch (Headquarter)"),
  branchCode: z.string().default("0001"),
  locationAddress: z.string().optional(), 
  phoneContact: z.string().optional(),   
});

// ==================================================
// 1. Schema for [New User]
// ==================================================
export const createMerchantNewUserSchema = merchantBaseSchema.extend({
  // User Info
  email: z.email("Invalid email format"),
  phone: z.string().min(9, "Phone number is required"),
  fullName: z.string().min(1, "Full name is required"),
  
  // Password
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string().min(6, "Confirm Password is required"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// ==================================================
// 2. Schema for [Existing User]
// ==================================================
export const createMerchantExistingUserSchema = merchantBaseSchema.extend({
  userId: z.uuid("Invalid User ID format"),
});

export type CreateMerchantNewUserInput = z.infer<typeof createMerchantNewUserSchema>;
export type CreateMerchantExistingUserInput = z.infer<typeof createMerchantExistingUserSchema>;

// ==================================================
// 3. Schema for [Update Merchant] (PATCH)
// ==================================================
export const updateMerchantSchema = z.object({
  name: z.string().min(1, 'Merchant name is required').optional(),
  taxId: z.string().optional(),
  logoUrl: z.string().url('Invalid URL format').optional().nullable(),
  status: z.enum(merchantStatuses, "Status must be 'ACTIVE', 'SUSPENDED', or 'PENDING'").optional(),
});

export type UpdateMerchantInput = z.infer<typeof updateMerchantSchema>;