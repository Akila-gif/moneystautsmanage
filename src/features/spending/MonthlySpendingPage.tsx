import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Car,
  CreditCard,
  Pencil,
  Plus,
  ShoppingCart,
  Sparkles,
  TrendingDown,
  Utensils,
  Zap,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ChipSelector,
  DataTable,
  Modal,
  PageHeader,
  ProgressBar,
  SearchField,
  SelectInput,
  StatCard,
  TextInput,
  type ColumnDef,
} from '../../components/common';
import type { EnvelopeDto, MerchantCategoryKey, SmsQueueItemDto } from '../../types/domain';
import { MerchantFeedsSection } from '../bills/MerchantFeedsSection';

type MonthOption = '2026-12' | '2026-11' | '2026-10';

const MONTH_META: Record<
  MonthOption,
  { label: string; daysElapsed: number; daysTotal: number; scale: number }
> = {
  '2026-12': { label: 'December 2026', daysElapsed: 22, daysTotal: 31, scale: 1 },
  '2026-11': { label: 'November 2026', daysElapsed: 30, daysTotal: 30, scale: 0.94 },
  '2026-10': { label: 'October 2026', daysElapsed: 31, daysTotal: 31, scale: 1.05 },
};

const ENVELOPE_ICONS: Record<Exclude<MerchantCategoryKey, 'All'>, React.ReactNode> = {
  Transport: <Car className="w-4 h-4" />,
  Groceries: <ShoppingCart className="w-4 h-4" />,
  Food: <Utensils className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
};

