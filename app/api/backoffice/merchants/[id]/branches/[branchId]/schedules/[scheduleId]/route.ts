import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import {
  updateBranchScheduleSchema,
  timeStringToDate,
  dateToTimeString,
} from '@/app/lib/validators/branch-schedule';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = {
  params: Promise<{ id: string; branchId: string; scheduleId: string }>;
};

// ==================================================
// Helper: Format schedule for response
// ==================================================
function formatSchedule(schedule: {
  id: string;
  branchId: string;
  dayOfWeek: number;
  openTime: Date;
  closeTime: Date;
  lastBookingTime: Date | null;
  isClosed: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...schedule,
    openTime: dateToTimeString(schedule.openTime),
    closeTime: dateToTimeString(schedule.closeTime),
    lastBookingTime: schedule.lastBookingTime
      ? dateToTimeString(schedule.lastBookingTime)
      : null,
  };
}

// 🟢 GET: Get a specific schedule by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, scheduleId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(scheduleId);

    const schedule = await prisma.branchSchedule.findUnique({
      where: { id: scheduleId, branchId },
    });

    if (!schedule) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested schedule does not exist.');
    }

    return NextResponse.json(formatSchedule(schedule));
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update a specific schedule
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, scheduleId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(scheduleId);

    // Verify schedule exists and belongs to branch
    const existing = await prisma.branchSchedule.findUnique({
      where: { id: scheduleId, branchId },
    });

    if (!existing) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested schedule does not exist.');
    }

    const body = await request.json();
    const validatedData = updateBranchScheduleSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (validatedData.openTime !== undefined) {
      updateData.openTime = timeStringToDate(validatedData.openTime);
    }
    if (validatedData.closeTime !== undefined) {
      updateData.closeTime = timeStringToDate(validatedData.closeTime);
    }
    if (validatedData.lastBookingTime !== undefined) {
      updateData.lastBookingTime = validatedData.lastBookingTime
        ? timeStringToDate(validatedData.lastBookingTime)
        : null;
    }
    if (validatedData.isClosed !== undefined) {
      updateData.isClosed = validatedData.isClosed;
    }

    const updatedSchedule = await prisma.branchSchedule.update({
      where: { id: scheduleId },
      data: updateData,
    });

    return NextResponse.json(formatSchedule(updatedSchedule));
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete a specific schedule
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, scheduleId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(scheduleId);

    await prisma.branchSchedule.delete({
      where: { id: scheduleId, branchId },
    });

    return NextResponse.json({ message: 'Schedule deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
