import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, createErrorResponse } from '@/app/lib/utils/error-handler';
import { createBookingTypeSchema } from '@/app/lib/validators/booking-type';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';
import { BookingModelType } from '@/app/generated/prisma/enums';

const uuidSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string; branchId: string }> };

// 🟢 GET: List BookingTypes of a Branch
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id: merchantId, branchId } = await ctx.params;
    uuidSchema.parse(merchantId);
    uuidSchema.parse(branchId);

    const { searchParams } = new URL(request.url);

    const querySchema = z.object({
      search: z.string().optional(),
      type: z.enum(['FREE', 'BOOKING_FEE', 'DEPOSIT']).optional(),
      isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    const { search, type, isActive, page, limit } = querySchema.parse({
      search: searchParams.get('search') || undefined,
      type: searchParams.get('type') || undefined,
      isActive: searchParams.get('isActive') || undefined,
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

    const whereCondition: Prisma.BookingTypeWhereInput = {
      branchId,
      ...(type && { type: type as BookingModelType }),
      ...(isActive !== undefined && { isActive }),
      ...(search && {
        name: { contains: search, mode: 'insensitive' },
      }),
    };

    const [total, bookingTypes] = await prisma.$transaction([
      prisma.bookingType.count({ where: whereCondition }),
      prisma.bookingType.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'desc' },
        include: {
          seatTypes: {
            select: {
              id: true,
              name: true,
              minCapacity: true,
              maxCapacity: true,
              totalTables: true,
              status: true,
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: bookingTypes,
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

// 🟢 POST: Create BookingType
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
    const validatedData = createBookingTypeSchema.parse(body);

    const bookingType = await prisma.bookingType.create({
      data: {
        ...validatedData,
        branchId,
      },
    });

    return NextResponse.json(bookingType, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
