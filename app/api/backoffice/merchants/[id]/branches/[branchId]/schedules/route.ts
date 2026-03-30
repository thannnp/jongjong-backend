import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import {
  createBranchScheduleSchema,
  bulkUpsertBranchScheduleSchema,
  timeStringToDate,
  dateToTimeString,
} from '@/app/lib/validators/branch-schedule';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string }> };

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

// 🟢 GET: List all schedules for a branch (7 days)
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const schedules = await prisma.branchSchedule.findMany({
      where: { branchId },
      orderBy: { dayOfWeek: 'asc' },
    });

    return NextResponse.json({
      data: schedules.map(formatSchedule),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 POST: Create a single schedule for a branch
export async function POST(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const body = await request.json();
    const validatedData = createBranchScheduleSchema.parse(body);

    const schedule = await prisma.branchSchedule.create({
      data: {
        branchId,
        dayOfWeek: validatedData.dayOfWeek,
        openTime: timeStringToDate(validatedData.openTime),
        closeTime: timeStringToDate(validatedData.closeTime),
        lastBookingTime: validatedData.lastBookingTime
          ? timeStringToDate(validatedData.lastBookingTime)
          : null,
        isClosed: validatedData.isClosed,
      },
    });

    return NextResponse.json(formatSchedule(schedule), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PUT: Bulk upsert schedules for a branch (set multiple days at once)
export async function PUT(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const body = await request.json();
    const { schedules } = bulkUpsertBranchScheduleSchema.parse(body);

    // Upsert each schedule in a transaction
    const results = await prisma.$transaction(
      schedules.map((s) =>
        prisma.branchSchedule.upsert({
          where: {
            branchId_dayOfWeek: {
              branchId,
              dayOfWeek: s.dayOfWeek,
            },
          },
          update: {
            openTime: timeStringToDate(s.openTime),
            closeTime: timeStringToDate(s.closeTime),
            lastBookingTime: s.lastBookingTime
              ? timeStringToDate(s.lastBookingTime)
              : null,
            isClosed: s.isClosed,
          },
          create: {
            branchId,
            dayOfWeek: s.dayOfWeek,
            openTime: timeStringToDate(s.openTime),
            closeTime: timeStringToDate(s.closeTime),
            lastBookingTime: s.lastBookingTime
              ? timeStringToDate(s.lastBookingTime)
              : null,
            isClosed: s.isClosed,
          },
        }),
      ),
    );

    return NextResponse.json({
      data: results.map(formatSchedule),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
