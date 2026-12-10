import React, { useState } from 'react';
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

export const OverviewPage: React.FC = () => {
  const {
    dashboard,
    envelopes,
    simulateIncomingSms,
    navigate,
    setCoPilotOpen,
    sendCoPilotMessage,
    pushToast,
  } = useAuraApp();

  const [bannerVisible, setBannerVisible] = useState(true);
  const safelyLeft = dashboard.monthlyCapLkr - dashboard.monthlyOutflowLkr;
  const spentPct = ((dashboard.monthlyOutflowLkr / dashboard.monthlyCapLkr) * 100).toFixed(1);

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
              <span>This Month (October 2024)</span>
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
                <Badge tone="orange">Used {spentPct}%</Badge>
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
                • 8 days left this month
              </div>
            </div>

            <div className="bg-[#EAF9EE] border border-[#34C759]/25 rounded-xl px-3.5 py-2.5 sm:text-right">
              <div className="text-[10px] font-bold text-[#34C759] uppercase tracking-wider">
                Safe to Spend
              </div>
              <div className="text-lg font-extrabold text-[#34C759] mono-nums">
                Rs. {safelyLeft.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#3A5A40]">Daily limit: Rs. 11,302</div>
            </div>
          </div>

          <ProgressBar
            className="mt-5"
            segments={[
              { id: 'g', label: 'Groceries', pct: 25.9, color: '#007AFF' },
              { id: 't', label: 'Transport', pct: 17.2, color: '#5856D6' },
              { id: 'd', label: 'Food', pct: 11.4, color: '#FF9500' },
              { id: 'u', label: 'Bills', pct: 6.1, color: '#AF52DE' },
              { id: 'b', label: 'Saved', pct: 39.4, color: '#34C759', highlight: true },
            ]}
          />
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
              <Badge tone="green">Saved: Rs. {dashboard.grocerySurplusLkr.toLocaleString()}</Badge>
            </span>
          }
          headerRight={
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              8 Visits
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
                  'Where should I save my extra Rs. 12,500 grocery money?'
                );
              }}
            >
              Ask AI: Where should I save my extra Rs. 12,500?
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
                under your grocery budget
              </span>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                    <span className="w-2 h-2 rounded-full bg-[#007AFF]" /> Keells Super (5 visits)
                  </span>
                  <span className="font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
                    Rs. 41,200 <span className="text-[11px] opacity-60">(63.9%)</span>
                  </span>
                </div>
                <ProgressBar
                  heightClass="h-2"
                  showLegend={false}
                  segments={[{ id: 'keells', label: 'Keells', pct: 63.9, color: '#007AFF' }]}
                />
                <div className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  Keells Crescat Boulevard • 8 bills checked
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                    <span className="w-2 h-2 rounded-full bg-[#34C759]" /> Cargills Food City (3 visits)
                  </span>
                  <span className="font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
                    Rs. 23,300 <span className="text-[11px] opacity-60">(36.1%)</span>
                  </span>
                </div>
                <ProgressBar
                  heightClass="h-2"
                  showLegend={false}
                  segments={[{ id: 'cargills', label: 'Cargills', pct: 36.1, color: '#34C759' }]}
                />
                <div className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                  Colombo West • Fresh food &amp; daily items
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Aura Copilot Insight Banner (below primary Monthly Expenses hero) */}
      {bannerVisible && (
        <InfoBanner
          accentStripeColor="#007AFF"
          icon={<Zap className="w-5 h-5" />}
          eyebrow="Smart Money Tip"
          badge={<Badge tone="blue">Auto</Badge>}
          description={
            <>
              You spent 18% more on <strong>Uber &amp; PickMe Food</strong> this week. Moving{' '}
              <strong className="text-[#007AFF]">{formatRs(15000)}</strong> into your CAL Savings
              fund can earn <strong className="text-[#34C759]">+1.2% extra interest</strong>.
            </>
          }
          meta="From your Commercial Bank SMS alerts • Food & Dining"
          onDismiss={() => setBannerVisible(false)}
          actions={
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
              onClick={() =>
                pushToast(
                  'Money Moved',
                  'Moved Rs. 15,000 to your CAL Savings fund (+1.2% extra interest).'
                )
              }
            >
              Move Money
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
              <Badge tone="green">+{dashboard.netWorthGrowthPct}% this month</Badge>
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
            {[
              { label: 'Shares', pct: '53.2%', val: 'Rs. 6.85M', color: '#34C759' },
              { label: 'Fixed', pct: '34.9%', val: 'Rs. 4.80M', color: '#007AFF' },
              { label: 'Other', pct: '11.9%', val: 'Rs. 2.20M', color: '#FF9500' },
            ].map((tile) => (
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
            <Button
              variant="secondary"
              onClick={() => navigate('wealth-pillars')}
            >
              <span className="text-[#007AFF]">View My Investments →</span>
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
