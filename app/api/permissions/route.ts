import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { PermissionScope } from '@/app/generated/prisma/enums';
import { z } from 'zod';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { Prisma } from '@/app/generated/prisma/client';
import { permissionSchema } from '@/app/lib/validators/permission';

// 🟢 GET: List All (Optional Filter by Scope)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawScope = searchParams.get('scope');

    // Validate Query Params (Optional)
    const scopes = Object.values(PermissionScope) as [string, ...string[]];
    const querySchema = z.object({
      scope: z.enum(scopes).optional(),
    });

    const validParams = querySchema.parse({
      scope: rawScope || undefined,
    });

    // Build Query
    const whereCondition: Prisma.PermissionWhereInput = {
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
