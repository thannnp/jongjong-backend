import { NextRequest, NextResponse } from 'next/server';
import { handleApiError } from '@/app/lib/utils/error-handler';
import {
  createMerchantWithExistingUser,
  createMerchantWithNewUser,
} from '@/app/api/backoffice/merchants/create-merchant';
import {
  createMerchantExistingUserSchema,
  createMerchantNewUserSchema,
} from '@/app/lib/validators/platform-merchant';
import { prisma } from '@/app/lib/db/client';
import { MerchantStatus } from '@/app/generated/prisma/enums';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

// 🟢 GET: List All Merchants with Pagination, Search & Status Filter
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Setup Schema
    const statuses = Object.values(MerchantStatus) as [string, ...string[]];

    const querySchema = z.object({
      status: z.enum(statuses).optional(),
      search: z.string().optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    // 2. Validate & Parse
    const { status, search, page, limit } = querySchema.parse({
      status: searchParams.get('status') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 3. Where condition
    const whereCondition: Prisma.MerchantWhereInput = {
      deletedAt: null,
      ...(status && { status: status as MerchantStatus }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { taxId: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    // 4. Query
    const [total, merchants] = await prisma.$transaction([
      prisma.merchant.count({ where: whereCondition }),
      prisma.merchant.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'desc' },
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
              isActive: true,
            },
          },
        },
      }),
    ]);

    // 5. Response with Meta
    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: merchants,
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
// 🟢 POST: Create New Merchant
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    console.log('Received Request Body:', body);

    // =================================================
    // CASE 1: Existing User (Body have userId)
    // =================================================
    if (body.userId) {
      // Validate zod schema for Existing User
      const data = createMerchantExistingUserSchema.parse(body);

      const result = await createMerchantWithExistingUser(data);
      return NextResponse.json(result, { status: 201 });
    }

    // =================================================
    // CASE 2: New User
    // =================================================
    // Validate zod schema for New User

    const data = createMerchantNewUserSchema.parse(body);

    const result = await createMerchantWithNewUser(data);
    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    // Handle Known Errors
    if (error instanceof Error && error.message === 'USER_ALREADY_EXISTS') {
      return NextResponse.json(
         {
          error: 'User Already Exists',
          message: 'A (email or phone) is already associated with an existing user.',
          code: 409,
        },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === 'USER_NOT_FOUND') {
      return NextResponse.json(
        {
          error: 'User Not Found',
          message: 'The specified user does not exist.',
          code: 404,
        },
        { status: 404 },
      );
    }

    return handleApiError(error);
  }
}
