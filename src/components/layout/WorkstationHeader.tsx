import React from 'react';
import {
  Menu,
  PanelLeft,
  Plus,
  Sun,
  Moon,
  MessageSquare,
  ArrowLeft,
  Crown,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Badge, Button } from '../common';
import type { AppRouteId } from '../../types/domain';

const ROUTE_TITLES: Record<AppRouteId, string> = {
  overview: 'Money Overview',
  'monthly-spending': 'Monthly Spending',
  'bank-alerts': 'New Bank Alerts',
  bills: 'Bills & Shops',
  scanner: 'Scan a Bill',
  analytics: 'Spending Reports',
  automation: 'Bank Alerts & OTP',
  'bucket-list': 'Bucket List',
  promotions: 'Promotions & Deals',
  'wealth-pillars': 'My Investments',
  'income-hub': 'My Income',
  settings: 'Settings',
};

export const WorkstationHeader: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeRoute,
    canGoBack,
    navigate,
    goBack,
    setSidebarDesktopOpen,
    setSidebarMobileOpen,
    setCoPilotOpen,
    setSettingsDialogOpen,
    openSettingsTab,
    subscriptionEntitlements,
    userSettings,
    dashboard,
    apiSourceMode,
    logout,
  } = useAuraApp();

  const userInitials = userSettings.fullName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header
      className="h-14 border-b px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 z-30 frosted-glass"
      style={{
        backgroundColor: 'var(--bg-header)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {/* Left: Mobile Drawer Button / macOS Traffic Lights / Top-Left Back Button / Breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={() => setSidebarMobileOpen(true)}
          className="flex lg:hidden p-2 rounded-xl border apple-press"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
          aria-label="Open Navigation Menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="hidden lg:flex items-center gap-2 mr-1">
          <span className="w-3 h-3 rounded-full bg-[#FF5F56]" />
          <span className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
          <span className="w-3 h-3 rounded-full bg-[#27C93F]" />
        </div>

        <button
          type="button"
          onClick={() => setSidebarDesktopOpen((v) => !v)}
          className="hidden lg:flex p-1.5 rounded-lg hover:opacity-80 apple-spring"
          style={{ color: 'var(--text-secondary)' }}
          title="Toggle Sidebar"
        >
          <PanelLeft className="w-4 h-4" />
        </button>

        {canGoBack && (
          <Button
            variant="secondary"
            size="xs"
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={goBack}
            title="Go Back"
          >
            <span>Back</span>
          </Button>
        )}

        <div className="flex items-center gap-1.5 text-xs font-medium min-w-0">
          <button
            type="button"
            onClick={() => navigate('overview')}
            className="text-[#007AFF] font-bold shrink-0 hover:underline"
          >
            Aura Wealth
          </button>
          <span style={{ color: 'var(--text-tertiary)' }}>/</span>
          <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
            {ROUTE_TITLES[activeRoute]}
          </span>
        </div>
      </div>

      {/* Center Status Telemetry Badges (Desktop xl+) */}
      <div className="hidden xl:flex items-center gap-2">
        <div
          className="flex items-center gap-2 py-1 px-3 rounded-full border text-xs shadow-sm"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <span className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {activeRoute === 'scanner' ? 'Camera Ready' : 'Live Sync On'}
          </span>
          <span style={{ color: 'var(--text-tertiary)' }}>|</span>
          <span className="text-[#34C759] font-bold">Market Live</span>
        </div>

        <Badge tone={apiSourceMode === 'rest-api' ? 'green' : 'blue'} dot>
          {apiSourceMode === 'rest-api'
            ? 'Server Connected'
            : `Bank SMS On (${dashboard.smsLatencyMs}ms)`}
        </Badge>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {subscriptionEntitlements && (
          <button
            type="button"
            onClick={() => openSettingsTab('subscription')}
            title="View Plan, Trial & Grace Billing Status"
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold apple-press hover:opacity-90"
            style={{
              backgroundColor: subscriptionEntitlements.inGracePeriod
                ? '#FFF4E5'
                : subscriptionEntitlements.inTrial
                ? '#EBF5FF'
                : 'var(--bg-surface)',
              borderColor: subscriptionEntitlements.inGracePeriod
                ? 'rgba(217, 119, 6, 0.35)'
                : 'var(--border-hairline)',
              color: subscriptionEntitlements.inGracePeriod
                ? '#D97706'
                : subscriptionEntitlements.inTrial
                ? '#007AFF'
                : 'var(--text-primary)',
            }}
          >
            <Crown className="w-3.5 h-3.5 text-[#007AFF]" />
            <span>
              {subscriptionEntitlements.inGracePeriod
                ? `Grace (${subscriptionEntitlements.daysLeftInGrace}d)`
                : subscriptionEntitlements.inTrial
                ? `Trial (${subscriptionEntitlements.daysLeftInTrial}d)`
                : subscriptionEntitlements.planName.replace(' (Offline Fallback)', '')}
            </span>
          </button>
        )}

        {activeRoute !== 'scanner' && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => navigate('scanner')}
          >
            <span className="hidden sm:inline">Scan Bill</span>
          </Button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl border hover:opacity-80 apple-press"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
          title="Toggle Cupertino Light / Dark"
          aria-label="Toggle Theme"
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setCoPilotOpen(true)}
          className="p-2 rounded-xl border hover:opacity-80 apple-press relative"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
          title="Open Aura AI Co-Pilot"
          aria-label="Open Co-Pilot"
        >
          <MessageSquare className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#007AFF]" />
        </button>

        <button
          type="button"
          onClick={() => setSettingsDialogOpen(true)}
          className="hidden sm:flex items-center gap-2 pl-1 hover:opacity-85 apple-press"
          title="Open Settings Window (⌘, / Ctrl+,)"
        >
          {userSettings.avatarDataUrl ? (
            <img
              src={userSettings.avatarDataUrl}
              alt={userSettings.fullName}
              className="w-7 h-7 rounded-full object-cover border border-white shadow-sm"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-[#007AFF] text-white font-bold text-xs flex items-center justify-center shadow-sm">
              {userInitials}
            </div>
          )}
          <div className="hidden md:block text-left leading-none">
            <div className="text-xs font-bold flex items-center gap-1" style={{ color: 'var(--text-primary)' }}>
              <span>{userSettings.fullName}</span>
              <ShieldCheck className="w-3 h-3 text-[#34C759]" />
            </div>
            <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {userSettings.roleTitle}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => void logout()}
          className="p-2 rounded-xl border hover:opacity-80 apple-press"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
          title="Sign Out / Switch Account"
          aria-label="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
