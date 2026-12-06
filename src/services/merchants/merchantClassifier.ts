import type { MerchantCategoryKey } from '../../types/domain';

export type DirectMerchantId =
  | 'uber-ride'
  | 'pickme-ride'
  | 'uber-eats'
  | 'pickme-food'
  | 'keells'
  | 'cargills'
  | string;

export type MerchantGroupKey = Exclude<MerchantCategoryKey, 'All'>;

export interface DirectMerchantFeedConfig {
  id: DirectMerchantId;
  brandCode: string;
  customDomain?: string;
  name: string;
  categoryKey: MerchantGroupKey;
  categoryLabel: 'Transport (Rides & Fuel)' | 'Food & Delivery' | 'Groceries' | 'Utilities & Bills';
  syncChannel: string;
  description: string;
  gradient: string;
  sampleSms: string;
  defaultPaymentMethod: string;
  /** True when user manually added or auto-discovered from another shop payment */
  isCustom?: boolean;
}

export const EXTRA_SHOP_PRESETS: Array<{
  brandCode: string;
  name: string;
  customDomain?: string;
  categoryKey: MerchantGroupKey;
  description: string;
}> = [
  {
    brandCode: 'ARPICO',
    name: 'Arpico Supercentre',
    customDomain: 'arpicosupercentre.com',
    categoryKey: 'Groceries',
    description: 'Supermarket groceries & home goods',
  },
  {
    brandCode: 'GLOMARK',
    name: 'Softlogic Glomark',
    customDomain: 'glomark.lk',
    categoryKey: 'Groceries',
    description: 'Premium grocery & imported food shopping',
  },
  {
    brandCode: 'SPAR',
    name: 'SPAR Supermarket',
    customDomain: 'spar2u.lk',
    categoryKey: 'Groceries',
    description: 'Daily groceries & bakery runs',
  },
  {
    brandCode: 'BARISTA',
    name: 'Barista Coffee',
    customDomain: 'barista.lk',
    categoryKey: 'Food',
    description: 'Coffee shops & cafe bills',
  },
  {
    brandCode: 'PIZZAHUT',
    name: 'Pizza Hut Sri Lanka',
    customDomain: 'pizzahut.lk',
    categoryKey: 'Food',
    description: 'Dine-in & pizza delivery orders',
  },
  {
    brandCode: 'DIALOG',
    name: 'Dialog Axiata',
    customDomain: 'dialog.lk',
    categoryKey: 'Utilities',
    description: 'Mobile, Home Broadband & Dialog TV bills',
  },
  {
    brandCode: 'SLT',
    name: 'SLT-Mobitel Fiber',
    customDomain: 'slt.lk',
    categoryKey: 'Utilities',
    description: 'Home Fiber internet & phone bills',
  },
  {
    brandCode: 'CEB',
    name: 'CEB Electricity',
    customDomain: 'ceb.lk',
    categoryKey: 'Utilities',
    description: 'Monthly electricity utility bill',
  },
];

export function getCategoryLabel(cat: MerchantGroupKey): DirectMerchantFeedConfig['categoryLabel'] {
  switch (cat) {
    case 'Transport':
      return 'Transport (Rides & Fuel)';
    case 'Food':
      return 'Food & Delivery';
    case 'Utilities':
      return 'Utilities & Bills';
    default:
      return 'Groceries';
  }
}

export function getCategoryGradient(cat: MerchantGroupKey): string {
  switch (cat) {
    case 'Transport':
      return 'linear-gradient(135deg, #1E1B4B 0%, #3730A3 58%, #4F46E5 100%)';
    case 'Food':
      return 'linear-gradient(135deg, #7C2D12 0%, #B45309 58%, #D97706 100%)';
    case 'Utilities':
      return 'linear-gradient(135deg, #3B0764 0%, #6B21A8 58%, #9333EA 100%)';
    default:
      return 'linear-gradient(135deg, #064E3B 0%, #047857 58%, #059669 100%)';
  }
}

