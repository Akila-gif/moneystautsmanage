import { prisma } from './prisma.js';

export function buildDefaultUserSettings(profile: {
  fullName: string;
  legalFullName: string;
  email: string;
  roleTitle: string;
  planBadge: string;
  nicNumber: string;
  cdsBrokerAccount: string;
  webhookSecretDisplay: string;
}) {
  return {
    fullName: profile.fullName,
    legalFullName: profile.legalFullName,
    email: profile.email,
    roleTitle: profile.roleTitle,
    officialRoleEntity: `${profile.roleTitle} • Aura Wealth LK`,
    planBadge: profile.planBadge,
    syncStatusLabel: 'Live Backend Sync',
    avatarDataUrl: null,
    baseCurrencyCode: 'LKR',
    timeZone: 'Asia/Colombo (UTC +05:30)',
    nicNumber: profile.nicNumber,
    cdsBrokerAccount: profile.cdsBrokerAccount,
    annualWealthCapLkr: 50000000,
    kycVerified: true,
    appearanceMode: 'light',
    glassBlurPx: 20,
    accentColor: 'blue',
    glassBlurEnabled: true,
    compactDensity: false,
    biometricLockEnabled: true,
    autoLockMinutes: '5',
    vaultEncrypted: true,
    comBankSmsActive: true,
    comBankPhone: '+94 77 123 4567',
    comBankLatencyMs: 14,
    sampathApiActive: true,
    sampathTokenDaysLeft: 28,
    cseAutoSyncActive: true,
    cseSyncFrequency: 'Realtime T+0',
    linkedBanks: [
      {
        id: 'bnk-combank',
        code: 'CB',
        brandHex: '#0047AB',
        bankName: 'Commercial Bank of Ceylon',
        accountType: 'Savings',
        last4: '4821',
        smsPhone: '+94 77 123 4567',
        active: true,
      },
      {
        id: 'bnk-sampath',
        code: 'SB',
        brandHex: '#EA580C',
        bankName: 'Sampath Bank Vishwa',
        accountType: 'Current',
        last4: '9012',
        smsPhone: '+94 77 123 4567',
        active: true,
      },
      {
        id: 'bnk-hnb',
        code: 'HNB',
        brandHex: '#0369A1',
        bankName: 'Hatton National Bank',
        accountType: 'Savings',
        last4: '3319',
        smsPhone: '+94 77 123 4567',
        active: true,
      },
    ],
    linkedCards: [
      {
        id: 'crd-combank-visa',
        nickname: 'ComBank Visa Signature',
        bankName: 'Commercial Bank',
        kind: 'Credit',
        network: 'VISA',
        last4: '4821',
        expiry: '08/28',
        monthlyLimitLkr: 450000,
        dueDay: '25th',
        autoTrackSms: true,
      },
      {
        id: 'crd-sampath-inf',
        nickname: 'Sampath Visa Infinite',
        bankName: 'Sampath Bank',
        kind: 'Credit',
        network: 'VISA',
        last4: '9012',
        expiry: '11/27',
        monthlyLimitLkr: 600000,
        dueDay: '18th',
        autoTrackSms: true,
      },
    ],
    paymentGateways: [
      {
        id: 'gw-koko',
        code: 'KOKO',
        brandHex: '#7C3AED',
        name: 'Koko Pay (3x BNPL)',
        category: 'BNPL (Installments)',
        description: 'Tracks 3-month interest-free split payments automatically',
        accountHandle: '+94 77 123 4567',
        active: true,
      },
      {
        id: 'gw-mintpay',
        code: 'MINT',
        brandHex: '#0D9488',
        name: 'Mintpay (3x BNPL)',
        category: 'BNPL (Installments)',
        description: 'Monitors retail & tech installment schedules',
        accountHandle: '+94 77 123 4567',
        active: true,
      },
      {
        id: 'gw-frimi',
        code: 'FRIMI',
        brandHex: '#E11D48',
        name: 'FriMi Digital Wallet',
        category: 'Digital Wallet',
        description: 'Instant QR, merchant pay & cashback sync',
        accountHandle: '+94 77 123 4567',
        active: true,
      },
      {
        id: 'gw-lankaqr',
        code: 'LQR',
        brandHex: '#0F766E',
        name: 'LankaQR Direct',
        category: 'QR Payments',
        description: 'Logs instant bank-to-merchant QR payments',
        active: true,
      },
    ],
    financialHandling: {
      autoTrackInstallments: true,
      dueReminderDays: '3',
      autoConvertFxToLkr: true,
      largeSpendAlertLkr: 50000,
      duplicateAlertProtection: true,
    },
    cameraFps: '60 FPS',
    autoCropReceipts: true,
    autoCategorizeBills: true,
    aiAutoMode: true,
    budgetAlertPct: '85',
    autoSuggestSavings: true,
    cloudBackupEnabled: true,
    weeklyColdBackup: true,
    deviceName: 'MacBook Pro M3 Max',
    localCacheMb: 184,
    healthPct: 99.8,
    appConfig: {
      smsPlatformMode: 'auto',
      iosShortcutEnabled: true,
      iosShortcutSecret: profile.webhookSecretDisplay,
      androidDirectSmsPermission: true,
      androidNotificationListener: true,
      androidBackgroundUnrestricted: true,
      monitoredSmsSenders: [
        'ComBank',
        'Sampath',
        'HNB',
        'NTB',
        'Koko',
        'Mintpay',
        'Uber',
        'PickMe',
        'Keells',
        'Cargills',
      ],
      currencyFormatStyle: 'Rs. 12,500.00',
      fxRatesToLkr: { USD: 298.5, GBP: 382.0, EUR: 324.0, AUD: 196.0 },
      cardFxMarkupPct: 2.5,
      budgetResetDay: '25',
      defaultVatPct: 18,
      instantBudgetAlerts: true,
      maskBalancesOnLaunch: false,
      autoMatchSmsWithReceipts: true,
    },
  };
}

