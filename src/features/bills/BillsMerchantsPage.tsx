import React, { useState, useMemo } from 'react';
import { Receipt, Search, Download } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  DataTable,
  PageHeader,
  SegmentedControl,
  StatCard,
  TextInput,
  type ColumnDef,
} from '../../components/common';
import type { MerchantCategoryKey, SmsQueueItemDto } from '../../types/domain';
import { MerchantFeedsSection } from './MerchantFeedsSection';

export const BillsMerchantsPage: React.FC = () => {
  const {
    smsQueue,
    categoryFilter,
    setCategoryFilter,
    confirmSmsItem,
    setInspectedSms,
    goBack,
    pushToast,
  } = useAuraApp();

  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    return smsQueue.filter((item) => {
      const catOk = categoryFilter === 'All' || item.categoryKey === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const qOk =
        !q ||
        item.merchant.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [smsQueue, categoryFilter, searchQuery]);

  const totalFilteredLkr = filtered.reduce((acc, item) => acc + item.amountLkr, 0);
  const taxDeductibleTotal = filtered
    .filter((i) => i.taxDeductible)
    .reduce((acc, i) => acc + i.amountLkr, 0);

  const columns: Array<ColumnDef<SmsQueueItemDto>> = [
    {
      key: 'merchant',
      header: 'Merchant & Location',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-[11px] shrink-0"
            style={{ backgroundColor: row.badgeBg, color: row.badgeText }}
          >
            {row.initials}
          </span>
          <div>
            <div className="font-bold" style={{ color: 'var(--text-primary)' }}>
              {row.merchant}
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
              {row.subtitle}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Envelope',
      render: (row) => (
        <Badge tone="neutral">{row.category}</Badge>
      ),
    },
    {
      key: 'tax',
      header: 'Audit Tag',
      render: (row) => (
        <Badge tone={row.taxDeductible ? 'indigo' : 'neutral'}>
          {row.taxDeductible ? 'Tax Deductible' : 'Personal'}
        </Badge>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => (
        <span className="mono-nums font-bold" style={{ color: 'var(--text-primary)' }}>
          LKR {row.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge tone={row.confirmed ? 'green' : row.statusTone}>
          {row.confirmed ? 'Reconciled' : row.status}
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

  const handleExportCsv = () => {
    const csvRows = [
      ['Merchant', 'Category', 'AmountLKR', 'Source', 'Timestamp', 'Status'].join(','),
      ...filtered.map((r) =>
        [
          `"${r.merchant}"`,
          `"${r.category}"`,
          r.amountLkr.toFixed(2),
          `"${r.source}"`,
          `"${r.timestamp}"`,
          r.confirmed ? 'Reconciled' : r.status,
        ].join(',')
      ),
    ].join('\n');
    const blob = new Blob([csvRows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura-ledger-${categoryFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('CSV Exported', `Downloaded ${filtered.length} reconciled merchant records.`);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Bills & Shops"
        title="Bills & Shops"
        onBack={goBack}
        rightActions={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={handleExportCsv}
          >
            Download CSV
          </Button>
        }
      />

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Shown"
          value={`LKR ${totalFilteredLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subLabel={`${filtered.length} bills in ${categoryFilter}`}
          badgeTone="blue"
          badgeText="Live"
        />
        <StatCard
          label="Business Expenses"
          value={`LKR ${taxDeductibleTotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          subLabel="Saved for tax reports"
          accentColor="#5856D6"
          badgeTone="indigo"
          badgeText="Tax"
        />
        <StatCard
          label="Confirmed Bills"
          value={`${Math.round(
            (filtered.filter((f) => f.confirmed).length / Math.max(1, filtered.length)) * 100
          )}%`}
          subLabel="Matched with your bank SMS"
          accentColor="#34C759"
          badgeTone="green"
          badgeText="Checked"
        />
      </div>

      {/* Categorized Direct Merchant Feeds (Uber Ride, PickMe Ride, Uber Eats, PickMe Food, Keells, Cargills) */}
      <MerchantFeedsSection onCategoryFilterChange={(cat) => setCategoryFilter(cat)} />

      {/* Filters & Generic DataTable */}
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#5856D6]" />
            <span>Your Bills &amp; Payments</span>
          </span>
        }
        headerRight={
          <div className="w-full sm:w-64">
            <TextInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shop or payment..."
              leftIcon={<Search className="w-3.5 h-3.5" />}
            />
          </div>
        }
      >
        <div className="mb-4 overflow-x-auto pb-1">
          <SegmentedControl<MerchantCategoryKey>
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'All', label: 'All' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Groceries', label: 'Groceries' },
              { value: 'Food', label: 'Food & Dining' },
              { value: 'Utilities', label: 'Utilities' },
            ]}
          />
        </div>

        <DataTable<SmsQueueItemDto>
          columns={columns}
          data={filtered}
          keyExtractor={(r) => r.id}
          emptyMessage="No transactions match the selected category or search query."
        />
      </Card>
    </div>
  );
};
