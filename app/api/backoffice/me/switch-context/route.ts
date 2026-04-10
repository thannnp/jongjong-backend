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
    let context: Record<string, unknown>;
    const permissionSlugs = new Set<string>();

    switch (input.type) {
      // ──────────────────────────────────────────────
      // PLATFORM — verify user is an active PlatformStaff
      // ──────────────────────────────────────────────
      case 'PLATFORM': {
        const staff = await prisma.platformStaff.findFirst({
          where: { userId: payload.sub, isActive: true },
          select: {
            role: {
              select: {
                id: true,
                name: true,
                permissions: {
                  select: { permission: { select: { slug: true } } },
                },
              },
            },
          },
        });

        if (!staff) {
          throw new ApiError(403, 'FORBIDDEN', 'You do not have platform access.');
        }

        for (const rp of staff.role.permissions) {
          permissionSlugs.add(rp.permission.slug);
        }

        ctx = { type: 'PLATFORM', roleId: staff.role.id };
        context = {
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
          select: {
            id: true,
            name: true,
            permissions: {
              select: { permission: { select: { slug: true } } },
            },
          },
        });

        if (!ownerRole) {
          throw new ApiError(500, 'INTERNAL_ERROR', 'System role OWNER not found.');
        }

        for (const rp of ownerRole.permissions) {
          permissionSlugs.add(rp.permission.slug);
        }

        ctx = {
          type: 'MERCHANT_OWNER',
          merchantId: merchant.id,
          branchId: branch.id,
          roleId: ownerRole.id,
        };
        context = {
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
            branchRole: {
              select: {
                id: true,
                name: true,
                permissions: {
                  select: { permission: { select: { slug: true } } },
                },
              },
            },
          },
        });

        if (!staff) {
          throw new ApiError(403, 'FORBIDDEN', 'You are not a staff of this branch.');
        }

        for (const rp of staff.branchRole.permissions) {
          permissionSlugs.add(rp.permission.slug);
        }

        ctx = {
          type: 'BRANCH_STAFF',
          merchantId: staff.merchantId,
          branchId: staff.branchId,
          roleId: staff.branchRole.id,
        };
        context = {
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

    // Fetch user info
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: payload.sub },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
      },
    });

    // Issue new JWT with context embedded
    const accessToken = signToken({
      sub: payload.sub,
      email: payload.email,
      ctx,
    });

    return NextResponse.json({
      accessToken,
      context,
      permissions: Array.from(permissionSlugs),
      user: {
        id: user.id,
        email: user.email,
        name: user.fullName,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
