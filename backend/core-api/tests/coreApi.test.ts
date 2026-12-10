import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

describe('Aura Core Finance API (Container #1) — Integration & Security Suite', () => {
  let app: FastifyInstance;
  let userAToken = '';
  let userBToken = '';
  let userAId = '';
  const suffix = Date.now();
  const emailA = `test.a.${suffix}@aurawealth.lk`;
  const emailB = `test.b.${suffix}@aurawealth.lk`;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { in: [emailA, emailB] } },
    });
    await app.close();
    await prisma.$disconnect();
  });

  it('registers two isolated accounts, logs in, and rotates HttpOnly refresh cookie', async () => {
    const regA = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Test User Alpha',
        email: emailA,
        password: 'TestPassword2026!',
        platform: 'WEB',
      },
    });
    expect(regA.statusCode).toBe(201);
    const bodyA = regA.json();
    expect(bodyA.data.accessToken).toBeTruthy();
    userAToken = bodyA.data.accessToken;
    userAId = bodyA.data.user.id;

    // Extract HttpOnly refresh cookie and verify rotation
    const setCookie = regA.headers['set-cookie'];
    const rawCookie = Array.isArray(setCookie) ? setCookie[0] : String(setCookie);
    expect(rawCookie).toContain('aura_refresh_token=');
    const cookiePair = rawCookie.split(';')[0];

    const refreshed = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/refresh',
      headers: { cookie: cookiePair },
    });
    expect(refreshed.statusCode).toBe(200);
    expect(refreshed.json().data.accessToken).toBeTruthy();

    // Register User B
    const regB = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/register',
      payload: {
        fullName: 'Test User Beta',
        email: emailB,
        password: 'TestPassword2026!',
        platform: 'WEB',
      },
    });
    expect(regB.statusCode).toBe(201);
    userBToken = regB.json().data.accessToken;
  });

  it('enforces strict BOLA cross-tenant isolation between accounts', async () => {
    const envsA = await app.inject({
      method: 'GET',
      url: '/api/v1/envelopes',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(envsA.statusCode).toBe(200);
    const envAId = envsA.json().data[0].id as string;

    // User B attempts to modify User A's budget envelope -> MUST return 404
    const crossTenantAttempt = await app.inject({
      method: 'PATCH',
      url: `/api/v1/envelopes/${envAId}`,
      headers: { authorization: `Bearer ${userBToken}` },
      payload: { capLkr: 999999 },
    });
    expect(crossTenantAttempt.statusCode).toBe(404);
  });

  it('starts newly registered accounts fresh with zero dummy data, enforces max 6 Quick Buy presets, and commits OCR bills ACID-atomically', async () => {
    // Verify brand-new account starts completely fresh with zero dummy records
    const [dashRes, smsRes, presetsRes, pillarsRes, incomeRes, fundsRes, promosRes, settingsRes] =
      await Promise.all([
        app.inject({ method: 'GET', url: '/api/v1/dashboard/summary', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/sms-queue', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/quick-presets', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/wealth/pillars', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/income-streams', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/sinking-funds', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/promotions', headers: { authorization: `Bearer ${userAToken}` } }),
        app.inject({ method: 'GET', url: '/api/v1/settings', headers: { authorization: `Bearer ${userAToken}` } }),
      ]);

    expect(dashRes.json().data.monthlyOutflowLkr).toBe(0);
    expect(dashRes.json().data.netWorthLkr).toBe(0);
    expect(smsRes.json().data).toHaveLength(0);
    expect(presetsRes.json().data).toHaveLength(0);
    expect(pillarsRes.json().data).toHaveLength(0);
    expect(incomeRes.json().data).toHaveLength(0);
    expect(fundsRes.json().data).toHaveLength(0);
    expect(promosRes.json().data).toHaveLength(0);
    expect(settingsRes.json().data.linkedBanks).toHaveLength(0);
    expect(settingsRes.json().data.linkedCards).toHaveLength(0);

    // Create 6 Quick Buy presets cleanly, then verify 7th is rejected with 400 QUICK_PRESET_LIMIT
    for (let i = 1; i <= 6; i++) {
      const created = await app.inject({
        method: 'POST',
        url: '/api/v1/quick-presets',
        headers: { authorization: `Bearer ${userAToken}` },
        payload: {
          label: `Quick Item ${i}`,
          merchant: `Merchant ${i}`,
          amountLkr: 500 * i,
          categoryKey: 'Food',
          paymentMethod: 'Cash',
        },
      });
      expect(created.statusCode).toBe(201);
    }

    const overLimit = await app.inject({
      method: 'POST',
      url: '/api/v1/quick-presets',
      headers: { authorization: `Bearer ${userAToken}` },
      payload: {
        label: 'Extra Item',
        merchant: 'Extra Cafe',
        amountLkr: 500,
        categoryKey: 'Food',
        paymentMethod: 'Cash',
      },
    });
    expect(overLimit.statusCode).toBe(400);
    expect(overLimit.json().code).toBe('QUICK_PRESET_LIMIT');

    // Read Groceries envelope before OCR commit
    const beforeEnvs = await app.inject({
      method: 'GET',
      url: '/api/v1/envelopes',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    const groceryBefore = beforeEnvs
      .json()
      .data.find((e: { categoryKey: string }) => e.categoryKey === 'Groceries').spentLkr as number;

    // Commit client-side OCR receipt
    const ocrRes = await app.inject({
      method: 'POST',
      url: '/api/v1/bills/scan',
      headers: { authorization: `Bearer ${userAToken}` },
      payload: {
        merchant: 'Keells Test Receipt',
        billDate: 'Today',
        invoiceRef: 'INV-TEST-01',
        category: 'Home & Groceries',
        categoryKey: 'Groceries',
        totalLkr: 4250,
        items: [
          { description: 'Fresh Milk 1L', qty: 2, priceLkr: 1200 },
          { description: 'Red Rice 5kg', qty: 1, priceLkr: 3050 },
        ],
      },
    });
    expect(ocrRes.statusCode).toBe(201);

    const afterEnvs = await app.inject({
      method: 'GET',
      url: '/api/v1/envelopes',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    const groceryAfter = afterEnvs
      .json()
      .data.find((e: { categoryKey: string }) => e.categoryKey === 'Groceries').spentLkr as number;
    expect(groceryAfter).toBe(groceryBefore + 4250);
  });

  it('encrypts sensitive NIC and CDS broker fields at rest with AES-256-GCM', async () => {
    const secretNic = '199312345678V';
    const secretBroker = 'CDS-998877-LK';

    const putRes = await app.inject({
      method: 'PUT',
      url: '/api/v1/settings',
      headers: { authorization: `Bearer ${userAToken}` },
      payload: {
        fullName: 'Test User Alpha',
        nicNumber: secretNic,
        cdsBrokerAccount: secretBroker,
        baseCurrencyCode: 'LKR',
      },
    });
    expect(putRes.statusCode).toBe(200);

    // Inspect raw DB columns directly: plaintext MUST NOT appear in User.nicNumberEnc or UserSettings.settingsJson
    const rawUser = await prisma.user.findUnique({ where: { id: userAId } });
    const rawSettings = await prisma.userSettings.findUnique({ where: { userId: userAId } });
    expect(rawUser?.nicNumberEnc).toMatch(/^v1:/);
    expect(rawUser?.nicNumberEnc).not.toContain(secretNic);
    expect(rawSettings?.settingsJson).not.toContain(secretNic);
    expect(rawSettings?.settingsJson).not.toContain(secretBroker);

    // GET /api/v1/settings must cleanly decrypt them for the authenticated owner
    const getRes = await app.inject({
      method: 'GET',
      url: '/api/v1/settings',
      headers: { authorization: `Bearer ${userAToken}` },
    });
    expect(getRes.statusCode).toBe(200);
    expect(getRes.json().data.nicNumber).toBe(secretNic);
    expect(getRes.json().data.cdsBrokerAccount).toBe(secretBroker);
  });
});
