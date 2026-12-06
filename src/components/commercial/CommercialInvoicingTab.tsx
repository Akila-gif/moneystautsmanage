import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { SFVectorIconBadge } from '../ui/SFVectorIconBadge';
import { AppleSegmentedControl } from '../ui/AppleSegmentedControl';

export const CommercialInvoicingTab: React.FC = () => {
  const { invoices, transactions, markInvoicePaid, activeEntityId } = useFinance();
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');

  const filteredInvoices =
    activeEntityId === 'all'
      ? invoices
      : invoices.filter((i) => i.entityId === activeEntityId);

  const filteredTx = transactions.filter((t) => {
    const matchEnt = activeEntityId === 'all' || t.entityId === activeEntityId;
    const matchType = filterType === 'all' || t.type === filterType;
    return matchEnt && matchType;
  });

  return (
    <div className="space-y-4 animate-spring-in">
      {/* Invoices (AR) & Bills (AP) */}
      <div
        className="rounded-3xl p-5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold sf-display">
              Commercial Invoices (AR) &amp; Vendor Bills (AP)
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Click "Mark Paid" to settle an invoice and record it in the entity ledger
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {filteredInvoices.map((inv) => (
            <div
              key={inv.id}
              className="rounded-2xl p-3.5 flex flex-col justify-between text-xs"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold sf-display">{inv.invoiceNumber}</span>
                  <span
                    className="px-2 py-0.5 rounded-full font-semibold text-white"
                    style={{
                      backgroundColor:
                        inv.status === 'Paid'
                          ? 'var(--accent-green)'
                          : 'var(--accent-orange)',
                    }}
                  >
                    {inv.status}
                  </span>
                </div>
                <p className="font-semibold text-sm">{inv.stakeholderName}</p>
                <p className="mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {inv.type} • Due {inv.dueDate}
                </p>
              </div>

              <div
                className="mt-3 pt-2.5 flex items-center justify-between"
                style={{ borderTop: '1px solid var(--border-hairline)' }}
              >
                <span className="font-bold text-sm sf-display">
                  ${inv.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                {inv.status !== 'Paid' && (
                  <button
                    type="button"
                    onClick={() => markInvoicePaid(inv.id)}
                    className="apple-press px-2.5 py-1 rounded-lg font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-blue)' }}
                  >
                    Mark Paid
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full Activity Ledger */}
      <div
        className="rounded-3xl p-5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold sf-display">
              Complete Activity Ledger ({filteredTx.length})
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Shows Place (Merchant), Date, Amount &amp; Card Notification source
            </p>
          </div>
          <AppleSegmentedControl
            options={[
              { label: 'All', value: 'all' },
              { label: 'Cash In', value: 'income' },
              { label: 'Expenses', value: 'expense' },
            ]}
            value={filterType}
            onChange={setFilterType}
          />
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {filteredTx.map((tx) => (
            <div key={tx.id} className="py-3 flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-3">
                <SFVectorIconBadge category={tx.category} size="sm" />
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-semibold text-sm">{tx.title}</p>
                    {tx.capturedVia && (
                      <span
                        className="px-2 py-0.5 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--accent-blue)',
                        }}
                      >
                        {tx.capturedVia}
                        {tx.cardLast4 ? ` • *${tx.cardLast4}` : ''}
                      </span>
                    )}
                  </div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Place: {tx.merchantPlace} • Date: {tx.date} • Category: {tx.category}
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
