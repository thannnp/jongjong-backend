import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import { updateSeatingSchema } from '@/app/lib/validators/seating';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = {
  params: Promise<{
    id: string;
    branchId: string;
    seatingId: string;
  }>;
};

// 🟢 GET: Get Seating by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, seatingId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(seatingId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const seating = await prisma.seating.findUnique({
      where: { id: seatingId, branchId },
      include: {
        images: {
          select: {
            id: true,
            imageUrl: true,
            sortOrder: true,
          },
          orderBy: { sortOrder: 'asc' },
        },
        bookingType: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    });

    if (!seating) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested seating does not exist.');
    }

    return NextResponse.json(seating);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update Seating
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, seatingId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(seatingId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const body = await request.json();
    const validatedData = updateSeatingSchema.parse(body);

    const updatedSeating = await prisma.seating.update({
      where: { id: seatingId, branchId },
      data: validatedData,
    });

    return NextResponse.json(updatedSeating);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete Seating
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId, seatingId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);
    uuidSchema.parse(seatingId);

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    await prisma.seating.delete({
      where: { id: seatingId, branchId },
    });

    return NextResponse.json({ message: 'Seating deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