export async function seedUserWorkspace(
  userId: string,
  profile: {
    fullName: string;
    legalFullName: string;
    email: string;
    roleTitle: string;
    planBadge: string;
    nicNumber: string;
    cdsBrokerAccount: string;
    webhookSecretDisplay: string;
    spendScale?: number;
  }
) {
  const scale = profile.spendScale ?? 1;

  // 1. Settings
  await prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      settingsJson: JSON.stringify(buildDefaultUserSettings(profile)),
    },
  });

  // 2. Monthly Budget Envelopes
  const envCount = await prisma.envelope.count({ where: { userId } });
  const envelopesCreated: Record<string, string> = {};
  if (envCount === 0) {
    const envs = [
      {
        code: 'GRO',
        title: 'Groceries & Supermarkets',
        categoryKey: 'Groceries',
        spentLkr: Math.round(64500 * scale),
        capLkr: 77000,
        subtitle: 'Keells Super, Cargills & Arpico',
        statusLabel: 'On Track',
        statusTone: 'green',
        accentHex: '#34C759',
      },
      {
        code: 'TRN',
        title: 'Transport & Commute',
        categoryKey: 'Transport',
        spentLkr: Math.round(38400 * scale),
        capLkr: 45000,
        subtitle: 'Uber Ride, PickMe & Lanka IOC Fuel',
        statusLabel: 'Watch',
        statusTone: 'orange',
        accentHex: '#007AFF',
      },
      {
        code: 'FOD',
        title: 'Food & Cafes',
        categoryKey: 'Food',
        spentLkr: Math.round(28500 * scale),
        capLkr: 35000,
        subtitle: 'Uber Eats, PickMe Food & Barista',
        statusLabel: 'Watch',
        statusTone: 'orange',
        accentHex: '#FF9500',
      },
      {
        code: 'UTL',
        title: 'Bills & Utilities',
        categoryKey: 'Utilities',
        spentLkr: Math.round(18200 * scale),
        capLkr: 30000,
        subtitle: 'Dialog Fiber, CEB Electricity & Water',
        statusLabel: 'On Track',
        statusTone: 'purple',
        accentHex: '#5856D6',
      },
    ];
    for (const e of envs) {
      const rec = await prisma.envelope.create({ data: { userId, ...e } });
      envelopesCreated[e.categoryKey] = rec.id;
    }
  }

  // 3. 1-Tap Quick Buy Presets (Max 6)
  const presetCount = await prisma.quickExpensePreset.count({ where: { userId } });
  if (presetCount === 0) {
    const presets = [
      {
        label: 'Morning Coffee',
        merchant: 'Barista Coffee',
        amountLkr: 850,
        categoryKey: 'Food',
        paymentMethod: 'ComBank Visa •••• 4821',
        iconKey: 'coffee',
        accentHex: '#FF9500',
        note: 'Instant 1-tap iced latte',
        tapCount: 6,
        sortOrder: 0,
      },
      {
        label: 'Daily Lunch',
        merchant: 'Office Cafe',
        amountLkr: 650,
        categoryKey: 'Food',
        paymentMethod: 'Cash (LKR)',
        iconKey: 'food',
        accentHex: '#F97316',
        note: 'Quick daily lunch packet',
        tapCount: 11,
        sortOrder: 1,
      },
      {
        label: 'Office Ride',
        merchant: 'PickMe Ride',
        amountLkr: 950,
        categoryKey: 'Transport',
        paymentMethod: 'FriMi Wallet',
        iconKey: 'ride',
        accentHex: '#007AFF',
        note: 'Colombo tuk / car ride',
        tapCount: 8,
        sortOrder: 2,
      },
      {
        label: 'Milk & Bread',
        merchant: 'Keells Super',
        amountLkr: 1450,
        categoryKey: 'Groceries',
        paymentMethod: 'LankaQR Scan',
        iconKey: 'grocery',
        accentHex: '#34C759',
        note: 'Evening essentials',
        tapCount: 4,
        sortOrder: 3,
      },
      {
        label: 'Fuel Top-Up',
        merchant: 'Lanka IOC',
        amountLkr: 3500,
        categoryKey: 'Transport',
        paymentMethod: 'ComBank Visa •••• 4821',
        iconKey: 'fuel',
        accentHex: '#5856D6',
        note: 'Petrol pump refill',
        tapCount: 3,
        sortOrder: 4,
      },
      {
        label: 'Mobile Reload',
        merchant: 'Dialog Axiata',
        amountLkr: 1000,
        categoryKey: 'Utilities',
        paymentMethod: 'Dialog Genie',
        iconKey: 'bill',
        accentHex: '#AF52DE',
        note: 'Quick data pack reload',
        tapCount: 2,
        sortOrder: 5,
      },
    ];
    await prisma.quickExpensePreset.createMany({
      data: presets.map((p) => ({ userId, ...p })),
    });
  }

  // 4. Sample SMS Bank Alerts & Scanned Expenses
  const txCount = await prisma.expenseTransaction.count({ where: { userId } });
  if (txCount === 0) {
    const items = [
      {
        entryOrigin: 'SMS_ALERT',
        initials: 'KS',
        badgeBg: '#EAFAEF',
        badgeText: '#16A34A',
        merchant: 'Keells Super Crescat',
        subtitle: 'ComBank Visa •••• 4821 • Auto SMS',
        category: 'Home & Groceries',
        categoryKey: 'Groceries',
        amountLkr: 12450,
        source: 'ComBank SMS Alert',
        status: 'Needs Review',
        statusTone: 'orange',
        timestamp: 'Today, 09:42 AM',
        breakdown: 'Weekly fresh produce, dairy & household staples',
        confirmed: false,
        taxDeductible: false,
      },
      {
        entryOrigin: 'SMS_ALERT',
        initials: 'UE',
        badgeBg: '#FFF4E5',
        badgeText: '#EA580C',
        merchant: 'Uber Eats Colombo',
        subtitle: 'Sampath Visa •••• 9012 • Auto SMS',
        category: 'Food & Cafes',
        categoryKey: 'Food',
        amountLkr: 3850,
        source: 'Sampath SMS Alert',
        status: 'Needs Review',
        statusTone: 'blue',
        timestamp: 'Yesterday, 08:15 PM',
        breakdown: 'Dinner delivery • Colombo 03',
        confirmed: false,
        taxDeductible: false,
      },
      {
        entryOrigin: 'SMS_ALERT',
        initials: 'PM',
        badgeBg: '#EBF5FF',
        badgeText: '#007AFF',
        merchant: 'PickMe Ride Flex',
        subtitle: 'FriMi Wallet • Instant Sync',
        category: 'Transport',
        categoryKey: 'Transport',
        amountLkr: 1420,
        source: 'FriMi Push Alert',
        status: 'Confirmed',
        statusTone: 'green',
        timestamp: 'Yesterday, 05:30 PM',
        breakdown: 'Colombo 02 to Rajagiriya commute',
        confirmed: true,
        taxDeductible: true,
      },
      {
        entryOrigin: 'OCR_RECEIPT',
        initials: 'CF',
        badgeBg: '#FFEBEA',
        badgeText: '#DC2626',
        merchant: 'Cargills Food City',
        subtitle: 'INV-88241 • Client OCR Scan',
        category: 'Home & Groceries',
        categoryKey: 'Groceries',
        amountLkr: 8920,
        source: 'Client-Side Receipt OCR',
        status: 'Verified',
        statusTone: 'green',
        timestamp: '2 days ago',
        breakdown: '6 line items verified locally on device',
        confirmed: true,
        taxDeductible: false,
      },
      {
        entryOrigin: 'SMS_ALERT',
        initials: 'DL',
        badgeBg: '#F3E8FF',
        badgeText: '#7C3AED',
        merchant: 'Dialog Home Broadband',
        subtitle: 'ComBank Auto-Debit • Monthly Bill',
        category: 'Utilities & Bills',
        categoryKey: 'Utilities',
        amountLkr: 6450,
        source: 'ComBank SMS Alert',
        status: 'Confirmed',
        statusTone: 'green',
        timestamp: '3 days ago',
        breakdown: 'Monthly Fiber Unlimited Internet',
        confirmed: true,
        taxDeductible: true,
      },
    ];
    for (const item of items) {
      await prisma.expenseTransaction.create({
        data: {
          userId,
          envelopeId: envelopesCreated[item.categoryKey] ?? null,
          ...item,
        },
      });
    }
  }

  // 5. Wealth Pillars, Income Streams, Bucket List, Promotions & Surplus Rules
  if ((await prisma.assetPillar.count({ where: { userId } })) === 0) {
    await prisma.assetPillar.createMany({
      data: [
        {
          userId,
          code: 'CSE',
          name: 'Colombo Stock Exchange Equities',
          valueLkr: Math.round(6850000 * scale),
          allocationPct: 53.2,
          holdingsSummary: 'JKH, COMB, SAMP, DIAL & HHL Blue-Chip Basket',
          yieldPct: 14.8,
          accentHex: '#34C759',
        },
        {
          userId,
          code: 'MMF',
          name: 'CAL & NDB Wealth Unit Trusts',
          valueLkr: Math.round(4800000 * scale),
          allocationPct: 34.9,
          holdingsSummary: 'Liquid Money Market & Fixed Income T+1',
          yieldPct: 11.2,
          accentHex: '#007AFF',
        },
        {
          userId,
          code: 'FX',
          name: 'USD RFC & Gold Reserve',
          valueLkr: Math.round(2200000 * scale),
          allocationPct: 11.9,
          holdingsSummary: 'Foreign currency hedge & sovereign savings',
          yieldPct: 6.4,
          accentHex: '#FF9500',
        },
      ],
    });
  }

  if ((await prisma.incomeStream.count({ where: { userId } })) === 0) {
    await prisma.incomeStream.createMany({
      data: [
        {
          userId,
          source: 'Primary Executive Salary',
          schedule: '25th of every month • ComBank',
          monthlyAmountLkr: Math.round(620000 * scale),
          type: 'Salary',
        },
        {
          userId,
          source: 'CSE Dividends & Unit Trust Yield',
          schedule: 'Monthly / Quarterly Distribution',
          monthlyAmountLkr: Math.round(84500 * scale),
          type: 'Dividend',
        },
        {
          userId,
          source: 'Tech Advisory & Consulting',
          schedule: 'Bi-monthly Retainer (USD -> LKR)',
          monthlyAmountLkr: Math.round(145000 * scale),
          type: 'Advisory',
        },
      ],
    });
  }

  if ((await prisma.sinkingFund.count({ where: { userId } })) === 0) {
    await prisma.sinkingFund.createMany({
      data: [
        {
          userId,
          name: 'MacBook Pro M4 Upgrade',
          savedLkr: Math.round(490000 * scale),
          targetLkr: 650000,
          targetDate: 'Aug 2027',
          autoSweepMonthlyLkr: 40000,
          accentHex: '#007AFF',
          category: 'Tech & Gear',
          priority: 'High',
          note: 'Watch Futureworld & Abans ComBank Visa / Koko tech promos',
        },
        {
          userId,
          name: 'Tokyo Cherry Blossom Trip',
          savedLkr: Math.round(520000 * scale),
          targetLkr: 850000,
          targetDate: 'Apr 2027',
          autoSweepMonthlyLkr: 55000,
          accentHex: '#AF52DE',
          category: 'Travel',
          priority: 'Dream',
          note: 'Flights + hotel savings target',
        },
        {
          userId,
          name: 'Home Solar Inverter Battery',
          savedLkr: Math.round(215000 * scale),
          targetLkr: 320000,
          targetDate: 'Oct 2027',
          autoSweepMonthlyLkr: 25000,
          accentHex: '#34C759',
          category: 'Home & Life',
          priority: 'Medium',
          note: 'Cut monthly CEB electricity bill by 70%',
        },
      ],
    });
  }

  if ((await prisma.userPromotion.count({ where: { userId } })) === 0) {
    await prisma.userPromotion.createMany({
      data: [
        {
          userId,
          brandCode: 'KEELLS',
          merchantName: 'Keells Super',
          title: '25% Off Fresh Produce & Groceries on Weekends',
          discountBadge: '25% OFF',
          category: 'Groceries',
          eligibleMethod: 'ComBank Visa Credit Cards',
          matchKeywordsJson: JSON.stringify(['combank', 'commercial', 'visa']),
          promoCode: 'CBKEELLS25',
          expiresOn: 'Dec 31, 2026',
          minSpendLkr: 4000,
          sourceType: 'scraped',
          sourceLabel: 'General Deals DB • ComBank Offers',
          terms: 'Max discount Rs. 2,500 per transaction on Saturdays & Sundays.',
          saved: true,
          accentHex: '#006B27',
        },
        {
          userId,
          brandCode: 'KOKO',
          merchantName: 'Futureworld & Apple Partners',
          title: 'Rs. 15,000 Instant Off MacBook & iPhone Splits via Koko / ComBank',
          discountBadge: 'Rs. 15,000 OFF',
          category: 'Shopping',
          eligibleMethod: 'ComBank Visa / Koko 3x',
          matchKeywordsJson: JSON.stringify(['koko', 'combank', 'visa']),
          promoCode: 'VIPTECH15K',
          expiresOn: 'Dec 28, 2026',
          minSpendLkr: 150000,
          sourceType: 'scraped',
          sourceLabel: 'Matched to Bucket List • MacBook Pro M4',
          terms: 'Valid on Apple laptops and accessories at authorized Colombo outlets.',
          saved: true,
          accentHex: '#7C3AED',
        },
        {
          userId,
          brandCode: 'UBER',
          merchantName: 'Uber Eats Sri Lanka',
          title: '20% Off Dinner Orders Over Rs. 2,500 with Sampath Visa',
          discountBadge: '20% OFF',
          category: 'Food & Delivery',
          eligibleMethod: 'Sampath Visa Infinite',
          matchKeywordsJson: JSON.stringify(['sampath', 'visa']),
          promoCode: 'SAMPATH20',
          expiresOn: 'Jan 15, 2027',
          minSpendLkr: 2500,
          sourceType: 'scraped',
          sourceLabel: 'General Deals DB • Sampath Offers',
          terms: 'Up to 3 redemptions per month.',
          saved: false,
          accentHex: '#16A34A',
        },
      ],
    });
  }

  if ((await prisma.surplusRule.count({ where: { userId } })) === 0) {
    await prisma.surplusRule.createMany({
      data: [
        {
          userId,
          name: 'Unspent Grocery Surplus Sweep',
          triggerCondition: 'Month-end Grocery balance > Rs. 5,000',
          targetDestination: 'CAL Money Market Fund (+11.2% APY)',
          active: true,
        },
        {
          userId,
          name: 'Payday 10% Bucket List Auto-Split',
          triggerCondition: 'On 25th Salary SMS detected',
          targetDestination: 'Tokyo Trip & MacBook Bucket List',
          active: true,
        },
        {
          userId,
          name: 'Large Spend Guard (> Rs. 50,000)',
          triggerCondition: 'Single card debit > Rs. 50,000',
          targetDestination: 'Instant High-Priority Push & Audit Tag',
          active: true,
        },
      ],
    });
  }

  if ((await prisma.coPilotMessage.count({ where: { userId } })) === 0) {
    await prisma.coPilotMessage.create({
      data: {
        userId,
        role: 'assistant',
        text: `Welcome back, ${profile.fullName.split(' ')[0]}! I'm connected live to your Aura Wealth ledger. Ask me about your monthly spending pace, safe daily limit, or Bucket List savings ETA.`,
        timestamp: 'Ready • Aura Backend',
        hasAllocationOptions: false,
      },
    });
  }
}

