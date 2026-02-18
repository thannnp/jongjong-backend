import { prisma } from '@/app/lib/db/client';
import {
  CreateMerchantNewUserInput,
  CreateMerchantExistingUserInput,
} from '@/app/lib/validators/platform-merchant';
import { hash } from 'bcrypt';
import { saltRounds } from '@/app/lib/utils/salt-rounds';
import { Prisma } from '@/app/generated/prisma/browser';
import { MerchantStatus } from '@/app/generated/prisma/enums';


function prepareDefaultBranch(data: {
  branchName: string;
  branchCode: string;
  locationAddress?: string | null;
  phoneContact?: string | null;
}): Prisma.BranchCreateNestedManyWithoutMerchantInput {
  return {
    create: {
      name: data.branchName,
      code: data.branchCode,
      isActive: true,
      locationAddress: data.locationAddress,
      phoneContact: data.phoneContact,
    },
  };
}

// =========================================================
// 1. Create Merchant [New User]
// =========================================================
/*
  [Steps]:
  1. Check for existing user (email or phone)
  2. Hash user password
  3. Run database transaction
     - Create user (Owner)
     - Create merchant
     - Create default branch
  4. Return created resources
*/
export async function createMerchantWithNewUser(
  data: CreateMerchantNewUserInput,
) {
  // 1. Parallelize: check duplicate + hash password (async-parallel)
  const [existingUser, hashedPassword] = await Promise.all([
    prisma.user.findFirst({
      where: {
        OR: [{ email: data.email || undefined }, { phone: data.phone }],
      },
    }),
    hash(data.password, saltRounds),
  ]);

  if (existingUser) {
    throw new Error('USER_ALREADY_EXISTS');
  }

  // 2. Transaction
  return prisma.$transaction(async (tx) => {
    // 3.1 Create User (Owner)
    const newUser = await tx.user.create({
      data: {
        email: data.email || null,
        phone: data.phone,
        fullName: data.fullName,
        passwordHash: hashedPassword,
      },
    });

    // 3.2 Create Merchant + Default Branch
    const newMerchant = await tx.merchant.create({
      data: {
        name: data.merchantName,
        taxId: data.taxId,
        status: data.status as MerchantStatus,
        ownerUserId: newUser.id,
        branches: prepareDefaultBranch(data),
      },
      include: {
        branches: true,
      },
    });

    return { user: newUser, merchant: newMerchant };
  });
}
// =========================================================
// 2. Create Merchant [Existing User]
// =========================================================

/*
  [Steps]:
  1. Check for existing user by userId
  2. Hash user password
  3. Run database transaction
     - Create merchant linked to existing user
     - Create default branch
  4. Return created resources
*/
export async function createMerchantWithExistingUser(
  data: CreateMerchantExistingUserInput,
) {
  // 1. Transaction (check + create atomically to prevent race condition)
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: { id: data.userId },
    });

    if (!user) {
      throw new Error('USER_NOT_FOUND');
    }

    const newMerchant = await tx.merchant.create({
      data: {
        name: data.merchantName,
        taxId: data.taxId,
        status: data.status as MerchantStatus,
        ownerUserId: user.id,
        branches: prepareDefaultBranch(data),
      },
      include: {
        branches: true,
      },
    });

    return { user, merchant: newMerchant };
  });
}
