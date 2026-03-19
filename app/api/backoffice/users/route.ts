import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { createUserSchema } from '@/app/lib/validators/user';
import { hash } from 'bcrypt';
import { saltRounds } from '@/app/lib/utils/salt-rounds';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
  phone: true,
  createdAt: true,
  updatedAt: true,
  platformStaffs: {
    select: {
      role: true,
    },
  },
  ownedMerchants: true
} satisfies Prisma.UserSelect;

// 🟢 GET: List All Users with Pagination & Search
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const querySchema = z.object({
      search: z.string().optional(),
      isMerchantOwner: z
        .enum(['true', 'false'])
        .transform((v) => v === 'true')
        .optional(),
      isPlatformStaff: z
        .enum(['true', 'false'])
        .transform((v) => v === 'true')
        .optional(),
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    const { search, isMerchantOwner, isPlatformStaff, page, limit } =
      querySchema.parse({
        search: searchParams.get('search') || undefined,
        isMerchantOwner: searchParams.get('isMerchantOwner') || undefined,
        isPlatformStaff: searchParams.get('isPlatformStaff') || undefined,
        page: searchParams.get('page') || undefined,
        limit: searchParams.get('limit') || undefined,
      });

    const whereCondition: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(isMerchantOwner === true && {
        ownedMerchants: { some: { deletedAt: null } },
      }),
      ...(isMerchantOwner === false && {
        ownedMerchants: { none: { deletedAt: null } },
      }),
      ...(isPlatformStaff === true && {
        platformStaffs: { some: { isActive: true } },
      }),
      ...(isPlatformStaff === false && {
        platformStaffs: { none: { isActive: true } },
      }),
      ...(search && {
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where: whereCondition }),
      prisma.user.findMany({
        where: whereCondition,
        select: userSelect,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: users,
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

// 🟢 POST: Create User
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const validatedData = createUserSchema.parse(body);

    const passwordHash = validatedData.password
      ? await hash(validatedData.password, saltRounds)
      : null;

    const newUser = await prisma.$transaction(async (tx) => {
      // 1. Create User
      const user = await tx.user.create({
        data: {
          email: validatedData.email ?? null,
          phone: validatedData.phone ?? null,
          fullName: validatedData.fullName ?? null,
          passwordHash,
        },
        select: userSelect,
      });

      // 2. Assign Platform Roles (if provided)
      if (
        validatedData.platformRoleIds &&
        validatedData.platformRoleIds.length > 0
      ) {
        await tx.platformStaff.createMany({
          data: validatedData.platformRoleIds.map((roleId) => ({
            userId: user.id,
            platformRoleId: roleId,
          })),
        });
      }

      return user;
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
