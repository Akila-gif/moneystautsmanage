import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../../lib/prisma.js';
import { decryptField, encryptField, randomToken } from '../../lib/crypto.js';
import { AppError, safeJsonParse, sendOk } from '../../lib/response.js';
import { recordAudit } from '../../lib/audit.js';
import { buildDefaultUserSettings } from '../../lib/defaultUserData.js';
import { subscriptionClient } from '../../lib/subscriptionClient.js';
import { aiEngineClient } from '../../lib/aiEngineClient.js';
import { buildUserBucketPayload, buildUserForecastPayload } from '../ai/ai.routes.js';
import { requireAuth } from '../auth/auth.guard.js';

function mapPromotion(p: {
  id: string;
  brandCode: string;
  merchantName: string;
  title: string;
  discountBadge: string;
  category: string;
  eligibleMethod: string;
  matchKeywordsJson: string;
  promoCode: string | null;
  expiresOn: string;
  minSpendLkr: number | null;
  sourceType: string;
  sourceLabel: string;
  terms: string;
  saved: boolean;
  accentHex: string;
}) {
  return {
    id: p.id,
    brandCode: p.brandCode,
    merchantName: p.merchantName,
    title: p.title,
    discountBadge: p.discountBadge,
    category: p.category,
    eligibleMethod: p.eligibleMethod,
    matchKeywords: safeJsonParse<string[]>(p.matchKeywordsJson, []),
    promoCode: p.promoCode ?? undefined,
    expiresOn: p.expiresOn,
    minSpendLkr: p.minSpendLkr ?? undefined,
    sourceType: p.sourceType,
    sourceLabel: p.sourceLabel,
    terms: p.terms,
    saved: p.saved,
    accentHex: p.accentHex,
  };
}

