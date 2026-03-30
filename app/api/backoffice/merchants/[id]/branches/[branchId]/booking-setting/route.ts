import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import {
  upsertBranchBookingSettingSchema,
  updateBranchBookingSettingSchema,
} from '@/app/lib/validators/branch-booking-setting';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string }> };

// 🟢 GET: Get booking setting for a branch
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

    const setting = await prisma.branchBookingSetting.findUnique({
      where: { branchId },
    });

    if (!setting) {
      return createErrorResponse(404, 'NOT_FOUND', 'Booking setting has not been configured for this branch.');
    }

    return NextResponse.json(setting);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PUT: Create or replace booking setting for a branch (upsert)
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
    const validatedData = upsertBranchBookingSettingSchema.parse(body);

    const setting = await prisma.branchBookingSetting.upsert({
      where: { branchId },
      update: {
        slotIntervalMinutes: validatedData.slotIntervalMinutes,
        minAdvanceDays: validatedData.minAdvanceDays,
        maxAdvanceDays: validatedData.maxAdvanceDays,
        maxBookingPerSlot: validatedData.maxBookingPerSlot ?? null,
        autoConfirm: validatedData.autoConfirm,
      },
      create: {
        branchId,
        slotIntervalMinutes: validatedData.slotIntervalMinutes,
        minAdvanceDays: validatedData.minAdvanceDays,
        maxAdvanceDays: validatedData.maxAdvanceDays,
        maxBookingPerSlot: validatedData.maxBookingPerSlot ?? null,
        autoConfirm: validatedData.autoConfirm,
      },
    });

    return NextResponse.json(setting);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Partial update booking setting for a branch
export async function PATCH(request: NextRequest, ctx: RouteContext) {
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

    // Verify setting exists
    const existing = await prisma.branchBookingSetting.findUnique({
      where: { branchId },
    });

    if (!existing) {
      return createErrorResponse(404, 'NOT_FOUND', 'Booking setting has not been configured for this branch. Use PUT to create it first.');
    }

    const body = await request.json();
    const validatedData = updateBranchBookingSettingSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (validatedData.slotIntervalMinutes !== undefined) {
      updateData.slotIntervalMinutes = validatedData.slotIntervalMinutes;
    }
    if (validatedData.minAdvanceDays !== undefined) {
      updateData.minAdvanceDays = validatedData.minAdvanceDays;
    }
    if (validatedData.maxAdvanceDays !== undefined) {
      updateData.maxAdvanceDays = validatedData.maxAdvanceDays;
    }
    if (validatedData.maxBookingPerSlot !== undefined) {
      updateData.maxBookingPerSlot = validatedData.maxBookingPerSlot;
    }
    if (validatedData.autoConfirm !== undefined) {
      updateData.autoConfirm = validatedData.autoConfirm;
    }

    const updatedSetting = await prisma.branchBookingSetting.update({
      where: { branchId },
      data: updateData,
    });

    return NextResponse.json(updatedSetting);
  } catch (error) {
    return handleApiError(error);
  }
}
