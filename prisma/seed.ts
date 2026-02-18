import { PermissionScope } from '../app/generated/prisma/client';

import { prisma } from '../app/lib/db/client';

import { saltRounds } from '@/app/lib/utils/salt-rounds';

import { hash } from 'bcrypt';

async function main() {
  console.log('🌱 Starting seed...');

  // ==========================================
  // 1. Create Permissions
  // ==========================================
  // menu permission (merchant, merchant_owner)
  const permissionsList = [
    { slug: 'menu.admin', name: 'Access Admin Menu' },
    { slug: 'menu.merchant_owner', name: 'Access Merchant Owner Menu' },
    { slug: 'menu.merchant', name: 'Access Merchant Menu' },
    { slug: 'menu.dashboard', name: 'Access Dashboard' },
  ];

  console.log('--- Seeding Permissions ---');
  for (const perm of permissionsList) {
    await prisma.permission.upsert({
      where: { slug: perm.slug },
      update: {},
      create: {
        slug: perm.slug,
        name: perm.name,
        scope: PermissionScope.PLATFORM,
        description: `Permission for ${perm.slug}`,
      },
    });
  }
  console.log(`✅ Verified ${permissionsList.length} permissions`);

  // ==========================================
  // 2. Create Platform Role (super_admin)
  // ==========================================
  console.log('--- Seeding Role: super_admin ---');

  const roleName = 'super_admin';

  // Check if role exists
  let superAdminRole = await prisma.platformRole.findFirst({
    where: { name: roleName },
  });

  if (!superAdminRole) {
    superAdminRole = await prisma.platformRole.create({
      data: {
        name: roleName,
        description: 'Super Administrator with full access',
      },
    });
    console.log(`✅ Role created: ${roleName}`);
  } else {
    console.log(`ℹ️ Role already exists: ${roleName}`);
  }

  // ==========================================
  // 3. Assign Permissions to Role
  // ==========================================
  console.log('--- Linking Permissions to Role ---');

  const allPermissions = await prisma.permission.findMany({
    where: {
      slug: { in: permissionsList.map((p) => p.slug) },
    },
  });

  for (const perm of allPermissions) {
    await prisma.platformRolePermission.upsert({
      where: {
        platformRoleId_permissionId: {
          platformRoleId: superAdminRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        platformRoleId: superAdminRole.id,
        permissionId: perm.id,
      },
    });
  }

  // ==========================================
  // 4. Create Super_admin User
  // ==========================================
  console.log('--- Seeding User ---');

  const email = 'super_admin@topcloud.co';
  const rawPassword = 'admin1234'; // default password
  const passwordHash = await hash(rawPassword, saltRounds);

  const user = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      fullName: 'Super Admin',
      passwordHash,
      // providers: {
      //   create: {
      //     provider: AuthProvider.EMAIL,
      //     providerUid: email,
      //   },
      // },
    },
  });
  console.log(`✅ User verified: ${email}`);

  // ==========================================
  // 5. Assign User as Platform Staff
  // ==========================================
  console.log('--- Assigning Staff Role ---');

  const existingStaff = await prisma.platformStaff.findFirst({
    where: {
      userId: user.id,
      platformRoleId: superAdminRole.id, // ผูกกับ Role ID ที่เป็น super_admin
    },
  });

  if (!existingStaff) {
    await prisma.platformStaff.create({
      data: {
        userId: user.id,
        platformRoleId: superAdminRole.id,
        isActive: true,
      },
    });
    console.log(`✅ Assigned ${email} as ${roleName}`);
  } else {
    console.log(`ℹ️ User is already assigned to ${roleName}`);
  }

  console.log('🌱 Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