export async function wealthRoutes(app: FastifyInstance) {
  // 1. Asset Pillars (Investments)
  app.get('/api/v1/wealth/pillars', { preHandler: [requireAuth] }, async (request, reply) => {
    const pillars = await prisma.assetPillar.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { valueLkr: 'desc' },
    });
    return sendOk(reply, pillars);
  });

  app.post('/api/v1/wealth/pillars', { preHandler: [requireAuth] }, async (request, reply) => {
    const body = z
      .object({
        code: z.string().min(1).max(12),
        name: z.string().min(1).max(120),
        valueLkr: z.number().nonnegative(),
        allocationPct: z.number().min(0).max(100).default(0),
        holdingsSummary: z.string().max(300).default('Custom portfolio holding'),
        yieldPct: z.number().default(0),
        accentHex: z.string().default('#007AFF'),
      })
      .parse(request.body);

    const created = await prisma.assetPillar.create({
      data: { userId: request.authUser!.sub, ...body },
    });
    await recordAudit({
      userId: request.authUser!.sub,
      action: 'ASSET_PILLAR_CREATED',
      entityType: 'AssetPillar',
      entityId: created.id,
      ipAddress: request.ip,
    });
    return sendOk(reply, created, 201);
  });

  // 2. Income Streams
  app.get('/api/v1/income-streams', { preHandler: [requireAuth] }, async (request, reply) => {
    const streams = await prisma.incomeStream.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { monthlyAmountLkr: 'desc' },
    });
    return sendOk(reply, streams);
  });

  app.post('/api/v1/income-streams', { preHandler: [requireAuth] }, async (request, reply) => {
    const body = z
      .object({
        source: z.string().min(1).max(120),
        schedule: z.string().min(1).max(120),
        monthlyAmountLkr: z.number().positive(),
        type: z.enum(['Salary', 'Dividend', 'Advisory', 'Rental', 'Other']).default('Salary'),
      })
      .parse(request.body);

    const created = await prisma.incomeStream.create({
      data: { userId: request.authUser!.sub, ...body },
    });
    await recordAudit({
      userId: request.authUser!.sub,
      action: 'INCOME_STREAM_CREATED',
      entityType: 'IncomeStream',
      entityId: created.id,
      ipAddress: request.ip,
    });
    return sendOk(reply, created, 201);
  });

  // 3. Bucket List / Sinking Funds
  app.get('/api/v1/sinking-funds', { preHandler: [requireAuth] }, async (request, reply) => {
    const funds = await prisma.sinkingFund.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'desc' },
    });
    return sendOk(reply, funds);
  });

  app.post('/api/v1/sinking-funds', { preHandler: [requireAuth] }, async (request, reply) => {
    const body = z
      .object({
        name: z.string().min(1).max(120),
        savedLkr: z.number().min(0).default(0),
        targetLkr: z.number().positive(),
        targetDate: z.string().min(1).max(60),
        autoSweepMonthlyLkr: z.number().min(0).default(0),
        accentHex: z.string().default('#007AFF'),
        category: z.string().max(60).optional(),
        priority: z.string().max(40).optional(),
        note: z.string().max(300).optional(),
      })
      .parse(request.body);

    const created = await prisma.sinkingFund.create({
      data: { userId: request.authUser!.sub, ...body },
    });
    await recordAudit({
      userId: request.authUser!.sub,
      action: 'BUCKET_GOAL_CREATED',
      entityType: 'SinkingFund',
      entityId: created.id,
      ipAddress: request.ip,
    });
    return sendOk(reply, created, 201);
  });

  app.patch('/api/v1/sinking-funds/:id/topup', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const { addLkr } = z.object({ addLkr: z.number() }).parse(request.body);

    const existing = await prisma.sinkingFund.findFirst({
      where: { id, userId: request.authUser!.sub },
    });
    if (!existing) throw new AppError(404, 'FUND_NOT_FOUND', 'Bucket List goal not found');

    const updated = await prisma.sinkingFund.update({
      where: { id: existing.id },
      data: { savedLkr: Math.max(0, existing.savedLkr + addLkr) },
    });
    return sendOk(reply, updated);
  });

  app.delete('/api/v1/sinking-funds/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    await prisma.sinkingFund.deleteMany({
      where: { id, userId: request.authUser!.sub },
    });
    return sendOk(reply, { id });
  });

  // 4. Promotions (Private SMS Offers + Scraped Deals DB)
  app.get('/api/v1/promotions', { preHandler: [requireAuth] }, async (request, reply) => {
    const list = await prisma.userPromotion.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'desc' },
    });
    return sendOk(reply, list.map(mapPromotion));
  });

  app.post('/api/v1/promotions', { preHandler: [requireAuth] }, async (request, reply) => {
    const body = z
      .object({
        brandCode: z.string().min(1).max(16),
        merchantName: z.string().min(1).max(120),
        title: z.string().min(1).max(200),
        discountBadge: z.string().min(1).max(40),
        category: z.string().min(1).max(60),
        eligibleMethod: z.string().min(1).max(120),
        matchKeywords: z.array(z.string()).default([]),
        promoCode: z.string().max(40).optional(),
        expiresOn: z.string().min(1).max(60),
        minSpendLkr: z.number().nonnegative().optional(),
        sourceType: z.enum(['scraped', 'manual', 'community']).default('manual'),
        sourceLabel: z.string().default('Added Manually'),
        terms: z.string().default('Standard merchant offer terms apply.'),
        saved: z.boolean().default(true),
        accentHex: z.string().default('#007AFF'),
      })
      .parse(request.body);

    const created = await prisma.userPromotion.create({
      data: {
        userId: request.authUser!.sub,
        brandCode: body.brandCode,
        merchantName: body.merchantName,
        title: body.title,
        discountBadge: body.discountBadge,
        category: body.category,
        eligibleMethod: body.eligibleMethod,
        matchKeywordsJson: JSON.stringify(body.matchKeywords),
        promoCode: body.promoCode ?? null,
        expiresOn: body.expiresOn,
        minSpendLkr: body.minSpendLkr ?? null,
        sourceType: body.sourceType,
        sourceLabel: body.sourceLabel,
        terms: body.terms,
        saved: body.saved,
        accentHex: body.accentHex,
      },
    });
    return sendOk(reply, mapPromotion(created), 201);
  });

  app.post('/api/v1/promotions/sync', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const existing = await prisma.userPromotion.findMany({ where: { userId } });
    const existingTitles = new Set(existing.map((p) => p.title));

    const freshScrapedPool = [
      {
        brandCode: 'DIALOG',
        merchantName: 'Dialog Axiata & Home Broadband',
        title: '10% Cashback on Monthly Telecom Bill via ComBank / FriMi',
        discountBadge: '10% BACK',
        category: 'Bills',
        eligibleMethod: 'ComBank Visa / FriMi',
        matchKeywordsJson: JSON.stringify(['commercial', 'combank', 'visa', 'frimi']),
        promoCode: 'BILLBACK10',
        expiresOn: 'Dec 30, 2026',
        minSpendLkr: 2000,
        sourceType: 'scraped',
        sourceLabel: 'Scraped • Live Bank Deal Crawler',
        terms: 'Auto-applied when paying Dialog Postpaid or HBB via linked card/wallet.',
        saved: false,
        accentHex: '#DC2626',
      },
      {
        brandCode: 'ARPICO',
        merchantName: 'Arpico Supercentre',
        title: '20% Off Groceries & Household Goods Every Friday',
        discountBadge: '20% OFF',
        category: 'Groceries',
        eligibleMethod: 'HNB & NTB Credit/Debit Cards',
        matchKeywordsJson: JSON.stringify(['hnb', 'ntb', 'amex', 'mastercard']),
        promoCode: 'ARPICOFRI20',
        expiresOn: 'Dec 29, 2026',
        minSpendLkr: 5000,
        sourceType: 'scraped',
        sourceLabel: 'Scraped • Sri Lanka Card Deals Bot',
        terms: 'Valid Fridays at all Arpico Supercentres islandwide.',
        saved: false,
        accentHex: '#0284C7',
      },
      {
        brandCode: 'MINT',
        merchantName: 'Mintpay 3x Partner Merchants',
        title: 'Rs. 1,200 Instant Off Tech & Electronics Splits',
        discountBadge: 'Rs. 1,200 OFF',
        category: 'Shopping',
        eligibleMethod: 'Mintpay (BNPL)',
        matchKeywordsJson: JSON.stringify(['mintpay', 'mint']),
        promoCode: 'MINTTECH12',
        expiresOn: 'Jan 10, 2027',
        minSpendLkr: 15000,
        sourceType: 'scraped',
        sourceLabel: 'Scraped • Mintpay Offers Feed',
        terms: 'Valid on electronics, gadgets, and accessories over Rs. 15,000.',
        saved: false,
        accentHex: '#0D9488',
      },
    ];

    const toCreate = freshScrapedPool.filter((p) => !existingTitles.has(p.title));
    if (toCreate.length > 0) {
      await prisma.userPromotion.createMany({
        data: toCreate.map((p) => ({ userId, ...p })),
      });
    }

    const updated = await prisma.userPromotion.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return sendOk(reply, updated.map(mapPromotion));
  });

  app.patch('/api/v1/promotions/:id/save', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const existing = await prisma.userPromotion.findFirst({
      where: { id, userId: request.authUser!.sub },
    });
    if (!existing) throw new AppError(404, 'PROMO_NOT_FOUND', 'Promotion not found');

    const updated = await prisma.userPromotion.update({
      where: { id: existing.id },
      data: { saved: !existing.saved },
    });
    return sendOk(reply, mapPromotion(updated));
  });

  app.delete('/api/v1/promotions/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    await prisma.userPromotion.deleteMany({
      where: { id, userId: request.authUser!.sub },
    });
    return sendOk(reply, { id });
  });

  // 5. Surplus & Automation Rules
  app.get('/api/v1/surplus-rules', { preHandler: [requireAuth] }, async (request, reply) => {
    const rules = await prisma.surplusRule.findMany({
      where: { userId: request.authUser!.sub },
    });
    return sendOk(reply, rules);
  });

  app.patch('/api/v1/surplus-rules/:id/toggle', { preHandler: [requireAuth] }, async (request, reply) => {
    const { id } = z.object({ id: z.string().uuid() }).parse(request.params);
    const existing = await prisma.surplusRule.findFirst({
      where: { id, userId: request.authUser!.sub },
    });
    if (!existing) throw new AppError(404, 'RULE_NOT_FOUND', 'Automation rule not found');

    const updated = await prisma.surplusRule.update({
      where: { id: existing.id },
      data: { active: !existing.active },
    });
    return sendOk(reply, updated);
  });

  // 6. AI CoPilot Chat (Live DB Telemetry + Metered Subscription Quota Enforcement)
  app.get('/api/v1/copilot/messages', { preHandler: [requireAuth] }, async (request, reply) => {
    const msgs = await prisma.coPilotMessage.findMany({
      where: { userId: request.authUser!.sub },
      orderBy: { createdAt: 'asc' },
      take: 40,
    });
    return sendOk(reply, msgs);
  });

  app.post('/api/v1/copilot/chat', { preHandler: [requireAuth] }, async (request, reply) => {
    const { prompt } = z.object({ prompt: z.string().min(1).max(1000) }).parse(request.body);
    const userId = request.authUser!.sub;
    const externalUserId = request.authUser!.externalUserId;

    // Enforce metered quota via company-subscription-service (Container #3)
    const idempotencyKey = `copilot:${externalUserId}:${Date.now()}`;
    try {
      const usage = await subscriptionClient.consumeUsage(
        externalUserId,
        'ai_copilot_queries',
        1,
        idempotencyKey
      );
      if (!usage.allowed) {
        throw new AppError(
          402,
          'QUOTA_EXCEEDED',
          'You have reached your monthly AI Helper query limit. Upgrade to Aura Pro in Settings -> Plan & Billing for unlimited AI advice.'
        );
      }
    } catch (err) {
      if (err instanceof AppError) throw err;
      const e = err as { statusCode?: number; code?: string; message?: string };
      if (e.statusCode === 402 || e.code === 'QUOTA_EXCEEDED') {
        throw new AppError(
          402,
          'QUOTA_EXCEEDED',
          e.message ?? 'Monthly AI Helper quota reached — upgrade in Plan & Billing.'
        );
      }
      // Fail-open resilience if billing container is temporarily unreachable
      request.log.warn({ externalUserId }, 'Billing quota check skipped (subscription container unreachable)');
    }

    let replyText = '';
    let hasAllocationOptions = /save|surplus|invest/i.test(prompt);
    let aiSourceLabel = 'Just now • Aura Core AI';

    // Delegate to Container #2 (Python FastAPI AI/ML Engine) with Zero-PII anonymous telemetry
    try {
      const [forecastPayload, bucketPayload] = await Promise.all([
        buildUserForecastPayload(userId),
        buildUserBucketPayload(userId),
      ]);
      const aiReply = await aiEngineClient.chatCoPilot({
        prompt,
        forecast: forecastPayload,
        bucket_context: bucketPayload,
      });
      replyText = aiReply.reply_text;
      hasAllocationOptions = aiReply.has_allocation_options;
      aiSourceLabel =
        aiReply.provider.startsWith('gemini-')
          ? `Just now • Gemini Zero-PII AI (${aiReply.provider})`
          : 'Just now • Aura ML Engine';
    } catch (err) {
      request.log.warn({ err }, 'AI Engine (:8000) unreachable for CoPilot — using deterministic Core API fallback');
      const [envelopes, funds, promos] = await Promise.all([
        prisma.envelope.findMany({ where: { userId } }),
        prisma.sinkingFund.findMany({ where: { userId } }),
        prisma.userPromotion.findMany({ where: { userId } }),
      ]);

      const totalSpent = Math.round(envelopes.reduce((s, e) => s + e.spentLkr, 0));
      const totalCap = Math.round(envelopes.reduce((s, e) => s + e.capLkr, 0));
      const remaining = Math.max(0, totalCap - totalSpent);
      const topEnv = [...envelopes].sort((a, b) => b.spentLkr - a.spentLkr)[0];
      const topGoal = funds[0];

      const lower = prompt.toLowerCase();
      if (/promo|deal|bucket|goal|macbook|discount/i.test(lower) && topGoal) {
        const matchedPromo = promos.find(
          (p) =>
            p.title.toLowerCase().includes('macbook') ||
            p.sourceLabel.toLowerCase().includes('bucket') ||
            p.category.toLowerCase() === 'shopping'
        );
        replyText = matchedPromo
          ? `Bucket List Match Found: Your goal "${topGoal.name}" (Rs. ${topGoal.savedLkr.toLocaleString()} / Rs. ${topGoal.targetLkr.toLocaleString()}) matches "${matchedPromo.title}" (${matchedPromo.discountBadge}${matchedPromo.promoCode ? `, code ${matchedPromo.promoCode}` : ''}) via ${matchedPromo.eligibleMethod}.`
          : `Your top Bucket List goal "${topGoal.name}" is ${Math.round((topGoal.savedLkr / topGoal.targetLkr) * 100)}% funded. Keep your monthly Rs. ${topGoal.autoSweepMonthlyLkr.toLocaleString()} auto-sweep active to hit ${topGoal.targetDate}.`;
      } else if (/save|surplus|invest|unit trust|cse/i.test(lower)) {
        replyText = `You currently have Rs. ${remaining.toLocaleString()} remaining inside your monthly budget cap (Rs. ${totalSpent.toLocaleString()} spent of Rs. ${totalCap.toLocaleString()}). Sweeping Rs. ${Math.min(remaining, 15000).toLocaleString()} into your CAL/NDB Money Market Fund (+11.2% APY) preserves next-day liquidity while boosting yield.`;
      } else {
        replyText = `Live Ledger Summary: You've spent Rs. ${totalSpent.toLocaleString()} of Rs. ${totalCap.toLocaleString()} this month (Rs. ${remaining.toLocaleString()} safe buffer left). Highest category: ${topEnv?.title ?? 'Groceries'} at Rs. ${Math.round(topEnv?.spentLkr ?? 0).toLocaleString()}. Ask me to match your Bucket List goals with active bank promotions or optimize surplus sweeps.`;
      }
    }

    await prisma.coPilotMessage.create({
      data: {
        userId,
        role: 'user',
        text: prompt,
        timestamp: 'Just now',
      },
    });

    const assistantMsg = await prisma.coPilotMessage.create({
      data: {
        userId,
        role: 'assistant',
        text: replyText,
        timestamp: aiSourceLabel,
        hasAllocationOptions,
      },
    });

    return sendOk(reply, {
      id: assistantMsg.id,
      role: 'assistant',
      text: assistantMsg.text,
      timestamp: assistantMsg.timestamp,
      hasAllocationOptions: assistantMsg.hasAllocationOptions,
    });
  });

  // 7. User Settings (AES-256-GCM Encrypted NIC & CDS Broker Fields)
  app.get('/api/v1/settings', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const [user, settingsRow] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.userSettings.findUnique({ where: { userId } }),
    ]);
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');

    const defaults = buildDefaultUserSettings({
      fullName: user.fullName,
      legalFullName: user.legalFullName,
      email: user.email,
      roleTitle: user.roleTitle,
      planBadge: 'AURA MEMBER',
      nicNumber: decryptField(user.nicNumberEnc),
      cdsBrokerAccount: decryptField(user.cdsBrokerEnc),
      webhookSecretDisplay: 'aura_wh_configured',
    });

    const stored = safeJsonParse<Record<string, unknown>>(settingsRow?.settingsJson, {});
    return sendOk(reply, {
      ...defaults,
      ...stored,
      email: user.email,
      nicNumber: decryptField(user.nicNumberEnc),
      cdsBrokerAccount: decryptField(user.cdsBrokerEnc),
      kycVerified: user.kycVerified,
    });
  });

  app.put('/api/v1/settings', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const body = z.record(z.unknown()).parse(request.body);

    const nicNumber = typeof body.nicNumber === 'string' ? body.nicNumber : undefined;
    const cdsBrokerAccount =
      typeof body.cdsBrokerAccount === 'string' ? body.cdsBrokerAccount : undefined;
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : undefined;
    const legalFullName =
      typeof body.legalFullName === 'string' ? body.legalFullName.trim() : undefined;
    const roleTitle = typeof body.roleTitle === 'string' ? body.roleTitle.trim() : undefined;

    // Strip plaintext sensitive PII before writing settingsJson; store encrypted on User
    const sanitizedForJson = { ...body };
    delete sanitizedForJson.nicNumber;
    delete sanitizedForJson.cdsBrokerAccount;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          ...(fullName ? { fullName } : {}),
          ...(legalFullName ? { legalFullName } : {}),
          ...(roleTitle ? { roleTitle } : {}),
          ...(nicNumber !== undefined ? { nicNumberEnc: encryptField(nicNumber) } : {}),
          ...(cdsBrokerAccount !== undefined
            ? { cdsBrokerEnc: encryptField(cdsBrokerAccount) }
            : {}),
        },
      }),
      prisma.userSettings.upsert({
        where: { userId },
        update: { settingsJson: JSON.stringify(sanitizedForJson) },
        create: { userId, settingsJson: JSON.stringify(sanitizedForJson) },
      }),
    ]);

    await recordAudit({
      userId,
      action: 'SETTINGS_UPDATED',
      entityType: 'UserSettings',
      entityId: userId,
      ipAddress: request.ip,
    });

    return sendOk(reply, body);
  });

  app.post('/api/v1/settings/reset', { preHandler: [requireAuth] }, async (request, reply) => {
    const userId = request.authUser!.sub;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User account not found');

    const freshDefaults = buildDefaultUserSettings({
      fullName: user.fullName,
      legalFullName: user.legalFullName,
      email: user.email,
      roleTitle: user.roleTitle,
      planBadge: 'AURA MEMBER',
      nicNumber: decryptField(user.nicNumberEnc),
      cdsBrokerAccount: decryptField(user.cdsBrokerEnc),
      webhookSecretDisplay: randomToken('aura_wh', 12),
    });

    const sanitized = { ...freshDefaults } as Record<string, unknown>;
    delete sanitized.nicNumber;
    delete sanitized.cdsBrokerAccount;

    await prisma.userSettings.upsert({
      where: { userId },
      update: { settingsJson: JSON.stringify(sanitized) },
      create: { userId, settingsJson: JSON.stringify(sanitized) },
    });

    await recordAudit({
      userId,
      action: 'SETTINGS_RESET',
      entityType: 'UserSettings',
      entityId: userId,
      ipAddress: request.ip,
    });

    return sendOk(reply, freshDefaults);
  });
}
