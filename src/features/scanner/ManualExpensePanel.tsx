import React, { useState } from 'react';
import { PenLine, Plus, Wallet } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  ChipSelector,
  MerchantCell,
  ProgressBar,
  SelectInput,
  TextInput,
} from '../../components/common';
import { PAYMENT_METHOD_SELECT_OPTIONS } from '../../config/paymentOptions';
import { formatRs } from '../../utils/formatters';
import type { MerchantCategoryKey } from '../../types/domain';

const QUICK_SHOP_PICKS: Array<{
  label: string;
  categoryKey: Exclude<MerchantCategoryKey, 'All'>;
}> = [
  { label: 'Keells Super', categoryKey: 'Groceries' },
  { label: 'Cargills Food City', categoryKey: 'Groceries' },
  { label: 'Uber Ride', categoryKey: 'Transport' },
  { label: 'PickMe Ride', categoryKey: 'Transport' },
  { label: 'Uber Eats', categoryKey: 'Food' },
  { label: 'PickMe Food', categoryKey: 'Food' },
  { label: 'Dialog Axiata', categoryKey: 'Utilities' },
];

export const ManualExpensePanel: React.FC = () => {
  const { logQuickExpense, envelopes, smsQueue, navigate, pushToast } = useAuraApp();

  const [manualMerchant, setManualMerchant] = useState('');
  const [manualAmount, setManualAmount] = useState('');
  const [manualCategory, setManualCategory] =
    useState<Exclude<MerchantCategoryKey, 'All'>>('Groceries');
  const [manualMethod, setManualMethod] = useState('ComBank Visa •••• 4821');
  const [manualDate, setManualDate] = useState(() =>
    new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
  );
  const [manualNote, setManualNote] = useState('');
  const [savingManual, setSavingManual] = useState(false);

  const handleSaveManualExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(manualAmount.replace(/[^0-9.]/g, ''));
    if (!manualMerchant.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      pushToast('Check Details', 'Please enter a shop name and a valid LKR amount.', 'error');
      return;
    }
    setSavingManual(true);
    try {
      await logQuickExpense({
        merchant: manualMerchant.trim(),
        categoryKey: manualCategory,
        amountLkr: numeric,
        paymentMethod: manualMethod,
        note: manualNote.trim() || `${manualDate} • ${manualMerchant.trim()}`,
      });
      setManualMerchant('');
      setManualAmount('');
      setManualNote('');
    } finally {
      setSavingManual(false);
    }
  };

  const selectedEnvelope =
    envelopes.find((env) => env.categoryKey === manualCategory) ?? envelopes[0];
  const parsedManualAmount = Number(manualAmount.replace(/[^0-9.]/g, '')) || 0;
  const projectedSpent = (selectedEnvelope?.spentLkr ?? 0) + parsedManualAmount;
  const projectedCap = selectedEnvelope?.capLkr ?? 50000;
  const projectedPct =
    projectedCap > 0 ? Math.min(100, Math.round((projectedSpent / projectedCap) * 100)) : 0;
  const projectedLeft = projectedCap - projectedSpent;

  return (
    <div
      key="manual-mode"
      className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-spring-in"
    >
      {/* LEFT: CLEAN MANUAL EXPENSE FORM */}
      <Card
        className="xl:col-span-7 space-y-4"
        title={
          <span className="inline-flex items-center gap-2">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{
                backgroundColor: 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
                color: 'var(--accent-primary, #007AFF)',
              }}
            >
              <PenLine className="w-4 h-4" />
            </span>
            <span>Enter Expense Details</span>
          </span>
        }
        subtitle="Quickly log cash, card, Koko, Mintpay, or QR spending into your monthly budget"
      >
        {/* Quick Sri Lankan Shop Presets */}
        <div className="space-y-1.5">
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Quick Pick a Shop (or type any shop below)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_SHOP_PICKS.map((pick) => {
              const selected = manualMerchant === pick.label;
              return (
                <button
                  key={pick.label}
                  type="button"
                  onClick={() => {
                    setManualMerchant(pick.label);
                    setManualCategory(pick.categoryKey);
                  }}
                  className="px-2.5 py-1.5 rounded-xl border text-xs font-semibold apple-spring apple-press"
                  style={
                    selected
                      ? {
                          backgroundColor: 'var(--accent-primary, #007AFF)',
                          borderColor: 'var(--accent-primary, #007AFF)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--bg-muted)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {pick.label}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={(e) => void handleSaveManualExpense(e)} className="space-y-4 pt-1">
          <TextInput
            label="Shop / Merchant Name"
            value={manualMerchant}
            onChange={(e) => setManualMerchant(e.target.value)}
            placeholder="e.g. Keells Super, Arpico, Barista, Uber, Local Shop"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Amount (LKR)"
              type="number"
              min={1}
              step="any"
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              placeholder="e.g. 4500"
              rightAdornment={
                <span
                  className="text-[10px] font-bold mono-nums"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  LKR
                </span>
              }
              monospace
            />
            <TextInput
              label="Date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              placeholder="Dec 04, 2026"
            />
          </div>

          <ChipSelector<Exclude<MerchantCategoryKey, 'All'>>
            label="Category"
            value={manualCategory}
            onChange={setManualCategory}
            options={[
              { value: 'Groceries', label: 'Groceries' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Food', label: 'Food & Cafes' },
              { value: 'Utilities', label: 'Utilities & Bills' },
            ]}
          />

          <SelectInput
            label="Paid With"
            value={manualMethod}
            onChange={setManualMethod}
            options={PAYMENT_METHOD_SELECT_OPTIONS}
          />

          <TextInput
            label="Short Note (Optional)"
            value={manualNote}
            onChange={(e) => setManualNote(e.target.value)}
            placeholder="e.g. Weekly groceries, lunch with team, fuel top-up"
          />

          <div
            className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('monthly-spending')}
            >
              View Monthly Spending
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={savingManual}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Save Expense
            </Button>
          </div>
        </form>
      </Card>

      {/* RIGHT: LIVE BUDGET IMPACT & RECENT ENTRIES */}
      <div className="xl:col-span-5 space-y-4">
        {selectedEnvelope && (
          <Card
            title={
              <span className="inline-flex items-center gap-2">
                <Wallet
                  className="w-4 h-4"
                  style={{ color: 'var(--accent-primary, #007AFF)' }}
                />
                <span>Budget Preview: {selectedEnvelope.title}</span>
              </span>
            }
            subtitle="See how this expense affects your monthly limit before saving"
            headerRight={
              <Badge tone={projectedLeft >= 0 ? 'green' : 'red'}>
                {projectedLeft >= 0 ? 'Within Budget' : 'Over Limit'}
              </Badge>
            }
            className="space-y-4"
          >
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  After Saving
                </div>
                <div
                  className="text-2xl font-extrabold mono-nums mt-0.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatRs(projectedSpent)}
                </div>
              </div>
              <div className="text-right">
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  Monthly Limit
                </div>
                <div
                  className="text-sm font-bold mono-nums mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {formatRs(projectedCap)}
                </div>
              </div>
            </div>

            <ProgressBar
              heightClass="h-2.5"
              showLegend={false}
              segments={[
                {
                  id: 'projected',
                  label: selectedEnvelope.title,
                  pct: projectedPct,
                  color:
                    projectedPct >= 95
                      ? '#FF3B30'
                      : projectedPct >= 80
                      ? '#FF9500'
                      : selectedEnvelope.accentHex,
                },
              ]}
            />

            <div
              className="p-3 rounded-xl border text-xs flex items-center justify-between"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>
                {projectedLeft >= 0 ? 'Remaining left in category' : 'Over monthly limit by'}
              </span>
              <strong
                className="mono-nums"
                style={{ color: projectedLeft >= 0 ? '#34C759' : '#FF3B30' }}
              >
                {formatRs(Math.abs(projectedLeft))}
              </strong>
            </div>
          </Card>
        )}

        <Card
          title="Recently Added"
          subtitle="Your latest saved bills and manual expenses"
        >
          <div className="space-y-2.5">
            {smsQueue.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="p-2.5 rounded-xl border flex items-center justify-between gap-2.5"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <MerchantCell
                  title={item.merchant}
                  subtitle={`${item.categoryKey} • ${item.source}`}
                  initials={item.initials}
                  badgeBg={item.badgeBg}
                  badgeText={item.badgeText}
                />
                <span
                  className="text-xs font-bold mono-nums shrink-0"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {formatRs(item.amountLkr)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
