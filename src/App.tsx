import React from 'react';
import { AuraAppProvider, useAuraApp } from './context/AuraAppContext';
import { WorkstationHeader } from './components/layout/WorkstationHeader';
import { SidebarNavigator } from './components/layout/SidebarNavigator';
import { FloatingBottomDock } from './components/layout/FloatingBottomDock';
import { Button, Modal, ToastContainer } from './components/common';
import { OverviewPage } from './features/overview/OverviewPage';
import { MonthlySpendingPage } from './features/spending/MonthlySpendingPage';
import { BankAlertsPage } from './features/alerts/BankAlertsPage';
import { BillsMerchantsPage } from './features/bills/BillsMerchantsPage';
import { BillScannerPage } from './features/scanner/BillScannerPage';
import { CashflowAnalyticsPage } from './features/analytics/CashflowAnalyticsPage';
import { SmsAutomationPage } from './features/automation/SmsAutomationPage';
import { WealthPortfolioPage } from './features/wealth/WealthPortfolioPage';
import { BucketListPage } from './features/bucketlist/BucketListPage';
import { PromotionsPage } from './features/promotions/PromotionsPage';
import { ConfigurationPage } from './features/configuration/ConfigurationPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { SettingsDialog } from './features/settings/SettingsDialog';
import { CoPilotDrawer } from './features/copilot/CoPilotDrawer';

const WorkstationContent: React.FC = () => {
  const {
    theme,
    activeRoute,
    inspectedSms,
    setInspectedSms,
    confirmSmsItem,
    toasts,
    dismissToast,
  } = useAuraApp();

  return (
    <div
      className={`sf-ui h-screen w-screen overflow-hidden flex flex-col ${
        theme === 'light' ? 'theme-light' : 'theme-dark'
      }`}
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <WorkstationHeader />

      <div className="flex-1 flex overflow-hidden relative">
        <SidebarNavigator />

        <main className="flex-1 overflow-y-auto custom-scroll p-4 md:p-6">
          <div key={activeRoute} className="animate-spring-in">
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
            {activeRoute === 'configuration' && <ConfigurationPage />}
            {activeRoute === 'settings' && <SettingsPage />}
          </div>
        </main>

        <FloatingBottomDock />
      </div>

      <CoPilotDrawer />
      <SettingsDialog />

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
                LKR {inspectedSms.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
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