export const MonthlySpendingPage: React.FC = () => {
  const {
    dashboard,
    envelopes,
    smsQueue,
    confirmSmsItem,
    setInspectedSms,
    updateEnvelopeCap,
    logQuickExpense,
    navigate,
    goBack,
    setCoPilotOpen,
    sendCoPilotMessage,
    pushToast,
  } = useAuraApp();

  const [selectedMonth, setSelectedMonth] = useState<MonthOption>('2026-12');
  const [selectedCategory, setSelectedCategory] = useState<MerchantCategoryKey>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Expense Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [expMerchant, setExpMerchant] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState<Exclude<MerchantCategoryKey, 'All'>>('Groceries');
  const [expMethod, setExpMethod] = useState('ComBank Visa •••• 4821');
  const [expNote, setExpNote] = useState('');
  const [savingExp, setSavingExp] = useState(false);

  // Edit Budget Limit Modal State
  const [editingEnv, setEditingEnv] = useState<EnvelopeDto | null>(null);
  const [draftCap, setDraftCap] = useState('');
  const [savingCap, setSavingCap] = useState(false);

  const monthInfo = MONTH_META[selectedMonth];
  const monthlySpent = Math.round(dashboard.monthlyOutflowLkr * monthInfo.scale);
  const totalBudgetCap = useMemo(() => {
    const sumCaps = envelopes.reduce((acc, e) => acc + e.capLkr, 0);
    return Math.max(dashboard.monthlyCapLkr, sumCaps);
  }, [dashboard.monthlyCapLkr, envelopes]);

  const remainingBudget = Math.max(0, totalBudgetCap - monthlySpent);
  const spentPct = totalBudgetCap > 0 ? Math.min(100, Math.round((monthlySpent / totalBudgetCap) * 1000) / 10) : 0;
  const daysLeft = Math.max(1, monthInfo.daysTotal - monthInfo.daysElapsed);
  const dailySafeLimit = Math.round(remainingBudget / daysLeft);
  const dailyAverage = Math.round(monthlySpent / Math.max(1, monthInfo.daysElapsed));

  // Weekly pace series derived cleanly from monthly spend
  const weeklySeries = useMemo(() => {
    const weights = [0.24, 0.29, 0.22, 0.25];
    const targetPerWeek = Math.round(totalBudgetCap / 4);
    const maxVal = Math.max(targetPerWeek, ...weights.map((w) => monthlySpent * w)) * 1.15;

    return weights.map((w, idx) => {
      const amount = Math.round(monthlySpent * w);
      const heightPct = Math.max(12, Math.min(100, Math.round((amount / maxVal) * 100)));
      const overTarget = amount > targetPerWeek;
      return {
        label: `Week ${idx + 1}`,
        range: idx === 0 ? 'Days 1–7' : idx === 1 ? 'Days 8–14' : idx === 2 ? 'Days 15–21' : 'Days 22–31',
        amount,
        heightPct,
        overTarget,
      };
    });
  }, [monthlySpent, totalBudgetCap]);

  // Payment channel breakdown (ComBank Visa, Koko, FriMi, LankaQR)
  const paymentChannels = useMemo(
    () => [
      {
        id: 'ch-visa',
        code: 'VISA',
        name: 'ComBank Visa •••• 4821',
        amount: Math.round(monthlySpent * 0.48),
        pct: 48,
        bg: '#1A1F71',
      },
      {
        id: 'ch-koko',
        code: 'KOKO',
        name: 'Koko 3x Monthly Splits',
        amount: Math.round(monthlySpent * 0.22),
        pct: 22,
        bg: '#6C2BD9',
      },
      {
        id: 'ch-frimi',
        code: 'FRIMI',
        name: 'FriMi & Wallet Transfers',
        amount: Math.round(monthlySpent * 0.18),
        pct: 18,
        bg: '#0284C7',
      },
      {
        id: 'ch-qr',
        code: 'LQR',
        name: 'LankaQR & Cash Bills',
        amount: Math.round(monthlySpent * 0.12),
        pct: 12,
        bg: '#0F766E',
      },
    ],
    [monthlySpent]
  );

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return smsQueue.filter((item) => {
      const catOk = selectedCategory === 'All' || item.categoryKey === selectedCategory;
      const queryOk =
        !q ||
        item.merchant.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.breakdown.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [smsQueue, selectedCategory, searchQuery]);

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(expAmount.replace(/[^0-9.]/g, ''));
    if (!expMerchant.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      pushToast('Check Expense', 'Please enter a shop name and valid LKR amount.', 'error');
      return;
    }
    setSavingExp(true);
    try {
      await logQuickExpense({
        merchant: expMerchant.trim(),
        categoryKey: expCategory,
        amountLkr: numeric,
        paymentMethod: expMethod,
        note: expNote,
      });
      setExpMerchant('');
      setExpAmount('');
      setExpNote('');
      setAddModalOpen(false);
    } finally {
      setSavingExp(false);
    }
  };

  const handleSaveBudgetCap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEnv) return;
    const numeric = Number(draftCap.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(numeric) || numeric < 1000) {
      pushToast('Check Budget Limit', 'Please enter a monthly limit of at least Rs. 1,000.', 'error');
      return;
    }
    setSavingCap(true);
    try {
      await updateEnvelopeCap(editingEnv.id, numeric);
      setEditingEnv(null);
    } finally {
      setSavingCap(false);
    }
  };

  const columns: Array<ColumnDef<SmsQueueItemDto>> = [
    {
      key: 'merchant',
      header: 'Shop / Payment',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0"
            style={{ backgroundColor: row.badgeBg, color: row.badgeText }}
          >
            {row.initials}
          </span>
          <div className="min-w-0">
            <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {row.merchant}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--text-tertiary)' }}>
              {row.breakdown}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <Badge tone="neutral">{row.categoryKey}</Badge>
      ),
    },
    {
      key: 'source',
      header: 'Paid Via',
      render: (row) => (
        <span className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
          {row.source}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount (LKR)',
      align: 'right',
      render: (row) => (
        <span className="mono-nums font-bold" style={{ color: 'var(--text-primary)' }}>
          Rs. {row.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.confirmed ? 'green' : row.statusTone}>
          {row.confirmed ? 'Confirmed' : row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          {!row.confirmed && (
            <Button variant="primary" size="xs" onClick={() => void confirmSmsItem(row.id)}>
              Confirm
            </Button>
          )}
          <Button variant="secondary" size="xs" onClick={() => setInspectedSms(row)}>
            View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      {/* Top Header with Back Button, Month Switcher & Add Expense */}
      <PageHeader
        breadcrumb="Aura Wealth › Monthly Spending"
        title="Monthly Spending"
        onBack={goBack}
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <SelectInput<MonthOption>
                value={selectedMonth}
                onChange={setSelectedMonth}
                options={[
                  { value: '2026-12', label: 'December 2026' },
                  { value: '2026-11', label: 'November 2026' },
                  { value: '2026-10', label: 'October 2026' },
                ]}
              />
            </div>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => navigate('scanner')}
            >
              Scan Bill
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setAddModalOpen(true)}
            >
              Add Expense
            </Button>
          </div>
        }
      />

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label={`Spent in ${monthInfo.label.split(' ')[0]}`}
          value={`Rs. ${monthlySpent.toLocaleString()}`}
          subLabel={`Budget: Rs. ${totalBudgetCap.toLocaleString()}`}
          badgeText={`${spentPct}% used`}
          badgeTone={spentPct > 85 ? 'red' : spentPct > 70 ? 'orange' : 'blue'}
        />
        <StatCard
          label="Safe to Spend Left"
          value={`Rs. ${remainingBudget.toLocaleString()}`}
          subLabel={`Rs. ${dailySafeLimit.toLocaleString()} / day (${daysLeft} days left)`}
          accentColor="#34C759"
          badgeText="Healthy"
          badgeTone="green"
        />
        <StatCard
          label="Daily Average"
          value={`Rs. ${dailyAverage.toLocaleString()}`}
          subLabel={`Across ${monthInfo.daysElapsed} days this month`}
          badgeText={dailyAverage <= Math.round(totalBudgetCap / monthInfo.daysTotal) ? 'On Pace' : 'Fast'}
          badgeTone={dailyAverage <= Math.round(totalBudgetCap / monthInfo.daysTotal) ? 'green' : 'orange'}
        />
        <StatCard
          label="Koko & Card Splits"
          value={`Rs. ${Math.round(monthlySpent * 0.22).toLocaleString()}`}
          subLabel="3 active monthly installments"
          accentColor="#5856D6"
          badgeText="Tracked"
          badgeTone="purple"
        />
      </div>

      {/* Category Budgets Planner (Interactive + Editable Monthly Caps) */}
      <Card
        title="Category Budgets"
        subtitle="Tap a category to filter expenses below, or click Edit Limit to change your monthly cap"
        headerRight={
          <Button
            variant="subtle"
            size="xs"
            leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            onClick={() => {
              setCoPilotOpen(true);
              void sendCoPilotMessage(
                `Review my ${monthInfo.label} spending of Rs. ${monthlySpent.toLocaleString()} and tell me where I can save.`
              );
            }}
          >
            Ask AI to Review
          </Button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {envelopes.map((env) => {
            const scaledSpent = Math.round(env.spentLkr * monthInfo.scale);
            const pct = env.capLkr > 0 ? Math.min(100, Math.round((scaledSpent / env.capLkr) * 100)) : 0;
            const left = env.capLkr - scaledSpent;
            const isSelected = selectedCategory === env.categoryKey;
            const barColor = pct >= 95 ? '#FF3B30' : pct >= 80 ? '#FF9500' : env.accentHex;

            return (
              <div
                key={env.id}
                onClick={() =>
                  setSelectedCategory((prev) => (prev === env.categoryKey ? 'All' : env.categoryKey))
                }
                className="p-3.5 rounded-2xl border-2 cursor-pointer apple-spring apple-card-hover space-y-3"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: isSelected ? 'var(--accent-primary, #007AFF)' : 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${env.accentHex}1F`, color: env.accentHex }}
                    >
                      {ENVELOPE_ICONS[env.categoryKey]}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                        {env.title}
                      </div>
                      <div className="text-[10px] truncate" style={{ color: 'var(--text-tertiary)' }}>
                        {env.subtitle}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingEnv(env);
                      setDraftCap(String(env.capLkr));
                    }}
                    className="p-1.5 rounded-lg border hover:opacity-85 apple-press shrink-0"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }}
                    title="Edit Monthly Limit"
                    aria-label={`Edit ${env.title} limit`}
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span className="text-base font-extrabold mono-nums" style={{ color: 'var(--text-primary)' }}>
                      Rs. {scaledSpent.toLocaleString()}
                    </span>
                    <span className="text-[11px] mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      / {env.capLkr.toLocaleString()}
                    </span>
                  </div>

                  <ProgressBar
                    className="mt-2"
                    heightClass="h-2"
                    showLegend={false}
                    segments={[{ id: env.id, label: env.title, pct, color: barColor }]}
                  />

                  <div className="flex items-center justify-between text-[11px] mt-1.5">
                    <span className="font-semibold" style={{ color: left >= 0 ? '#34C759' : '#FF3B30' }}>
                      {left >= 0
                        ? `Rs. ${left.toLocaleString()} left`
                        : `Over by Rs. ${Math.abs(left).toLocaleString()}`}
                    </span>
                    <span className="mono-nums font-bold" style={{ color: 'var(--text-secondary)' }}>
                      {pct}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Middle Bento: Weekly Spending Pace + Spending by Card/Gateway */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly Pace Chart */}
        <Card
          className="lg:col-span-7"
          title={
            <span className="inline-flex items-center gap-2">
              <Calendar className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
              <span>Weekly Spending Pace ({monthInfo.label})</span>
            </span>
          }
          subtitle="Blue = Within weekly target • Orange = Higher spending week"
          headerRight={
            <Badge tone="blue">Target: Rs. {Math.round(totalBudgetCap / 4).toLocaleString()} / wk</Badge>
          }
        >
          <div className="grid grid-cols-4 gap-3 sm:gap-5 items-end h-52 pt-4">
            {weeklySeries.map((wk) => (
              <div key={wk.label} className="flex flex-col items-center h-full justify-end gap-2">
                <span className="text-[11px] font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
                  Rs. {(wk.amount / 1000).toFixed(1)}k
                </span>
                <div className="w-full max-w-[56px] h-32 rounded-xl flex items-end p-1" style={{ backgroundColor: 'var(--bg-muted)' }}>
                  <div
                    className="w-full rounded-lg apple-spring"
                    style={{
                      height: `${wk.heightPct}%`,
                      backgroundColor: wk.overTarget ? '#FF9500' : 'var(--accent-primary, #007AFF)',
                    }}
                    title={`${wk.label}: Rs. ${wk.amount.toLocaleString()}`}
                  />
                </div>
                <div className="text-center leading-tight">
                  <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    {wk.label}
                  </div>
                  <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                    {wk.range}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Spending by Card & Payment App */}
        <Card
          className="lg:col-span-5"
          title={
            <span className="inline-flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#5856D6]" />
              <span>How You Paid</span>
            </span>
          }
          subtitle="Breakdown across cards, Koko, wallets & QR"
        >
          <div className="space-y-3.5">
            {paymentChannels.map((ch) => (
              <div key={ch.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="px-2 py-1 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: ch.bg }}
                    >
                      <BrandLogo code={ch.code} size="sm" />
                    </div>
                    <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                      {ch.name}
                    </span>
                  </div>
                  <span className="text-xs font-bold mono-nums shrink-0" style={{ color: 'var(--text-primary)' }}>
                    Rs. {ch.amount.toLocaleString()}
                  </span>
                </div>
                <ProgressBar
                  heightClass="h-1.5"
                  showLegend={false}
                  segments={[{ id: ch.id, label: ch.name, pct: ch.pct, color: ch.bg }]}
                />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Direct App Feeds (Uber Ride, PickMe Ride, Uber Eats, PickMe Food, Keells, Cargills) */}
      <MerchantFeedsSection onCategoryFilterChange={(cat) => setSelectedCategory(cat)} />

      {/* Full Monthly Expenses List */}
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <TrendingDown className="w-4 h-4 text-[#FF9500]" />
            <span>Expenses in {monthInfo.label}</span>
            <Badge tone="neutral">{filteredExpenses.length}</Badge>
          </span>
        }
        subtitle="All SMS alerts, scanned receipts, and manual expenses for this month"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <ChipSelector<MerchantCategoryKey>
            value={selectedCategory}
            onChange={setSelectedCategory}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Groceries', label: 'Groceries' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Food', label: 'Food & Cafes' },
              { value: 'Utilities', label: 'Bills' },
            ]}
          />

          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search shop, Koko, card..."
            shortcutHint=""
            className="w-full md:w-64"
          />
        </div>

        <DataTable<SmsQueueItemDto>
          columns={columns}
          data={filteredExpenses}
          keyExtractor={(r) => r.id}
          emptyMessage="No expenses match this filter yet. Click Add Expense to log one."
        />
      </Card>

      {/* Generic Modal: Add New Expense */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Monthly Expense"
        subtitle="Record a cash, card, Koko, or QR payment right into your monthly budget"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={savingExp}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={(e) => void handleSaveExpense(e)}
            >
              Save Expense
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleSaveExpense(e)} className="space-y-3.5">
          <TextInput
            label="Shop / Merchant Name"
            value={expMerchant}
            onChange={(e) => setExpMerchant(e.target.value)}
            placeholder="e.g. Keells Super, Uber, Dialog, Koko Split"
          />

          <TextInput
            label="Amount (LKR)"
            type="number"
            min={1}
            value={expAmount}
            onChange={(e) => setExpAmount(e.target.value)}
            placeholder="e.g. 4500"
            monospace
          />

          <ChipSelector<Exclude<MerchantCategoryKey, 'All'>>
            label="Category"
            value={expCategory}
            onChange={setExpCategory}
            options={[
              { value: 'Groceries', label: 'Groceries' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Food', label: 'Food & Cafes' },
              { value: 'Utilities', label: 'Utilities & Bills' },
            ]}
          />

          <SelectInput
            label="Paid With"
            value={expMethod}
            onChange={setExpMethod}
            options={[
              { value: 'ComBank Visa •••• 4821', label: 'ComBank Visa •••• 4821' },
              { value: 'NTB Amex •••• 1042', label: 'NTB Amex •••• 1042' },
              { value: 'HNB Debit •••• 6619', label: 'HNB Debit •••• 6619' },
              { value: 'Koko (3x Split)', label: 'Koko (3x Split)' },
              { value: 'Mintpay (3x Split)', label: 'Mintpay (3x Split)' },
              { value: 'FriMi Wallet', label: 'FriMi Wallet' },
              { value: 'LankaQR', label: 'LankaQR' },
              { value: 'Cash', label: 'Cash' },
            ]}
          />

          <TextInput
            label="Short Note (Optional)"
            value={expNote}
            onChange={(e) => setExpNote(e.target.value)}
            placeholder="e.g. Weekly vegetables and milk"
          />
        </form>
      </Modal>

      {/* Generic Modal: Edit Category Monthly Limit */}
      <Modal
        isOpen={Boolean(editingEnv)}
        onClose={() => setEditingEnv(null)}
        title={`Edit Budget: ${editingEnv?.title ?? ''}`}
        subtitle="Set how much you want to spend in this category each month"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditingEnv(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={savingCap}
              onClick={(e) => void handleSaveBudgetCap(e)}
            >
              Update Limit
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleSaveBudgetCap(e)} className="space-y-3">
          <TextInput
            label="Monthly Limit (LKR)"
            type="number"
            min={1000}
            step={500}
            value={draftCap}
            onChange={(e) => setDraftCap(e.target.value)}
            monospace
          />
          {editingEnv && (
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Currently spent this month:{' '}
              <strong className="mono-nums" style={{ color: 'var(--text-primary)' }}>
                Rs. {editingEnv.spentLkr.toLocaleString()}
              </strong>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};
