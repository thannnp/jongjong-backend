import { z } from 'zod';

// ==================================================
// Shared Enums
// ==================================================
const bookingModelTypeEnum = z.enum(['FREE', 'BOOKING_FEE', 'DEPOSIT']);
const feePolicyEnum = z.enum(['DEDUCT_FROM_BILL', 'ADDITIONAL_FEE']);
const depositCalcTypeEnum = z.enum(['FIXED_AMOUNT', 'PERCENT']);

// ==================================================
// 1. Schema for [Create BookingType]
// ==================================================
export const createBookingTypeSchema = z
  .object({
    name: z.string().min(1, 'Booking type name is required'),
    type: bookingModelTypeEnum,

    // ── Model 2: Booking Fee ──
    defaultFeeAmount: z.number().min(0).optional().nullable(),
    feePolicy: feePolicyEnum.optional().nullable(),

    // ── Model 3: Deposit ──
    depositCalcType: depositCalcTypeEnum.optional().nullable(),
    defaultDepositAmount: z.number().min(0).optional().nullable(),
    defaultDepositPercent: z.number().min(0).max(100).optional().nullable(),

    // ── Refund & Cancellation (Model 2 & 3) ──
    isRefundable: z.boolean().default(false),
    freeCancelHours: z.number().int().min(0).optional().nullable(),
    cancelFeePercent: z.number().min(0).max(100).optional().nullable(),
    refundPolicy: z.string().optional().nullable(),

    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    // Booking Fee requires feePolicy and defaultFeeAmount
    if (data.type === 'BOOKING_FEE') {
      if (data.defaultFeeAmount == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'defaultFeeAmount is required when type is BOOKING_FEE',
          path: ['defaultFeeAmount'],
        });
      }
      if (data.feePolicy == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'feePolicy is required when type is BOOKING_FEE',
          path: ['feePolicy'],
        });
      }
    }

    // Deposit requires depositCalcType
    if (data.type === 'DEPOSIT') {
      if (data.depositCalcType == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'depositCalcType is required when type is DEPOSIT',
          path: ['depositCalcType'],
        });
      }
      if (data.depositCalcType === 'FIXED_AMOUNT' && data.defaultDepositAmount == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'defaultDepositAmount is required when depositCalcType is FIXED_AMOUNT',
          path: ['defaultDepositAmount'],
        });
      }
      if (data.depositCalcType === 'PERCENT' && data.defaultDepositPercent == null) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'defaultDepositPercent is required when depositCalcType is PERCENT',
          path: ['defaultDepositPercent'],
        });
      }
    }
  });

// ==================================================
// 2. Schema for [Update BookingType] (PATCH)
// ==================================================
export const updateBookingTypeSchema = z.object({
  name: z.string().min(1, 'Booking type name is required').optional(),
  type: bookingModelTypeEnum.optional(),

  // ── Model 2: Booking Fee ──
  defaultFeeAmount: z.number().min(0).optional().nullable(),
  feePolicy: feePolicyEnum.optional().nullable(),

  // ── Model 3: Deposit ──
  depositCalcType: depositCalcTypeEnum.optional().nullable(),
  defaultDepositAmount: z.number().min(0).optional().nullable(),
  defaultDepositPercent: z.number().min(0).max(100).optional().nullable(),

  // ── Refund & Cancellation (Model 2 & 3) ──
  isRefundable: z.boolean().optional(),
  freeCancelHours: z.number().int().min(0).optional().nullable(),
  cancelFeePercent: z.number().min(0).max(100).optional().nullable(),
  refundPolicy: z.string().optional().nullable(),

  isActive: z.boolean().optional(),
});

export type CreateBookingTypeInput = z.infer<typeof createBookingTypeSchema>;
export type UpdateBookingTypeInput = z.infer<typeof updateBookingTypeSchema>;
