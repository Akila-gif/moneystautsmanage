export type AuraWorkspace = 'personal' | 'wealth';

export type AuraWindowId =
  | 'overview'
  | 'bills'
  | 'scanner'
  | 'analytics'
  | 'automation'
  | 'wealth-overview'
  | 'wealth-pillars'
  | 'income-hub'
  | 'bucket-list'
  | 'settings';

export type MerchantCategoryFilter = 'All' | 'Transport' | 'Groceries' | 'Food' | 'Utilities';

export interface PendingSmsRecord {
  id: string;
  initials: string;
  badgeBg: string;
  badgeText: string;
  merchant: string;
  subtitle: string;
  category: string;
  categoryKey: MerchantCategoryFilter;
  amountLkr: number;
  source: string;
  status: string;
  statusTone: 'green' | 'blue' | 'orange';
  timestamp: string;
  breakdown: string;
  confirmed?: boolean;
}

export interface ScannedLineItem {
  id: string;
  description: string;
  qty: number;
  price: number;
}

export interface CoPilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  hasAllocationCard?: boolean;
}

export interface SinkingFundGoal {
  id: string;
  name: string;
  saved: number;
  target: number;
  targetDate: string;
  accent: string;
}
