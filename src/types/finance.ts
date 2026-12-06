export type CategoryType =
  | 'Dining'
  | 'Residence'
  | 'Transit'
  | 'Retail'
  | 'Payroll'
  | 'Utilities'
  | 'Investment'
  | 'Tax';

export type EntityType = 'Individual' | 'Corporation' | 'Trust' | 'Partnership';

export interface LegalEntity {
  id: string;
  name: string;
  legalType: EntityType;
  taxId: string;
  ownershipPct: number;
  currency: string;
  totalAssets: number;
  totalLiabilities: number;
  monthlyRevenue: number;
  monthlyExpenses: number;
  accentColor: string;
}

export interface StakeholderEntity {
  id: string;
  name: string;
  role: 'Client' | 'Vendor' | 'Lender' | 'Partner';
  linkedEntityId: string;
  balanceAmount: number; // positive = Receivable (AR), negative = Payable (AP)
  status: 'Active' | 'Pending' | 'Overdue';
  email: string;
  taxRef: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  stakeholderName: string;
  entityId: string;
  amount: number;
  dueDate: string;
  type: 'Receivable (AR)' | 'Payable (AP)';
  status: 'Paid' | 'Pending' | 'Overdue';
}

export interface AssetOrLoanItem {
  id: string;
  name: string;
  kind: 'Asset' | 'Loan';
  assetClass: string;
  entityId: string;
  valueOrBalance: number;
  originalAmount: number;
  rateOrYieldPct: number;
  monthlyEmiOrIncome: number;
}

export interface Transaction {
  id: string;
  title: string;
  merchantPlace: string;
  category: CategoryType;
  amount: number;
  type: 'income' | 'expense';
  date: string;
  entityId: string;
  cardLast4?: string;
  capturedVia?: 'Auto-Notification' | 'Manual' | 'iOS Shortcut' | 'Invoice';
  rawNotification?: string;
}

export interface BudgetGuardrail {
  id: string;
  category: CategoryType;
  monthlyLimit: number;
  spent: number;
  entityId: string;
}

export interface ParsedBankNotification {
  id: string;
  rawText: string;
  source: string;
  receivedAt: string;
  amount: number;
  currency: string;
  merchantPlace: string;
  transactionDate: string;
  cardLast4: string;
  inferredCategory: CategoryType;
  type: 'expense' | 'income';
  ingestedToLedger?: boolean;
}
