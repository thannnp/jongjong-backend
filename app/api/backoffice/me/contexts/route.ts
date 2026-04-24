import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { extractPayload } from '@/app/lib/utils/jwt';

type AvailableContext =
  | { type: 'PLATFORM'; roleId: number; roleName: string }
  | { type: 'MERCHANT_OWNER'; merchantId: string; merchantName: string; roleId: number; roleName: string; branches: { id: string; name: string; code: string }[] }
  | { type: 'BRANCH_STAFF'; merchantId: string; branchId: string; branchName: string; branchCode: string; roleId: number; roleName: string };

// 🟢 GET: List all available contexts for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const payload = extractPayload(request.headers.get('authorization'));

    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null },
      select: {
        platformStaffs: {
          where: { isActive: true },
          select: {
            role: { select: { id: true, name: true } },
          },
        },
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

    if (!user) {
      return NextResponse.json({ availableContexts: [] });
    }

    const availableContexts: AvailableContext[] = [];

    // PLATFORM
    for (const staff of user.platformStaffs) {
      availableContexts.push({
        type: 'PLATFORM',
        roleId: staff.role.id,
        roleName: staff.role.name,
      });
    }

    // MERCHANT_OWNER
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

    // BRANCH_STAFF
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

    return NextResponse.json({ availableContexts });
  } catch (error) {
    return handleApiError(error);
  }
}
