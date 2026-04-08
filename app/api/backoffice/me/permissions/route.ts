import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/db/client";
import { extractPayload } from "@/app/lib/utils/jwt";
import { handleApiError, ApiError } from "@/app/lib/utils/error-handler";

// 🟢 GET: Get permissions of the authenticated user based on active context
export async function GET(request: NextRequest) {
  try {
    const payload = extractPayload(request.headers.get("authorization"));
    const ctx = payload.ctx;

    const permissionSlugs = new Set<string>();

    if (!ctx) {
      throw new ApiError(
        403,
        "CONTEXT_REQUIRED",
        "Please select a context first.",
      );
    }

    // ── PLATFORM context: permissions from PlatformRole ──
    if (ctx.type === "PLATFORM") {
      const staffs = await prisma.platformStaff.findMany({
        where: { userId: payload.sub, isActive: true },
        select: {
          role: {
            select: {
              permissions: {
                select: {
                  permission: { select: { slug: true } },
                },
              },
            },
          },
        },
      });

      for (const staff of staffs) {
        for (const rp of staff.role.permissions) {
          permissionSlugs.add(rp.permission.slug);
        }
      }
    }

    // ── MERCHANT_OWNER context: permissions from PlatformRole (OWNER) ──
    if (ctx?.type === "MERCHANT_OWNER") {
      const merchant = await prisma.merchant.findFirst({
        where: {
          id: ctx.merchantId,
          ownerUserId: payload.sub,
          deletedAt: null,
        },
      });

      if (!merchant) {
        throw new ApiError(403, "FORBIDDEN", "Merchant context is invalid.");
      }

      const ownerRole = await prisma.platformRole.findFirst({
        where: { name: "OWNER", scope: "MERCHANT" },
        select: {
          permissions: {
            select: {
              permission: { select: { slug: true } },
            },
          },
        },
      });

      if (ownerRole) {
        for (const rp of ownerRole.permissions) {
          permissionSlugs.add(rp.permission.slug);
        }
      }
    }

    // ── BRANCH_STAFF context: permissions from BranchRole ──
    if (ctx?.type === "BRANCH_STAFF") {
      const staff = await prisma.branchStaff.findFirst({
        where: {
          userId: payload.sub,
          branchId: ctx.branchId,
          isActive: true,
        },
        select: {
          branchRole: {
            select: {
              permissions: {
                select: {
                  permission: { select: { slug: true } },
                },
              },
            },
          },
        },
      });

      if (!staff) {
        throw new ApiError(
          403,
          "FORBIDDEN",
          "Branch staff context is invalid.",
        );
      }

      for (const rp of staff.branchRole.permissions) {
        permissionSlugs.add(rp.permission.slug);
      }
    }

    return NextResponse.json({
      context: ctx?.type ?? null,
      permissions: Array.from(permissionSlugs),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
