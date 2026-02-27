import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from '@/app/lib/utils/jwt';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow login endpoint without token
  if (pathname === '/api/backoffice/login') {
    return NextResponse.next();
  }

  const authorizationHeader = request.headers.get('authorization');

  if (!authorizationHeader?.startsWith('Bearer ')) {
    return NextResponse.json(
      {
        error: 'Unauthorized',
        message: 'Missing or invalid Authorization header.',
      },
      { status: 401 },
    );
  }

  const token = authorizationHeader.slice('Bearer '.length).trim();

  if (!token) {
    return NextResponse.json(
      {
        error: 'Unauthorized',
        message: 'Bearer token is required.',
      },
      { status: 401 },
    );
  }

  try {
    verifyToken(token);
    return NextResponse.next();
  } catch {
    return NextResponse.json(
      {
        error: 'Unauthorized',
        message: 'Invalid or expired token.',
      },
      { status: 401 },
    );
  }
}

export const config = {
  matcher: ['/api/backoffice/:path((?!login).*)'],
};