export function buildFreshUserSettings(profile: {
  fullName: string;
  legalFullName: string;
  email: string;
  roleTitle: string;
  planBadge: string;
  webhookSecretDisplay: string;
}) {
  return {
    fullName: profile.fullName,
    legalFullName: profile.legalFullName,
    email: profile.email,
    roleTitle: profile.roleTitle,
    officialRoleEntity: `${profile.roleTitle} • Aura Wealth`,
    planBadge: profile.planBadge,
    syncStatusLabel: 'Live Backend Sync',
    avatarDataUrl: null,
    baseCurrencyCode: 'LKR',
    timeZone: 'Asia/Colombo (UTC +05:30)',
    nicNumber: '',
    cdsBrokerAccount: '',
    annualWealthCapLkr: 0,
    kycVerified: false,
    appearanceMode: 'light',
    glassBlurPx: 20,
    accentColor: 'blue',
    glassBlurEnabled: true,
    compactDensity: false,
    biometricLockEnabled: false,
    autoLockMinutes: '5',
    vaultEncrypted: true,
    comBankSmsActive: false,
    comBankPhone: '',
    comBankLatencyMs: 0,
    sampathApiActive: false,
    sampathTokenDaysLeft: 0,
    cseAutoSyncActive: false,
    cseSyncFrequency: 'Manual',
    linkedBanks: [],
    linkedCards: [],
    paymentGateways: [],
    financialHandling: {
      autoTrackInstallments: true,
      dueReminderDays: '3',
      autoConvertFxToLkr: true,
      largeSpendAlertLkr: 50000,
      duplicateAlertProtection: true,
    },
    cameraFps: '60 FPS',
    autoCropReceipts: true,
    autoCategorizeBills: true,
    aiAutoMode: true,
    budgetAlertPct: '85',
    autoSuggestSavings: true,
    cloudBackupEnabled: false,
    weeklyColdBackup: false,
    deviceName: 'Web Browser',
    localCacheMb: 0,
    healthPct: 100,
    appConfig: {
      smsPlatformMode: 'auto',
      iosShortcutEnabled: false,
      iosShortcutSecret: profile.webhookSecretDisplay,
      androidDirectSmsPermission: false,
      androidNotificationListener: false,
      androidBackgroundUnrestricted: false,
      monitoredSmsSenders: [],
      currencyFormatStyle: 'Rs. 12,500.00',
      fxRatesToLkr: { USD: 298.5, GBP: 382.0, EUR: 324.0, AUD: 196.0 },
      cardFxMarkupPct: 2.5,
      budgetResetDay: '1',
      defaultVatPct: 18,
      instantBudgetAlerts: true,
      maskBalancesOnLaunch: false,
      autoMatchSmsWithReceipts: true,
    },
  };
}

