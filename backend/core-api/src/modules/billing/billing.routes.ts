import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { verifySubscriptionWebhookSig } from '../../lib/crypto.js';
import { AppError, sendOk } from '../../lib/response.js';
import { recordAudit } from '../../lib/audit.js';
import { subscriptionClient } from '../../lib/subscriptionClient.js';
import { requireAuth } from '../auth/auth.guard.js';

/**
 * Strict Backend-to-Backend (BFF) Subscription Routes:
 * - Frontend ONLY authenticates with its user JWT to aura-core-api.
 * - externalUserId is ALWAYS derived from verified request.authUser.externalUserId (never from client headers/body).
 * - X-Product-Api-Key stays 100% server-side inside subscriptionClient.
 */
export async function billingRoutes(app: FastifyInstance) {
  // Public / authenticated catalog of Aura Wealth packages synced from Control Center
  app.get('/api/v1/billing/packages', async (request, reply) => {
    try {
      const packages = await subscriptionClient.getPublicPackages();
      return sendOk(reply, packages);
    } catch (err) {
      request.log.warn({ err }, 'Failed to fetch live packages from subscription service');
      throw new AppError(
        503,
        'BILLING_SERVICE_UNAVAILABLE',
        'Subscription service is temporarily unreachable'
      );
    }
  });

  // Live subscriber entitlements & trial/grace state for the signed-in user
  app.get('/api/v1/billing/entitlements', { preHandler: [requireAuth] }, async (request, reply) => {
    const externalUserId = request.authUser!.externalUserId;
    const query = z.object({ refresh: z.string().optional() }).parse(request.query ?? {});
    const bypassCache = query.refresh === '1' || query.refresh === 'true';

    try {
      const entitlements = await subscriptionClient.getEntitlements(externalUserId, bypassCache);
      request.log.info(
        {
          externalUserId,
          planCode: entitlements.planCode,
          status: entitlements.status,
          inTrial: entitlements.inTrial,
          inGracePeriod: entitlements.inGracePeriod,
        },
        'Resolved live subscription entitlements from Control Center'
      );
      return sendOk(reply, entitlements);
    } catch (err) {
      request.log.warn({ externalUserId, err }, 'Failed to load entitlements from subscription service');
      throw new AppError(
        503,
        'BILLING_SERVICE_UNAVAILABLE',
        'Unable to reach subscription service right now'
      );
    }
  });

  // Start trial or upgrade/switch plan via PayHere, Stripe, Apple IAP, or Google Play
  app.post('/api/v1/billing/checkout', { preHandler: [requireAuth] }, async (request, reply) => {
    const authUser = request.authUser!;
    const body = z
      .object({
        packageCode: z.string().min(2).max(60),
        channel: z.enum(['PAYHERE', 'STRIPE', 'APPLE_IAP', 'GOOGLE_PLAY']).default('PAYHERE'),
        currency: z.enum(['LKR', 'USD']).default('LKR'),
        startTrial: z.boolean().default(true),
        couponCode: z.string().max(40).optional(),
      })
      .parse(request.body);

    try {
      const result = await subscriptionClient.startCheckout({
        externalUserId: authUser.externalUserId,
        email: authUser.email,
        displayName: authUser.fullName,
        packageCode: body.packageCode,
        channel: body.channel,
        currency: body.currency,
        startTrial: body.startTrial,
        couponCode: body.couponCode?.trim() || undefined,
      });

      await recordAudit({
        userId: authUser.sub,
        action: 'SUBSCRIPTION_CHECKOUT',
        entityType: 'Subscription',
        entityId: authUser.externalUserId,
        meta: {
          packageCode: body.packageCode,
          channel: body.channel,
          currency: body.currency,
          startTrial: body.startTrial,
        },
        ipAddress: request.ip,
      });

      return sendOk(reply, result, 201);
    } catch (err) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      throw new AppError(
        e.statusCode ?? 502,
        e.code ?? 'CHECKOUT_FAILED',
        e.message ?? 'Checkout failed with subscription service'
      );
    }
  });

  // Cancel active subscription at end of current billing period
  app.post('/api/v1/billing/cancel', { preHandler: [requireAuth] }, async (request, reply) => {
    const authUser = request.authUser!;
    try {
      const result = await subscriptionClient.cancelSubscription(authUser.externalUserId);
      await recordAudit({
        userId: authUser.sub,
        action: 'SUBSCRIPTION_CANCEL_REQUESTED',
        entityType: 'Subscription',
        entityId: authUser.externalUserId,
        ipAddress: request.ip,
      });
      return sendOk(reply, result);
    } catch (err) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      throw new AppError(
        e.statusCode ?? 502,
        e.code ?? 'CANCEL_FAILED',
        e.message ?? 'Could not cancel subscription'
      );
    }
  });

  // Consume metered feature quota for the signed-in user
  app.post('/api/v1/billing/usage/consume', { preHandler: [requireAuth] }, async (request, reply) => {
    const authUser = request.authUser!;
    const body = z
      .object({
        featureCode: z.string().min(2).max(64),
        amount: z.number().int().min(1).max(100).default(1),
      })
      .parse(request.body);

    const idemHeader = request.headers['idempotency-key'];
    const idempotencyKey = Array.isArray(idemHeader) ? idemHeader[0] : idemHeader;

    try {
      const result = await subscriptionClient.consumeUsage(
        authUser.externalUserId,
        body.featureCode,
        body.amount,
        idempotencyKey
      );
      return sendOk(reply, result);
    } catch (err) {
      const e = err as { statusCode?: number; code?: string; message?: string };
      throw new AppError(
        e.statusCode ?? 502,
        e.code ?? 'USAGE_CONSUME_FAILED',
        e.message ?? 'Quota check failed'
      );
    }
  });

  // Internal webhook pushed by company-subscription-service when Control Center edits a subscription
  app.post('/api/internal/billing-webhook', async (request, reply) => {
    const sigHeader = request.headers['x-subscription-signature'];
    const sig = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader ?? '';
    const rawBody = JSON.stringify(request.body ?? {});

    if (env.SUBSCRIPTION_WEBHOOK_SECRET) {
      const valid = verifySubscriptionWebhookSig(rawBody, sig, env.SUBSCRIPTION_WEBHOOK_SECRET);
      if (!valid) {
        throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Invalid subscription webhook HMAC');
      }
    }

    const payload = z
      .object({
        eventType: z.string().optional(),
        data: z
          .object({
            externalUserId: z.string().optional(),
          })
          .optional(),
        externalUserId: z.string().optional(),
      })
      .parse(request.body ?? {});

    const targetExternalUserId = payload.data?.externalUserId ?? payload.externalUserId;
    if (targetExternalUserId) {
      subscriptionClient.invalidate(targetExternalUserId);
      request.log.info(
        { eventType: payload.eventType, externalUserId: targetExternalUserId },
        'Invalidated entitlement cache after Control Center webhook'
      );
    }

    await recordAudit({
      userId: null,
      action: 'BILLING_WEBHOOK_RECEIVED',
      entityType: 'SubscriptionWebhook',
      entityId: targetExternalUserId ?? 'unknown',
      meta: { eventType: payload.eventType ?? 'unknown' },
      ipAddress: request.ip,
    });

    return sendOk(reply, { received: true, invalidated: Boolean(targetExternalUserId) });
  });
}
