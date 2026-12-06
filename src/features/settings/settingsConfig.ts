import type { LucideIcon } from 'lucide-react';
import {
  User,
  Palette,
  Fingerprint,
  Landmark,
  ScanLine,
  SlidersHorizontal,
  Sparkles,
  Cloud,
} from 'lucide-react';
import type { SettingsTabId, UserSettingsDto } from '../../types/domain';

export interface SettingsNavItem {
  id: SettingsTabId;
  group: 'system' | 'financial' | 'storage';
  label: string;
  breadcrumbLabel: string;
  pageTitle: string;
  versionBadge: string;
  panelTitle: string;
  panelSubtitle: string;
  icon: LucideIcon;
  keywords: string[];
  getIndicator?: (settings: UserSettingsDto) =>
    | { kind: 'chevron' }
    | { kind: 'dot'; color: string }
    | { kind: 'mono'; text: string }
    | { kind: 'pill'; text: string; tone: 'green' | 'blue' }
    | { kind: 'cloud' };
}

export const SETTINGS_GROUPS: Array<{ id: SettingsNavItem['group']; label: string }> = [
  { id: 'system', label: 'ACCOUNT & LOOK' },
  { id: 'financial', label: 'BANKS & SMART TOOLS' },
  { id: 'storage', label: 'BACKUP & SERVER' },
];

export const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  {
    id: 'profile',
    group: 'system',
    label: 'Profile & Identity',
    breadcrumbLabel: 'PROFILE & IDENTITY',
    pageTitle: 'Profile & Identity',
    versionBadge: 'v4.8.2 Live',
    panelTitle: 'Primary Account Profile',
    panelSubtitle: 'Used for your stock broker (CSE) and bank account sign-offs',
    icon: User,
    keywords: ['profile', 'name', 'email', 'account', 'identity', 'alex', 'member', 'kyc', 'nic', 'currency'],
    getIndicator: () => ({ kind: 'chevron' }),
  },
  {
    id: 'appearance',
    group: 'system',
    label: 'Look & Theme',
    breadcrumbLabel: 'LOOK & THEME',
    pageTitle: 'Look & Theme',
    versionBadge: 'Cupertino HIG',
    panelTitle: 'App Theme & Glass Blur',
    panelSubtitle: 'Choose Light mode, Midnight Dark, or match your device automatically',
    icon: Palette,
    keywords: ['theme', 'dark', 'light', 'auto', 'appearance', 'glass', 'cupertino', 'blur', 'accent', 'color', 'look'],
    getIndicator: (s) => ({
      kind: 'mono',
      text: s.appearanceMode === 'auto' ? 'Auto' : s.appearanceMode === 'dark' ? 'Dark' : 'Cupertino',
    }),
  },
  {
    id: 'security',
    group: 'system',
    label: 'Lock & Security',
    breadcrumbLabel: 'LOCK & SECURITY',
    pageTitle: 'Lock & Security',
    versionBadge: 'Device Lock On',
    panelTitle: 'App Lock & Privacy',
    panelSubtitle: 'Protect your money data with Touch ID, Face ID, and auto-lock',
    icon: Fingerprint,
    keywords: ['security', 'touch id', 'face id', 'biometric', 'lock', 'vault', 'password', 'privacy'],
    getIndicator: (s) => ({ kind: 'dot', color: s.biometricLockEnabled ? '#34C759' : '#8E8E93' }),
  },
  {
    id: 'banking',
    group: 'financial',
    label: 'Banks, Cards & Gateways',
    breadcrumbLabel: 'BANKS, CARDS & GATEWAYS',
    pageTitle: 'Banks, Cards & Payment Gateways',
    versionBadge: 'v4.8.2 Live',
    panelTitle: 'Banks, Cards & Payment Apps',
    panelSubtitle: 'Manage Sri Lankan banks, credit/debit cards, Koko, Mintpay, wallets, and alert rules',
    icon: Landmark,
    keywords: [
      'bank',
      'sms',
      'combank',
      'commercial',
      'sampath',
      'hnb',
      'ntb',
      'boc',
      'seylan',
      'vishwa',
      'cse',
      'cbsl',
      'alerts',
      'ping',
      'card',
      'credit',
      'debit',
      'visa',
      'mastercard',
      'amex',
      'koko',
      'mintpay',
      'frimi',
      'genie',
      'payhere',
      'lankaqr',
      'gateway',
      'wallet',
      'bnpl',
      'installment',
    ],
    getIndicator: () => ({ kind: 'pill', text: 'v4.8', tone: 'green' }),
  },
  {
    id: 'configuration',
    group: 'financial',
    label: 'Configuration',
    breadcrumbLabel: 'CONFIGURATION (SMS & FX)',
    pageTitle: 'Configuration',
    versionBadge: 'SMS & FX',
    panelTitle: 'Phone SMS, Currency & General Config',
    panelSubtitle: 'Configure iPhone Shortcuts, Android direct SMS access, FX exchange rates, and budget cycle',
    icon: SlidersHorizontal,
    keywords: [
      'configuration',
      'config',
      'iphone',
      'ios',
      'shortcut',
      'webhook',
      'android',
      'sms',
      'permission',
      'currency',
      'fx',
      'exchange',
      'rate',
      'usd',
      'lkr',
      'gbp',
      'eur',
      'vat',
      'tax',
      'salary',
      'reset',
      'privacy',
    ],
    getIndicator: () => ({ kind: 'pill', text: 'SMS & FX', tone: 'blue' }),
  },
  {
    id: 'scanner',
    group: 'financial',
    label: 'Receipt Scanner',
    breadcrumbLabel: 'RECEIPT SCANNER',
    pageTitle: 'Receipt Scanner',
    versionBadge: 'Auto-Read Ready',
    panelTitle: 'Camera & Bill Scanning',
    panelSubtitle: 'Control how receipts are photographed, cropped, and sorted into budgets',
    icon: ScanLine,
    keywords: ['scan', 'receipt', 'bill', 'camera', 'ocr', 'vision', 'fps', 'crop'],
    getIndicator: (s) => ({ kind: 'mono', text: s.cameraFps }),
  },
  {
    id: 'copilot',
    group: 'financial',
    label: 'AI Helper & Rules',
    breadcrumbLabel: 'AI HELPER & RULES',
    pageTitle: 'AI Helper & Rules',
    versionBadge: 'Smart Assist',
    panelTitle: 'AI Money Helper & Alerts',
    panelSubtitle: 'Choose when the AI Helper warns about high spending or suggests savings',
    icon: Sparkles,
    keywords: ['ai', 'helper', 'copilot', 'rules', 'surplus', 'auto', 'savings', 'budget'],
    getIndicator: (s) => ({ kind: 'pill', text: s.aiAutoMode ? 'AUTO' : 'MANUAL', tone: 'blue' }),
  },
  {
    id: 'backup',
    group: 'storage',
    label: 'Backup & Server',
    breadcrumbLabel: 'BACKUP & SERVER',
    pageTitle: 'Backup & Server',
    versionBadge: 'REST API Ready',
    panelTitle: 'Cloud Backup & Backend Server',
    panelSubtitle: 'Manage automatic backups, local cache, and your REST API server address',
    icon: Cloud,
    keywords: ['backup', 'icloud', 'cloud', 'storage', 'server', 'rest', 'api', 'url', 'cache', 'ledger'],
    getIndicator: () => ({ kind: 'cloud' }),
  },
];
