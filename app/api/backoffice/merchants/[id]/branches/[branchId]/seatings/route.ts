import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import { createSeatingSchema } from '@/app/lib/validators/seating';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

const uuidSchema = z.uuid();

type RouteContext = {
  params: Promise<{ id: string; branchId: string }>;
};

// 🟢 GET: List Seatings of a Branch
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    const { searchParams } = new URL(request.url);

    const querySchema = z.object({
      search: z.string().optional(),
      status: z.enum(['active', 'inactive']).optional(),
      bookingTypeId: z.string().uuid().optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    const { search, status, bookingTypeId, page, limit } = querySchema.parse({
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') || undefined,
      bookingTypeId: searchParams.get('bookingTypeId') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // Verify branch exists and belongs to merchant
    const branch = await prisma.branch.findUnique({
      where: { id: branchId, merchantId },
      select: { id: true },
    });

    if (!branch) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested branch does not exist.');
    }

    const whereCondition: Prisma.SeatingWhereInput = {
      branchId,
      ...(bookingTypeId && { bookingTypeId }),
      ...(status && { status }),
      ...(search && {
        name: { contains: search, mode: 'insensitive' },
      }),
    };

    const [total, seatings] = await prisma.$transaction([
      prisma.seating.count({ where: whereCondition }),
      prisma.seating.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'asc' },
        include: {
          bookingType: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          images: {
            select: {
              id: true,
              imageUrl: true,
              sortOrder: true,
            },
            orderBy: { sortOrder: 'asc' },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: seatings,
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

// 🟢 POST: Create Seating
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
    const { bookingTypeId, ...rest } = createSeatingSchema.parse(body);

    // Verify booking type exists and belongs to branch
    const bookingType = await prisma.bookingType.findUnique({
      where: { id: bookingTypeId, branchId },
      select: { id: true },
    });

    if (!bookingType) {
      return createErrorResponse(404, 'NOT_FOUND', 'The requested booking type does not exist.');
    }

    const seating = await prisma.seating.create({
      data: {
        ...rest,
        branchId,
        bookingTypeId,
      },
    });

    return NextResponse.json(seating, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
