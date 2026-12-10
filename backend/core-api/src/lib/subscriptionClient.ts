import { env } from '../config/env.js';

export interface SubscriptionEntitlements {
  productSlug: string;
  externalUserId: string;
  subscriptionId: string | null;
  status: string;
  planCode: string;
  planName: string;
  inTrial: boolean;
  trialEndsAt: string | null;
  daysLeftInTrial: number;
  inGracePeriod: boolean;
  graceEndsAt: string | null;
  daysLeftInGrace: number;
  currentPeriodEnd: string | null;
  bannerMessage: string | null;
  features: Record<
    string,
    {
      valueType: string;
      allowed: boolean;
      limit: number;
      used: number;
      remaining: number | null;
    }
  >;
}

/**
 * Strict Server-to-Server client for Container #3 (company-subscription-service).
 * X-Product-Api-Key stays 100% server-side in aura-core-api.
 * Includes 30-second per-user entitlement cache + fail-open resilience.
 */
class SubscriptionServiceClient {
  private readonly cache = new Map<string, { data: SubscriptionEntitlements; expiresAt: number }>();

  private async call<T>(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(`${env.SUBSCRIPTION_SERVICE_URL.replace(/\/+$/, '')}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          'X-Product-Api-Key': env.SUBSCRIPTION_PRODUCT_API_KEY,
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...extraHeaders,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const payload = (await res.json().catch(() => ({}))) as {
        data?: T;
        code?: string;
        message?: string;
      };
      if (!res.ok) {
        const err = new Error(payload.message ?? `Billing service error (${res.status})`) as Error & {
          statusCode?: number;
          code?: string;
        };
        err.statusCode = res.status;
        err.code = payload.code;
        throw err;
      }
      return (payload.data ?? payload) as T;
    } finally {
      clearTimeout(timer);
    }
  }

  public invalidate(externalUserId: string): void {
    this.cache.delete(externalUserId);
  }

  public async getEntitlements(
    externalUserId: string,
    bypassCache = false
  ): Promise<SubscriptionEntitlements> {
    const cached = this.cache.get(externalUserId);
    if (!bypassCache && cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }
    try {
      const data = await this.call<SubscriptionEntitlements>(
        'GET',
        `/v1/entitlements/${encodeURIComponent(externalUserId)}`
      );
      this.cache.set(externalUserId, { data, expiresAt: Date.now() + 30_000 });
      return data;
    } catch (err) {
      if (cached) return cached.data;
      throw err;
    }
  }

  public async getPublicPackages() {
    return this.call<unknown[]>('GET', '/v1/products/current/packages');
  }

  public async startCheckout(payload: {
    externalUserId: string;
    email: string;
    displayName?: string;
    packageCode: string;
    channel: 'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY';
    currency: 'LKR' | 'USD';
    startTrial: boolean;
    couponCode?: string;
  }) {
    const res = await this.call('POST', '/v1/subscriptions/checkout', payload);
    this.cache.delete(payload.externalUserId);
    return res;
  }

  public async cancelSubscription(externalUserId: string) {
    const res = await this.call(
      'POST',
      `/v1/subscriptions/${encodeURIComponent(externalUserId)}/cancel`,
      {}
    );
    this.cache.delete(externalUserId);
    return res;
  }

  public async consumeUsage(
    externalUserId: string,
    featureCode: string,
    amount = 1,
    idempotencyKey?: string
  ) {
    const res = await this.call<{
      deduplicated: boolean;
      used: number;
      limit: number;
      remaining: number | null;
      allowed: boolean;
    }>(
      'POST',
      '/v1/usage/consume',
      { externalUserId, featureCode, amount },
      idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined
    );
    this.cache.delete(externalUserId);
    return res;
  }
}

export const subscriptionClient = new SubscriptionServiceClient();
