import React from 'react';
import { useFinance } from '../../context/FinanceContext';
import { SFVectorIconBadge } from '../ui/SFVectorIconBadge';

export const WealthAndLoansTab: React.FC = () => {
  const { assetsAndLoans, activeEntityId } = useFinance();

  const filtered =
    activeEntityId === 'all'
      ? assetsAndLoans
      : assetsAndLoans.filter((a) => a.entityId === activeEntityId);

  const assets = filtered.filter((a) => a.kind === 'Asset');
  const loans = filtered.filter((a) => a.kind === 'Loan');

  return (
    <div className="space-y-4 animate-spring-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Apple Card Financial Health Ring */}
        <div
          className="rounded-3xl p-5 shadow-sm flex flex-col items-center justify-between text-center"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-semibold uppercase sf-caption" style={{ color: 'var(--text-secondary)' }}>
              Monthly Financial Review
            </span>
            <span
              className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-green)' }}
            >
              Excellent
            </span>
          </div>

          <div className="relative my-3 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth="10"
              />
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke="var(--accent-green)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset="22"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold sf-display">91</span>
              <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Health Score
              </span>
            </div>
          </div>

          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Assets exceed total liabilities by <strong style={{ color: 'var(--text-primary)' }}>5.2x</strong>
          </p>
        </div>

        {/* Assets & Investments Portfolio */}
        <div
          className="lg:col-span-2 rounded-3xl p-5 shadow-sm space-y-3"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold sf-display">
                Investment &amp; Real Estate Assets
              </h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Appreciation &amp; monthly cash yield across entities
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {assets.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl p-3.5 flex items-center justify-between text-xs"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
              >
                <div className="flex items-center gap-3">
                  <SFVectorIconBadge category="Asset" size="sm" />
                  <div>
                    <p className="font-bold text-sm">{item.name}</p>
                    <p style={{ color: 'var(--text-secondary)' }}>
                      {item.assetClass} • Cost Basis: ${item.originalAmount.toLocaleString('en-US')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm sf-display">
                    ${item.valueOrBalance.toLocaleString('en-US')}
                  </p>
                  <p className="font-semibold" style={{ color: 'var(--accent-green)' }}>
                    +{item.rateOrYieldPct}% Yield (${item.monthlyEmiOrIncome}/mo)
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Loans & Amortization */}
      <div
        className="rounded-3xl p-5 shadow-sm space-y-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <h3 className="text-sm font-bold sf-display">
          Loans, Credit Facilities &amp; Amortization Schedule
        </h3>
        {loans.map((loan) => {
          const paidPct = Math.round(
            ((loan.originalAmount - loan.valueOrBalance) / loan.originalAmount) * 100
          );
          return (
            <div
              key={loan.id}
              className="rounded-2xl p-4 space-y-2 text-xs"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{loan.name}</p>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    {loan.assetClass} • {loan.rateOrYieldPct}% Interest • Monthly EMI: $
                    {loan.monthlyEmiOrIncome.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm sf-display">
                    -${loan.valueOrBalance.toLocaleString('en-US')} remaining
                  </p>
                  <p style={{ color: 'var(--accent-blue)' }}>{paidPct}% Principal Paid Off</p>
                </div>
              </div>
              <div
                className="w-full h-2.5 rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bg-card)' }}
              >
                <div
                  className="h-full rounded-full apple-spring"
                  style={{ width: `${paidPct}%`, backgroundColor: 'var(--accent-blue)' }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
