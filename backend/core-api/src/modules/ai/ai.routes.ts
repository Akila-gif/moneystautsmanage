import type { FastifyInstance } from 'fastify';
import { prisma } from '../../lib/prisma.js';
import { aiEngineClient } from '../../lib/aiEngineClient.js';
import { safeJsonParse, sendOk } from '../../lib/response.js';
import { subscriptionClient } from '../../lib/subscriptionClient.js';
import { requireAuth } from '../auth/auth.guard.js';

export async function buildUserForecastPayload(userId: string) {
  const [envelopes, transactions, incomes] = await Promise.all([
    prisma.envelope.findMany({ where: { userId } }),
    prisma.expenseTransaction.findMany({
      where: { userId },
      orderBy: { occurredAt: 'desc' },
      take: 60,
    }),
    prisma.incomeStream.findMany({ where: { userId } }),
  ]);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = Math.max(1, Math.min(now.getDate(), daysInMonth));
  const monthlyIncomeLkr = incomes.reduce((acc, i) => acc + i.monthlyAmountLkr, 0);

  return {
    monthly_income_lkr: monthlyIncomeLkr,
    day_of_month: dayOfMonth,
    days_in_month: daysInMonth,
    envelopes: envelopes.map((e) => ({
      category_key: e.categoryKey,
      title: e.title,
      spent_lkr: e.spentLkr,
      cap_lkr: e.capLkr,
    })),
    transactions: transactions.map((t, idx) => ({
      id: t.id,
      merchant: t.merchant,
      category_key: t.categoryKey,
      amount_lkr: t.amountLkr,
      day_of_month: Math.max(1, Math.min(dayOfMonth, dayOfMonth - Math.min(idx, dayOfMonth - 1))),
    })),
  };
}

export async function buildUserBucketPayload(userId: string) {
  const [goals, promos, settingsRow] = await Promise.all([
    prisma.sinkingFund.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.userPromotion.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.userSettings.findUnique({ where: { userId } }),
  ]);

  const settings = safeJsonParse<Record<string, unknown>>(settingsRow?.settingsJson, {});
  const ownedKeywords = new Set<string>();
  const banks = Array.isArray(settings.linkedBanks) ? settings.linkedBanks : [];
  const cards = Array.isArray(settings.linkedCards) ? settings.linkedCards : [];
  const gateways = Array.isArray(settings.paymentGateways) ? settings.paymentGateways : [];

  for (const item of [...banks, ...cards, ...gateways] as Array<Record<string, unknown>>) {
    for (const key of ['bankName', 'nickname', 'network', 'name', 'code']) {
      const val = item[key];
      if (typeof val === 'string' && val.trim()) {
        val
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length >= 3)
          .forEach((w) => ownedKeywords.add(w));
      }
    }
  }

  return {
    goals: goals.map((g) => ({
      id: g.id,
      name: g.name,
      category: g.category ?? undefined,
      saved_lkr: g.savedLkr,
      target_lkr: g.targetLkr,
      auto_sweep_monthly_lkr: g.autoSweepMonthlyLkr,
      target_date: g.targetDate,
      note: g.note ?? undefined,
    })),
    private_promos: promos.map((p) => ({
      id: p.id,
      merchant_name: p.merchantName,
      title: p.title,
      discount_badge: p.discountBadge,
      category: p.category,
      eligible_method: p.eligibleMethod,
      match_keywords: safeJsonParse<string[]>(p.matchKeywordsJson, []),
      promo_code: p.promoCode ?? undefined,
      expires_on: p.expiresOn,
      min_spend_lkr: p.minSpendLkr ?? undefined,
      source_type: p.sourceType,
      source_label: p.sourceLabel,
    })),
    owned_payment_keywords: Array.from(ownedKeywords),
    include_general_deals: true,
  };
}

export async function aiRoutes(app: FastifyInstance) {
  // Tier 1 ML Cashflow Forecast + IsolationForest Anomaly Radar
  app.get('/api/v1/ai/forecast', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const payload = await buildUserForecastPayload(userId);

    try {
      const mlResult = await aiEngineClient.getForecast(payload);
      return sendOk(reply, { ...mlResult, aiEngineLive: true });
    } catch (err) {
      request.log.warn({ err }, 'AI Engine (:8000) unreachable — serving deterministic forecast fallback');
      const totalSpent = payload.envelopes.reduce((acc, e) => acc + e.spent_lkr, 0);
      const totalCap = payload.envelopes.reduce((acc, e) => acc + e.cap_lkr, 0);
      const daysLeft = Math.max(1, payload.days_in_month - payload.day_of_month + 1);
      const safeDaily = Math.round(Math.max(0, totalCap - totalSpent) / daysLeft);
      return sendOk(reply, {
        total_spent_lkr: totalSpent,
        total_cap_lkr: totalCap,
        projected_month_end_lkr: totalSpent,
        projected_variance_lkr: totalCap - totalSpent,
        safe_daily_limit_lkr: safeDaily,
        days_left_in_month: daysLeft,
        projected_savings_rate_pct: 0,
        risk_level: totalSpent === 0 ? 'FRESH' : 'ON_TRACK',
        model_engine: 'Core API Fallback (AI Engine Offline)',
        category_projections: [],
        anomalies: [],
        aiEngineLive: false,
      });
    }
  });

  // Tier 2 Dual-Source Bucket List <-> Promotion Matcher (Gated by Control Center Pro entitlement)
  app.get('/api/v1/ai/bucket-matches', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const externalUserId = request.authUser!.externalUserId;

    // Check live entitlement from company-subscription-service (Container #3)
    try {
      const ent = await subscriptionClient.getEntitlements(externalUserId);
      const matcherFeat = ent.features?.bucket_promo_matcher;
      if (matcherFeat && !matcherFeat.allowed) {
        return sendOk(reply, {
          lockedByPlan: true,
          planName: ent.planName,
          total_goals_analyzed: 0,
          private_promos_scanned: 0,
          general_deals_scanned: 0,
          model_engine: 'Gated by Subscription Plan',
          matches: [],
          aiEngineLive: true,
        });
      }
    } catch {
      // Fail-open if subscription container is temporarily unreachable
    }

    const payload = await buildUserBucketPayload(userId);
    try {
      const matchRes = await aiEngineClient.getBucketMatches(payload);
      return sendOk(reply, { ...matchRes, lockedByPlan: false, aiEngineLive: true });
    } catch (err) {
      request.log.warn({ err }, 'AI Engine (:8000) unreachable for bucket-matches');
      return sendOk(reply, {
        lockedByPlan: false,
        total_goals_analyzed: payload.goals.length,
        private_promos_scanned: payload.private_promos.length,
        general_deals_scanned: 0,
        model_engine: 'AI Engine Offline',
        matches: [],
        aiEngineLive: false,
      });
    }
  });
}
