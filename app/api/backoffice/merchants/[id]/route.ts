import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { z } from 'zod';
import { updateMerchantSchema } from '@/app/lib/validators/platform-merchant';
import { MerchantStatus } from '@/app/generated/prisma/enums';

const idSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string }> };

// 🟢 GET: Get Merchant by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;

    // Validate ID is UUID
    idSchema.parse(id);

    const merchant = await prisma.merchant.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        taxId: true,
        logoUrl: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        owner: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        branches: {
          select: {
            id: true,
            code: true,
            name: true,
            locationAddress: true,
            phoneContact: true,
            isActive: true,
            createdAt: true,
          },
          orderBy: { code: 'asc' },
        },
      },
    });

    if (!merchant) {
      return NextResponse.json(
        {
          error: 'Merchant not found',
          message: 'The requested merchant does not exist.',
          code: 404,
        },
        { status: 404 },
      );
    }

    return NextResponse.json(merchant);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update Merchant
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;

    // Validate ID is UUID
    idSchema.parse(id);

    const body = await request.json();

    // Validate body (all fields optional)
    const validatedData = updateMerchantSchema.parse(body);

    const updatedMerchant = await prisma.merchant.update({
      where: { id },
      data: {
        ...validatedData,
        status: validatedData.status
          ? (validatedData.status as MerchantStatus)
          : undefined,
      },
      select: {
        id: true,
        name: true,
        taxId: true,
        logoUrl: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(updatedMerchant);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete Merchant
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;

    // Validate ID is UUID
    idSchema.parse(id);

    await prisma.merchant.update({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({ message: 'Merchant deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
