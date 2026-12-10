import React, { useMemo, useState } from 'react';
import {
  Zap,
  ArrowRight,
  Calendar,
  RefreshCw,
  ShoppingCart,
  Car,
  Utensils,
  MessageSquare,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InfoBanner,
  PageHeader,
  ProgressBar,
} from '../../components/common';
import type { EnvelopeDto, MerchantCategoryKey } from '../../types/domain';
import { formatRs } from '../../utils/formatters';
import { QuickBuySection } from '../spending/QuickBuySection';

const ENVELOPE_ICON: Record<Exclude<MerchantCategoryKey, 'All'>, React.ReactNode> = {
  Transport: <Car className="w-4 h-4" />,
  Groceries: <ShoppingCart className="w-4 h-4" />,
  Food: <Utensils className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
};

function formatCompactLkr(amount: number): string {
  if (amount >= 1_000_000) return `Rs. ${(amount / 1_000_000).toFixed(2)}M`;
  if (amount >= 1_000) return `Rs. ${(amount / 1_000).toFixed(1)}K`;
  return `Rs. ${Math.round(amount).toLocaleString()}`;
}

export const OverviewPage: React.FC = () => {
  const {
    dashboard,
    envelopes,
    smsQueue,
    assetPillars,
    simulateIncomingSms,
    navigate,
    setCoPilotOpen,
    sendCoPilotMessage,
    pushToast,
  } = useAuraApp();

  const [bannerVisible, setBannerVisible] = useState(true);

  const now = new Date();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const totalDaysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeftInMonth = Math.max(1, totalDaysInMonth - now.getDate() + 1);

  const safelyLeft = Math.max(0, dashboard.monthlyCapLkr - dashboard.monthlyOutflowLkr);
  const dailyLimit = Math.round(safelyLeft / daysLeftInMonth);
  const spentPct =
    dashboard.monthlyCapLkr > 0
      ? ((dashboard.monthlyOutflowLkr / dashboard.monthlyCapLkr) * 100).toFixed(1)
      : '0.0';

  const progressSegments = useMemo(() => {
    const cap = Math.max(1, dashboard.monthlyCapLkr);
    const byCat = (cat: Exclude<MerchantCategoryKey, 'All'>) =>
      envelopes.find((e) => e.categoryKey === cat)?.spentLkr ?? 0;

    const groPct = Math.round((byCat('Groceries') / cap) * 1000) / 10;
    const trnPct = Math.round((byCat('Transport') / cap) * 1000) / 10;
    const fodPct = Math.round((byCat('Food') / cap) * 1000) / 10;
    const utlPct = Math.round((byCat('Utilities') / cap) * 1000) / 10;
    const savedPct = Math.max(0, Math.round((100 - groPct - trnPct - fodPct - utlPct) * 10) / 10);

    return [
      { id: 'g', label: 'Groceries', pct: groPct, color: '#007AFF' },
      { id: 't', label: 'Transport', pct: trnPct, color: '#5856D6' },
      { id: 'd', label: 'Food', pct: fodPct, color: '#FF9500' },
      { id: 'u', label: 'Bills', pct: utlPct, color: '#AF52DE' },
      { id: 'b', label: 'Remaining', pct: savedPct, color: '#34C759', highlight: true },
    ];
  }, [dashboard.monthlyCapLkr, envelopes]);

  const groceryStores = useMemo(() => {
    const groceryTxs = smsQueue.filter((tx) => tx.categoryKey === 'Groceries');
    const grouped = new Map<string, { merchant: string; total: number; visits: number; lastNote: string }>();
    for (const tx of groceryTxs) {
      const key = tx.merchant.trim();
      const prev = grouped.get(key);
      if (prev) {
        prev.total += tx.amountLkr;
        prev.visits += 1;
      } else {
        grouped.set(key, {
          merchant: key,
          total: tx.amountLkr,
          visits: 1,
          lastNote: tx.breakdown || tx.subtitle,
        });
      }
    }
    const list = Array.from(grouped.values()).sort((a, b) => b.total - a.total);
    const sum = list.reduce((acc, s) => acc + s.total, 0) || 1;
    const palette = ['#007AFF', '#34C759', '#FF9500'];
    return {
      totalVisits: groceryTxs.length,
      topStores: list.slice(0, 2).map((s, idx) => ({
        ...s,
        pct: Math.round((s.total / sum) * 1000) / 10,
        color: palette[idx % palette.length],
      })),
    };
  }, [smsQueue]);

  const pillarTiles = useMemo(() => {
    if (assetPillars.length === 0) {
      return [
        { label: 'Shares', pct: '0%', val: 'Rs. 0', color: '#34C759' },
        { label: 'Fixed', pct: '0%', val: 'Rs. 0', color: '#007AFF' },
        { label: 'Other', pct: '0%', val: 'Rs. 0', color: '#FF9500' },
      ];
    }
    const total = assetPillars.reduce((acc, p) => acc + p.valueLkr, 0) || 1;
    return assetPillars.slice(0, 3).map((p) => ({
      label: p.code,
      pct: `${((p.valueLkr / total) * 100).toFixed(1)}%`,
      val: formatCompactLkr(p.valueLkr),
      color: p.accentHex,
    }));
  }, [assetPillars]);

  const isFreshAccount =
    dashboard.monthlyOutflowLkr === 0 && smsQueue.length === 0 && assetPillars.length === 0;

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      {/* Page Title & Controls */}
      <PageHeader
        breadcrumb="Aura Wealth › Monthly Money Summary"
        title="Money Overview"
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="border rounded-xl px-3 py-1.5 text-xs font-semibold flex items-center gap-2 shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <Calendar className="w-3.5 h-3.5 opacity-70" />
              <span>This Month ({monthLabel})</span>
            </div>

            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#007AFF]" />}
              onClick={() => void simulateIncomingSms()}
            >
              <span className="text-[#007AFF]">Test Bank SMS</span>
            </Button>
          </div>
        }
      />

      {/* 12-Column Responsive Bento Grid — Monthly Expenses Primary Focus on Landing */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* BENTO 1 (Hero): Monthly Spending */}
        <Card
          className="lg:col-span-8 flex flex-col justify-between"
          interactive
          onClick={() => navigate('monthly-spending')}
        >
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Monthly Spending
                </span>
                <Badge tone={Number(spentPct) > 80 ? 'orange' : 'green'}>Used {spentPct}%</Badge>
              </div>
              <div className="flex items-baseline gap-1.5 mt-2">
                <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  LKR
                </span>
                <span
                  className="text-2xl sm:text-3xl font-extrabold mono-nums"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {dashboard.monthlyOutflowLkr.toLocaleString()}
                </span>
                <span className="text-sm font-medium mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                  .00
                </span>
              </div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
                Monthly Budget:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  Rs. {dashboard.monthlyCapLkr.toLocaleString()}.00
                </strong>{' '}
                • {daysLeftInMonth} day{daysLeftInMonth === 1 ? '' : 's'} left this month
              </div>
            </div>

            <div className="bg-[#EAF9EE] border border-[#34C759]/25 rounded-xl px-3.5 py-2.5 sm:text-right">
              <div className="text-[10px] font-bold text-[#34C759] uppercase tracking-wider">
                Safe to Spend
              </div>
              <div className="text-lg font-extrabold text-[#34C759] mono-nums">
                Rs. {safelyLeft.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#3A5A40]">
                Daily limit: Rs. {dailyLimit.toLocaleString()}
              </div>
            </div>
          </div>

          <ProgressBar className="mt-5" segments={progressSegments} />
        </Card>

        {/* BENTO 2 (Top Right Companion): 1-Tap Quick Buy Buttons (Max 6 Items) */}
        <QuickBuySection mode="overview" className="lg:col-span-4" />

        {/* BENTO 3: Spending Categories */}
        <Card
          className="lg:col-span-6"
          title={
            <span className="inline-flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Spending Categories
              </span>
              <Badge tone="neutral">{envelopes.length} active</Badge>
            </span>
          }
          headerRight={
            <button
              type="button"
              onClick={() => navigate('bills', 'All')}
              className="text-xs font-bold text-[#007AFF] hover:underline"
            >
              See All
            </button>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {envelopes.map((env: EnvelopeDto) => (
              <Card
                key={env.id}
                muted
                padding="sm"
                interactive
                onClick={() => navigate('bills', env.categoryKey)}
              >
                <div className="flex items-center justify-between">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: `${env.accentHex}1F`,
                      color: env.accentHex,
                    }}
                  >
                    {ENVELOPE_ICON[env.categoryKey]}
                  </div>
                  <Badge tone={env.statusTone}>{env.statusLabel}</Badge>
                </div>
                <div className="mt-2.5">
                  <div className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    {env.title}
                  </div>
                  <div className="text-lg font-extrabold mono-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                    Rs. {env.spentLkr.toLocaleString()}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                    {env.subtitle}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </Card>

        {/* BENTO 4: Grocery Spending */}
        <Card
          className="lg:col-span-6 flex flex-col justify-between"
          title={
            <span className="inline-flex items-center gap-2">
              <span className="text-xs uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Grocery Spending
              </span>
              <Badge tone="green">Left: Rs. {dashboard.grocerySurplusLkr.toLocaleString()}</Badge>
            </span>
          }
          headerRight={
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              {groceryStores.totalVisits} {groceryStores.totalVisits === 1 ? 'Visit' : 'Visits'}
            </span>
          }
          footer={
            <Button
              variant="subtle"
              fullWidth
              leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
              onClick={() => {
                setCoPilotOpen(true);
                void sendCoPilotMessage(
                  dashboard.grocerySurplusLkr > 0
                    ? `Where should I save my remaining Rs. ${dashboard.grocerySurplusLkr.toLocaleString()} grocery budget?`
                    : 'How can I optimize my monthly grocery budget?'
                );
              }}
            >
              {dashboard.groceryTotalLkr > 0
                ? `Ask AI: Where should I save my remaining Rs. ${dashboard.grocerySurplusLkr.toLocaleString()}?`
                : 'Ask AI: Help me plan my monthly grocery budget'}
            </Button>
          }
        >
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                Total:
              </span>
              <span className="text-2xl font-extrabold mono-nums" style={{ color: 'var(--text-primary)' }}>
                Rs. {dashboard.groceryTotalLkr.toLocaleString()}
              </span>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                spent on groceries this month
              </span>
            </div>

            {groceryStores.topStores.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={<ShoppingCart className="w-5 h-5" />}
                  title="No grocery bills recorded yet"
                  description="Scan a supermarket receipt or add an expense to see store-by-store breakdowns."
                  actionLabel="Scan a Bill"
                  onAction={() => navigate('scanner')}
                />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {groceryStores.topStores.map((store) => (
                  <div key={store.merchant}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: store.color }} />{' '}
                        {store.merchant} ({store.visits} {store.visits === 1 ? 'visit' : 'visits'})
                      </span>
                      <span className="font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
                        Rs. {store.total.toLocaleString()}{' '}
                        <span className="text-[11px] opacity-60">({store.pct}%)</span>
                      </span>
                    </div>
                    <ProgressBar
                      heightClass="h-2"
                      showLegend={false}
                      segments={[{ id: store.merchant, label: store.merchant, pct: store.pct, color: store.color }]}
                    />
                    <div className="text-[11px] mt-1 truncate" style={{ color: 'var(--text-tertiary)' }}>
                      {store.lastNote}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Aura Copilot Insight Banner (adapts for fresh vs active accounts) */}
      {bannerVisible && (
        <InfoBanner
          accentStripeColor="#007AFF"
          icon={<Zap className="w-5 h-5" />}
          eyebrow={isFreshAccount ? 'Fresh Workspace Ready' : 'Smart Money Tip'}
          badge={<Badge tone="blue">{isFreshAccount ? 'Get Started' : 'Auto'}</Badge>}
          description={
            isFreshAccount ? (
              <>
                Your account starts completely clean with <strong>Rs. 0</strong> recorded. Log your
                first expense, create up to <strong>6 1-Tap Quick Buy</strong> buttons, or scan a
                receipt to begin tracking live.
              </>
            ) : (
              <>
                You have <strong className="text-[#007AFF]">{formatRs(safelyLeft)}</strong> left
                inside your monthly budget cap. Moving{' '}
                <strong className="text-[#007AFF]">{formatRs(Math.min(safelyLeft, 15000))}</strong>{' '}
                into a Money Market Unit Trust can earn{' '}
                <strong className="text-[#34C759]">+11.2% APY</strong> with next-day liquidity.
              </>
            )
          }
          meta={
            isFreshAccount
              ? 'All data is private to your account & encrypted at rest'
              : 'Computed live from your Aura Wealth monthly ledger'
          }
          onDismiss={() => setBannerVisible(false)}
          actions={
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() =>
                isFreshAccount
                  ? navigate('monthly-spending')
                  : pushToast(
                      'Surplus Sweep Ready',
                      `Queued ${formatRs(Math.min(safelyLeft, 15000))} recommendation for your savings account.`
                    )
              }
            >
              {isFreshAccount ? 'Set Up Spending' : 'Review Sweep'}
            </Button>
          }
        />
      )}

      {/* Secondary Row: Total Savings & Wealth Summary */}
      <Card interactive>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                Total Wealth
              </span>
              <Badge tone={dashboard.netWorthGrowthPct > 0 ? 'green' : 'neutral'}>
                +{dashboard.netWorthGrowthPct}% this month
              </Badge>
            </div>
            <div className="flex items-baseline gap-1.5 mt-1.5">
              <span className="text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                Rs.
              </span>
              <span
                className="text-2xl font-extrabold mono-nums"
                style={{ color: 'var(--text-primary)' }}
              >
                {dashboard.netWorthLkr.toLocaleString()}
              </span>
              <span className="text-xs ml-1.5" style={{ color: 'var(--text-secondary)' }}>
                +Rs. {dashboard.monthlyCapitalGainLkr.toLocaleString()} earned this month
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center text-xs lg:min-w-[340px]">
            {pillarTiles.map((tile) => (
              <div
                key={tile.label}
                className="px-3 py-2 rounded-xl"
                style={{ backgroundColor: 'var(--bg-muted)' }}
              >
                <div className="text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
                  {tile.label}
                </div>
                <div className="font-bold mono-nums mt-0.5" style={{ color: 'var(--text-primary)' }}>
                  {tile.pct}
                </div>
                <div className="text-[10px] font-semibold" style={{ color: tile.color }}>
                  {tile.val}
                </div>
              </div>
            ))}
          </div>

          <div className="shrink-0">
            <Button variant="secondary" onClick={() => navigate('wealth-pillars')}>
              <span className="text-[#007AFF]">
                {assetPillars.length === 0 ? 'Add First Investment →' : 'View My Investments →'}
              </span>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
