import type { FastifyRequest } from 'fastify';
import { AppError } from '../../lib/response.js';

export interface AuthJwtPayload {
  sub: string;
  externalUserId: string;
  email: string;
  fullName: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AuthJwtPayload;
  }
}

export async function requireAuth(request: FastifyRequest): Promise<void> {
  try {
    const payload = await request.jwtVerify<AuthJwtPayload>();
    request.authUser = payload;
  } catch {
    throw new AppError(401, 'AUTH_REQUIRED', 'Please sign in to access your Aura Wealth account');
  }
}
