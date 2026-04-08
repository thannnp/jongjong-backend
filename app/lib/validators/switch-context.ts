import { z } from 'zod';

const platformContextSchema = z.object({
  type: z.literal('PLATFORM'),
});

const merchantOwnerContextSchema = z.object({
  type: z.literal('MERCHANT_OWNER'),
  merchantId: z.string().uuid('Invalid merchantId'),
  branchId: z.string().uuid('Invalid branchId'),
});

const branchStaffContextSchema = z.object({
  type: z.literal('BRANCH_STAFF'),
  branchId: z.string().uuid('Invalid branchId'),
});

export const switchContextSchema = z.discriminatedUnion('type', [
  platformContextSchema,
  merchantOwnerContextSchema,
  branchStaffContextSchema,
]);

export type SwitchContextInput = z.infer<typeof switchContextSchema>;
