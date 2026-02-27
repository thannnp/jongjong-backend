import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/app/lib/db/client';
import { handleApiError } from '@/app/lib/utils/error-handler';
import { signToken } from '@/app/lib/utils/jwt';
import { compare } from 'bcrypt';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

// 🟢 POST: Login with Email + Password
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    // 1. Find user by email (not soft-deleted)
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: {
        id: true,
        email: true,
        fullName: true,
        avatarUrl: true,
        phone: true,
        passwordHash: true,
        platformStaffs: {
          where: { isActive: true },
          select: {
            role: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid credentials', message: 'Email or password is incorrect.' },
        { status: 401 },
      );
    }

    // 2. Verify password
    const isPasswordValid = await compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid credentials', message: 'Email or password is incorrect.' },
        { status: 401 },
      );
    }

    // 3. Sign JWT
    const token = signToken({ sub: user.id, email: user.email });

    // 4. Return token + user info (exclude passwordHash)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, platformStaffs, ...userWithoutPassword } = user;

    return NextResponse.json({
      accessToken: token,
      user: {
        ...userWithoutPassword,
        platformRoles: user.platformStaffs.map((s) => s.role),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
