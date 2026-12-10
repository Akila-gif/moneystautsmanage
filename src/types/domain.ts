export type WorkspaceMode = 'personal' | 'wealth';

export type AppRouteId =
  | 'overview'
  | 'monthly-spending'
  | 'bank-alerts'
  | 'bills'
  | 'scanner'
  | 'analytics'
  | 'automation'
  | 'bucket-list'
  | 'promotions'
  | 'wealth-pillars'
  | 'income-hub'
  | 'settings';

export type MerchantCategoryKey = 'All' | 'Transport' | 'Groceries' | 'Food' | 'Utilities';

export type QuickPresetIconKey =
  | 'coffee'
  | 'food'
  | 'ride'
  | 'grocery'
  | 'fuel'
  | 'bill'
  | 'shopping'
  | 'health';

export interface QuickExpensePresetDto {
  id: string;
  label: string;
  merchant: string;
  amountLkr: number;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  paymentMethod: string;
  iconKey: QuickPresetIconKey;
  accentHex: string;
  note?: string;
  tapCount?: number;
}

export type ThemeAppearance = 'light' | 'dark';

export type AppearanceMode = 'light' | 'dark' | 'auto';

export type AccentColorId = 'blue' | 'indigo' | 'green' | 'orange' | 'graphite';

export interface EnvelopeDto {
  id: string;
  code: string;
  title: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  spentLkr: number;
  capLkr: number;
  subtitle: string;
  statusLabel: string;
  statusTone: 'red' | 'green' | 'blue' | 'orange' | 'purple';
  accentHex: string;
}

export interface SmsQueueItemDto {
  id: string;
  initials: string;
  badgeBg: string;
  badgeText: string;
  merchant: string;
  subtitle: string;
  category: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  amountLkr: number;
  currency?: string;
  source: string;
  status: string;
  statusTone: 'green' | 'blue' | 'orange';
  timestamp: string;
  breakdown: string;
  confirmed: boolean;
  taxDeductible?: boolean;
}

export interface OtpCaptureDto {
  id: string;
  code: string;
  sender: string;
  portalUrl?: string;
  rawMessage: string;
  receivedAt: string;
}

export interface CardAlertDto {
  id: string;
  merchant: string;
  amount: number;
  currency: string;
  cardLast4: string;
  timestamp: string;
  rawMessage: string;
}

export interface ScannedLineItemDto {
  id: string;
  description: string;
  qty: number;
  priceLkr: number;
}

export interface ScannedBillPayloadDto {
  merchant: string;
  billDate: string;
  invoiceRef: string;
  category: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
  items: ScannedLineItemDto[];
  totalLkr: number;
}

export interface AssetPillarDto {
  id: string;
  code: string;
  name: string;
  valueLkr: number;
  allocationPct: number;
  holdingsSummary: string;
  yieldPct: number;
  accentHex: string;
}

export interface IncomeStreamDto {
  id: string;
  source: string;
  schedule: string;
  monthlyAmountLkr: number;
  type: 'Salary' | 'Dividend' | 'Advisory' | 'Rental';
}

export type BucketCategory = 'Tech & Gear' | 'Travel' | 'Home & Life' | 'Vehicle' | 'Other';
export type BucketPriority = 'High' | 'Medium' | 'Dream';

export interface SinkingFundDto {
  id: string;
  name: string;
  savedLkr: number;
  targetLkr: number;
  targetDate: string;
  autoSweepMonthlyLkr: number;
  accentHex: string;
  category?: BucketCategory;
  priority?: BucketPriority;
  note?: string;
}

export type PromotionCategory = 'Groceries' | 'Food & Delivery' | 'Transport' | 'Shopping' | 'Bills';
export type PromotionSourceType = 'scraped' | 'manual';

export interface PromotionDto {
  id: string;
  brandCode: string;
  merchantName: string;
  title: string;
  discountBadge: string;
  category: PromotionCategory;
  eligibleMethod: string;
  /** Keywords used to auto-match against the user's linked cards, banks, and gateways */
  matchKeywords: string[];
  promoCode?: string;
  expiresOn: string;
  minSpendLkr?: number;
  sourceType: PromotionSourceType;
  sourceLabel: string;
  terms: string;
  saved?: boolean;
  accentHex: string;
}

export interface SurplusRuleDto {
  id: string;
  name: string;
  triggerCondition: string;
  targetDestination: string;
  active: boolean;
}

export interface CoPilotMessageDto {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  hasAllocationOptions?: boolean;
}

export interface DashboardSummaryDto {
  monthlyOutflowLkr: number;
  monthlyCapLkr: number;
  netWorthLkr: number;
  netWorthGrowthPct: number;
  monthlyCapitalGainLkr: number;
  groceryTotalLkr: number;
  grocerySurplusLkr: number;
  monthlyIncomeLkr: number;
  smsLatencyMs: number;
}

export type SettingsTabId =
  | 'profile'
  | 'subscription'
  | 'appearance'
  | 'security'
  | 'banking'
  | 'configuration'
  | 'scanner'
  | 'copilot'
  | 'backup';

export interface SubscriptionFeatureAccessDto {
  valueType: 'BOOLEAN' | 'METERED_MONTHLY' | 'MAX_COUNT';
  allowed: boolean;
  limit: number; // -1 = Unlimited
  used: number;
  remaining: number | null;
}

