import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { updateUserSchema } from '@/app/lib/validators/user';
import { z } from 'zod';
import { Prisma } from '@/app/generated/prisma/client';

const idSchema = z.uuid();

type RouteContext = { params: Promise<{ id: string }> };

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  avatarUrl: true,
  phone: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

// 🟢 GET: Get User by ID
export async function GET(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    idSchema.parse(id);

    const user = await prisma.user.findUnique({
      where: { id, deletedAt: null },
      select: {
        ...userSelect,
        platformStaffs: {
          where: { isActive: true },
          select: {
            role: {
              select: { id: true, name: true },
            },
          },
        },
        ownedMerchants: {
          where: { deletedAt: null },
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        {
          error: 'User not found',
          message: 'The requested user does not exist.',
          code: 404,
        },
        { status: 404 },
      );
    }

    return NextResponse.json(user);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟡 PATCH: Update User
export async function PATCH(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    idSchema.parse(id);

    const body = await request.json();
    const validatedData = updateUserSchema.parse(body);

    const { platformRoleIds, ...userFields } = validatedData;

    const updatedUser = await prisma.$transaction(async (tx) => {
      // 1. Update User fields
      const user = await tx.user.update({
        where: { id, deletedAt: null },
        data: userFields,
        select: userSelect,
      });

      // 2. Sync Platform Roles (if platformRoleIds is sent)
      if (platformRoleIds !== undefined) {
        // 2.1 Remove all existing roles
        await tx.platformStaff.deleteMany({ where: { userId: id } });

        // 2.2 Assign new roles (if array not empty)
        if (platformRoleIds.length > 0) {
          await tx.platformStaff.createMany({
            data: platformRoleIds.map((roleId) => ({
              userId: id,
              platformRoleId: roleId,
            })),
          });
        }
      }

      return user;
    });

    return NextResponse.json(updatedUser);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🔴 DELETE: Soft Delete User
export async function DELETE(request: NextRequest, ctx: RouteContext) {
  try {
    const { id } = await ctx.params;
    idSchema.parse(id);

    await prisma.user.update({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
