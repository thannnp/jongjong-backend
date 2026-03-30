import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import {
  createBranchScheduleOverrideSchema,
  bulkUpsertBranchScheduleOverrideSchema,
  dateStringToDate,
  dateToDateString,
} from '@/app/lib/validators/branch-schedule-override';
import { dateToTimeString, timeStringToDate } from '@/app/lib/validators/branch-schedule';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string }> };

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

// 🟢 GET: List all schedule overrides for a branch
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

    const overrides = await prisma.branchScheduleOverride.findMany({
      where: { branchId },
      orderBy: { overrideDate: 'asc' },
    });

    return NextResponse.json({
      data: overrides.map(formatOverride),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 POST: Create a single schedule override for a branch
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
    const validatedData = createBranchScheduleOverrideSchema.parse(body);

    const override = await prisma.branchScheduleOverride.create({
      data: {
        branchId,
        overrideDate: dateStringToDate(validatedData.overrideDate),
        label: validatedData.label ?? null,
        openTime: validatedData.openTime
          ? timeStringToDate(validatedData.openTime)
          : null,
        closeTime: validatedData.closeTime
          ? timeStringToDate(validatedData.closeTime)
          : null,
        lastBookingTime: validatedData.lastBookingTime
          ? timeStringToDate(validatedData.lastBookingTime)
          : null,
        isClosed: validatedData.isClosed,
      },
    });

    return NextResponse.json(formatOverride(override), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PUT: Bulk upsert schedule overrides for a branch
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
    const { overrides } = bulkUpsertBranchScheduleOverrideSchema.parse(body);

    // Upsert each override in a transaction
    const results = await prisma.$transaction(
      overrides.map((o) =>
        prisma.branchScheduleOverride.upsert({
          where: {
            branchId_overrideDate: {
              branchId,
              overrideDate: dateStringToDate(o.overrideDate),
            },
          },
          update: {
            label: o.label ?? null,
            openTime: o.openTime ? timeStringToDate(o.openTime) : null,
            closeTime: o.closeTime ? timeStringToDate(o.closeTime) : null,
            lastBookingTime: o.lastBookingTime
              ? timeStringToDate(o.lastBookingTime)
              : null,
            isClosed: o.isClosed,
          },
          create: {
            branchId,
            overrideDate: dateStringToDate(o.overrideDate),
            label: o.label ?? null,
            openTime: o.openTime ? timeStringToDate(o.openTime) : null,
            closeTime: o.closeTime ? timeStringToDate(o.closeTime) : null,
            lastBookingTime: o.lastBookingTime
              ? timeStringToDate(o.lastBookingTime)
              : null,
            isClosed: o.isClosed,
          },
        }),
      ),
    );

    return NextResponse.json({
      data: results.map(formatOverride),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
