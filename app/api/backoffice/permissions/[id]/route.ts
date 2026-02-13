import { NextResponse, NextRequest } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { PermissionScope } from '@/app/generated/prisma/enums';
import { updatePermissionSchema } from '@/app/lib/validators/permission';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { z } from 'zod';

// Helper for Validate ID is number
const idSchema = z.coerce.number().int().positive();

type RouteContextPermission = RouteContext<'/api/backoffice/permissions/[id]'>;

// 🟢 GET: Get Permission by ID
export async function GET(request: NextRequest, ctx: RouteContextPermission) {
  try {
    const { id: paramsId } = await ctx.params;

    // Validate ID
    const id = idSchema.parse(paramsId);

    const permission = await prisma.permission.findUnique({
      where: { id },
    });

    if (!permission) {
      return NextResponse.json(
        {
          error: 'Permission not found',
          message: 'The requested permission does not exist.',
          code: 404,
        },
        { status: 404 },
      );
    }

    return NextResponse.json(permission);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 PATCH: Update Permission
export async function PATCH(request: NextRequest, ctx: RouteContextPermission) {
  try {
    const { id: paramsId } = await ctx.params;
    // Validate ID
    const id = idSchema.parse(paramsId);
    const body = await request.json();

    // 1. Validate Body (partial schema)
    const validatedData = updatePermissionSchema.parse(body);

    // 2. Update
    const updatedPermission = await prisma.permission.update({
      where: { id },
      data: {
        ...validatedData,
        // if sended scope you must cast type
        scope: validatedData.scope
          ? (validatedData.scope as PermissionScope)
          : undefined,
      },
    });

    return NextResponse.json(updatedPermission);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 DELETE: Remove Permission
export async function DELETE(
  request: NextRequest,
  ctx: RouteContextPermission,
) {
  try {
    const { id: paramsId } = await ctx.params;
    const id = idSchema.parse(paramsId);

    await prisma.permission.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Permission deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