export interface SubscriptionEntitlementsDto {
  productSlug: string;
  externalUserId: string;
  subscriptionId: string | null;
  status: 'FREE' | 'TRIALING' | 'ACTIVE' | 'GRACE_PERIOD' | 'SUSPENDED' | 'CANCELED' | 'EXPIRED' | string;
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
  features: Record<string, SubscriptionFeatureAccessDto>;
}

export interface PublicSubscriptionPackageDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  billingCycle: 'MONTHLY' | 'YEARLY' | 'LIFETIME' | 'CUSTOM_DAYS';
  priceLkr: number;
  priceUsd: number;
  trialDays: number;
  gracePeriodDays: number;
  dunningRetryDays: number[];
  isDefaultFree: boolean;
  entitlements: Array<{
    id: string;
    boolValue: boolean;
    numericLimit: number;
    feature: { code: string; name: string; valueType: string; unitLabel: string | null };
  }>;
}

export type CseSyncFrequency = 'Realtime T+0' | 'Every 5 mins' | 'Hourly';

export type BankAccountType = 'Savings' | 'Current' | 'Fixed Deposit';

export interface BankAccountDto {
  id: string;
  code: string;
  brandHex: string;
  bankName: string;
  accountType: BankAccountType;
  last4: string;
  smsPhone: string;
  active: boolean;
}

export type CardNetwork = 'VISA' | 'MASTERCARD' | 'AMEX';
export type CardKind = 'Credit' | 'Debit';

export interface PaymentCardDto {
  id: string;
  nickname: string;
  bankName: string;
  kind: CardKind;
  network: CardNetwork;
  last4: string;
  expiry: string;
  monthlyLimitLkr: number;
  dueDay?: string;
  autoTrackSms: boolean;
}

export type PaymentGatewayCategory = 'BNPL (Installments)' | 'Digital Wallet' | 'Payment Gateway' | 'QR Payments';

export interface PaymentGatewayDto {
  id: string;
  code: string;
  brandHex: string;
  name: string;
  category: PaymentGatewayCategory;
  description: string;
  accountHandle?: string;
  active: boolean;
}

export interface FinancialHandlingConfigDto {
  autoTrackInstallments: boolean;
  dueReminderDays: '1' | '3' | '5' | '7';
  autoConvertFxToLkr: boolean;
  largeSpendAlertLkr: number;
  duplicateAlertProtection: boolean;
}

export type CurrencyFormatStyle = 'Rs. 12,500.00' | 'LKR 12,500.00' | 'Rs. 12.5k';

export interface AppConfigurationDto {
  // SMS Auto-Capture Platform Config
  smsPlatformMode: 'auto' | 'ios' | 'android';
  iosShortcutEnabled: boolean;
  iosShortcutSecret: string;
  androidDirectSmsPermission: boolean;
  androidNotificationListener: boolean;
  androidBackgroundUnrestricted: boolean;
  monitoredSmsSenders: string[];
  // Currency & Exchange Config
  currencyFormatStyle: CurrencyFormatStyle;
  fxRatesToLkr: {
    USD: number;
    GBP: number;
    EUR: number;
    AUD: number;
  };
  cardFxMarkupPct: number;
  // General Financial Config
  budgetResetDay: '1' | '25' | '28' | 'last';
  defaultVatPct: number;
  instantBudgetAlerts: boolean;
  maskBalancesOnLaunch: boolean;
  autoMatchSmsWithReceipts: boolean;
}

export interface UserSettingsDto {
  // 1. Profile & Identity
  fullName: string;
  legalFullName: string;
  email: string;
  roleTitle: string;
  officialRoleEntity: string;
  planBadge: string;
  syncStatusLabel: string;
  avatarDataUrl: string | null;
  baseCurrencyCode: 'LKR' | 'USD' | 'GBP' | 'EUR';
  timeZone: string;
  nicNumber: string;
  cdsBrokerAccount: string;
  annualWealthCapLkr: number;
  kycVerified: boolean;
  // 2. Appearance & Look
  appearanceMode: AppearanceMode;
  glassBlurPx: number;
  accentColor: AccentColorId;
  glassBlurEnabled: boolean;
  compactDensity: boolean;
  // 3. Security & Lock
  biometricLockEnabled: boolean;
  autoLockMinutes: '1' | '5' | '15' | 'never';
  vaultEncrypted: boolean;
  // 4. Banks, Cards & Payment Gateways
  comBankSmsActive: boolean;
  comBankPhone: string;
  comBankLatencyMs: number;
  sampathApiActive: boolean;
  sampathTokenDaysLeft: number;
  cseAutoSyncActive: boolean;
  cseSyncFrequency: CseSyncFrequency;
  linkedBanks: BankAccountDto[];
  linkedCards: PaymentCardDto[];
  paymentGateways: PaymentGatewayDto[];
  financialHandling: FinancialHandlingConfigDto;
  // 5. Receipt Scanner
  cameraFps: '60 FPS' | '30 FPS';
  autoCropReceipts: boolean;
  autoCategorizeBills: boolean;
  // 6. AI Helper & Auto-Rules
  aiAutoMode: boolean;
  budgetAlertPct: '75' | '85' | '95';
  autoSuggestSavings: boolean;
  // 7. Backup & Storage
  cloudBackupEnabled: boolean;
  weeklyColdBackup: boolean;
  deviceName: string;
  localCacheMb: number;
  healthPct: number;
  // 8. System, Phone SMS & Currency Configuration
  appConfig: AppConfigurationDto;
}
