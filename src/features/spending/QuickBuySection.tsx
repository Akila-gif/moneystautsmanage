import React, { useState } from 'react';
import {
  Car,
  Coffee,
  Fuel,
  HeartPulse,
  Pencil,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Utensils,
  Zap,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  ChipSelector,
  EmptyState,
  IconActionButton,
  Modal,
  QuickActionTile,
  SelectInput,
  TextInput,
} from '../../components/common';
import { PAYMENT_METHOD_SELECT_OPTIONS } from '../../config/paymentOptions';
import { formatRs } from '../../utils/formatters';
import type {
  MerchantCategoryKey,
  QuickExpensePresetDto,
  QuickPresetIconKey,
} from '../../types/domain';

export const MAX_QUICK_BUY_ITEMS = 6;

const iconCls = 'w-3.5 h-3.5';

const ICON_OPTIONS: Array<{
  key: QuickPresetIconKey;
  label: string;
  accentHex: string;
  render: () => React.ReactNode;
}> = [
  { key: 'coffee', label: 'Coffee', accentHex: '#FF9500', render: () => <Coffee className={iconCls} /> },
  { key: 'food', label: 'Meal', accentHex: '#F97316', render: () => <Utensils className={iconCls} /> },
  { key: 'ride', label: 'Ride', accentHex: '#007AFF', render: () => <Car className={iconCls} /> },
  { key: 'grocery', label: 'Grocery', accentHex: '#34C759', render: () => <ShoppingCart className={iconCls} /> },
  { key: 'fuel', label: 'Fuel', accentHex: '#5856D6', render: () => <Fuel className={iconCls} /> },
  { key: 'bill', label: 'Bill / Reload', accentHex: '#AF52DE', render: () => <Zap className={iconCls} /> },
  { key: 'shopping', label: 'Shop', accentHex: '#EC4899', render: () => <ShoppingBag className={iconCls} /> },
  { key: 'health', label: 'Pharmacy', accentHex: '#0D9488', render: () => <HeartPulse className={iconCls} /> },
];

export function renderQuickPresetIcon(iconKey: QuickPresetIconKey): React.ReactNode {
  const found = ICON_OPTIONS.find((item) => item.key === iconKey);
  return found ? found.render() : <Zap className={iconCls} />;
}

export interface QuickBuySectionProps {
  /** 'overview' renders inside the top-right 4-col Bento card (max 6 buttons); 'manage' renders full editor in Monthly Spending */
  mode: 'overview' | 'manage';
  className?: string;
}

