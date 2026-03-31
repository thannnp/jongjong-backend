import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import { updateBookingTypeSchema } from '@/app/lib/validators/booking-type';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string; bookingTypeId: string }> };

// 🟢 GET: Get BookingType by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, bookingTypeId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(bookingTypeId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const bookingType = await prisma.bookingType.findUnique({
      where: { id: bookingTypeId, branchId },
      include: {
        seatTypes: {
          select: {
            id: true,
            name: true,
            minCapacity: true,
            maxCapacity: true,
            totalTables: true,
            feeAmount: true,
            depositAmount: true,
            depositPercent: true,
            minimumSpend: true,
            status: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!bookingType) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested booking type does not exist.');
    }

    return NextResponse.json(bookingType);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update BookingType
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, bookingTypeId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(bookingTypeId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const body = await request.json();
    const validatedData = updateBookingTypeSchema.parse(body);

    const updatedBookingType = await prisma.bookingType.update({
      where: { id: bookingTypeId, branchId },
      data: validatedData,
    });

    return NextResponse.json(updatedBookingType);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete BookingType
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, bookingTypeId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(bookingTypeId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    await prisma.bookingType.delete({
      where: { id: bookingTypeId, branchId },
    });

    return NextResponse.json({ message: 'Booking type deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
