import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import {
  updateBranchScheduleOverrideSchema,
  dateStringToDate,
  dateToDateString,
} from '@/app/lib/validators/branch-schedule-override';
import { dateToTimeString, timeStringToDate } from '@/app/lib/validators/branch-schedule';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = {
  params: Promise<{ id: string; branchId: string; overrideId: string }>;
};

// ==================================================
// Helper: Format override for response
// ==================================================
function formatOverride(override: {
  id: string;
  branchId: string;
  overrideDate: Date;
  label: string | null;
  openTime: Date | null;
  closeTime: Date | null;
  lastBookingTime: Date | null;
  isClosed: boolean;
  createdAt: Date;
}) {
  return {
    ...override,
    overrideDate: dateToDateString(override.overrideDate),
    openTime: override.openTime ? dateToTimeString(override.openTime) : null,
    closeTime: override.closeTime ? dateToTimeString(override.closeTime) : null,
    lastBookingTime: override.lastBookingTime
      ? dateToTimeString(override.lastBookingTime)
      : null,
  };
}

// 🟢 GET: Get a specific schedule override by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, overrideId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(overrideId);

    const override = await prisma.branchScheduleOverride.findUnique({
      where: { id: overrideId, branchId },
    });

    if (!override) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested schedule override does not exist.');
    }

    return NextResponse.json(formatOverride(override));
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update a specific schedule override
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, overrideId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(overrideId);

    // Verify override exists and belongs to branch
    const existing = await prisma.branchScheduleOverride.findUnique({
      where: { id: overrideId, branchId },
    });

    if (!existing) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested schedule override does not exist.');
    }

    const body = await request.json();
    const validatedData = updateBranchScheduleOverrideSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (validatedData.overrideDate !== undefined) {
      updateData.overrideDate = dateStringToDate(validatedData.overrideDate);
    }
    if (validatedData.label !== undefined) {
      updateData.label = validatedData.label;
    }
    if (validatedData.openTime !== undefined) {
      updateData.openTime = validatedData.openTime
        ? timeStringToDate(validatedData.openTime)
        : null;
    }
    if (validatedData.closeTime !== undefined) {
      updateData.closeTime = validatedData.closeTime
        ? timeStringToDate(validatedData.closeTime)
        : null;
    }
    if (validatedData.lastBookingTime !== undefined) {
      updateData.lastBookingTime = validatedData.lastBookingTime
        ? timeStringToDate(validatedData.lastBookingTime)
        : null;
    }
    if (validatedData.isClosed !== undefined) {
      updateData.isClosed = validatedData.isClosed;
    }

    const updatedOverride = await prisma.branchScheduleOverride.update({
      where: { id: overrideId },
      data: updateData,
    });

    return NextResponse.json(formatOverride(updatedOverride));
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete a specific schedule override
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, overrideId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(overrideId);

    await prisma.branchScheduleOverride.delete({
      where: { id: overrideId, branchId },
    });

    return NextResponse.json({ message: 'Schedule override deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
