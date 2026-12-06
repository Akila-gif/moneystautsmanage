import React, { useState } from 'react';
import { useFinance } from '../../context/FinanceContext';
import { CategoryType } from '../../types/finance';
import { OverviewTab } from '../dashboard/OverviewTab';
import { LiveNotificationLab } from '../notifications/LiveNotificationLab';
import { EntityManagementHub } from '../entities/EntityManagementHub';
import { CommercialInvoicingTab } from '../commercial/CommercialInvoicingTab';
import { WealthAndLoansTab } from '../wealth/WealthAndLoansTab';

const CATEGORIES: CategoryType[] = [
  'Dining',
  'Transit',
  'Residence',
  'Retail',
  'Payroll',
  'Utilities',
];

export const AppShell: React.FC = () => {
  const {
    isDark,
    toggleTheme,
    activeEntityId,
    setActiveEntityId,
    entities,
    parsedNotifications,
    latestBannerNotification,
    dismissBanner,
    addTransaction,
  } = useFinance();

  // Default to the 'notifications' tab first or let user switch easily so they can immediately test on their iPhone!
  const [activeTab, setActiveTab] = useState<string>('notifications');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('45.00');
  const [txTitle, setTxTitle] = useState('Apple Store Fifth Ave');
  const [txCategory, setTxCategory] = useState<CategoryType>('Retail');

  const handleSaveQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(txAmount) || 0;
    if (amt <= 0) return;
    addTransaction({
      title: txTitle || 'New Entry',
      merchantPlace: txTitle || 'Merchant',
      category: txCategory,
      amount: amt,
      type: txType,
      date: new Date().toLocaleString('en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      entityId: activeEntityId === 'all' ? 'ent-personal' : activeEntityId,
      capturedVia: 'Manual',
    });
    setShowQuickAdd(false);
  };

  return (
    <div
      className={`${
        isDark ? 'theme-dark' : 'theme-light'
      } sf-ui min-h-screen pb-24 md:pb-8 transition-colors duration-300`}
      style={{
        backgroundColor: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
      }}
    >
      {/* LIVE iOS-STYLE DROP-DOWN CREDIT CARD NOTIFICATION BANNER */}
      {latestBannerNotification && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 w-[94%] max-w-lg animate-spring-in">
          <div
            onClick={() => {
              setActiveTab('notifications');
              dismissBanner();
            }}
            className="rounded-3xl p-3.5 shadow-2xl cursor-pointer flex items-center justify-between gap-3 backdrop-blur-xl"
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1.5px solid var(--accent-blue)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: 'var(--accent-blue)' }}
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </span>
              <div className="text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm sf-display">
                    Card *{latestBannerNotification.cardLast4} • {latestBannerNotification.currency}{' '}
                    {latestBannerNotification.amount.toFixed(2)}
                  </span>
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--accent-green)' }}
                  >
                    Captured
                  </span>
                </div>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Place: <strong style={{ color: 'var(--text-primary)' }}>{latestBannerNotification.merchantPlace}</strong> • Date:{' '}
                  {latestBannerNotification.transactionDate}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismissBanner();
              }}
              className="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* TOP APPLE HIG TRANSLUCENT HEADER */}
      <header
        className="sticky top-0 z-30 backdrop-blur-xl px-4 py-3 mb-4 transition-colors"
        style={{
          backgroundColor: isDark ? 'rgba(28, 28, 30, 0.82)' : 'rgba(255, 255, 255, 0.82)',
          borderBottom: '1px solid var(--border-hairline)',
        }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Global Entity Scope Selector */}
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-2xl text-white flex items-center justify-center shadow-sm shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-indigo))',
              }}
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="3" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-sm sm:text-base sf-display">FinFlow</h1>
                <select
                  value={activeEntityId}
                  onChange={(e) => setActiveEntityId(e.target.value)}
                  className="text-xs font-semibold rounded-xl px-2.5 py-1 focus:outline-none cursor-pointer"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--accent-blue)',
                    border: '1px solid var(--border-hairline)',
                  }}
                >
                  <option value="all">Consolidated (All {entities.length} Entities)</option>
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Right Controls: Theme Switcher + Quick Add */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="apple-spring apple-press px-3 py-1.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              {isDark ? (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                  </svg>
                  <span>Light</span>
                </>
              ) : (
                <>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                  <span>Dark</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowQuickAdd(true)}
              className="apple-spring apple-press px-3.5 py-1.5 rounded-2xl text-white font-semibold text-xs shadow-sm flex items-center gap-1"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              <span>+</span>
              <span>Quick Add</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN RESPONSIVE GRID */}
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-12 gap-5">
        {/* DESKTOP SIDEBAR (Hidden on Mobile iPhone screen) */}
        <aside
          className="hidden md:flex md:col-span-3 rounded-3xl p-4 flex-col justify-between self-start sticky top-20 shadow-sm"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-hairline)',
          }}
        >
          <nav className="space-y-1.5">
            {[
              { id: 'notifications', label: 'Card Notification Check', badge: parsedNotifications.length },
              { id: 'overview', label: 'Executive Summary' },
              { id: 'entities', label: 'Entities & CRM Hub', badge: entities.length },
              { id: 'commercial', label: 'Invoicing & Ledger' },
              { id: 'wealth', label: 'Wealth, Assets & Loans' },
            ].map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="apple-spring apple-press w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-semibold flex items-center justify-between"
                  style={{
                    backgroundColor: active ? 'var(--accent-blue)' : 'transparent',
                    color: active ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span
                      className="px-2 py-0.5 rounded-full text-xs sf-display"
                      style={{
                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'var(--bg-subtle)',
                        color: active ? '#FFFFFF' : 'var(--text-primary)',
                      }}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div
            className="mt-6 pt-4 text-xs space-y-1"
            style={{
              borderTop: '1px solid var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Multi-Platform Ready
            </p>
            <p>iOS • Android • Web • Windows • macOS</p>
          </div>
        </aside>

        {/* ACTIVE VIEWPORT */}
        <main className="col-span-12 md:col-span-9">
          {activeTab === 'notifications' && <LiveNotificationLab />}
          {activeTab === 'overview' && <OverviewTab onNavigateTab={setActiveTab} />}
          {activeTab === 'entities' && <EntityManagementHub />}
          {activeTab === 'commercial' && <CommercialInvoicingTab />}
          {activeTab === 'wealth' && <WealthAndLoansTab />}
        </main>
      </div>

      {/* MOBILE iPhone / Android TRANSLUCENT BOTTOM TAB BAR */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 py-2 backdrop-blur-xl flex items-center justify-around"
        style={{
          backgroundColor: isDark ? 'rgba(28, 28, 30, 0.88)' : 'rgba(255, 255, 255, 0.88)',
          borderTop: '1px solid var(--border-hairline)',
        }}
      >
        {[
          { id: 'notifications', label: 'Alerts' },
          { id: 'overview', label: 'Summary' },
          { id: 'entities', label: 'Entities' },
          { id: 'commercial', label: 'Ledger' },
          { id: 'wealth', label: 'Wealth' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className="apple-press px-2.5 py-1.5 rounded-xl text-xs font-semibold"
              style={{
                color: active ? 'var(--accent-blue)' : 'var(--text-secondary)',
                backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* 3-TAP QUICK ADD TRANSACTION SHEET */}
      {showQuickAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleSaveQuickAdd}
            className="animate-spring-in rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base sf-display">Quick Add Transaction</h3>
              <button
                type="button"
                onClick={() => setShowQuickAdd(false)}
                className="text-xs font-semibold px-2.5 py-1 rounded-full"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Cancel
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl"
              style={{ backgroundColor: 'var(--bg-segmented)' }}
            >
              <button
                type="button"
                onClick={() => setTxType('expense')}
                className="py-1.5 rounded-xl text-xs font-semibold"
                style={{
                  backgroundColor: txType === 'expense' ? 'var(--accent-red)' : 'transparent',
                  color: txType === 'expense' ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setTxType('income')}
                className="py-1.5 rounded-xl text-xs font-semibold"
                style={{
                  backgroundColor: txType === 'income' ? 'var(--accent-green)' : 'transparent',
                  color: txType === 'income' ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                Income
              </button>
            </div>

            <div
              className="rounded-2xl p-3 text-center"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <label className="text-xs block" style={{ color: 'var(--text-secondary)' }}>
                Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                className="w-full bg-transparent text-center text-2xl font-bold sf-display focus:outline-none mt-0.5"
              />
            </div>

            <div>
              <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>
                Place / Merchant
              </label>
              <input
                type="text"
                value={txTitle}
                onChange={(e) => setTxTitle(e.target.value)}
                className="w-full rounded-2xl px-3.5 py-2.5 text-xs font-medium focus:outline-none"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                }}
              />
            </div>

            <div>
              <label className="text-xs block mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Category
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTxCategory(cat)}
                    className="p-2 rounded-2xl font-semibold"
                    style={{
                      backgroundColor:
                        txCategory === cat ? 'var(--accent-blue)' : 'var(--bg-subtle)',
                      color: txCategory === cat ? '#FFFFFF' : 'var(--text-primary)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="apple-press w-full py-3 rounded-2xl text-white font-semibold text-xs shadow"
              style={{ backgroundColor: 'var(--accent-blue)' }}
            >
              Save to Ledger
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
