import React, { Suspense, lazy } from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { AuraAppProvider, useAuraApp } from './context/AuraAppContext';
import { WorkstationHeader } from './components/layout/WorkstationHeader';
import { SidebarNavigator } from './components/layout/SidebarNavigator';
import { FloatingBottomDock } from './components/layout/FloatingBottomDock';
import { Button, Modal, ToastContainer } from './components/common';
import { formatLkr } from './utils/formatters';
import { OverviewPage } from './features/overview/OverviewPage';
import { AuthScreen } from './features/auth/AuthScreen';

// Route-level code-splitting for faster initial mobile & desktop paint
const MonthlySpendingPage = lazy(() =>
  import('./features/spending/MonthlySpendingPage').then((m) => ({
    default: m.MonthlySpendingPage,
  }))
);
const BankAlertsPage = lazy(() =>
  import('./features/alerts/BankAlertsPage').then((m) => ({ default: m.BankAlertsPage }))
);
const BillsMerchantsPage = lazy(() =>
  import('./features/bills/BillsMerchantsPage').then((m) => ({ default: m.BillsMerchantsPage }))
);
const BillScannerPage = lazy(() =>
  import('./features/scanner/BillScannerPage').then((m) => ({ default: m.BillScannerPage }))
);
const CashflowAnalyticsPage = lazy(() =>
  import('./features/analytics/CashflowAnalyticsPage').then((m) => ({
    default: m.CashflowAnalyticsPage,
  }))
);
const SmsAutomationPage = lazy(() =>
  import('./features/automation/SmsAutomationPage').then((m) => ({ default: m.SmsAutomationPage }))
);
const WealthPortfolioPage = lazy(() =>
  import('./features/wealth/WealthPortfolioPage').then((m) => ({
    default: m.WealthPortfolioPage,
  }))
);
const BucketListPage = lazy(() =>
  import('./features/bucketlist/BucketListPage').then((m) => ({ default: m.BucketListPage }))
);
const PromotionsPage = lazy(() =>
  import('./features/promotions/PromotionsPage').then((m) => ({ default: m.PromotionsPage }))
);
const SettingsPage = lazy(() =>
  import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const SettingsDialog = lazy(() =>
  import('./features/settings/SettingsDialog').then((m) => ({ default: m.SettingsDialog }))
);
const CoPilotDrawer = lazy(() =>
  import('./features/copilot/CoPilotDrawer').then((m) => ({ default: m.CoPilotDrawer }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="max-w-[1440px] mx-auto py-16 flex flex-col items-center justify-center gap-3">
    <span
      className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin"
      style={{
        borderColor: 'var(--accent-primary, #007AFF)',
        borderTopColor: 'transparent',
      }}
    />
    <span className="text-xs font-semibold" style={{ color: 'var(--text-tertiary)' }}>
      Loading view…
    </span>
  </div>
);

const WorkstationContent: React.FC = () => {
  const {
    authUser,
    authReady,
    theme,
    activeRoute,
    inspectedSms,
    setInspectedSms,
    confirmSmsItem,
    toasts,
    dismissToast,
    subscriptionEntitlements,
    openSettingsTab,
  } = useAuraApp();

  if (!authReady) {
    return (
      <div
        className={`sf-ui h-screen w-screen flex flex-col items-center justify-center gap-3 ${
          theme === 'light' ? 'theme-light' : 'theme-dark'
        }`}
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <span
          className="w-7 h-7 rounded-full border-2 border-t-transparent animate-spin"
          style={{
            borderColor: 'var(--accent-primary, #007AFF)',
            borderTopColor: 'transparent',
          }}
        />
        <span className="text-xs font-semibold" style={{ color: 'var(--text-tertiary)' }}>
          Connecting securely to Aura Wealth…
        </span>
      </div>
    );
  }

  if (!authUser) {
    return (
      <div className={theme === 'light' ? 'theme-light' : 'theme-dark'}>
        <AuthScreen />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div
      className={`sf-ui h-screen w-screen overflow-hidden flex flex-col ${
        theme === 'light' ? 'theme-light' : 'theme-dark'
      }`}
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <WorkstationHeader />

      {/* Live Subscription Grace Period / Trial Ending Banner from company-subscription-service */}
      {subscriptionEntitlements?.bannerMessage && (
        <div
          className="px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
          style={{
            backgroundColor: subscriptionEntitlements.inGracePeriod
              ? 'rgba(255, 149, 0, 0.14)'
              : 'rgba(0, 122, 255, 0.10)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            {subscriptionEntitlements.inGracePeriod ? (
              <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-[#007AFF] shrink-0" />
            )}
            <span className="font-semibold truncate">{subscriptionEntitlements.bannerMessage}</span>
          </div>
          <Button
            variant={subscriptionEntitlements.inGracePeriod ? 'primary' : 'subtle'}
            size="xs"
            onClick={() => openSettingsTab('subscription')}
          >
            Manage Plan
          </Button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden relative">
        <SidebarNavigator />

        <main className="flex-1 overflow-y-auto custom-scroll p-4 md:p-6">
          <div key={activeRoute} className="animate-spring-in">
            <Suspense fallback={<RouteLoadingFallback />}>
              {activeRoute === 'overview' && <OverviewPage />}
              {activeRoute === 'monthly-spending' && <MonthlySpendingPage />}
              {activeRoute === 'bank-alerts' && <BankAlertsPage />}
              {activeRoute === 'bills' && <BillsMerchantsPage />}
              {activeRoute === 'scanner' && <BillScannerPage />}
              {activeRoute === 'analytics' && <CashflowAnalyticsPage />}
              {activeRoute === 'automation' && <SmsAutomationPage />}
              {activeRoute === 'wealth-pillars' && <WealthPortfolioPage section="wealth-pillars" />}
              {activeRoute === 'income-hub' && <WealthPortfolioPage section="income-hub" />}
              {activeRoute === 'bucket-list' && <BucketListPage />}
              {activeRoute === 'promotions' && <PromotionsPage />}
              {activeRoute === 'settings' && <SettingsPage />}
            </Suspense>
          </div>
        </main>

        <FloatingBottomDock />
      </div>

      <Suspense fallback={null}>
        <CoPilotDrawer />
        <SettingsDialog />
      </Suspense>

      {/* Generic Receipt Inspector Modal */}
      <Modal
        isOpen={Boolean(inspectedSms)}
        onClose={() => setInspectedSms(null)}
        title={inspectedSms?.merchant ?? ''}
        subtitle={inspectedSms?.subtitle}
        headerIcon={<span className="w-2.5 h-2.5 rounded-full bg-[#34C759]" />}
        footer={
          inspectedSms ? (
            <>
              <Button variant="secondary" onClick={() => setInspectedSms(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  void confirmSmsItem(inspectedSms.id);
                  setInspectedSms(null);
                }}
              >
                Confirm &amp; Log Expense
              </Button>
            </>
          ) : undefined
        }
      >
        {inspectedSms && (
          <div className="space-y-3 text-xs">
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Verified Total:</span>
              <strong className="mono-nums text-sm">
                {formatLkr(inspectedSms.amountLkr)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Timestamp:</span>
              <strong>{inspectedSms.timestamp}</strong>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-secondary)' }}>Feed Match:</span>
              <strong className="text-[#34C759]">{inspectedSms.source}</strong>
            </div>
            <div
              className="p-3 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {inspectedSms.breakdown}
            </div>
          </div>
        )}
      </Modal>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export function App() {
  return (
    <AuraAppProvider>
      <WorkstationContent />
    </AuraAppProvider>
  );
}

export default App;
