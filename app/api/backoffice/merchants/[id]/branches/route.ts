import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, ApiError } from '@/app/lib/utils/error-handler';
import { createBranchSchema } from '@/app/lib/validators/branch';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string }> };

// 🟢 GET: List Branches of a Merchant
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId } = await ctx.params;
    uuidSchema.parse(merchantId);

    const { searchParams } = new URL(request.url);

    const querySchema = z.object({
      search: z.string().optional(),
      isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    const { search, isActive, page, limit } = querySchema.parse({
      search: searchParams.get('search') || undefined,
      isActive: searchParams.get('isActive') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // Verify merchant exists and not soft-deleted
    const merchant = await prisma.merchant.findUnique({
      where: { id: merchantId, deletedAt: null },
      select: { id: true },
    });

    if (!merchant) {
       throw new ApiError(404, 'NOT_FOUND', 'The requested merchant does not exist.');
    }

    const whereCondition: Prisma.BranchWhereInput = {
      merchantId,
      ...(isActive !== undefined && { isActive }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { code: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [total, branches] = await prisma.$transaction([
      prisma.branch.count({ where: whereCondition }),
      prisma.branch.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { code: 'asc' },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: branches,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 POST: Create Branch
export async function POST(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId } = await ctx.params;
    uuidSchema.parse(merchantId);

    // Verify merchant exists and not soft-deleted
    const merchant = await prisma.merchant.findUnique({
      where: { id: merchantId, deletedAt: null },
      select: { id: true },
    });

    if (!merchant) {
       throw new ApiError(404, 'NOT_FOUND', 'The requested merchant does not exist.');
    }

    const body = await request.json();
    const validatedData = createBranchSchema.parse(body);

    const newBranch = await prisma.$transaction(async (tx) => {
      if (validatedData.isDefault) {
        await tx.branch.updateMany({
          where: { merchantId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.branch.create({
        data: {
          ...validatedData,
          merchantId,
        },
      });
    });

    return NextResponse.json(newBranch, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
