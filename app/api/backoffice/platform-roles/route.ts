import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { platformRoleSchema } from '@/app/lib/validators/platform-role';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

// 🟢 GET: List Roles
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // 1. Setup Schema
    const querySchema = z.object({
      search: z.string().optional(),

      // use z.coerce for string -> number
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(100).default(10),
    });

    // 2. Validate & Parse
    const { search, page, limit } = querySchema.parse({
      search: searchParams.get('search') || undefined,
      page: searchParams.get('page') || undefined,
      limit: searchParams.get('limit') || undefined,
    });

    // 3. where condition
    const whereCondition: Prisma.PlatformRoleWhereInput = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    // 4. Query
    const [total, rawRoles] = await prisma.$transaction([
      prisma.platformRole.count({ where: whereCondition }),
      prisma.platformRole.findMany({
        where: whereCondition,
        take: limit,
        skip: (page - 1) * limit,
        orderBy: { id: 'asc' },
        include: {
          permissions: {
            include: { permission: true },
          },
        },
      }),
    ]);

    // 5. Format Roles to return only permission slugs
    const formattedRoles = rawRoles.map((role) => ({
      ...role,

      permissions: role.permissions.map((p) => p.permission.slug),
    }));

    // 6. Response with Meta
    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      data: formattedRoles,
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

// 🟢 POST: Create Role + Assign Permissions
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, description, permissionIds } = platformRoleSchema.parse(body);

    // Create Logic with Relation
    const newRole = await prisma.platformRole.create({
      data: {
        name,
        description,
        // ถ้ามี permissionIds ส่งมา ให้สร้าง relation ทันที
        permissions:
          permissionIds && permissionIds.length > 0
            ? {
                create: permissionIds.map((pId) => ({
                  permissionId: pId,
                })),
              }
            : undefined,
      },
      include: {
        permissions: {
          include: { permission: true }, // Return permission details กลับไปให้ดูด้วย
        },
      },
    });

    // 5. Format Roles to return only permission slugs
    const formattedRoles = [newRole].map((role) => ({
      ...role,
      permissions: role.permissions.map((p) => p.permission.slug),
    }));

    return NextResponse.json(formattedRoles, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
