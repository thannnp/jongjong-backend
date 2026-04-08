import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError, ApiError } from '@/app/lib/utils/error-handler';
import { extractPayload, signToken, JwtContext } from '@/app/lib/utils/jwt';
import { switchContextSchema } from '@/app/lib/validators/switch-context';

// 🟢 POST: Switch active context (Platform / Merchant Owner / Branch Staff)
export async function POST(request: NextRequest) {
  try {
    const payload = extractPayload(request.headers.get('authorization'));

    const body = await request.json();
    const input = switchContextSchema.parse(body);

    let ctx: JwtContext;
    let activeContext: Record<string, unknown>;

    switch (input.type) {
      // ──────────────────────────────────────────────
      // PLATFORM — verify user is an active PlatformStaff
      // ──────────────────────────────────────────────
      case 'PLATFORM': {
        const staff = await prisma.platformStaff.findFirst({
          where: { userId: payload.sub, isActive: true },
          select: { role: { select: { id: true, name: true } } },
        });

        if (!staff) {
          throw new ApiError(403, 'FORBIDDEN', 'You do not have platform access.');
        }

        ctx = { type: 'PLATFORM', roleId: staff.role.id };
        activeContext = {
          type: 'PLATFORM',
          roleId: staff.role.id,
          roleName: staff.role.name,
        };
        break;
      }

      // ──────────────────────────────────────────────
      // MERCHANT_OWNER — verify ownership + branch belongs to merchant
      // ──────────────────────────────────────────────
      case 'MERCHANT_OWNER': {
        const merchant = await prisma.merchant.findFirst({
          where: {
            id: input.merchantId,
            ownerUserId: payload.sub,
            deletedAt: null,
            status: 'ACTIVE',
          },
          select: { id: true, name: true },
        });

        if (!merchant) {
          throw new ApiError(403, 'FORBIDDEN', 'You are not the owner of this merchant.');
        }

        const branch = await prisma.branch.findFirst({
          where: {
            id: input.branchId,
            merchantId: merchant.id,
            isActive: true,
          },
          select: { id: true, name: true, code: true },
        });

        if (!branch) {
          throw new ApiError(404, 'NOT_FOUND', 'Branch not found in this merchant.');
        }

        const ownerRole = await prisma.platformRole.findFirst({
          where: { name: 'OWNER', scope: 'MERCHANT' },
          select: { id: true, name: true },
        });

        if (!ownerRole) {
          throw new ApiError(500, 'INTERNAL_ERROR', 'System role OWNER not found.');
        }

        ctx = {
          type: 'MERCHANT_OWNER',
          merchantId: merchant.id,
          branchId: branch.id,
          roleId: ownerRole.id,
        };
        activeContext = {
          type: 'MERCHANT_OWNER',
          merchantId: merchant.id,
          merchantName: merchant.name,
          branchId: branch.id,
          branchName: branch.name,
          branchCode: branch.code,
          roleId: ownerRole.id,
          roleName: ownerRole.name,
        };
        break;
      }

      // ──────────────────────────────────────────────
      // BRANCH_STAFF — verify user is active staff of this branch
      // ──────────────────────────────────────────────
      case 'BRANCH_STAFF': {
        const staff = await prisma.branchStaff.findFirst({
          where: {
            userId: payload.sub,
            branchId: input.branchId,
            isActive: true,
          },
          select: {
            merchantId: true,
            branchId: true,
            branch: { select: { name: true, code: true } },
            branchRole: { select: { id: true, name: true } },
          },
        });

        if (!staff) {
          throw new ApiError(403, 'FORBIDDEN', 'You are not a staff of this branch.');
        }

        ctx = {
          type: 'BRANCH_STAFF',
          merchantId: staff.merchantId,
          branchId: staff.branchId,
          roleId: staff.branchRole.id,
        };
        activeContext = {
          type: 'BRANCH_STAFF',
          merchantId: staff.merchantId,
          branchId: staff.branchId,
          branchName: staff.branch.name,
          branchCode: staff.branch.code,
          roleId: staff.branchRole.id,
          roleName: staff.branchRole.name,
        };
        break;
      }
    }

    // Issue new JWT with context embedded
    const accessToken = signToken({
      sub: payload.sub,
      email: payload.email,
      ctx,
    });

    return NextResponse.json({ accessToken, activeContext });
  } catch (error) {
    return handleApiError(error);
  }
}
