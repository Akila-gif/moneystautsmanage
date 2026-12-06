import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  LegalEntity,
  StakeholderEntity,
  InvoiceItem,
  AssetOrLoanItem,
  Transaction,
  BudgetGuardrail,
  ParsedBankNotification,
  CategoryType,
} from '../types/finance';
import { parseBankNotificationText } from '../services/notificationService';

interface FinanceContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  activeEntityId: string; // 'all' or entity.id
  setActiveEntityId: (id: string) => void;
  entities: LegalEntity[];
  stakeholders: StakeholderEntity[];
  invoices: InvoiceItem[];
  assetsAndLoans: AssetOrLoanItem[];
  transactions: Transaction[];
  budgets: BudgetGuardrail[];
  parsedNotifications: ParsedBankNotification[];
  latestBannerNotification: ParsedBankNotification | null;
  dismissBanner: () => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  addLegalEntity: (entity: Omit<LegalEntity, 'id'>) => void;
  markInvoicePaid: (invoiceId: string) => void;
  simulateIncomingBankAlert: (rawText: string, source?: string) => Promise<ParsedBankNotification>;
  ingestNotificationToLedger: (notifId: string) => void;
}

const INITIAL_ENTITIES: LegalEntity[] = [
  {
    id: 'ent-personal',
    name: 'Alex Rivera (Personal Wealth)',
    legalType: 'Individual',
    taxId: 'IND-882-1940',
    ownershipPct: 100,
    currency: 'USD',
    totalAssets: 84200,
    totalLiabilities: 20000,
    monthlyRevenue: 6200,
    monthlyExpenses: 2140,
    accentColor: '#34C759',
  },
  {
    id: 'ent-llc',
    name: 'Apex Digital Studio LLC',
    legalType: 'Corporation',
    taxId: 'EIN-94-28190',
    ownershipPct: 100,
    currency: 'USD',
    totalAssets: 168000,
    totalLiabilities: 25200,
    monthlyRevenue: 24500,
    monthlyExpenses: 6100,
    accentColor: '#007AFF',
  },
  {
    id: 'ent-trust',
    name: 'Horizon Real Estate Trust',
    legalType: 'Trust',
    taxId: 'TR-551-9902',
    ownershipPct: 100,
    currency: 'USD',
    totalAssets: 265000,
    totalLiabilities: 53500,
    monthlyRevenue: 5100,
    monthlyExpenses: 1450,
    accentColor: '#5856D6',
  },
];

const INITIAL_STAKEHOLDERS: StakeholderEntity[] = [
  {
    id: 'stk-1',
    name: 'Stripe Global Inc.',
    role: 'Client',
    linkedEntityId: 'ent-llc',
    balanceAmount: 12500,
    status: 'Active',
    email: 'billing@stripe-partner.io',
    taxRef: 'US-VAT-9921',
  },
  {
    id: 'stk-2',
    name: 'Amazon Web Services',
    role: 'Vendor',
    linkedEntityId: 'ent-llc',
    balanceAmount: -1420,
    status: 'Active',
    email: 'invoices@aws.amazon.com',
    taxRef: 'AWS-CLOUD-01',
  },
  {
    id: 'stk-3',
    name: 'Pacific Commercial Suites',
    role: 'Client',
    linkedEntityId: 'ent-trust',
    balanceAmount: 5100,
    status: 'Active',
    email: 'lease@pacificsuites.com',
    taxRef: 'LEASE-4B',
  },
  {
    id: 'stk-4',
    name: 'First Republic Commercial Bank',
    role: 'Lender',
    linkedEntityId: 'ent-trust',
    balanceAmount: -53500,
    status: 'Active',
    email: 'mortgages@firstrepublic.com',
    taxRef: 'MORT-2024-88',
  },
];

const INITIAL_INVOICES: InvoiceItem[] = [
  {
    id: 'inv-1',
    invoiceNumber: 'INV-2026-089',
    stakeholderName: 'Stripe Global Inc.',
    entityId: 'ent-llc',
    amount: 8500,
    dueDate: 'Nov 12, 2026',
    type: 'Receivable (AR)',
    status: 'Pending',
  },
  {
    id: 'inv-2',
    invoiceNumber: 'INV-2026-090',
    stakeholderName: 'Pacific Commercial Suites',
    entityId: 'ent-trust',
    amount: 5100,
    dueDate: 'Nov 05, 2026',
    type: 'Receivable (AR)',
    status: 'Paid',
  },
  {
    id: 'inv-3',
    invoiceNumber: 'BILL-402',
    stakeholderName: 'Amazon Web Services',
    entityId: 'ent-llc',
    amount: 1420,
    dueDate: 'Nov 15, 2026',
    type: 'Payable (AP)',
    status: 'Pending',
  },
];

