import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, ApiError } from '@/app/lib/utils/error-handler';
import { signToken } from '@/app/lib/utils/jwt';
import { compare } from 'bcrypt';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

type AvailableContext =
  | { type: 'PLATFORM'; roleId: number; roleName: string }
  | { type: 'MERCHANT_OWNER'; merchantId: string; merchantName: string; roleId: number; roleName: string; branches: { id: string; name: string; code: string }[] }
  | { type: 'BRANCH_STAFF'; merchantId: string; branchId: string; branchName: string; branchCode: string; roleId: number; roleName: string };

// 🟢 POST: Login with Email + Password
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    // 1. Find user by email (not soft-deleted) with all role paths
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
        passwordHash: true,
        // Admin path
        platformStaffs: {
          where: { isActive: true },
          select: {
            role: { select: { id: true, name: true } },
          },
        },
        // Merchant Owner path
        ownedMerchants: {
          where: { deletedAt: null, status: 'ACTIVE' },
          select: {
            id: true,
            name: true,
            branches: {
              where: { isActive: true },
              select: { id: true, name: true, code: true },
              orderBy: { isDefault: 'desc' },
            },
          },
        },
        // Branch Staff path
        branchStaffs: {
          where: { isActive: true },
          select: {
            merchantId: true,
            branchId: true,
            branch: { select: { id: true, name: true, code: true } },
            branchRole: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    // 2. Verify password
    const isPasswordValid = await compare(password, user.passwordHash);

    if (!isPasswordValid) {
       throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }

    // 3. Build availableContexts
    const availableContexts: AvailableContext[] = [];

    for (const staff of user.platformStaffs) {
      availableContexts.push({
        type: 'PLATFORM',
        roleId: staff.role.id,
        roleName: staff.role.name,
      });
    }

    if (user.ownedMerchants.length > 0) {
      const ownerRole = await prisma.platformRole.findFirst({
        where: { name: 'OWNER', scope: 'MERCHANT' },
        select: { id: true, name: true },
      });

      for (const merchant of user.ownedMerchants) {
        availableContexts.push({
          type: 'MERCHANT_OWNER',
          merchantId: merchant.id,
          merchantName: merchant.name,
          roleId: ownerRole!.id,
          roleName: ownerRole!.name,
          branches: merchant.branches.map((b) => ({
            id: b.id,
            name: b.name,
            code: b.code,
          })),
        });
      }
    }

    for (const staff of user.branchStaffs) {
      availableContexts.push({
        type: 'BRANCH_STAFF',
        merchantId: staff.merchantId,
        branchId: staff.branchId,
        branchName: staff.branch.name,
        branchCode: staff.branch.code,
        roleId: staff.branchRole.id,
        roleName: staff.branchRole.name,
      });
    }

    // 4. Sign JWT (no ctx yet — user must call /me/switch-context)
    const token = signToken({ sub: user.id, email: user.email });

    // 5. Return token + user info + availableContexts
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, platformStaffs, ownedMerchants, branchStaffs, fullName, ...userInfo } = user;

    return NextResponse.json({
      accessToken: token,
      user: { ...userInfo, name: fullName },
      availableContexts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