export const DIRECT_MERCHANT_FEEDS: DirectMerchantFeedConfig[] = [
  // 1. TRANSPORT (RIDES)
  {
    id: 'uber-ride',
    brandCode: 'UBER',
    name: 'Uber Ride',
    categoryKey: 'Transport',
    categoryLabel: 'Transport (Rides & Fuel)',
    syncChannel: 'Trip Email + Bank SMS',
    description: 'Auto-splits Tuk, Zip & Premier rides into Transport',
    gradient: 'linear-gradient(135deg, #09090B 0%, #18181B 55%, #27272A 100%)',
    sampleSms: 'ComBank Alert: Card ending 4821 charged LKR 1,640.00 at UBER TRIP COLOMBO (Colombo 03 to Colombo 07).',
    defaultPaymentMethod: 'ComBank Visa •••• 4821',
  },
  {
    id: 'pickme-ride',
    brandCode: 'PICKME',
    name: 'PickMe Ride',
    categoryKey: 'Transport',
    categoryLabel: 'Transport (Rides & Fuel)',
    syncChannel: 'App Alert + Bank SMS',
    description: 'Captures PickMe Mini, Flex & Tuk fares automatically',
    gradient: 'linear-gradient(135deg, #422006 0%, #A16207 58%, #CA8A04 100%)',
    sampleSms: 'Your ComBank card 4821 was charged LKR 980.00 at PICKME RIDE (Nugegoda to Bambalapitiya).',
    defaultPaymentMethod: 'ComBank Visa •••• 4821',
  },

  // 2. FOOD & DELIVERY
  {
    id: 'uber-eats',
    brandCode: 'UBEREATS',
    name: 'Uber Eats',
    categoryKey: 'Food',
    categoryLabel: 'Food & Delivery',
    syncChannel: 'Order Email + Card SMS',
    description: 'Separates Uber Eats meals from Uber Rides automatically',
    gradient: 'linear-gradient(135deg, #052E16 0%, #14532D 55%, #166534 100%)',
    sampleSms: 'ComBank Alert: Paid LKR 3,450.00 at UBER EATS COLOMBO — Order from The Sandwich Factory.',
    defaultPaymentMethod: 'ComBank Visa •••• 4821',
  },
  {
    id: 'pickme-food',
    brandCode: 'PICKMEFOOD',
    name: 'PickMe Food',
    categoryKey: 'Food',
    categoryLabel: 'Food & Delivery',
    syncChannel: 'App Alert + Bank SMS',
    description: 'Separates PickMe Food deliveries from PickMe Rides',
    gradient: 'linear-gradient(135deg, #7C2D12 0%, #C2410C 55%, #EA580C 100%)',
    sampleSms: 'HNB Alert: LKR 2,290.00 paid to PICKME FOOD — Rice & Curry Lunch Pack.',
    defaultPaymentMethod: 'HNB Debit •••• 6619',
  },

  // 3. GROCERIES
  {
    id: 'keells',
    brandCode: 'KEELLS',
    name: 'Keells Super',
    categoryKey: 'Groceries',
    categoryLabel: 'Groceries',
    syncChannel: 'Nexus E-Bill + Bank SMS',
    description: 'Tracks Keells Crescat, online orders & Nexus points bills',
    gradient: 'linear-gradient(135deg, #064E3B 0%, #006B27 58%, #16A34A 100%)',
    sampleSms: 'ComBank Alert: Paid LKR 7,850.00 at KEELLS SUPER CRESCAT BOULEVARD (Groceries & Fresh Produce).',
    defaultPaymentMethod: 'ComBank Visa •••• 4821',
  },
  {
    id: 'cargills',
    brandCode: 'CARGILLS',
    name: 'Cargills Food City',
    categoryKey: 'Groceries',
    categoryLabel: 'Groceries',
    syncChannel: 'Receipt OCR + Bank SMS',
    description: 'Tracks Cargills Food City & Cargills Online grocery runs',
    gradient: 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 58%, #DC2626 100%)',
    sampleSms: 'NTB Amex Alert: LKR 5,420.00 charged at CARGILLS FOOD CITY COLOMBO 05.',
    defaultPaymentMethod: 'NTB Amex •••• 1042',
  },
];

export interface ClassifiedMerchantTransaction {
  merchantId: DirectMerchantId | 'other';
  brandCode: DirectMerchantFeedConfig['brandCode'] | 'OTHER';
  merchantName: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  categoryLabel: string;
  amountLkr: number;
  paymentMethod: string;
  note: string;
}