const INITIAL_ASSETS_LOANS: AssetOrLoanItem[] = [
  {
    id: 'al-1',
    name: 'S&P 500 & Tech Index Vault',
    kind: 'Asset',
    assetClass: 'Public Equities',
    entityId: 'ent-personal',
    valueOrBalance: 88400,
    originalAmount: 72000,
    rateOrYieldPct: 16.4,
    monthlyEmiOrIncome: 950,
  },
  {
    id: 'al-2',
    name: 'Commercial Suite #4B Cupertino',
    kind: 'Asset',
    assetClass: 'Real Estate',
    entityId: 'ent-trust',
    valueOrBalance: 265000,
    originalAmount: 220000,
    rateOrYieldPct: 7.8,
    monthlyEmiOrIncome: 5100,
  },
  {
    id: 'al-3',
    name: 'Commercial Property Mortgage',
    kind: 'Loan',
    assetClass: 'Fixed Rate Loan',
    entityId: 'ent-trust',
    valueOrBalance: 53500,
    originalAmount: 180000,
    rateOrYieldPct: 4.25,
    monthlyEmiOrIncome: 1450,
  },
];

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    title: 'Apple Inc. Direct Deposit',
    merchantPlace: 'Apple Inc. Payroll',
    category: 'Payroll',
    amount: 4800,
    type: 'income',
    date: '07 Nov 2026, 09:00',
    entityId: 'ent-personal',
    cardLast4: '9012',
    capturedVia: 'Auto-Notification',
  },
  {
    id: 'tx-2',
    title: 'Whole Foods Market',
    merchantPlace: 'Whole Foods Market',
    category: 'Dining',
    amount: 84.5,
    type: 'expense',
    date: '07 Nov 2026, 13:15',
    entityId: 'ent-personal',
    cardLast4: '4821',
    capturedVia: 'Auto-Notification',
    rawNotification: 'Your Credit Card ending 4821 was charged USD 84.50 at WHOLE FOODS MARKET on 07-Nov-2026 13:15.',
  },
  {
    id: 'tx-3',
    title: 'Cupertino Residence Lease',
    merchantPlace: 'Avalon Communities',
    category: 'Residence',
    amount: 1200,
    type: 'expense',
    date: '05 Nov 2026, 10:00',
    entityId: 'ent-personal',
    cardLast4: '4821',
    capturedVia: 'Manual',
  },
  {
    id: 'tx-4',
    title: 'Enterprise Design Retainer',
    merchantPlace: 'Stripe Global Inc.',
    category: 'Payroll',
    amount: 12500,
    type: 'income',
    date: '04 Nov 2026, 16:20',
    entityId: 'ent-llc',
    cardLast4: '3310',
    capturedVia: 'Invoice',
  },
  {
    id: 'tx-5',
    title: 'ChargePoint EV Supercharger',
    merchantPlace: 'ChargePoint Network',
    category: 'Transit',
    amount: 35.5,
    type: 'expense',
    date: '03 Nov 2026, 18:40',
    entityId: 'ent-personal',
    cardLast4: '4821',
    capturedVia: 'Auto-Notification',
  },
];

