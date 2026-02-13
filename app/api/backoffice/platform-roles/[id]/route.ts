import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { updatePlatformRoleSchema } from '@/app/lib/validators/platform-role';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { z } from 'zod';

// Validate ID (Int)
const idSchema = z.coerce.number().int().positive();

type RouteContextPlatformRoles =
  RouteContext<'/api/backoffice/platform-roles/[id]'>;

// 🟢 GET: Get One (with Permissions)
export async function GET(
  request: NextRequest,
  ctx: RouteContextPlatformRoles,
) {
  try {
    const { id: paramsId } = await ctx.params;

    const id = idSchema.parse(paramsId);

    const role = await prisma.platformRole.findUnique({
      where: { id },
      include: {
        // ดึง permissions ออกมาด้วย และ join ไปเอา detail ของ permission
        permissions: {
          include: { permission: true },
        },
      },
    });

    if (!role)
      return NextResponse.json({ error: 'Role not found' }, { status: 404 });

    const formattedRole = {
      ...role,
      permissions: role.permissions.map((p) => p.permission),
    };

    return NextResponse.json(formattedRole);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 PATCH: Update Role & Sync Permissions
export async function PATCH(
  request: NextRequest,
  ctx: RouteContextPlatformRoles,
) {
  try {
    const { id: paramsId } = await ctx.params;

    const id = idSchema.parse(paramsId);

    const body = await request.json();

    const { name, description, permissionIds } =
      updatePlatformRoleSchema.parse(body);

    // Use a Prisma Transaction to ensure the role update and permission sync complete together.
    const updatedRole = await prisma.$transaction(async (tx) => {
      // 1. Update Role Info
      await tx.platformRole.update({
        where: { id },
        data: {
          name,
          description,
        },
      });

      // 2. Sync Permissions If permissionIds are sent.
      if (permissionIds) {
        // 2.1 Delete all existing permissions for this Role
        await tx.platformRolePermission.deleteMany({
          where: { platformRoleId: id },
        });

        // 2.2 Create new Permission (if array not empty)
        if (permissionIds.length > 0) {
          await tx.platformRolePermission.createMany({
            data: permissionIds.map((pId) => ({
              platformRoleId: id,
              permissionId: pId,
            })),
          });
        }
      }

      // Query Latest Role with Permissions
      const role = await tx.platformRole.findUnique({
        where: { id },
        include: {
          permissions: { include: { permission: true } },
        },
      });

      const formattedRole = {
        ...role,
        permissions: role?.permissions.map((p) => p.permission) || [],
      };
      return formattedRole;
    });
    return NextResponse.json(updatedRole);
  } catch (error) {
    return handleApiError(error);
  }
}

// 🟢 DELETE: Delete Role
export async function DELETE(
  request: NextRequest,
  ctx: RouteContextPlatformRoles,
) {
  try {
    const { id: paramsId } = await ctx.params;

    const id = idSchema.parse(paramsId);

    // 1. Check if any staff are assigned to this role
    const staffCount = await prisma.platformStaff.count({
      where: { platformRoleId: id },
    });

    // 2. If the role is currently in use, abort and return the assigned staff count.
    if (staffCount > 0) {
      return NextResponse.json(
        {
          error: 'Operation Forbidden',
          message: `Cannot delete this role because it is currently assigned to ${staffCount} staff member(s). Please reassign them to another role first.`,
          code: 'ROLE_IN_USE',
        },
        { status: 409 }, // 409 Conflict
      );
    }

    // 3. Delete Role
    await prisma.platformRole.delete({
      where: { id },
    });

    // Note: PlatformRolePermission records will be deleted automatically
    // due to onDelete: Cascade in the schema.

    return NextResponse.json({ message: 'Role deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
