import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { verifyToken } from '@/app/lib/utils/jwt';
import { handleApiError } from '@/app/lib/utils/error-handler';

// 🟢 GET: Get permissions of the authenticated user
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.slice('Bearer '.length).trim();

    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized', message: 'Token is required.' },
        { status: 401 },
      );
    }

    const payload = verifyToken(token);

    // Query user with roles and permissions
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        platformStaffs: {
          where: { isActive: true },
          select: {
            role: {
              select: {
                id: true,
                name: true,
                permissions: {
                  select: {
                    permission: {
                      select: {
                        id: true,
                        slug: true,
                        name: true,
                        scope: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Not Found', message: 'User not found.' },
        { status: 404 },
      );
    }

    // Flatten: collect unique permission slugs from all roles
    const permissionSlugs = new Set<string>();

    for (const staff of user.platformStaffs) {
      for (const rp of staff.role.permissions) {
        permissionSlugs.add(rp.permission.slug);
      }
    }

    return NextResponse.json({
      permissions: Array.from(permissionSlugs),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
