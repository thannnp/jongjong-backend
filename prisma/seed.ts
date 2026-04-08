import { BookingModelType, MerchantStatus, PermissionScope } from '../app/generated/prisma/client';

import { prisma } from '../app/lib/db/client';

import { saltRounds } from '@/app/lib/utils/salt-rounds';

import { hash } from 'bcrypt';

type UpsertDelegate = {
  upsert: (args: unknown) => Promise<unknown>;
};

type FindFirstCreateDelegate = {
  findFirst: (args: unknown) => Promise<{ id: string } | null>;
  create: (args: unknown) => Promise<{ id: string }>;
};

async function main() {
  console.log('🌱 Starting seed...');
  const prismaExt = prisma as typeof prisma & {
    branchBookingSetting: UpsertDelegate;
    branchSchedule: UpsertDelegate;
    branchScheduleOverride: UpsertDelegate;
    bookingType: FindFirstCreateDelegate;
    seating: FindFirstCreateDelegate;
  };

  // ==========================================
  // 1. Create Permissions
  // ==========================================
  const permissionsList = [
    // PLATFORM scope — admin-level permissions
    { slug: 'menu.admin', name: 'Access Admin Menu', scope: PermissionScope.PLATFORM },
    { slug: 'menu.dashboard', name: 'Access Dashboard', scope: PermissionScope.PLATFORM },

    // MERCHANT scope — merchant/branch-level permissions
    { slug: 'menu.merchant_owner', name: 'Access Merchant Owner Menu', scope: PermissionScope.MERCHANT },
    { slug: 'menu.merchant', name: 'Access Merchant Menu', scope: PermissionScope.MERCHANT },
  ];

  console.log('--- Seeding Permissions ---');
  for (const perm of permissionsList) {
    await prisma.permission.upsert({
      where: { slug: perm.slug },
      update: { scope: perm.scope },
      create: {
        slug: perm.slug,
        name: perm.name,
        scope: perm.scope,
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
      scope: PermissionScope.PLATFORM,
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
  // 3.5 Create PlatformRole: OWNER (MERCHANT scope)
  // ==========================================
  console.log('--- Seeding Role: OWNER (MERCHANT) ---');

  let ownerRole = await prisma.platformRole.findFirst({
    where: { name: 'OWNER', scope: PermissionScope.MERCHANT },
  });

  if (!ownerRole) {
    ownerRole = await prisma.platformRole.create({
      data: {
        name: 'OWNER',
        scope: PermissionScope.MERCHANT,
        description: 'Merchant Owner with full merchant-level access',
      },
    });
    console.log('✅ Role created: OWNER (MERCHANT)');
  } else {
    console.log('ℹ️ Role already exists: OWNER (MERCHANT)');
  }

  const merchantPermissions = await prisma.permission.findMany({
    where: { scope: PermissionScope.MERCHANT },
  });

  for (const perm of merchantPermissions) {
    await prisma.platformRolePermission.upsert({
      where: {
        platformRoleId_permissionId: {
          platformRoleId: ownerRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        platformRoleId: ownerRole.id,
        permissionId: perm.id,
      },
    });
  }
  console.log(`✅ Assigned ${merchantPermissions.length} MERCHANT permissions to OWNER role`);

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

  // ==========================================
  // 6. Create Demo Merchant and Branch
  // ==========================================
  console.log('--- Seeding Demo Merchant & Branch ---');

  let merchant = await prisma.merchant.findFirst({
    where: {
      ownerUserId: user.id,
      name: 'TopCloud Demo Merchant',
    },
  });

  if (!merchant) {
    merchant = await prisma.merchant.create({
      data: {
        ownerUserId: user.id,
        name: 'TopCloud Demo Merchant',
        status: MerchantStatus.ACTIVE,
      },
    });
    console.log('✅ Demo merchant created');
  } else {
    console.log('ℹ️ Demo merchant already exists');
  }

  let branch = await prisma.branch.findFirst({
    where: {
      merchantId: merchant.id,
      code: 'BKK-001',
    },
  });

  if (!branch) {
    branch = await prisma.branch.create({
      data: {
        merchantId: merchant.id,
        code: 'BKK-001',
        name: 'TopCloud Bangkok Branch',
        locationAddress: 'Bangkok, Thailand',
        phoneContact: '020000000',
        isActive: true,
      },
    });
    console.log('✅ Demo branch created');
  } else {
    console.log('ℹ️ Demo branch already exists');
  }

  // ==========================================
  // 7. Seed Branch Booking Configuration
  // ==========================================
  console.log('--- Seeding Branch Booking Configuration ---');

  const time = (hhmm: string) => new Date(`1970-01-01T${hhmm}:00.000Z`);

  await prismaExt.branchBookingSetting.upsert({
    where: { branchId: branch.id },
    update: {
      slotIntervalMinutes: 30,
      minAdvanceDays: 0,
      maxAdvanceDays: 30,
      maxBookingPerSlot: 5,
    },
    create: {
      branchId: branch.id,
      slotIntervalMinutes: 30,
      minAdvanceDays: 0,
      maxAdvanceDays: 30,
      maxBookingPerSlot: 5,
    },
  });

  const weeklySchedules = [
    { dayOfWeek: 0, openTime: '10:00', closeTime: '22:00', lastBookingTime: '21:00', isClosed: false },
    { dayOfWeek: 1, openTime: '10:00', closeTime: '22:00', lastBookingTime: '21:00', isClosed: false },
    { dayOfWeek: 2, openTime: '10:00', closeTime: '22:00', lastBookingTime: '21:00', isClosed: false },
    { dayOfWeek: 3, openTime: '10:00', closeTime: '22:00', lastBookingTime: '21:00', isClosed: false },
    { dayOfWeek: 4, openTime: '10:00', closeTime: '23:00', lastBookingTime: '22:00', isClosed: false },
    { dayOfWeek: 5, openTime: '10:00', closeTime: '23:00', lastBookingTime: '22:00', isClosed: false },
    { dayOfWeek: 6, openTime: '10:00', closeTime: '20:00', lastBookingTime: '19:00', isClosed: false },
  ];

  for (const schedule of weeklySchedules) {
    await prismaExt.branchSchedule.upsert({
      where: {
        branchId_dayOfWeek: {
          branchId: branch.id,
          dayOfWeek: schedule.dayOfWeek,
        },
      },
      update: {
        openTime: time(schedule.openTime),
        closeTime: time(schedule.closeTime),
        lastBookingTime: time(schedule.lastBookingTime),
        isClosed: schedule.isClosed,
      },
      create: {
        branchId: branch.id,
        dayOfWeek: schedule.dayOfWeek,
        openTime: time(schedule.openTime),
        closeTime: time(schedule.closeTime),
        lastBookingTime: time(schedule.lastBookingTime),
        isClosed: schedule.isClosed,
      },
    });
  }

  const scheduleOverrides = [
    {
      overrideDate: new Date('2026-12-31T00:00:00.000Z'),
      label: 'New Year Eve Extended Hours',
      openTime: '10:00',
      closeTime: '23:59',
      lastBookingTime: '22:59',
      isClosed: false,
    },
    {
      overrideDate: new Date('2027-01-01T00:00:00.000Z'),
      label: 'New Year Holiday',
      openTime: null,
      closeTime: null,
      lastBookingTime: null,
      isClosed: true,
    },
  ];

  for (const override of scheduleOverrides) {
    await prismaExt.branchScheduleOverride.upsert({
      where: {
        branchId_overrideDate: {
          branchId: branch.id,
          overrideDate: override.overrideDate,
        },
      },
      update: {
        label: override.label,
        openTime: override.openTime ? time(override.openTime) : null,
        closeTime: override.closeTime ? time(override.closeTime) : null,
        lastBookingTime: override.lastBookingTime ? time(override.lastBookingTime) : null,
        isClosed: override.isClosed,
      },
      create: {
        branchId: branch.id,
        overrideDate: override.overrideDate,
        label: override.label,
        openTime: override.openTime ? time(override.openTime) : null,
        closeTime: override.closeTime ? time(override.closeTime) : null,
        lastBookingTime: override.lastBookingTime ? time(override.lastBookingTime) : null,
        isClosed: override.isClosed,
      },
    });
  }

  const bookingTypesSeed = [
    {
      key: 'free',
      name: 'Walk-in / Free Booking',
      type: BookingModelType.FREE,
      defaultFeeAmount: null,
      feePolicy: null,
      depositCalcType: null,
      defaultDepositAmount: null,
      defaultDepositPercent: null,
      isRefundable: false,
      freeCancelHours: null,
      cancelFeePercent: null,
      refundPolicy: 'No payment required.',
    },
    {
      key: 'booking_fee',
      name: 'Booking Fee',
      type: BookingModelType.BOOKING_FEE,
      defaultFeeAmount: '150.00',
      feePolicy: null,
      depositCalcType: null,
      defaultDepositAmount: null,
      defaultDepositPercent: null,
      isRefundable: true,
      freeCancelHours: 2,
      cancelFeePercent: '100.00',
      refundPolicy: 'Booking fee is non-refundable when canceled within 2 hours.',
    },
    {
      key: 'deposit',
      name: 'Deposit Required',
      type: BookingModelType.DEPOSIT,
      defaultFeeAmount: null,
      feePolicy: null,
      depositCalcType: null,
      defaultDepositAmount: '300.00',
      defaultDepositPercent: '30.00',
      isRefundable: true,
      freeCancelHours: 24,
      cancelFeePercent: '50.00',
      refundPolicy: '50% refund for late cancellation, no-show forfeits deposit.',
    },
  ];

  const bookingTypeByKey: Record<string, { id: string }> = {};
  for (const bookingType of bookingTypesSeed) {
    let existingBookingType = await prismaExt.bookingType.findFirst({
      where: {
        branchId: branch.id,
        name: bookingType.name,
        type: bookingType.type,
      },
      select: { id: true },
    });

    if (!existingBookingType) {
      existingBookingType = await prismaExt.bookingType.create({
        data: {
          branchId: branch.id,
          name: bookingType.name,
          type: bookingType.type,
          defaultFeeAmount: bookingType.defaultFeeAmount,
          feePolicy: bookingType.feePolicy,
          depositCalcType: bookingType.depositCalcType,
          defaultDepositAmount: bookingType.defaultDepositAmount,
          defaultDepositPercent: bookingType.defaultDepositPercent,
          isRefundable: bookingType.isRefundable,
          freeCancelHours: bookingType.freeCancelHours,
          cancelFeePercent: bookingType.cancelFeePercent,
          refundPolicy: bookingType.refundPolicy,
          isActive: true,
        },
        select: { id: true },
      });
    }

    if (!existingBookingType) {
      continue;
    }

    bookingTypeByKey[bookingType.key] = existingBookingType;
  }

  const seatingsSeed = [
    { bookingTypeKey: 'free', name: 'Counter Seat', minCapacity: 1, maxCapacity: 2, totalTables: 8 },
    { bookingTypeKey: 'booking_fee', name: 'Standard Table', minCapacity: 2, maxCapacity: 4, totalTables: 12 },
    { bookingTypeKey: 'deposit', name: 'Private Room', minCapacity: 6, maxCapacity: 12, totalTables: 3 },
  ];

  for (const seatingData of seatingsSeed) {
    const bookingType = bookingTypeByKey[seatingData.bookingTypeKey];
    if (!bookingType) {
      continue;
    }

    const existingSeating = await prismaExt.seating.findFirst({
      where: {
        branchId: branch.id,
        bookingTypeId: bookingType.id,
        name: seatingData.name,
      },
      select: { id: true },
    });

    if (!existingSeating) {
      await prismaExt.seating.create({
        data: {
          branchId: branch.id,
          bookingTypeId: bookingType.id,
          name: seatingData.name,
          minCapacity: seatingData.minCapacity,
          maxCapacity: seatingData.maxCapacity,
          totalTables: seatingData.totalTables,
          status: 'active',
        },
      });
    }
  }

  console.log('✅ Branch booking setting, schedules, overrides, booking types, and seat types seeded');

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
