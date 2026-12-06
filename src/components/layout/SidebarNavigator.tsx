import React, { useState } from 'react';
import {
  LayoutGrid,
  Receipt,
  Plus,
  BarChart3,
  Radio,
  Building2,
  ArrowDownCircle,
  Sparkles,
  Target,
  Tag,
  ChevronDown,
  CreditCard,
  TrendingUp,
  PanelLeftClose,
  Settings,
  X,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Badge, SegmentedControl, Drawer } from '../common';
import type { MerchantCategoryKey, WorkspaceMode } from '../../types/domain';

export const SidebarNavigator: React.FC = () => {
  const {
    workspace,
    switchWorkspace,
    activeRoute,
    navigate,
    dashboard,
    smsQueue,
    sinkingFunds,
    promotions,
    simulateIncomingSms,
    setCoPilotOpen,
    settingsDialogOpen,
    setSettingsDialogOpen,
    sidebarDesktopOpen,
    setSidebarDesktopOpen,
    sidebarMobileOpen,
    setSidebarMobileOpen,
    latestOtp,
    latestCardAlert,
  } = useAuraApp();

  const [billsExpanded, setBillsExpanded] = useState(true);
  const [pillarsExpanded, setPillarsExpanded] = useState(true);

  const pendingCount = smsQueue.filter((item) => !item.confirmed).length;

  const content = (
    <div
      className="h-full flex flex-col border-r frosted-glass"
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Workspace Navigator Header + Generic SegmentedControl */}
      <div className="p-3 border-b" style={{ borderColor: 'var(--border-hairline)' }}>
        <div className="flex items-center justify-between mb-2.5 px-0.5">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#007AFF]" />
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Menu
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSidebarDesktopOpen(false)}
            className="hidden lg:flex p-1 rounded-md hover:opacity-80"
            style={{ color: 'var(--text-tertiary)' }}
            title="Collapse Sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSidebarMobileOpen(false)}
            className="flex lg:hidden p-1 rounded-md hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
            title="Close Drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <SegmentedControl<WorkspaceMode>
          fullWidth
          value={workspace}
          onChange={switchWorkspace}
          options={[
            { value: 'personal', label: 'Daily Money', icon: <CreditCard className="w-3.5 h-3.5" /> },
            { value: 'wealth', label: 'Savings & Wealth', icon: <TrendingUp className="w-3.5 h-3.5" /> },
          ]}
        />
      </div>

      {/* Scrollable Navigation Tree */}
      <nav className="flex-1 overflow-y-auto custom-scroll p-3 space-y-1.5">
        {workspace === 'personal' ? (
          <>
            <div
              className="px-2 text-[10px] font-bold tracking-wider uppercase mb-1"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Daily Money
            </div>

            <button
              type="button"
              onClick={() => navigate('overview')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'overview' ? 'bg-[#007AFF] text-white shadow-sm' : 'hover:opacity-85'
              }`}
              style={activeRoute !== 'overview' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <LayoutGrid className="w-4 h-4 shrink-0" />
                <span className="truncate">1. Home Overview</span>
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded mono-nums font-bold ${
                  activeRoute === 'overview' ? 'bg-white/25 text-white' : 'text-[#007AFF]'
                }`}
              >
                60.6%
              </span>
            </button>

            <div
              className="ml-5 pl-2.5 border-l space-y-1 text-[11px] py-1"
              style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
            >
              <button
                type="button"
                onClick={() => navigate('monthly-spending')}
                className={`w-full py-1 px-1.5 rounded-lg flex items-center justify-between text-left apple-spring ${
                  activeRoute === 'monthly-spending'
                    ? 'font-bold bg-[#007AFF]/12 text-[#007AFF]'
                    : 'hover:opacity-80'
                }`}
              >
                <span>Monthly Spending</span>
                <span className="text-[#007AFF] font-semibold mono-nums">
                  LKR {Math.round(dashboard.monthlyOutflowLkr / 1000)}k
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCoPilotOpen(true);
                  setSidebarMobileOpen(false);
                }}
                className="w-full py-1 px-1.5 rounded flex items-center justify-between hover:opacity-80 text-left"
              >
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#5856D6]" />
                  <span>Smart Money Tips</span>
                </span>
                <span className="text-[#34C759] font-semibold mono-nums">+1.2%</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('bank-alerts')}
                className={`w-full py-1 px-1.5 rounded-lg flex items-center justify-between text-left apple-spring ${
                  activeRoute === 'bank-alerts'
                    ? 'font-bold bg-[#007AFF]/12 text-[#007AFF]'
                    : 'hover:opacity-80'
                }`}
              >
                <span>New Bank Alerts</span>
                <Badge tone={pendingCount > 0 ? 'red' : 'green'} solid>
                  {pendingCount} new
                </Badge>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setBillsExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left"
              style={{
                backgroundColor: activeRoute === 'bills' ? 'var(--bg-muted)' : 'transparent',
                color: 'var(--text-primary)',
              }}
            >
              <span className="flex items-center gap-2 truncate">
                <Receipt className="w-4 h-4 text-[#5856D6] shrink-0" />
                <span className="truncate">2. Bills &amp; Shops</span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-60 apple-spring-snappy ${
                  billsExpanded ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            <div className="apple-accordion" data-open={billsExpanded ? 'true' : 'false'}>
              <div className="apple-accordion-inner">
                <div
                  className="ml-5 pl-2.5 border-l space-y-1 text-[11px] pb-1"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                >
                  {(
                    [
                      ['Transport (Uber, PickMe)', 'Rs. 42.8k', 'Transport'],
                      ['Groceries (Keells, Cargills)', 'Rs. 64.5k', 'Groceries'],
                      ['Food & Cafes (Uber Eats)', 'Rs. 51.2k', 'Food'],
                      ['Bills (CEB, SLT, Dialog)', 'Rs. 28.4k', 'Utilities'],
                    ] as Array<[string, string, MerchantCategoryKey]>
                  ).map(([label, val, cat]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => navigate('bills', cat)}
                      className="w-full py-1 px-1.5 rounded flex items-center justify-between hover:opacity-80 text-left apple-press"
                    >
                      <span className="truncate pr-1">{label}</span>
                      <span className="mono-nums font-semibold shrink-0" style={{ color: 'var(--text-primary)' }}>
                        {val}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('scanner')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'scanner' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'scanner' ? { color: 'var(--accent-blue)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Plus className="w-4 h-4 shrink-0" />
                <span className="truncate">3. Scan a Bill</span>
              </span>
              <Badge tone="blue" solid={activeRoute === 'scanner'}>
                Camera
              </Badge>
            </button>

            <button
              type="button"
              onClick={() => navigate('analytics')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'analytics' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'analytics' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <BarChart3 className={`w-4 h-4 shrink-0 ${activeRoute === 'analytics' ? 'text-white' : 'text-[#34C759]'}`} />
                <span className="truncate">4. Spending Reports</span>
              </span>
              <span className="text-[10px] opacity-70">6 Mo</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('automation')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'automation' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'automation' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Radio className={`w-4 h-4 shrink-0 ${activeRoute === 'automation' ? 'text-white' : 'text-[#FF9500]'}`} />
                <span className="truncate">5. Bank Alerts &amp; OTP</span>
              </span>
              <span className="w-2 h-2 rounded-full bg-[#34C759]" />
            </button>

            <button
              type="button"
              onClick={() => navigate('bucket-list')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'bucket-list' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'bucket-list' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Target className={`w-4 h-4 shrink-0 ${activeRoute === 'bucket-list' ? 'text-white' : 'text-[#AF52DE]'}`} />
                <span className="truncate">6. Bucket List</span>
              </span>
              <Badge tone="purple" solid={activeRoute === 'bucket-list'}>
                {sinkingFunds.length}
              </Badge>
            </button>

            <button
              type="button"
              onClick={() => navigate('promotions')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'promotions' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'promotions' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Tag className={`w-4 h-4 shrink-0 ${activeRoute === 'promotions' ? 'text-white' : 'text-[#34C759]'}`} />
                <span className="truncate">7. Promotions &amp; Deals</span>
              </span>
              <Badge tone="green" solid={activeRoute === 'promotions'}>
                {promotions.length}
              </Badge>
            </button>
          </>
        ) : (
          <>
            <div
              className="px-2 text-[10px] font-bold tracking-wider uppercase mb-1"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Savings &amp; Wealth
            </div>

            <button
              type="button"
              onClick={() => navigate('wealth-pillars')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'wealth-pillars' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'wealth-pillars' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Building2 className={`w-4 h-4 shrink-0 ${activeRoute === 'wealth-pillars' ? 'text-white' : 'text-[#5856D6]'}`} />
                <span className="truncate">1. My Investments</span>
              </span>
              <span className={`mono-nums text-[10px] font-bold ${activeRoute === 'wealth-pillars' ? 'text-white' : 'text-[#34C759]'}`}>
                +2.13%
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPillarsExpanded((v) => !v)}
              className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-bold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>All Assets (Rs. 18.42M)</span>
              <ChevronDown
                className={`w-3.5 h-3.5 apple-spring-snappy ${
                  pillarsExpanded ? 'rotate-0' : '-rotate-90'
                }`}
              />
            </button>

            <div className="apple-accordion" data-open={pillarsExpanded ? 'true' : 'false'}>
              <div className="apple-accordion-inner">
                <div
                  className="ml-5 pl-2.5 border-l space-y-1 text-[11px] pb-1"
                  style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
                >
                  {[
                    ['Shares (CSE)', 'Rs. 6.85M'],
                    ['Unit Trusts', 'Rs. 2.95M'],
                    ['Fixed & T-Bills', 'Rs. 4.80M'],
                    ['Quick Cash (CAL)', 'Rs. 1.62M'],
                    ['Property & Land', 'Rs. 1.50M'],
                    ['Gold & Crypto', 'Rs. 700k'],
                  ].map(([label, val]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => navigate('wealth-pillars')}
                      className="w-full py-1 px-1.5 rounded flex items-center justify-between hover:opacity-80 text-left apple-press"
                    >
                      <span className="truncate pr-1">{label}</span>
                      <span className="mono-nums font-semibold shrink-0" style={{ color: 'var(--text-primary)' }}>
                        {val}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('income-hub')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'income-hub' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'income-hub' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <ArrowDownCircle className={`w-4 h-4 shrink-0 ${activeRoute === 'income-hub' ? 'text-white' : 'text-[#007AFF]'}`} />
                <span className="truncate">2. My Income</span>
              </span>
              <span className="mono-nums text-[10px]">Rs. 560k</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('bucket-list')}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
                activeRoute === 'bucket-list' ? 'bg-[#007AFF] text-white shadow-sm' : ''
              }`}
              style={activeRoute !== 'bucket-list' ? { color: 'var(--text-primary)' } : undefined}
            >
              <span className="flex items-center gap-2 truncate">
                <Target className={`w-4 h-4 shrink-0 ${activeRoute === 'bucket-list' ? 'text-white' : 'text-[#AF52DE]'}`} />
                <span className="truncate">3. Savings Goals</span>
              </span>
              <Badge tone="purple">4</Badge>
            </button>

            <button
              type="button"
              onClick={() => {
                setCoPilotOpen(true);
                setSidebarMobileOpen(false);
              }}
              className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-[#AF52DE] shrink-0" />
                <span className="truncate">4. Ask AI Helper</span>
              </span>
              <Badge tone="purple">AI</Badge>
            </button>
          </>
        )}

        <div className="pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
          <button
            type="button"
            onClick={() => {
              setSettingsDialogOpen(true);
              setSidebarMobileOpen(false);
            }}
            className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold apple-spring text-left ${
              settingsDialogOpen ? 'text-white shadow-sm' : ''
            }`}
            style={
              settingsDialogOpen
                ? { backgroundColor: 'var(--accent-primary, #007AFF)' }
                : { color: 'var(--text-secondary)' }
            }
          >
            <span className="flex items-center gap-2 truncate">
              <Settings className="w-4 h-4 shrink-0" />
              <span className="truncate">Settings</span>
            </span>
            <span
              className="text-[10px] mono-nums opacity-70"
              style={settingsDialogOpen ? { color: '#FFFFFF' } : undefined}
            >
              ⌘,
            </span>
          </button>
        </div>
      </nav>

      {/* Live OTP + Bank Telemetry Footer */}
      <div
        className="p-3 border-t space-y-2"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-muted)' }}
      >
        <div
          className="p-2.5 rounded-xl border text-[11px] space-y-1"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="flex justify-between items-center">
            <span className="font-bold text-[#007AFF] text-[10px]">NEXUS OTP BRIDGE</span>
            <span className="mono-nums font-extrabold text-sm" style={{ color: 'var(--text-primary)' }}>
              {latestOtp.code}
            </span>
          </div>
          <div className="flex justify-between text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            <span className="truncate pr-1">{latestCardAlert.merchant} (•••• {latestCardAlert.cardLast4})</span>
            <span className="mono-nums font-bold text-[#FF3B30]">-${latestCardAlert.amount.toFixed(2)}</span>
          </div>
          <div className="pt-1 border-t flex justify-between items-center text-[10px]" style={{ borderColor: 'var(--border-hairline)' }}>
            <span style={{ color: 'var(--text-tertiary)' }}>ComBank + HNB</span>
            <button
              type="button"
              onClick={() => void simulateIncomingSms()}
              className="text-[#007AFF] font-bold hover:underline"
            >
              + Test Alert
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`hidden lg:block shrink-0 apple-spring overflow-hidden ${
          sidebarDesktopOpen ? 'w-[280px] opacity-100' : 'w-0 opacity-0 pointer-events-none'
        }`}
      >
        <div className="w-[280px] h-full">{content}</div>
      </aside>

      <Drawer
        isOpen={sidebarMobileOpen}
        onClose={() => setSidebarMobileOpen(false)}
        side="left"
        widthClass="w-[290px] max-w-[85vw]"
      >
        {content}
      </Drawer>
    </>
  );
};