const INITIAL_BUDGETS: BudgetGuardrail[] = [
  { id: 'bg-1', category: 'Residence', monthlyLimit: 1500, spent: 1200, entityId: 'ent-personal' },
  { id: 'bg-2', category: 'Dining', monthlyLimit: 600, spent: 340, entityId: 'ent-personal' },
  { id: 'bg-3', category: 'Transit', monthlyLimit: 350, spent: 180, entityId: 'ent-personal' },
  { id: 'bg-4', category: 'Utilities', monthlyLimit: 2000, spent: 1420, entityId: 'ent-llc' },
];

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false);
  const [activeEntityId, setActiveEntityId] = useState<string>('all');
  const [entities, setEntities] = useState<LegalEntity[]>(INITIAL_ENTITIES);
  const [stakeholders] = useState<StakeholderEntity[]>(INITIAL_STAKEHOLDERS);
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [assetsAndLoans] = useState<AssetOrLoanItem[]>(INITIAL_ASSETS_LOANS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [budgets, setBudgets] = useState<BudgetGuardrail[]>(INITIAL_BUDGETS);
  const [parsedNotifications, setParsedNotifications] = useState<ParsedBankNotification[]>(() => [
    parseBankNotificationText(
      'BANK ALERT: Your Credit Card ending 4821 was charged USD 34.50 at STARBUCKS RESERVE on 07-Nov-2026 18:10.',
      'Bank SMS / Push Gateway',
      'init-1'
    ),
  ]);
  const [latestBannerNotification, setLatestBannerNotification] =
    useState<ParsedBankNotification | null>(null);
  const [seenNotifIds, setSeenNotifIds] = useState<Record<string, boolean>>({ 'init-1': true });

  const toggleTheme = () => setIsDark((prev) => !prev);

  // Check URL query param (?alert=...) on iPhone Safari load so iOS Shortcuts can inject notifications directly!
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const alertParam = params.get('alert') || params.get('bank_alert');
    if (alertParam) {
      simulateIncomingBankAlert(alertParam, 'iPhone URL / iOS Shortcut Automation');
      // Clean URL cleanly without reload
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Poll /api/notifications so if user triggers a notification from PC or iPhone, both devices see it live!
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/notifications');
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data.notifications) && data.notifications.length > 0) {
          const newest = data.notifications[0];
          if (newest && !seenNotifIds[newest.id]) {
            const parsed = parseBankNotificationText(
              newest.rawText,
              newest.source,
              newest.id,
              newest.receivedAt
            );
            setSeenNotifIds((prev) => ({ ...prev, [newest.id]: true }));
            setParsedNotifications((prev) => {
              if (prev.some((p) => p.id === parsed.id)) return prev;
              return [parsed, ...prev];
            });
            setLatestBannerNotification(parsed);
            // Also auto-append to transactions ledger
            setTransactions((prev) => [
              {
                id: 'tx-' + parsed.id,
                title: parsed.merchantPlace,
                merchantPlace: parsed.merchantPlace,
                category: parsed.inferredCategory,
                amount: parsed.amount,
                type: parsed.type,
                date: parsed.transactionDate,
                entityId: activeEntityId === 'all' ? 'ent-personal' : activeEntityId,
                cardLast4: parsed.cardLast4,
                capturedVia: 'Auto-Notification',
                rawNotification: parsed.rawText,
              },
              ...prev,
            ]);
          }
        }
      } catch {
        // Ignore offline errors
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [seenNotifIds, activeEntityId]);

  const addTransaction = (tx: Omit<Transaction, 'id'>) => {
    const newTx: Transaction = { ...tx, id: 'tx-' + Date.now() };
    setTransactions((prev) => [newTx, ...prev]);

    if (tx.type === 'expense') {
      setBudgets((prev) =>
        prev.map((b) =>
          b.category === tx.category ? { ...b, spent: b.spent + tx.amount } : b
        )
      );
    }
  };

  const addLegalEntity = (entity: Omit<LegalEntity, 'id'>) => {
    const created: LegalEntity = { ...entity, id: 'ent-' + Date.now() };
    setEntities((prev) => [...prev, created]);
  };

  const markInvoicePaid = (invoiceId: string) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv || inv.status === 'Paid') return;
    setInvoices((prev) =>
      prev.map((i) => (i.id === invoiceId ? { ...i, status: 'Paid' } : i))
    );
    addTransaction({
      title: `${inv.invoiceNumber} • ${inv.stakeholderName}`,
      merchantPlace: inv.stakeholderName,
      category: inv.type === 'Receivable (AR)' ? 'Payroll' : 'Utilities',
      amount: inv.amount,
      type: inv.type === 'Receivable (AR)' ? 'income' : 'expense',
      date: 'Just now',
      entityId: inv.entityId,
      capturedVia: 'Invoice',
    });
  };

  const simulateIncomingBankAlert = async (
    rawText: string,
    source = 'Credit Card Instant Alert'
  ): Promise<ParsedBankNotification> => {
    const tempId = 'notif-' + Date.now();
    let finalId = tempId;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText, source }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.item?.id) finalId = json.item.id;
      }
    } catch {
      // Fallback to local state if offline
    }

    const parsed = parseBankNotificationText(rawText, source, finalId);
    setSeenNotifIds((prev) => ({ ...prev, [finalId]: true }));
    setParsedNotifications((prev) => [parsed, ...prev.filter((p) => p.id !== finalId)]);
    setLatestBannerNotification(parsed);

    addTransaction({
      title: parsed.merchantPlace,
      merchantPlace: parsed.merchantPlace,
      category: parsed.inferredCategory,
      amount: parsed.amount,
      type: parsed.type,
      date: parsed.transactionDate,
      entityId: activeEntityId === 'all' ? 'ent-personal' : activeEntityId,
      cardLast4: parsed.cardLast4,
      capturedVia: 'Auto-Notification',
      rawNotification: parsed.rawText,
    });

    return parsed;
  };

  const ingestNotificationToLedger = (notifId: string) => {
    setParsedNotifications((prev) =>
      prev.map((n) => (n.id === notifId ? { ...n, ingestedToLedger: true } : n))
    );
  };

  const dismissBanner = () => setLatestBannerNotification(null);

  const value = useMemo(
    () => ({
      isDark,
      toggleTheme,
      activeEntityId,
      setActiveEntityId,
      entities,
      stakeholders,
      invoices,
      assetsAndLoans,
      transactions,
      budgets,
      parsedNotifications,
      latestBannerNotification,
      dismissBanner,
      addTransaction,
      addLegalEntity,
      markInvoicePaid,
      simulateIncomingBankAlert,
      ingestNotificationToLedger,
    }),
    [
      isDark,
      activeEntityId,
      entities,
      stakeholders,
      invoices,
      assetsAndLoans,
      transactions,
      budgets,
      parsedNotifications,
      latestBannerNotification,
    ]
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
};

export const useFinance = () => {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
};
