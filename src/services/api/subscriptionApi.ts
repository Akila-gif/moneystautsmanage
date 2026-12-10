import { ENV } from '../../config/env';
import type {
  PublicSubscriptionPackageDto,
  SubscriptionEntitlementsDto,
} from '../../types/domain';
import { REST_ENDPOINTS } from './endpoints';
import { httpClient } from './httpClient';

/**
 * Security Boundary:
 * The frontend NEVER calls company-subscription-service directly and NEVER holds X-Product-Api-Key.
 * Every billing call goes exclusively to the Finance Backend (aura-core-api at /api/v1/billing/*)
 * authenticated with the user's own Bearer JWT. aura-core-api communicates server-to-server
 * with company-subscription-service over the private internal network.
 */

const FALLBACK_ENTITLEMENTS: SubscriptionEntitlementsDto = {
  productSlug: 'aura-wealth',
  externalUserId: ENV.defaultSubscriberId,
  subscriptionId: null,
  status: 'ACTIVE',
  planCode: 'PRO_MONTHLY',
  planName: 'Aura Pro (Offline Fallback)',
  inTrial: false,
  trialEndsAt: null,
  daysLeftInTrial: 0,
  inGracePeriod: false,
  graceEndsAt: null,
  daysLeftInGrace: 0,
  currentPeriodEnd: null,
  bannerMessage: null,
  features: {
    ai_copilot_queries: { valueType: 'METERED_MONTHLY', allowed: true, limit: -1, used: 0, remaining: null },
    sms_auto_sync: { valueType: 'BOOLEAN', allowed: true, limit: -1, used: 0, remaining: null },
    bucket_promo_matcher: { valueType: 'BOOLEAN', allowed: true, limit: -1, used: 0, remaining: null },
    linked_banks_max: { valueType: 'MAX_COUNT', allowed: true, limit: 25, used: 0, remaining: 25 },
    quick_buy_max_items: { valueType: 'MAX_COUNT', allowed: true, limit: 6, used: 0, remaining: 6 },
    cloud_backup: { valueType: 'BOOLEAN', allowed: true, limit: -1, used: 0, remaining: null },
  },
};

export interface SubscriptionApiResult<T> {
  data: T;
  live: boolean;
}

export const subscriptionApi = {
  async getEntitlements(
    devDemoUserId: string
  ): Promise<SubscriptionApiResult<SubscriptionEntitlementsDto>> {
    try {
      // In production, aura-core-api derives userId strictly from the verified JWT (ignores any client header)
      const res = await httpClient.get<SubscriptionEntitlementsDto>(
        REST_ENDPOINTS.billingEntitlements,
        { headers: { 'X-Dev-Subscriber-Id': devDemoUserId } }
      );
      return { data: res.data, live: true };
    } catch {
      return {
        data: { ...FALLBACK_ENTITLEMENTS, externalUserId: devDemoUserId },
        live: false,
      };
    }
  },

  async getPublicPackages(): Promise<SubscriptionApiResult<PublicSubscriptionPackageDto[]>> {
    try {
      const res = await httpClient.get<PublicSubscriptionPackageDto[]>(
        REST_ENDPOINTS.billingPackages
      );
      return { data: res.data, live: true };
    } catch {
      return { data: [], live: false };
    }
  },

  async startCheckout(payload: {
    externalUserId: string;
    email: string;
    displayName?: string;
    packageCode: string;
    channel: 'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY';
    currency: 'LKR' | 'USD';
    startTrial: boolean;
    couponCode?: string;
  }) {
    const res = await httpClient.post<
      {
        subscription: { id: string; status: string };
        amountCharged: number;
        currency: string;
      },
      Omit<typeof payload, 'externalUserId'>
    >(
      REST_ENDPOINTS.billingCheckout,
      {
        email: payload.email,
        displayName: payload.displayName,
        packageCode: payload.packageCode,
        channel: payload.channel,
        currency: payload.currency,
        startTrial: payload.startTrial,
        couponCode: payload.couponCode,
      },
      { headers: { 'X-Dev-Subscriber-Id': payload.externalUserId } }
    );
    return res.data;
  },

  async cancelSubscription(devDemoUserId: string) {
    const res = await httpClient.post(
      REST_ENDPOINTS.billingCancel,
      {},
      { headers: { 'X-Dev-Subscriber-Id': devDemoUserId } }
    );
    return res.data;
  },

  async consumeUsage(
    devDemoUserId: string,
    featureCode: string,
    amount = 1,
    idempotencyKey?: string
  ): Promise<{
    allowed: boolean;
    used: number;
    limit: number;
    remaining: number | null;
    live: boolean;
    quotaExceeded?: boolean;
    message?: string;
  }> {
    try {
      const res = await httpClient.post<{
        allowed: boolean;
        used: number;
        limit: number;
        remaining: number | null;
      }>(
        REST_ENDPOINTS.billingUsageConsume,
        { featureCode, amount },
        {
          headers: {
            'X-Dev-Subscriber-Id': devDemoUserId,
            ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
          },
        }
      );
      return { ...res.data, live: true };
    } catch (err) {
      const e = err as { status?: number; code?: string; message?: string };
      if (e.status === 402 || e.code === 'QUOTA_EXCEEDED') {
        return {
          allowed: false,
          used: 0,
          limit: 0,
          remaining: 0,
          live: true,
          quotaExceeded: true,
          message: e.message,
        };
      }
      return { allowed: true, used: 0, limit: -1, remaining: null, live: false };
    }
  },
};
