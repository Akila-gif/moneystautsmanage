import type {
  PublicSubscriptionPackageDto,
  SubscriptionEntitlementsDto,
} from '../../types/domain';
import { REST_ENDPOINTS } from './endpoints';
import { httpClient } from './httpClient';

/**
 * Strict Backend-to-Backend (BFF) Security Boundary:
 * - Frontend NEVER calls company-subscription-service directly and NEVER holds X-Product-Api-Key.
 * - Frontend NEVER sends externalUserId or subscriber headers; aura-core-api derives
 *   the subscriber identity exclusively from the user's verified Bearer JWT.
 */

const FALLBACK_ENTITLEMENTS: SubscriptionEntitlementsDto = {
  productSlug: 'aura-wealth',
  externalUserId: 'offline',
  subscriptionId: null,
  status: 'FREE',
  planCode: 'FREE',
  planName: 'Aura Free (Offline Fallback)',
  inTrial: false,
  trialEndsAt: null,
  daysLeftInTrial: 0,
  inGracePeriod: false,
  graceEndsAt: null,
  daysLeftInGrace: 0,
  currentPeriodEnd: null,
  bannerMessage: null,
  features: {
    ai_copilot_queries: { valueType: 'METERED_MONTHLY', allowed: true, limit: 10, used: 0, remaining: 10 },
    sms_auto_sync: { valueType: 'BOOLEAN', allowed: false, limit: -1, used: 0, remaining: null },
    bucket_promo_matcher: { valueType: 'BOOLEAN', allowed: false, limit: -1, used: 0, remaining: null },
    linked_banks_max: { valueType: 'MAX_COUNT', allowed: true, limit: 2, used: 0, remaining: 2 },
    quick_buy_max_items: { valueType: 'MAX_COUNT', allowed: true, limit: 6, used: 0, remaining: 6 },
    cloud_backup: { valueType: 'BOOLEAN', allowed: false, limit: -1, used: 0, remaining: null },
  },
};

export interface SubscriptionApiResult<T> {
  data: T;
  live: boolean;
}

export const subscriptionApi = {
  async getEntitlements(
    bypassCache = false
  ): Promise<SubscriptionApiResult<SubscriptionEntitlementsDto>> {
    try {
      const res = await httpClient.get<SubscriptionEntitlementsDto>(
        REST_ENDPOINTS.billingEntitlements,
        bypassCache ? { params: { refresh: '1' } } : undefined
      );
      return { data: res.data, live: true };
    } catch {
      return {
        data: FALLBACK_ENTITLEMENTS,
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
      typeof payload
    >(REST_ENDPOINTS.billingCheckout, payload);
    return res.data;
  },

  async cancelSubscription() {
    const res = await httpClient.post(REST_ENDPOINTS.billingCancel, {});
    return res.data;
  },

  async consumeUsage(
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
        idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : undefined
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