/**
 * Initializes a completely fresh, empty workspace for newly registered users:
 * - Zero dummy expenses, zero Quick Buy presets, zero investments, zero income streams,
 *   zero Bucket List goals, zero promotions, zero surplus rules, zero linked banks/cards.
 * - Initializes the 4 standard spending category envelopes at Rs. 0 spent so expenses
 *   and scanned bills can be tracked immediately.
 */
export async function initializeFreshUserWorkspace(
  userId: string,
  profile: {
    fullName: string;
    legalFullName: string;
    email: string;
    roleTitle: string;
    planBadge: string;
    webhookSecretDisplay: string;
  }
) {
  await prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      settingsJson: JSON.stringify(buildFreshUserSettings(profile)),
    },
  });

  const envCount = await prisma.envelope.count({ where: { userId } });
  if (envCount === 0) {
    await prisma.envelope.createMany({
      data: [
        {
          userId,
          code: 'GRO',
          title: 'Groceries & Supermarkets',
          categoryKey: 'Groceries',
          spentLkr: 0,
          capLkr: 50000,
          subtitle: 'No expenses logged yet',
          statusLabel: 'On Track',
          statusTone: 'green',
          accentHex: '#34C759',
        },
        {
          userId,
          code: 'TRN',
          title: 'Transport & Commute',
          categoryKey: 'Transport',
          spentLkr: 0,
          capLkr: 25000,
          subtitle: 'No expenses logged yet',
          statusLabel: 'On Track',
          statusTone: 'green',
          accentHex: '#007AFF',
        },
        {
          userId,
          code: 'FOD',
          title: 'Food & Cafes',
          categoryKey: 'Food',
          spentLkr: 0,
          capLkr: 25000,
          subtitle: 'No expenses logged yet',
          statusLabel: 'On Track',
          statusTone: 'green',
          accentHex: '#FF9500',
        },
        {
          userId,
          code: 'UTL',
          title: 'Bills & Utilities',
          categoryKey: 'Utilities',
          spentLkr: 0,
          capLkr: 20000,
          subtitle: 'No expenses logged yet',
          statusLabel: 'On Track',
          statusTone: 'green',
          accentHex: '#5856D6',
        },
      ],
    });
  }

  if ((await prisma.coPilotMessage.count({ where: { userId } })) === 0) {
    await prisma.coPilotMessage.create({
      data: {
        userId,
        role: 'assistant',
        text: `Welcome to Aura Wealth, ${profile.fullName.split(' ')[0]}! Your account is completely fresh. Start by logging your first expense, scanning a receipt, setting your monthly budget limits, or adding a Bucket List goal.`,
        timestamp: 'Ready • Aura AI',
        hasAllocationOptions: false,
      },
    });
  }
}
