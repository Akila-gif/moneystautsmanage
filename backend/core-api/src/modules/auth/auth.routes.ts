import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { encryptField, randomToken, sha256 } from '../../lib/crypto.js';
import { AppError, sendOk } from '../../lib/response.js';
import { recordAudit } from '../../lib/audit.js';
import { initializeFreshUserWorkspace } from '../../lib/defaultUserData.js';
import { subscriptionClient } from '../../lib/subscriptionClient.js';
import { requireAuth, type AuthJwtPayload } from './auth.guard.js';

const REFRESH_COOKIE = 'aura_refresh_token';
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const registerSchema = z.object({
  fullName: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  platform: z.enum(['WEB', 'IOS', 'ANDROID', 'WINDOWS', 'MACOS']).default('WEB'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  platform: z.enum(['WEB', 'IOS', 'ANDROID', 'WINDOWS', 'MACOS']).default('WEB'),
});

export async function authRoutes(app: FastifyInstance) {
  app.post('/api/v1/auth/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);
    const email = body.email.toLowerCase().trim();
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const externalUserId = randomToken('usr', 10);
    const rawWebhookSecret = randomToken('aura_wh', 20);
    const passwordHash = await bcrypt.hash(body.password, 10);

    const user = await prisma.user.create({
      data: {
        externalUserId,
        email,
        passwordHash,
        fullName: body.fullName.trim(),
        legalFullName: body.fullName.trim(),
        roleTitle: 'Personal Finance Member',
        webhookSecretHash: sha256(rawWebhookSecret),
        nicNumberEnc: encryptField(''),
        cdsBrokerEnc: encryptField(''),
        kycVerified: false,
      },
    });

    await initializeFreshUserWorkspace(user.id, {
      fullName: user.fullName,
      legalFullName: user.legalFullName,
      email: user.email,
      roleTitle: user.roleTitle,
      planBadge: 'AURA FREE',
      webhookSecretDisplay: rawWebhookSecret,
    });

    // Register user on Free tier in company-subscription-service (non-fatal if offline)
    try {
      await subscriptionClient.startCheckout({
        externalUserId: user.externalUserId,
        email: user.email,
        displayName: user.fullName,
        packageCode: 'FREE',
        channel: 'PAYHERE',
        currency: 'LKR',
        startTrial: false,
      });
    } catch {
      app.log.warn({ externalUserId }, 'Deferred FREE subscription sync (billing service offline)');
    }

    const rawRefresh = randomToken('aura_rt', 32);
    await prisma.deviceSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: sha256(rawRefresh),
        platform: body.platform,
        deviceName: `${body.platform} Client`,
        ipAddress: request.ip,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    const jwtPayload: AuthJwtPayload = {
      sub: user.id,
      externalUserId: user.externalUserId,
      email: user.email,
      fullName: user.fullName,
    };
    const accessToken = app.jwt.sign(jwtPayload, { expiresIn: '2h' });

    reply.setCookie(REFRESH_COOKIE, rawRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/v1/auth',
      maxAge: REFRESH_TTL_MS / 1000,
    });

    await recordAudit({
      userId: user.id,
      action: 'USER_REGISTERED',
      entityType: 'User',
      entityId: user.id,
      meta: { platform: body.platform },
      ipAddress: request.ip,
    });

    return sendOk(
      reply,
      {
        accessToken,
        user: {
          id: user.id,
          externalUserId: user.externalUserId,
          email: user.email,
          fullName: user.fullName,
          roleTitle: user.roleTitle,
        },
      },
      201
    );
  });

  app.post('/api/v1/auth/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);
    const email = body.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
      await recordAudit({
        userId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user?.id ?? email,
        ipAddress: request.ip,
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const rawRefresh = randomToken('aura_rt', 32);
    await prisma.deviceSession.create({
      data: {
        userId: user.id,
        refreshTokenHash: sha256(rawRefresh),
        platform: body.platform,
        deviceName: `${body.platform} Client`,
        ipAddress: request.ip,
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });

    const jwtPayload: AuthJwtPayload = {
      sub: user.id,
      externalUserId: user.externalUserId,
      email: user.email,
      fullName: user.fullName,
    };
    const accessToken = app.jwt.sign(jwtPayload, { expiresIn: '2h' });

    reply.setCookie(REFRESH_COOKIE, rawRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/v1/auth',
      maxAge: REFRESH_TTL_MS / 1000,
    });

    await recordAudit({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      meta: { platform: body.platform },
      ipAddress: request.ip,
    });

    return sendOk(reply, {
      accessToken,
      user: {
        id: user.id,
        externalUserId: user.externalUserId,
        email: user.email,
        fullName: user.fullName,
        roleTitle: user.roleTitle,
      },
    });
  });

  app.post('/api/v1/auth/refresh', async (request, reply) => {
    const rawCookie = request.cookies?.[REFRESH_COOKIE];
    if (!rawCookie) {
      throw new AppError(401, 'NO_REFRESH_SESSION', 'No active session cookie');
    }

    const tokenHash = sha256(rawCookie);
    const session = await prisma.deviceSession.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: { user: true },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      if (session?.revokedAt) {
        // Refresh token reuse kill-switch: revoke all sessions for this user
        await prisma.deviceSession.updateMany({
          where: { userId: session.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await recordAudit({
          userId: session.userId,
          action: 'CRITICAL_TOKEN_REUSE_REVOKED',
          entityType: 'DeviceSession',
          entityId: session.id,
          ipAddress: request.ip,
        });
      }
      reply.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
      throw new AppError(401, 'SESSION_EXPIRED', 'Session expired — please sign in again');
    }

    // Rotate refresh token
    const nextRawRefresh = randomToken('aura_rt', 32);
    await prisma.$transaction([
      prisma.deviceSession.update({
        where: { id: session.id },
        data: { revokedAt: new Date() },
      }),
      prisma.deviceSession.create({
        data: {
          userId: session.userId,
          refreshTokenHash: sha256(nextRawRefresh),
          platform: session.platform,
          deviceName: session.deviceName,
          ipAddress: request.ip,
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
      }),
    ]);

    reply.setCookie(REFRESH_COOKIE, nextRawRefresh, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/api/v1/auth',
      maxAge: REFRESH_TTL_MS / 1000,
    });

    const accessToken = app.jwt.sign(
      {
        sub: session.user.id,
        externalUserId: session.user.externalUserId,
        email: session.user.email,
        fullName: session.user.fullName,
      } satisfies AuthJwtPayload,
      { expiresIn: '2h' }
    );

    return sendOk(reply, {
      accessToken,
      user: {
        id: session.user.id,
        externalUserId: session.user.externalUserId,
        email: session.user.email,
        fullName: session.user.fullName,
        roleTitle: session.user.roleTitle,
      },
    });
  });

  app.post('/api/v1/auth/logout', async (request, reply) => {
    const rawCookie = request.cookies?.[REFRESH_COOKIE];
    if (rawCookie) {
      await prisma.deviceSession.updateMany({
        where: { refreshTokenHash: sha256(rawCookie) },
        data: { revokedAt: new Date() },
      });
    }
    reply.clearCookie(REFRESH_COOKIE, { path: '/api/v1/auth' });
    return sendOk(reply, { loggedOut: true });
  });

  app.get('/api/v1/auth/me', { preHandler: [requireAuth] }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.authUser!.sub },
      select: {
        id: true,
        externalUserId: true,
        email: true,
        fullName: true,
        roleTitle: true,
        kycVerified: true,
        createdAt: true,
      },
    });
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'Account not found');
    return sendOk(reply, user);
  });

  app.get('/api/v1/auth/audit-logs', { preHandler: [requireAuth] }, async (request, reply) => {
    const logs = await prisma.auditLog.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return sendOk(reply, logs);
  });
}
