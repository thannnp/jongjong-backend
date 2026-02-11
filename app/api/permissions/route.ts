import { NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { PermissionScope } from '@/app/generated/prisma/enums';
import { z } from 'zod';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { Prisma } from '@/app/generated/prisma/client';

// 🟢 GET: ALL Permissions
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawScope = searchParams.get('scope');
    const rawSlug = searchParams.get('slug');

    const scopes = Object.values(PermissionScope) as [string, ...string[]];

    // 1. Schema
    const querySchema = z.object({
      scope: z.enum(scopes).optional(),
      slug: z
        .string('Slug parameter is required')
        .min(1, 'Slug cannot be empty'),
    });

    // 2. Validate
    const validParams = querySchema.parse({
      scope: rawScope || undefined,
      slug: rawSlug || undefined,
    });

    // 3.Query Condition
    const whereCondition: Prisma.PermissionWhereInput = {
      // 💡 Tip: ถ้าอยากค้นหาแบบบางส่วน (Search) ให้ใช้: { contains: validParams.slug, mode: 'insensitive' }
      slug: { contains: validParams.slug, mode: 'insensitive' },

      // Scope เป็น Optional ใช้ Spread operator เพื่อใส่เฉพาะเมื่อมีค่า
      ...(validParams.scope && { scope: validParams.scope as PermissionScope }),
    };

    const permissions = await prisma.permission.findMany({
      where: whereCondition,
      orderBy: { id: 'asc' },
    });

    return NextResponse.json(permissions);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 POST: Create new Permission
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { scope, slug, name, description } = body;

    // Validation เบื้องต้น
    if (!scope || !slug || !name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 },
      );
    }

    // Create
    const newPermission = await prisma.permission.create({
      data: {
        scope,
        slug,
        name,
        description,
      },
    });

    return NextResponse.json(newPermission, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // The .code property can be accessed in a type-safe manner
      if (error.code === 'P2002') {
        return NextResponse.json(
          { error: 'Slug already exists' },
          { status: 409 },
        );
      }
    }
    return NextResponse.json(
      { error: 'Failed to create permission' },
      { status: 500 },
    );
    // เช็คกรณี Slug ซ้ำ (Unique constraint)
  }
}
