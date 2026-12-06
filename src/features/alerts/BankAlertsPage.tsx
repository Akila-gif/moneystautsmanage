import React, { useMemo, useState } from 'react';
import {
  CheckCheck,
  Mail,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  SearchField,
  SegmentedControl,
  StatCard,
  type ColumnDef,
} from '../../components/common';
import type { SmsQueueItemDto } from '../../types/domain';

type AlertFilterTab = 'pending' | 'all' | 'confirmed' | 'scanned';

export const BankAlertsPage: React.FC = () => {
  const {
    smsQueue,
    dashboard,
    confirmSmsItem,
    setInspectedSms,
    simulateIncomingSms,
    navigate,
    setSettingsDialogOpen,
    pushToast,
  } = useAuraApp();

  const [tab, setTab] = useState<AlertFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmingAll, setConfirmingAll] = useState(false);

  const pendingItems = useMemo(() => smsQueue.filter((i) => !i.confirmed), [smsQueue]);
  const confirmedItems = useMemo(() => smsQueue.filter((i) => i.confirmed), [smsQueue]);
  const scannedItems = useMemo(
    () =>
      smsQueue.filter((i) =>
        `${i.source} ${i.subtitle}`.toLowerCase().match(/scan|ocr|receipt|slip|camera/)
      ),
    [smsQueue]
  );

  const pendingTotalLkr = useMemo(
    () => pendingItems.reduce((acc, it) => acc + it.amountLkr, 0),
    [pendingItems]
  );

  const visibleItems = useMemo(() => {
    const base =
      tab === 'pending'
        ? pendingItems
        : tab === 'confirmed'
        ? confirmedItems
        : tab === 'scanned'
        ? scannedItems
        : smsQueue;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (item) =>
        item.merchant.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        item.breakdown.toLowerCase().includes(q)
    );
  }, [tab, pendingItems, confirmedItems, scannedItems, smsQueue, searchQuery]);

  const handleConfirmAll = async () => {
    if (pendingItems.length === 0) return;
    setConfirmingAll(true);
    try {
      for (const item of pendingItems) {
        await confirmSmsItem(item.id);
      }
      pushToast('All Alerts Confirmed', `Confirmed ${pendingItems.length} bank alerts & bills.`);
    } finally {
      setConfirmingAll(false);
    }
  };

  const columns: Array<ColumnDef<SmsQueueItemDto>> = [
    {
      key: 'merchant',
      header: 'Merchant / Sender',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0"
            style={{ backgroundColor: row.badgeBg, color: row.badgeText }}
          >
            {row.initials}
          </span>
          <div className="min-w-0">
            <div className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>
              {row.merchant}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--text-tertiary)' }}>
              {row.subtitle}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => (
        <span
          className="px-2 py-1 rounded-md text-[11px] font-medium border"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-secondary)',
          }}
        >
          {row.category}
        </span>
      ),
    },
    {
      key: 'amount',
      header: 'Amount (LKR)',
      render: (row) => (
        <span className="mono-nums font-bold" style={{ color: 'var(--text-primary)' }}>
          LKR {row.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'source',
      header: 'Source / Feed',
      render: (row) => (
        <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          {row.source}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.confirmed ? 'green' : row.statusTone}>
          {row.confirmed ? 'Confirmed' : row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="primary"
            size="xs"
            disabled={row.confirmed}
            onClick={() => void confirmSmsItem(row.id)}
          >
            {row.confirmed ? 'Done' : 'Confirm'}
          </Button>
          <Button variant="secondary" size="xs" onClick={() => setInspectedSms(row)}>
            Inspect
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › New Bank Alerts"
        title="New Bank Alerts & Scanned Bills"
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#007AFF]" />}
              onClick={() => void simulateIncomingSms()}
            >
              Test Bank SMS
            </Button>
            {pendingItems.length > 0 && (
              <Button
                variant="success"
                size="sm"
                loading={confirmingAll}
                leftIcon={<CheckCheck className="w-3.5 h-3.5" />}
                onClick={() => void handleConfirmAll()}
              >
                Confirm All ({pendingItems.length})
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => navigate('scanner')}
            >
              Scan Bill
            </Button>
          </div>
        }
      />

      {/* Top 3 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Needs Review"
          value={String(pendingItems.length)}
          subLabel={`Rs. ${pendingTotalLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })} pending confirmation`}
          accentColor={pendingItems.length > 0 ? '#FF9500' : '#34C759'}
          badgeTone={pendingItems.length > 0 ? 'orange' : 'green'}
          badgeText={pendingItems.length > 0 ? 'Pending' : 'All Clear'}
        />
        <StatCard
          label="Confirmed Bills"
          value={String(confirmedItems.length)}
          subLabel={`Out of ${smsQueue.length} total captured alerts`}
          accentColor="#34C759"
          badgeTone="green"
          badgeText="Checked"
        />
        <StatCard
          label="Phone SMS Sync"
          value={`${dashboard.smsLatencyMs}ms`}
          subLabel="ComBank, HNB, Sampath & Receipt OCR active"
          accentColor="#007AFF"
          badgeTone="blue"
          badgeText="Live"
        />
      </div>

      {/* Main Bank Alerts & Scanned Bills Table Card */}
      <Card
        title={
          <span className="inline-flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#EBF5FF] text-[#007AFF] flex items-center justify-center">
              <Mail className="w-4 h-4" />
            </span>
            <span>Incoming Bank Alerts &amp; Scanned Bills</span>
          </span>
        }
        subtitle="Check and confirm new payments from your phone SMS or scanned receipts"
        headerRight={
          <div className="flex items-center gap-2">
            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
              Auto-Match: <strong className="text-[#34C759]">On</strong>
            </span>
            <Badge tone={pendingItems.length > 0 ? 'red' : 'green'} solid>
              {pendingItems.length > 0 ? `${pendingItems.length} New` : 'All Checked'}
            </Badge>
          </div>
        }
        footer={
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="w-2.5 h-2.5 rounded-full bg-[#34C759] animate-pulse" />
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                Phone SMS Sync is On
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>
                Reads ComBank, HNB, Sampath &amp; WhatsApp alerts automatically
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSettingsDialogOpen(true)}
              className="text-[#007AFF] font-bold hover:underline self-start sm:self-auto"
            >
              Phone SMS Setup →
            </button>
          </div>
        }
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <SegmentedControl<AlertFilterTab>
              value={tab}
              onChange={setTab}
              options={[
                { value: 'all', label: `All (${smsQueue.length})` },
                { value: 'pending', label: `Needs Review (${pendingItems.length})` },
                { value: 'confirmed', label: `Confirmed (${confirmedItems.length})` },
                { value: 'scanned', label: `Scanned Bills (${scannedItems.length})` },
              ]}
            />
          </div>

          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search shop, bank, or note..."
            shortcutHint=""
            className="w-full md:w-64"
          />
        </div>

        <DataTable<SmsQueueItemDto>
          columns={columns}
          data={visibleItems}
          keyExtractor={(row) => row.id}
          emptyMessage="No bank alerts or scanned bills match this filter."
        />
      </Card>
    </div>
  );
};
