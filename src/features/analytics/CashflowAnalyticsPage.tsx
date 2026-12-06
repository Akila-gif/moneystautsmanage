import React from 'react';
import { BarChart3 } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Card, PageHeader, ProgressBar, StatCard } from '../../components/common';

export const CashflowAnalyticsPage: React.FC = () => {
  const { dashboard, envelopes, goBack } = useAuraApp();

  const monthlySeries = [
    { month: 'May', inflow: 480, outflow: 230, inPct: '72%', outPct: '42%' },
    { month: 'Jun', inflow: 510, outflow: 262, inPct: '78%', outPct: '48%' },
    { month: 'Jul', inflow: 530, outflow: 218, inPct: '82%', outPct: '40%' },
    { month: 'Aug', inflow: 545, outflow: 251, inPct: '86%', outPct: '46%' },
    { month: 'Sep', inflow: 552, outflow: 242, inPct: '90%', outPct: '44%' },
    { month: 'Oct', inflow: 560, outflow: 248.6, inPct: '96%', outPct: '43%' },
  ];

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Reports"
        title="Spending Reports"
        onBack={goBack}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Monthly Savings"
          value="55.6%"
          subLabel={`Rs. ${(dashboard.monthlyIncomeLkr - dashboard.monthlyOutflowLkr).toLocaleString()} saved this month`}
          accentColor="#34C759"
          badgeTone="green"
          badgeText="Great"
        />
        <StatCard
          label="Grocery Savings"
          value={`Rs. ${dashboard.grocerySurplusLkr.toLocaleString()}`}
          subLabel="Under budget at Keells & Cargills"
          accentColor="#007AFF"
          badgeTone="blue"
          badgeText="Saved"
        />
        <StatCard
          label="Daily Spending Limit"
          value="Rs. 11,302"
          subLabel="8 days left this month"
          accentColor="#FF9500"
          badgeTone="orange"
          badgeText="On Track"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          className="lg:col-span-7"
          title={
            <span className="inline-flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#007AFF]" />
              <span>Last 6 Months: Income vs Spending (LKR '000)</span>
            </span>
          }
          subtitle="Blue = Money In, Grey = Money Out"
        >
          <div className="grid grid-cols-6 gap-3 items-end h-48 pt-4">
            {monthlySeries.map((b) => (
              <div key={b.month} className="flex flex-col items-center h-full justify-end gap-2">
                <div className="flex items-end gap-1.5 h-36 w-full justify-center">
                  <div
                    className="w-4 sm:w-6 rounded-t-lg bg-[#007AFF] apple-spring"
                    style={{ height: b.inPct }}
                    title={`Inflow: Rs. ${b.inflow}k`}
                  />
                  <div
                    className="w-4 sm:w-6 rounded-t-lg bg-[#8E8E93]/40 apple-spring"
                    style={{ height: b.outPct }}
                    title={`Outflow: Rs. ${b.outflow}k`}
                  />
                </div>
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {b.month}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-5" title="Envelope Utilization Ratios" subtitle="Active Spend vs Monthly Cap">
          <div className="space-y-4">
            {envelopes.map((env) => {
              const pct = Math.min(100, Math.round((env.spentLkr / env.capLkr) * 100));
              return (
                <div key={env.id} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span style={{ color: 'var(--text-primary)' }}>{env.title}</span>
                    <span className="mono-nums" style={{ color: 'var(--text-secondary)' }}>
                      Rs. {env.spentLkr.toLocaleString()} / Rs. {env.capLkr.toLocaleString()} ({pct}%)
                    </span>
                  </div>
                  <ProgressBar
                    heightClass="h-2"
                    showLegend={false}
                    segments={[{ id: env.id, label: env.title, pct, color: env.accentHex }]}
                  />
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
};