/**
 * Pure client-side smart classifier specifically engineered for Sri Lankan merchants.
 * Crucially checks "Uber Eats" BEFORE "Uber" and "PickMe Food" BEFORE "PickMe"
 * so food deliveries are never misclassified as transport rides.
 */
export function classifyMerchantMessage(rawText: string): ClassifiedMerchantTransaction | null {
  const text = rawText.trim();
  if (!text) return null;

  const lower = text.toLowerCase();

  // Extract LKR / Rs. amount
  const amountMatch =
    text.match(/(?:LKR|Rs\.?)\s*([\d,]+(?:\.\d{1,2})?)/i) ||
    text.match(/\b(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+\.\d{2})\b/);
  const amountLkr = amountMatch ? Number.parseFloat(amountMatch[1].replace(/,/g, '')) : 0;

  // Detect payment method hint
  let paymentMethod = 'Bank SMS Auto-Match';
  if (/koko/i.test(text)) paymentMethod = 'Koko (3x Split)';
  else if (/mintpay/i.test(text)) paymentMethod = 'Mintpay (3x Split)';
  else if (/frimi/i.test(text)) paymentMethod = 'FriMi Wallet';
  else if (/amex|ntb/i.test(text)) paymentMethod = 'NTB Amex •••• 1042';
  else if (/hnb/i.test(text)) paymentMethod = 'HNB Debit •••• 6619';
  else if (/combank|commercial|4821/i.test(text)) paymentMethod = 'ComBank Visa •••• 4821';

  // Priority order: Food delivery sub-brands BEFORE ride-hailing parent brands!
  if (/uber\s*eats|ubereats/i.test(lower)) {
    return {
      merchantId: 'uber-eats',
      brandCode: 'UBEREATS',
      merchantName: 'Uber Eats',
      categoryKey: 'Food',
      categoryLabel: 'Food & Delivery',
      amountLkr: amountLkr > 0 ? amountLkr : 2850,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/pick\s*me\s*food|pickmefood/i.test(lower)) {
    return {
      merchantId: 'pickme-food',
      brandCode: 'PICKMEFOOD',
      merchantName: 'PickMe Food',
      categoryKey: 'Food',
      categoryLabel: 'Food & Delivery',
      amountLkr: amountLkr > 0 ? amountLkr : 1950,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/\buber\b/i.test(lower)) {
    return {
      merchantId: 'uber-ride',
      brandCode: 'UBER',
      merchantName: 'Uber Ride',
      categoryKey: 'Transport',
      categoryLabel: 'Transport (Rides)',
      amountLkr: amountLkr > 0 ? amountLkr : 1450,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/pick\s*me|pickme/i.test(lower)) {
    return {
      merchantId: 'pickme-ride',
      brandCode: 'PICKME',
      merchantName: 'PickMe Ride',
      categoryKey: 'Transport',
      categoryLabel: 'Transport (Rides)',
      amountLkr: amountLkr > 0 ? amountLkr : 920,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/keells|nexus/i.test(lower)) {
    return {
      merchantId: 'keells',
      brandCode: 'KEELLS',
      merchantName: 'Keells Super',
      categoryKey: 'Groceries',
      categoryLabel: 'Groceries',
      amountLkr: amountLkr > 0 ? amountLkr : 6840,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/cargills|food\s*city/i.test(lower)) {
    return {
      merchantId: 'cargills',
      brandCode: 'CARGILLS',
      merchantName: 'Cargills Food City',
      categoryKey: 'Groceries',
      categoryLabel: 'Groceries',
      amountLkr: amountLkr > 0 ? amountLkr : 4920,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/arpico/i.test(lower)) {
    return {
      merchantId: 'arpico',
      brandCode: 'ARPICO',
      merchantName: 'Arpico Supercentre',
      categoryKey: 'Groceries',
      categoryLabel: 'Groceries',
      amountLkr: amountLkr > 0 ? amountLkr : 4650,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/glomark/i.test(lower)) {
    return {
      merchantId: 'glomark',
      brandCode: 'GLOMARK',
      merchantName: 'Softlogic Glomark',
      categoryKey: 'Groceries',
      categoryLabel: 'Groceries',
      amountLkr: amountLkr > 0 ? amountLkr : 5100,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  if (/dialog|slt|mobitel|ceb|leco|water\s*board/i.test(lower)) {
    const label = /dialog/i.test(lower)
      ? 'Dialog Axiata'
      : /slt|mobitel/i.test(lower)
      ? 'SLT-Mobitel'
      : /ceb/i.test(lower)
      ? 'CEB Electricity'
      : 'Utility Bill';
    return {
      merchantId: label.toLowerCase().replace(/\s+/g, '-'),
      brandCode: /dialog/i.test(lower) ? 'DIALOG' : /slt/i.test(lower) ? 'SLT' : /ceb/i.test(lower) ? 'CEB' : 'OTHER',
      merchantName: label,
      categoryKey: 'Utilities',
      categoryLabel: 'Utilities & Bills',
      amountLkr: amountLkr > 0 ? amountLkr : 3200,
      paymentMethod,
      note: text.slice(0, 90),
    };
  }

  // Extract custom merchant name after "at <SHOP>" or "to <SHOP>" so ANY other shop works!
  const atMatch = text.match(/(?:\bat\b|\bto\b)\s+([A-Za-z0-9&'.\-\s]{3,36})/i);
  const detectedName = atMatch
    ? atMatch[1].replace(/\s+(on|for|via|ref|card|ending).*$/i, '').trim()
    : 'Other Shop Payment';
  const inferredCategory: Exclude<MerchantCategoryKey, 'All'> =
    /coffee|cafe|bakery|pizza|burger|hotel|restaurant|kitchen|bistro|food|dining/i.test(lower)
      ? 'Food'
      : /fuel|petrol|ioc|ceypetco|taxi|ride|parking|highway/i.test(lower)
      ? 'Transport'
      : /bill|telecom|power|internet|water|insurance/i.test(lower)
      ? 'Utilities'
      : 'Groceries';

  return {
    merchantId: `custom-${detectedName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    brandCode: 'OTHER',
    merchantName: detectedName,
    categoryKey: inferredCategory,
    categoryLabel: getCategoryLabel(inferredCategory),
    amountLkr: amountLkr > 0 ? amountLkr : 1500,
    paymentMethod,
    note: text.slice(0, 90),
  };
}

const SYNC_SAMPLES: Record<string, Array<{ amountLkr: number; note: string }>> = {
  'uber-ride': [
    { amountLkr: 1640, note: 'Uber Premier • Colombo 03 → Colombo 07' },
    { amountLkr: 1120, note: 'Uber Zip • Bambalapitiya → Kollupitiya' },
  ],
  'pickme-ride': [
    { amountLkr: 980, note: 'PickMe Mini • Nugegoda → Colombo 04' },
    { amountLkr: 640, note: 'PickMe Tuk • Wellawatte → Dehiwala' },
  ],
  'uber-eats': [
    { amountLkr: 3450, note: 'Uber Eats • The Sandwich Factory Order' },
    { amountLkr: 2680, note: 'Uber Eats • Java Lounge Coffee & Wrap' },
  ],
  'pickme-food': [
    { amountLkr: 2290, note: 'PickMe Food • Rice & Curry Lunch Combo' },
    { amountLkr: 1850, note: 'PickMe Food • Chola Chicken Biriyani' },
  ],
  keells: [
    { amountLkr: 7850, note: 'Keells Super Crescat • Fresh Produce & Dairy' },
    { amountLkr: 5420, note: 'Keells Online • Weekly Pantry Essentials' },
  ],
  cargills: [
    { amountLkr: 5420, note: 'Cargills Food City Colombo 05 • Daily Groceries' },
    { amountLkr: 3980, note: 'Cargills Food City • Household & Fruits' },
  ],
};

let sampleCounter = 0;

export function createSyncSampleForMerchant(
  feed: DirectMerchantFeedConfig
): {
  merchant: string;
  categoryKey: MerchantGroupKey;
  amountLkr: number;
  paymentMethod: string;
  note: string;
} {
  const samples = SYNC_SAMPLES[feed.id];
  const pick = samples
    ? samples[sampleCounter % samples.length]
    : { amountLkr: 2450, note: `${feed.name} • Synced Purchase` };
  sampleCounter += 1;

  return {
    merchant: feed.name,
    categoryKey: feed.categoryKey,
    amountLkr: pick.amountLkr,
    paymentMethod: `${feed.name} (${feed.syncChannel})`,
    note: pick.note,
  };
}
