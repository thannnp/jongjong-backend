import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, ApiError } from '@/app/lib/utils/error-handler';
import { updateBranchSchema } from '@/app/lib/validators/branch';
import { z } from 'zod';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string }> };

// 🟢 GET: Get Branch by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
    });

    if (!branch) {
       throw new ApiError(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    return NextResponse.json(branch);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update Branch
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    const body = await request.json();
    const validatedData = updateBranchSchema.parse(body);

    const updatedBranch = await prisma.$transaction(async (tx) => {
      if (validatedData.isDefault) {
        await tx.branch.updateMany({
          where: { merchantId, isDefault: true, id: { not: branchId } },
          data: { isDefault: false },
        });
      }

      return tx.branch.update({
        where: { id: branchId, merchantId },
        data: validatedData,
      });
    });

    return NextResponse.json(updatedBranch);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Delete Branch
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    await prisma.branch.delete({
      where: { id: branchId, merchantId },
    });

    return NextResponse.json({ message: 'Branch deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
