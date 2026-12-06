import React from 'react';
import { useFinance } from '../../context/FinanceContext';
import { SFVectorIconBadge } from '../ui/SFVectorIconBadge';

interface OverviewTabProps {
  onNavigateTab: (tab: string) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({ onNavigateTab }) => {
  const { activeEntityId, entities, transactions, budgets } = useFinance();

  const filteredEntities =
    activeEntityId === 'all'
      ? entities
      : entities.filter((e) => e.id === activeEntityId);

  const filteredTx =
    activeEntityId === 'all'
      ? transactions
      : transactions.filter((t) => t.entityId === activeEntityId);

  const filteredBudgets =
    activeEntityId === 'all'
      ? budgets
      : budgets.filter((b) => b.entityId === activeEntityId);

  const netWorth = filteredEntities.reduce(
    (sum, e) => sum + (e.totalAssets - e.totalLiabilities),
    0
  );
  const monthlyIncome = filteredEntities.reduce((sum, e) => sum + e.monthlyRevenue, 0);
  const monthlyExpense = filteredEntities.reduce((sum, e) => sum + e.monthlyExpenses, 0);

  return (
    <div className="space-y-4 animate-spring-in">
      {/* Top 3 Hero Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div
          className="rounded-3xl p-4 shadow-sm apple-card-hover"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Consolidated Net Worth
            </span>
            <span
              className="px-2 py-0.5 rounded-full text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              {activeEntityId === 'all' ? `${entities.length} Entities` : 'Single Entity'}
            </span>
          </div>
          <p className="text-2xl font-bold sf-display mt-1.5">
            ${netWorth.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs font-semibold mt-2" style={{ color: 'var(--accent-green)' }}>
            Safe to Spend: ${(monthlyIncome - monthlyExpense).toLocaleString('en-US')}
          </p>
        </div>

        <div
          className="rounded-3xl p-4 shadow-sm apple-card-hover"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Monthly Cash In
          </span>
          <p
            className="text-2xl font-bold sf-display mt-1.5"
            style={{ color: 'var(--accent-green)' }}
          >
            +${monthlyIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs mt-2" style={{ color: 'var(--text-secondary)' }}>
            Payroll, Retainers &amp; Rental Yield
          </p>
        </div>

        <div
          className="rounded-3xl p-4 shadow-sm apple-card-hover"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Monthly Outflow
          </span>
          <p className="text-2xl font-bold sf-display mt-1.5">
            ${monthlyExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs font-semibold mt-2" style={{ color: 'var(--accent-blue)' }}>
            Auto-tracked via Card Alerts
          </p>
        </div>
      </div>

      {/* Apple Card Spectrum + Budget Pacing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          className="rounded-3xl p-5 shadow-sm flex flex-col justify-between"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-bold sf-display">
                  Apple Card Spending Spectrum
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Proportional distribution across categories
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('notifications')}
                className="text-xs font-semibold"
                style={{ color: 'var(--accent-blue)' }}
              >
                Test Card Notification →
              </button>
            </div>

            <div
              className="w-full h-3.5 rounded-full overflow-hidden flex gap-0.5 mb-3"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div className="h-full apple-spring" style={{ width: '48%', backgroundColor: 'var(--accent-blue)' }} />
              <div className="h-full apple-spring" style={{ width: '24%', backgroundColor: 'var(--accent-orange)' }} />
              <div className="h-full apple-spring" style={{ width: '16%', backgroundColor: 'var(--accent-indigo)' }} />
              <div className="h-full apple-spring" style={{ width: '12%', backgroundColor: 'var(--accent-green)' }} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs mt-3">
              <div className="p-2.5 rounded-xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <span>Residence &amp; Lease</span>
                <span className="font-bold sf-display">48%</span>
              </div>
              <div className="p-2.5 rounded-xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <span>Dining &amp; Culinary</span>
                <span className="font-bold sf-display">24%</span>
              </div>
              <div className="p-2.5 rounded-xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <span>Transit &amp; EV</span>
                <span className="font-bold sf-display">16%</span>
              </div>
              <div className="p-2.5 rounded-xl flex items-center justify-between" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <span>Cloud &amp; Utilities</span>
                <span className="font-bold sf-display">12%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Budget Guardrails */}
        <div
          className="rounded-3xl p-5 shadow-sm"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-bold sf-display">Monthly Budget Guardrails</h3>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Real-time pacing updated by credit card notifications
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {filteredBudgets.map((b) => {
              const pct = Math.min(100, Math.round((b.spent / b.monthlyLimit) * 100));
              const barColor =
                pct >= 85
                  ? 'var(--accent-red)'
                  : pct >= 75
                  ? 'var(--accent-orange)'
                  : 'var(--accent-green)';
              return (
                <div key={b.id}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold">{b.category}</span>
                    <span className="sf-display" style={{ color: 'var(--text-secondary)' }}>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        ${b.spent.toFixed(0)}
                      </strong>{' '}
                      / ${b.monthlyLimit.toFixed(0)} ({pct}%)
                    </span>
                  </div>
                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div
                      className="h-full rounded-full apple-spring"
                      style={{ width: `${pct}%`, backgroundColor: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Latest Transactions with Auto-Captured Notification Details */}
      <div
        className="rounded-3xl p-5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold sf-display">Latest Transactions</h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Includes transactions auto-captured from credit card notifications
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('notifications')}
            className="text-xs font-semibold"
            style={{ color: 'var(--accent-blue)' }}
          >
            Open Notification Inspector →
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {filteredTx.slice(0, 6).map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-3">
                <SFVectorIconBadge category={tx.category} size="sm" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-semibold text-sm">{tx.title}</p>
                    {tx.capturedVia === 'Auto-Notification' && (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--accent-blue)',
                        }}
                      >
                        Auto-Captured {tx.cardLast4 ? `• *${tx.cardLast4}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Place: {tx.merchantPlace} • Date: {tx.date}
                  </p>
                </div>
              </div>

              <span
                className="font-bold text-sm sf-display shrink-0"
                style={{
                  color:
                    tx.type === 'income'
                      ? 'var(--accent-green)'
                      : 'var(--text-primary)',
                }}
              >
                {tx.type === 'income' ? '+' : '-'}$
                {tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