export const QuickBuySection: React.FC<QuickBuySectionProps> = ({
  mode,
  className = '',
}) => {
  const {
    quickPresets,
    addQuickPreset,
    editQuickPreset,
    deleteQuickPreset,
    triggerQuickPreset,
    navigate,
    pushToast,
  } = useAuraApp();

  const [justLoggedId, setJustLoggedId] = useState<string | null>(null);
  const [triggeringId, setTriggeringId] = useState<string | null>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [sessionTotalLkr, setSessionTotalLkr] = useState(0);

  // Add / Edit Preset Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPreset, setEditingPreset] = useState<QuickExpensePresetDto | null>(null);
  const [label, setLabel] = useState('');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryKey, setCategoryKey] =
    useState<Exclude<MerchantCategoryKey, 'All'>>('Food');
  const [paymentMethod, setPaymentMethod] = useState('Cash (LKR)');
  const [iconKey, setIconKey] = useState<QuickPresetIconKey>('coffee');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const visiblePresets = quickPresets.slice(0, MAX_QUICK_BUY_ITEMS);
  const atLimit = quickPresets.length >= MAX_QUICK_BUY_ITEMS;

  const openCreateModal = () => {
    if (atLimit) {
      pushToast(
        `Maximum ${MAX_QUICK_BUY_ITEMS} Quick Items`,
        'Edit or remove an existing item to keep your Home Quick Buy clean (max 6 items).',
        'info'
      );
      return;
    }
    setEditingPreset(null);
    setLabel('');
    setMerchant('');
    setAmount('');
    setCategoryKey('Food');
    setPaymentMethod('Cash (LKR)');
    setIconKey('coffee');
    setNote('');
    setModalOpen(true);
  };

  const openEditModal = (preset: QuickExpensePresetDto) => {
    setEditingPreset(preset);
    setLabel(preset.label);
    setMerchant(preset.merchant);
    setAmount(String(preset.amountLkr));
    setCategoryKey(preset.categoryKey);
    setPaymentMethod(preset.paymentMethod);
    setIconKey(preset.iconKey);
    setNote(preset.note ?? '');
    setModalOpen(true);
  };

  const handleInstantBuy = async (preset: QuickExpensePresetDto) => {
    if (triggeringId) return;
    setTriggeringId(preset.id);
    try {
      await triggerQuickPreset(preset);
      setJustLoggedId(preset.id);
      setSessionCount((c) => c + 1);
      setSessionTotalLkr((sum) => sum + preset.amountLkr);
      setTimeout(() => {
        setJustLoggedId((prev) => (prev === preset.id ? null : prev));
      }, 1200);
    } finally {
      setTriggeringId(null);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount.replace(/[^0-9.]/g, ''));
    if (!label.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      pushToast('Check Quick Item', 'Enter an item name and valid LKR price.', 'error');
      return;
    }

    const iconMeta = ICON_OPTIONS.find((item) => item.key === iconKey) ?? ICON_OPTIONS[0];
    const payload: Omit<QuickExpensePresetDto, 'id'> = {
      label: label.trim(),
      merchant: merchant.trim() || label.trim(),
      amountLkr: numeric,
      categoryKey,
      paymentMethod,
      iconKey,
      accentHex: iconMeta.accentHex,
      note: note.trim() || undefined,
      tapCount: editingPreset?.tapCount ?? 0,
    };

    setSaving(true);
    try {
      if (editingPreset) {
        await editQuickPreset(editingPreset.id, payload);
      } else {
        await addQuickPreset(payload);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {mode === 'overview' ? (
        <Card
          className={`flex flex-col justify-between gap-3.5 ${className}`}
          interactive
        >
          {/* Card Header matching Bento style */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Zap className="w-3.5 h-3.5 text-[#007AFF]" />
                <span>Quick Buy</span>
              </span>
              {sessionCount > 0 ? (
                <Badge tone="green">
                  +{sessionCount} ({formatRs(sessionTotalLkr)})
                </Badge>
              ) : (
                <Badge tone="blue">1-Tap Add</Badge>
              )}
            </div>
            <div className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
              Tap once to instantly log an everyday expense
            </div>
          </div>

          {/* 2-Column Compact Price Buttons Grid (Maximum 6 items) */}
          {visiblePresets.length === 0 ? (
            <div className="py-4 text-center">
              <Button
                variant="subtle"
                size="sm"
                leftIcon={<Plus className="w-3.5 h-3.5" />}
                onClick={openCreateModal}
              >
                Add Quick Item
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {visiblePresets.map((preset) => (
                <QuickActionTile
                  key={preset.id}
                  layout="grid"
                  icon={renderQuickPresetIcon(preset.iconKey)}
                  accentHex={preset.accentHex}
                  title={preset.label}
                  subtitle={`${preset.merchant} • ${preset.categoryKey}`}
                  amountText={formatRs(preset.amountLkr)}
                  justLogged={justLoggedId === preset.id}
                  loading={triggeringId === preset.id}
                  onTrigger={() => void handleInstantBuy(preset)}
                />
              ))}
            </div>
          )}

          {/* Full-width footer button matching the Bento screenshot */}
          <Button
            variant="secondary"
            fullWidth
            onClick={() => navigate('monthly-spending')}
          >
            <span className="text-[#007AFF]">Edit Quick Buy Items →</span>
          </Button>
        </Card>
      ) : (
        <Card
          className={className}
          title={
            <span className="inline-flex items-center gap-2 flex-wrap">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
                  color: 'var(--accent-primary, #007AFF)',
                }}
              >
                <Zap className="w-4 h-4" />
              </span>
              <span>Predefined 1-Tap Quick Buy Buttons</span>
              <Badge tone={atLimit ? 'orange' : 'neutral'}>
                {visiblePresets.length} / {MAX_QUICK_BUY_ITEMS}
              </Badge>
              {sessionCount > 0 && (
                <Badge tone="green">
                  +{sessionCount} logged ({formatRs(sessionTotalLkr)})
                </Badge>
              )}
            </span>
          }
          subtitle={`Define up to ${MAX_QUICK_BUY_ITEMS} everyday items here — they appear inside the Quick Buy box on Home for 1-click logging`}
          headerRight={
            <Button
              variant="primary"
              size="xs"
              disabled={atLimit}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={openCreateModal}
            >
              {atLimit ? `Max ${MAX_QUICK_BUY_ITEMS} Reached` : 'Add Quick Item'}
            </Button>
          }
        >
          {visiblePresets.length === 0 ? (
            <EmptyState
              icon={<Zap className="w-5 h-5" />}
              title="No 1-Tap Quick Buy Items Yet"
              description={`Predefine up to ${MAX_QUICK_BUY_ITEMS} everyday buys like Coffee, Lunch, Uber, or Fuel so you can log them in 1 click from Home.`}
              actionLabel="Create First Quick Item"
              onAction={openCreateModal}
            />
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {visiblePresets.map((preset) => (
                <QuickActionTile
                  key={preset.id}
                  layout="inline"
                  icon={renderQuickPresetIcon(preset.iconKey)}
                  accentHex={preset.accentHex}
                  title={preset.label}
                  subtitle={`${preset.merchant} • ${preset.categoryKey}`}
                  amountText={formatRs(preset.amountLkr)}
                  justLogged={justLoggedId === preset.id}
                  loading={triggeringId === preset.id}
                  onTrigger={() => void handleInstantBuy(preset)}
                  manageActions={
                    <>
                      <IconActionButton
                        icon={<Pencil className="w-3.5 h-3.5" />}
                        label={`Edit ${preset.label}`}
                        onClick={() => openEditModal(preset)}
                      />
                      <IconActionButton
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        label={`Delete ${preset.label}`}
                        tone="danger"
                        onClick={() => void deleteQuickPreset(preset.id)}
                      />
                    </>
                  }
                />
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Reusable Add / Edit Quick-Buy Preset Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingPreset
            ? `Edit Quick Item: ${editingPreset.label}`
            : 'Add 1-Tap Quick Buy Item'
        }
        subtitle={`Predefine up to ${MAX_QUICK_BUY_ITEMS} everyday items — click anytime on Home to log immediately as an expense`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={saving}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={(e) => void handleSavePreset(e)}
            >
              {editingPreset ? 'Save Changes' : 'Save Quick Item'}
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleSavePreset(e)} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Quick Button Name"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Morning Coffee, Office Ride"
            />
            <TextInput
              label="Price (LKR)"
              type="number"
              min={1}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 850"
              monospace
            />
          </div>

          <TextInput
            label="Shop / Merchant Name"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="e.g. Barista, Keells Super, PickMe, Lanka IOC"
          />

          <ChipSelector<Exclude<MerchantCategoryKey, 'All'>>
            label="Monthly Budget Category"
            value={categoryKey}
            onChange={setCategoryKey}
            options={[
              { value: 'Food', label: 'Food & Cafes' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Groceries', label: 'Groceries' },
              { value: 'Utilities', label: 'Bills & Utilities' },
            ]}
          />

          <SelectInput
            label="Default Payment Method"
            value={paymentMethod}
            onChange={setPaymentMethod}
            options={PAYMENT_METHOD_SELECT_OPTIONS}
          />

          {/* Icon Picker */}
          <div className="space-y-1.5">
            <label
              className="block text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Button Icon
            </label>
            <div className="grid grid-cols-4 gap-2">
              {ICON_OPTIONS.map((opt) => {
                const selected = iconKey === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIconKey(opt.key)}
                    className="p-2 rounded-xl border flex flex-col items-center gap-1 text-[11px] font-semibold apple-spring apple-press"
                    style={
                      selected
                        ? {
                            backgroundColor: opt.accentHex,
                            borderColor: opt.accentHex,
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--bg-muted)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {opt.render()}
                    <span className="truncate max-w-full">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <TextInput
            label="Short Note (Optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Regular iced latte before work"
          />
        </form>
      </Modal>
    </>
  );
};
