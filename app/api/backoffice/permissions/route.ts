import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { PermissionScope } from '@/app/generated/prisma/enums';
import { z } from 'zod';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { Prisma } from '@/app/generated/prisma/client';
import { permissionSchema } from '@/app/lib/validators/permission';

// 🟢 GET: List All with Pagination & Search
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Setup Schema
    const scopes = Object.values(PermissionScope) as [string, ...string[]];

    const querySchema = z.object({
      scope: z.enum(scopes).optional(),
      search: z.string().optional(),

      // use z.coerce for string -> number
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    // 2. Validate & Parse
    const { scope, search, page, limit } = querySchema.parse({
      scope: searchParams.get('scope') || undefined,
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 3. where condition
    const whereCondition: Prisma.PermissionWhereInput = {
      ...(scope && { scope: scope as PermissionScope }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { slug: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    // 4. Query
    const [total, permissions] = await prisma.$transaction([
      prisma.permission.count({ where: whereCondition }),
      prisma.permission.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { id: 'asc' },
      }),
    ]);

    // 5. Response with Meta
    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: permissions,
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

// 🟢 POST: Create Permission
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // 1. Validate Body
    const validatedData = permissionSchema.parse(body);

    // 2. Create
    const newPermission = await prisma.permission.create({
      data: {
        ...validatedData,
        scope: validatedData.scope as PermissionScope,
      },
    });

    return NextResponse.json(newPermission, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
