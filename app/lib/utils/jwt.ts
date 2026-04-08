import jwt, { SignOptions } from 'jsonwebtoken';
import { ApiError } from '@/app/lib/utils/error-handler';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || '7d') as SignOptions['expiresIn'];

export type ContextType = 'PLATFORM' | 'MERCHANT_OWNER' | 'BRANCH_STAFF';

export type JwtContext = {
  type: ContextType;
  merchantId?: string;
  branchId?: string;
  roleId?: number;
};

export type JwtPayload = {
  sub: string;   // user id
  email: string | null;
  ctx?: JwtContext;
};

export function signToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

/**
 * Extract and verify JWT from Authorization header.
 * Returns the decoded payload or throws ApiError(401).
 */
export function extractPayload(authHeader: string | null): JwtPayload {
  const token = authHeader?.slice('Bearer '.length).trim();
  if (!token) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Token is required.');
  }
  return verifyToken(token);
}
