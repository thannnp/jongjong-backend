import { NextResponse } from 'next/server';

import { prisma } from '../../lib/db/client';

export async function getUser() {
  try {
    // ---------------------------------------------------------
    // 1. Mock fetching User ID from Session (Authentication)
    // ---------------------------------------------------------

    // Hard Code Super Admin for testing
    const TEST_EMAIL = 'super_admin@topcloud.co';

    // ---------------------------------------------------------
    // 2. Query data from Database (Nested Relation)
    // ---------------------------------------------------------
    const user = await prisma.user.findUnique({
      where: { email: TEST_EMAIL },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        // Fetch Platform Staff data (position in admin system)
        platformStaffs: {
          where: { isActive: true }, // Only take active records
          include: {
            role: {
              include: {
                // Fetch Permission through junction table
                permissions: {
                  include: {
                    permission: true, // Get actual Permission data (slug)
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // ---------------------------------------------------------
    // 3. Transform Data (format data for easy use)
    // ---------------------------------------------------------

    // Combine all permissions from all roles that user has (in case of multiple roles in the future)
    // Expected result: ['menu.admin', 'menu.dashboard', ...]
    const permissions = user.platformStaffs.flatMap((staff) =>
      staff.role.permissions.map((p) => p.permission.slug),
    );

    // Also fetch role names (e.g., 'super_admin')
    const roles = user.platformStaffs.map((staff) => staff.role.name);

    const responseData = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      roles: roles, // ['super_admin']
      permissions: permissions, // ['menu.admin', 'menu.dashboard', ...]
    };

    return NextResponse.json(responseData);
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    );
  }
}


