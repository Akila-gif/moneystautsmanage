import React, { useState } from 'react';
import {
  CreditCard,
  Landmark,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import type {
  BankAccountDto,
  BankAccountType,
  CardKind,
  CardNetwork,
  CseSyncFrequency,
  FinancialHandlingConfigDto,
  PaymentCardDto,
  PaymentGatewayCategory,
  PaymentGatewayDto,
  UserSettingsDto,
} from '../../types/domain';
import {
  Badge,
  BrandLogo,
  Button,
  ChipSelector,
  SegmentedControl,
  SelectInput,
  SettingRow,
  SwitchToggle,
  TextInput,
  VisualCardTile,
} from '../../components/common';

type BankingSubTab = 'banks' | 'cards' | 'gateways' | 'rules';

export interface BankingConnectionsPanelProps {
  draft: UserSettingsDto;
  updateDraft: <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => void;
  pingingSms: boolean;
  onPingSms: () => void;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'error') => void;
}

const BANK_PRESETS = [
  { name: 'Bank of Ceylon (BOC)', code: 'BOC', hex: '#B45309' },
  { name: "People's Bank", code: 'PB', hex: '#B91C1C' },
  { name: 'Seylan Bank', code: 'SEYL', hex: '#0369A1' },
  { name: 'DFCC Bank', code: 'DFCC', hex: '#991B1B' },
  { name: 'NDB Bank', code: 'NDB', hex: '#1D4ED8' },
  { name: 'Pan Asia Bank', code: 'PABC', hex: '#047857' },
];

const GATEWAY_PRESETS: Array<{
  name: string;
  code: string;
  hex: string;
  category: PaymentGatewayCategory;
  description: string;
}> = [
  {
    name: 'Payzy (BNPL)',
    code: 'PZY',
    hex: '#7C3AED',
    category: 'BNPL (Installments)',
    description: '4-installment shopping splits & automatic due reminders',
  },
  {
    name: 'Dialog eZ Cash',
    code: 'EZC',
    hex: '#E11D48',
    category: 'Digital Wallet',
    description: 'Mobile money wallet, top-ups & bill payments',
  },
  {
    name: 'Mobitel mCash',
    code: 'MCSH',
    hex: '#0284C7',
    category: 'Digital Wallet',
    description: 'Mobile wallet transfers & utility payments',
  },
  {
    name: 'Apple Pay',
    code: 'APAY',
    hex: '#1C1C1E',
    category: 'Digital Wallet',
    description: 'Tap-to-pay wallet receipts on iPhone & Apple Watch',
  },
  {
    name: 'PayPal',
    code: 'PPAL',
    hex: '#003087',
    category: 'Payment Gateway',
    description: 'International online payments & USD currency conversion',
  },
];

function getCardGradient(network: CardNetwork, kind: CardKind): string {
  if (network === 'VISA') {
    return kind === 'Credit'
      ? 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #1D4ED8 100%)'
      : 'linear-gradient(135deg, #1E293B 0%, #0369A1 100%)';
  }
  if (network === 'AMEX') {
    return 'linear-gradient(135deg, #0C4A6E 0%, #006FCF 55%, #0284C7 100%)';
  }
  return kind === 'Credit'
    ? 'linear-gradient(135deg, #18181B 0%, #3F1D2E 55%, #7F1D1D 100%)'
    : 'linear-gradient(135deg, #1F2937 0%, #374151 60%, #111827 100%)';
}

function getGatewayGradient(code: string, fallbackHex: string): string {
  switch (code.toUpperCase()) {
    case 'KOKO':
      return 'linear-gradient(135deg, #4C1D95 0%, #6C2BD9 52%, #A855F7 100%)';
    case 'MINT':
      return 'linear-gradient(135deg, #064E3B 0%, #0D9488 58%, #14B8A6 100%)';
    case 'FRIMI':
      return 'linear-gradient(135deg, #0C4A6E 0%, #0284C7 58%, #38BDF8 100%)';
    case 'GENIE':
      return 'linear-gradient(135deg, #881337 0%, #DC2626 58%, #F43F5E 100%)';
    case 'PAYH':
      return 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 60%, #3B82F6 100%)';
    case 'LQR':
      return 'linear-gradient(135deg, #064E3B 0%, #0F766E 60%, #10B981 100%)';
    case 'APAY':
      return 'linear-gradient(135deg, #111113 0%, #27272A 60%, #3F3F46 100%)';
    default:
      return `linear-gradient(135deg, #18181B 0%, ${fallbackHex} 100%)`;
  }
}

function getBankGradient(code: string, fallbackHex: string): string {
  switch (code.toUpperCase()) {
    case 'COMB':
      return 'linear-gradient(135deg, #001F3F 0%, #003A70 55%, #0058A8 100%)';
    case 'SAMP':
      return 'linear-gradient(135deg, #7C2D12 0%, #EA5F00 58%, #F97316 100%)';
    case 'CSE':
      return 'linear-gradient(135deg, #052E16 0%, #006B27 58%, #16A34A 100%)';
    case 'HNB':
      return 'linear-gradient(135deg, #0F172A 0%, #0056A3 60%, #0284C7 100%)';
    case 'NTB':
      return 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 60%, #6366F1 100%)';
    default:
      return `linear-gradient(135deg, #18181B 0%, ${fallbackHex} 100%)`;
  }
}

const StatusPillOnCard: React.FC<{ active: boolean; activeLabel?: string; inactiveLabel?: string }> = ({
  active,
  activeLabel = 'ACTIVE',
  inactiveLabel = 'STANDBY',
}) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mono-nums backdrop-blur-md border ${
      active
        ? 'bg-[#34C759]/25 text-white border-[#34C759]/50'
        : 'bg-black/30 text-white/80 border-white/20'
    }`}
  >
    <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-[#4ADE80]' : 'bg-white/55'}`} />
    <span>{active ? activeLabel : inactiveLabel}</span>
  </span>
);

export const BankingConnectionsPanel: React.FC<BankingConnectionsPanelProps> = ({
  draft,
  updateDraft,
  pingingSms,
  onPingSms,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<BankingSubTab>('banks');

  // Add Bank form state
  const [showAddBank, setShowAddBank] = useState(false);
  const [newBankName, setNewBankName] = useState('Bank of Ceylon (BOC)');
  const [newBankCode, setNewBankCode] = useState('BOC');
  const [newBankHex, setNewBankHex] = useState('#B45309');
  const [newBankType, setNewBankType] = useState<BankAccountType>('Savings');
  const [newBankLast4, setNewBankLast4] = useState('');
  const [newBankPhone, setNewBankPhone] = useState(draft.comBankPhone);

  // Add Card form state
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCardNickname, setNewCardNickname] = useState('');
  const [newCardBank, setNewCardBank] = useState('Commercial Bank');
  const [newCardKind, setNewCardKind] = useState<CardKind>('Credit');
  const [newCardNetwork, setNewCardNetwork] = useState<CardNetwork>('VISA');
  const [newCardLast4, setNewCardLast4] = useState('');
  const [newCardExpiry, setNewCardExpiry] = useState('08/29');
  const [newCardLimit, setNewCardLimit] = useState('250000');
  const [newCardDueDay, setNewCardDueDay] = useState('25th');

  // Add Gateway form state
  const [showAddGateway, setShowAddGateway] = useState(false);
  const [newGwName, setNewGwName] = useState('');
  const [newGwCode, setNewGwCode] = useState('');
  const [newGwHex, setNewGwHex] = useState('#6C2BD9');
  const [newGwCategory, setNewGwCategory] = useState<PaymentGatewayCategory>('BNPL (Installments)');
  const [newGwHandle, setNewGwHandle] = useState(draft.comBankPhone);
  const [newGwDesc, setNewGwDesc] = useState('');

  const linkedBanks = draft.linkedBanks ?? [];
  const linkedCards = draft.linkedCards ?? [];
  const paymentGateways = draft.paymentGateways ?? [];
  const handling = draft.financialHandling ?? {
    autoTrackInstallments: true,
    dueReminderDays: '3',
    autoConvertFxToLkr: true,
    largeSpendAlertLkr: 50000,
    duplicateAlertProtection: true,
  };

  const updateHandling = <K extends keyof FinancialHandlingConfigDto>(
    key: K,
    value: FinancialHandlingConfigDto[K]
  ) => {
    updateDraft('financialHandling', { ...handling, [key]: value });
  };

  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = newBankLast4.replace(/\D/g, '').slice(-4);
    if (!newBankName.trim() || digits.length !== 4) {
      onNotify('Check Bank Details', 'Please enter a bank name and the last 4 digits of your account.', 'error');
      return;
    }
    const created: BankAccountDto = {
      id: `bank-${Date.now()}`,
      code: (newBankCode.trim() || newBankName.slice(0, 4)).toUpperCase().slice(0, 4),
      brandHex: newBankHex,
      bankName: newBankName.trim(),
      accountType: newBankType,
      last4: digits,
      smsPhone: newBankPhone.trim() || draft.comBankPhone,
      active: true,
    };
    updateDraft('linkedBanks', [created, ...linkedBanks]);
    setNewBankLast4('');
    setShowAddBank(false);
    onNotify('Bank Added', `${created.bankName} (•••• ${created.last4}) added. Click Save Settings to keep it.`, 'info');
  };

  const toggleBank = (id: string, active: boolean) => {
    updateDraft(
      'linkedBanks',
      linkedBanks.map((b) => (b.id === id ? { ...b, active } : b))
    );
  };

  const removeBank = (id: string) => {
    updateDraft(
      'linkedBanks',
      linkedBanks.filter((b) => b.id !== id)
    );
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = newCardLast4.replace(/\D/g, '').slice(-4);
    if (!newCardNickname.trim() || digits.length !== 4) {
      onNotify('Check Card Details', 'Please enter a card name and its last 4 digits.', 'error');
      return;
    }
    const created: PaymentCardDto = {
      id: `card-${Date.now()}`,
      nickname: newCardNickname.trim(),
      bankName: newCardBank.trim() || 'Commercial Bank',
      kind: newCardKind,
      network: newCardNetwork,
      last4: digits,
      expiry: newCardExpiry.trim() || '12/28',
      monthlyLimitLkr: Math.max(0, Number(newCardLimit.replace(/[^0-9]/g, '')) || 100000),
      dueDay: newCardKind === 'Credit' ? newCardDueDay.trim() || '25th' : undefined,
      autoTrackSms: true,
    };
    updateDraft('linkedCards', [created, ...linkedCards]);
    setNewCardNickname('');
    setNewCardLast4('');
    setShowAddCard(false);
    onNotify('Card Added', `${created.nickname} (•••• ${created.last4}) added safely.`, 'info');
  };

  const toggleCard = (id: string, autoTrackSms: boolean) => {
    updateDraft(
      'linkedCards',
      linkedCards.map((c) => (c.id === id ? { ...c, autoTrackSms } : c))
    );
  };

  const removeCard = (id: string) => {
    updateDraft(
      'linkedCards',
      linkedCards.filter((c) => c.id !== id)
    );
  };

  const handleAddGateway = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGwName.trim()) {
      onNotify('Enter Gateway Name', 'Please choose or type a payment app or gateway name.', 'error');
      return;
    }
    const created: PaymentGatewayDto = {
      id: `gw-${Date.now()}`,
      code: (newGwCode.trim() || newGwName.replace(/[^A-Za-z]/g, '').slice(0, 4)).toUpperCase().slice(0, 4),
      brandHex: newGwHex,
      name: newGwName.trim(),
      category: newGwCategory,
      description: newGwDesc.trim() || `Tracks ${newGwName.trim()} payments & alerts automatically`,
      accountHandle: newGwHandle.trim() || undefined,
      active: true,
    };
    updateDraft('paymentGateways', [created, ...paymentGateways]);
    setNewGwName('');
    setNewGwCode('');
    setNewGwDesc('');
    setShowAddGateway(false);
    onNotify('Payment App Added', `${created.name} added to your payment gateways.`, 'info');
  };

  const toggleGateway = (id: string, active: boolean) => {
    updateDraft(
      'paymentGateways',
      paymentGateways.map((g) => (g.id === id ? { ...g, active } : g))
    );
  };

  const removeGateway = (id: string) => {
    updateDraft(
      'paymentGateways',
      paymentGateways.filter((g) => g.id !== id)
    );
  };

  return (
    <div className="space-y-4 pt-1">
      {/* Sub-navigation Pill Switcher */}
      <div className="w-full min-w-0">
        <SegmentedControl<BankingSubTab>
          fullWidth
          value={subTab}
          onChange={setSubTab}
          options={[
            {
              value: 'banks',
              label: `Banks (${linkedBanks.length + 3})`,
              icon: <Landmark className="w-3.5 h-3.5" />,
            },
            {
              value: 'cards',
              label: `Cards (${linkedCards.length})`,
              icon: <CreditCard className="w-3.5 h-3.5" />,
            },
            {
              value: 'gateways',
              label: `Koko & Apps (${paymentGateways.length})`,
              icon: <Wallet className="w-3.5 h-3.5" />,
            },
            {
              value: 'rules',
              label: 'Money Rules',
              icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
            },
          ]}
        />
      </div>

      {/* SUB-TAB 1: BANKS & STOCK SYNC (Visual Card Grid) */}
      {subTab === 'banks' && (
        <div className="space-y-3.5 animate-spring-in">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Sri Lankan Banks &amp; Stock Sync
            </span>
            <Button
              variant="subtle"
              size="xs"
              leftIcon={showAddBank ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              onClick={() => setShowAddBank((v) => !v)}
            >
              {showAddBank ? 'Close' : 'Add Bank'}
            </Button>
          </div>

          {showAddBank && (
            <form
              onSubmit={handleAddBank}
              className="p-4 rounded-xl border space-y-3 animate-spring-in"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Link Another Sri Lankan Bank Account
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BANK_PRESETS.map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => {
                      setNewBankName(preset.name);
                      setNewBankCode(preset.code);
                      setNewBankHex(preset.hex);
                    }}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-press"
                    style={{
                      backgroundColor: newBankCode === preset.code ? preset.hex : 'var(--bg-surface)',
                      borderColor: newBankCode === preset.code ? preset.hex : 'var(--border-hairline)',
                      color: newBankCode === preset.code ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {preset.code}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput
                  label="Bank Name"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  placeholder="e.g. Bank of Ceylon (BOC)"
                />
                <SelectInput<BankAccountType>
                  label="Account Type"
                  value={newBankType}
                  onChange={setNewBankType}
                  options={[
                    { value: 'Savings', label: 'Savings Account' },
                    { value: 'Current', label: 'Current Account' },
                    { value: 'Fixed Deposit', label: 'Fixed Deposit' },
                  ]}
                />
                <TextInput
                  label="Account Last 4 Digits"
                  value={newBankLast4}
                  onChange={(e) => setNewBankLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="e.g. 8842"
                  maxLength={4}
                  monospace
                />
                <TextInput
                  label="SMS Alert Mobile"
                  value={newBankPhone}
                  onChange={(e) => setNewBankPhone(e.target.value)}
                  placeholder="+94 77 123 4567"
                  monospace
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="xs" onClick={() => setShowAddBank(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="xs" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Add Bank Account
                </Button>
              </div>
            </form>
          )}

          {/* Visual 2-Column Bank Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
            {/* Commercial Bank Card */}
            <VisualCardTile
              active={draft.comBankSmsActive}
              cardGradient={getBankGradient('COMB', '#003A70')}
              topLeft={<BrandLogo code="COMB" size="lg" />}
              topRight={<StatusPillOnCard active={draft.comBankSmsActive} />}
              bottomLeft={
                <div className="text-[11px] font-semibold mono-nums text-white/90">
                  {draft.comBankPhone}
                </div>
              }
              bottomRight={
                <span className="text-[10px] mono-nums text-white/80 font-medium">
                  {draft.comBankLatencyMs}ms live
                </span>
              }
              title="Commercial Bank of Ceylon"
              subtitle="ComBank SMS instant transaction reader"
              footerLeft={
                <Button
                  variant="secondary"
                  size="xs"
                  loading={pingingSms}
                  leftIcon={<Wifi className="w-3 h-3" style={{ color: 'var(--accent-primary, #007AFF)' }} />}
                  onClick={onPingSms}
                >
                  Test SMS Ping
                </Button>
              }
              footerRight={
                <SwitchToggle
                  size="sm"
                  checked={draft.comBankSmsActive}
                  onChange={(val) => updateDraft('comBankSmsActive', val)}
                  ariaLabel="Toggle Commercial Bank SMS"
                />
              }
            />

            {/* Sampath Bank Card */}
            <VisualCardTile
              active={draft.sampathApiActive}
              cardGradient={getBankGradient('SAMP', '#EA5F00')}
              topLeft={<BrandLogo code="SAMP" size="lg" />}
              topRight={<StatusPillOnCard active={draft.sampathApiActive} />}
              bottomLeft={
                <div className="text-[11px] font-medium text-white/90">Vishwa Connect API</div>
              }
              bottomRight={
                <span className="text-[10px] mono-nums text-white/80">
                  {draft.sampathTokenDaysLeft}d token
                </span>
              }
              title="Sampath Bank PLC"
              subtitle={`Bank link ready • Expires in ${draft.sampathTokenDaysLeft} days`}
              footerLeft={<Badge tone={draft.sampathApiActive ? 'green' : 'neutral'}>{draft.sampathApiActive ? 'Connected' : 'Standby'}</Badge>}
              footerRight={
                <SwitchToggle
                  size="sm"
                  checked={draft.sampathApiActive}
                  onChange={(val) => updateDraft('sampathApiActive', val)}
                  ariaLabel="Toggle Sampath Bank Connection"
                />
              }
            />

            {/* CSE Stock Auto-Sync Card */}
            <VisualCardTile
              active={draft.cseAutoSyncActive}
              cardGradient={getBankGradient('CSE', '#006B27')}
              topLeft={<BrandLogo code="CSE" size="lg" />}
              topRight={<StatusPillOnCard active={draft.cseAutoSyncActive} activeLabel="SYNC ON" />}
              bottomLeft={
                <div className="text-[11px] font-medium text-white/90">Colombo Stock Exchange</div>
              }
              bottomRight={
                <span className="text-[10px] mono-nums text-white/85 font-semibold">
                  {draft.cseSyncFrequency}
                </span>
              }
              title="CSE Stock Auto-Sync"
              subtitle="Automatic stock trades & dividend updates"
              footerLeft={
                <SelectInput<CseSyncFrequency>
                  value={draft.cseSyncFrequency}
                  onChange={(val) => updateDraft('cseSyncFrequency', val)}
                  options={[
                    { value: 'Realtime T+0', label: 'Realtime T+0' },
                    { value: 'Every 5 mins', label: 'Every 5 mins' },
                    { value: 'Hourly', label: 'Hourly' },
                  ]}
                  className="w-32"
                />
              }
              footerRight={
                <SwitchToggle
                  size="sm"
                  checked={draft.cseAutoSyncActive}
                  onChange={(val) => updateDraft('cseAutoSyncActive', val)}
                  ariaLabel="Toggle CSE Stock Auto-Sync"
                />
              }
            />

            {/* Linked Sri Lankan Bank Cards */}
            {linkedBanks.map((bank) => (
              <VisualCardTile
                key={bank.id}
                active={bank.active}
                cardGradient={getBankGradient(bank.code, bank.brandHex)}
                topLeft={<BrandLogo code={bank.code} size="lg" />}
                topRight={<StatusPillOnCard active={bank.active} inactiveLabel="PAUSED" />}
                bottomLeft={
                  <div className="text-xs font-bold mono-nums tracking-wider text-white/95">
                    •••• •••• {bank.last4}
                  </div>
                }
                bottomRight={
                  <span className="text-[10px] font-semibold text-white/80">{bank.accountType}</span>
                }
                title={bank.bankName}
                subtitle={`SMS Alerts: ${bank.smsPhone}`}
                footerLeft={<Badge tone="neutral">{bank.accountType}</Badge>}
                footerRight={
                  <>
                    <SwitchToggle
                      size="sm"
                      checked={bank.active}
                      onChange={(val) => toggleBank(bank.id, val)}
                      ariaLabel={`Toggle ${bank.bankName}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeBank(bank.id)}
                      title="Remove Bank"
                      aria-label={`Remove ${bank.bankName}`}
                      className="p-1 rounded-lg hover:bg-[#FFEBEA] text-[#8E8E93] hover:text-[#FF3B30] apple-spring"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CREDIT & DEBIT CARDS (Apple Wallet Physical Card Grid) */}
      {subTab === 'cards' && (
        <div className="space-y-3.5 animate-spring-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              <ShieldCheck className="w-3.5 h-3.5 text-[#34C759] shrink-0" />
              <span>Safe mode: only the last 4 digits are saved to match SMS alerts — never full card or CVV.</span>
            </div>
            <Button
              variant="subtle"
              size="xs"
              leftIcon={showAddCard ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              onClick={() => setShowAddCard((v) => !v)}
            >
              {showAddCard ? 'Close' : 'Add Card'}
            </Button>
          </div>

          {showAddCard && (
            <form
              onSubmit={handleAddCard}
              className="p-4 rounded-xl border space-y-3 animate-spring-in"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Add Credit or Debit Card
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput
                  label="Card Name / Nickname"
                  value={newCardNickname}
                  onChange={(e) => setNewCardNickname(e.target.value)}
                  placeholder="e.g. Sampath Mastercard Platinum"
                />
                <TextInput
                  label="Issuing Bank"
                  value={newCardBank}
                  onChange={(e) => setNewCardBank(e.target.value)}
                  placeholder="e.g. Sampath Bank"
                />
                <ChipSelector<CardKind>
                  label="Card Type"
                  value={newCardKind}
                  onChange={setNewCardKind}
                  options={[
                    { value: 'Credit', label: 'Credit Card' },
                    { value: 'Debit', label: 'Debit Card' },
                  ]}
                />
                <ChipSelector<CardNetwork>
                  label="Card Network"
                  value={newCardNetwork}
                  onChange={setNewCardNetwork}
                  options={[
                    { value: 'VISA', label: 'Visa' },
                    { value: 'MASTERCARD', label: 'Mastercard' },
                    { value: 'AMEX', label: 'Amex' },
                  ]}
                />
                <TextInput
                  label="Last 4 Digits"
                  value={newCardLast4}
                  onChange={(e) => setNewCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="e.g. 5412"
                  maxLength={4}
                  monospace
                />
                <TextInput
                  label="Expiry (MM/YY)"
                  value={newCardExpiry}
                  onChange={(e) => setNewCardExpiry(e.target.value.slice(0, 5))}
                  placeholder="09/28"
                  monospace
                />
                <TextInput
                  label="Monthly Spend Limit (LKR)"
                  value={newCardLimit}
                  onChange={(e) => setNewCardLimit(e.target.value.replace(/\D/g, ''))}
                  placeholder="250000"
                  monospace
                />
                {newCardKind === 'Credit' && (
                  <TextInput
                    label="Bill Due Day"
                    value={newCardDueDay}
                    onChange={(e) => setNewCardDueDay(e.target.value)}
                    placeholder="e.g. 25th"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="xs" onClick={() => setShowAddCard(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="xs" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Save Card
                </Button>
              </div>
            </form>
          )}

          {/* Physical Apple Wallet Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
            {linkedCards.map((card) => (
              <VisualCardTile
                key={card.id}
                active={card.autoTrackSms}
                showCardChip
                cardGradient={getCardGradient(card.network, card.kind)}
                topLeft={
                  <span className="text-[11px] font-bold text-white/90 tracking-wide truncate">
                    {card.bankName}
                  </span>
                }
                topRight={<BrandLogo code={card.network} size="md" />}
                bottomLeft={
                  <div className="text-xs font-bold mono-nums tracking-widest text-white">
                    •••• •••• •••• {card.last4}
                  </div>
                }
                bottomRight={
                  <div className="text-right leading-none">
                    <div className="text-[8px] uppercase text-white/65">EXP</div>
                    <div className="text-[11px] font-bold mono-nums text-white">{card.expiry}</div>
                  </div>
                }
                title={card.nickname}
                subtitle={`Limit LKR ${card.monthlyLimitLkr.toLocaleString('en-US')}${
                  card.dueDay ? ` • Due ${card.dueDay}` : ''
                }`}
                footerLeft={
                  <Badge tone={card.kind === 'Credit' ? 'purple' : 'blue'}>
                    {card.kind} Card
                  </Badge>
                }
                footerRight={
                  <>
                    <span className="text-[10px] font-semibold" style={{ color: 'var(--text-tertiary)' }}>
                      SMS
                    </span>
                    <SwitchToggle
                      size="sm"
                      checked={card.autoTrackSms}
                      onChange={(val) => toggleCard(card.id, val)}
                      ariaLabel={`Toggle SMS tracking for ${card.nickname}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeCard(card.id)}
                      title="Remove Card"
                      aria-label={`Remove ${card.nickname}`}
                      className="p-1 rounded-lg hover:bg-[#FFEBEA] text-[#8E8E93] hover:text-[#FF3B30] apple-spring"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: KOKO, MINTPAY, WALLETS & PAYMENT GATEWAYS (Branded Logo Card Grid) */}
      {subTab === 'gateways' && (
        <div className="space-y-3.5 animate-spring-in">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              BNPL (Koko / Mintpay), Wallets &amp; Payment Gateways
            </span>
            <Button
              variant="subtle"
              size="xs"
              leftIcon={showAddGateway ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              onClick={() => setShowAddGateway((v) => !v)}
            >
              {showAddGateway ? 'Close' : 'Add Gateway'}
            </Button>
          </div>

          {showAddGateway && (
            <form
              onSubmit={handleAddGateway}
              className="p-4 rounded-xl border space-y-3 animate-spring-in"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Add Payment Gateway, BNPL App, or Digital Wallet
              </div>

              <div className="flex flex-wrap gap-1.5">
                {GATEWAY_PRESETS.map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => {
                      setNewGwName(preset.name);
                      setNewGwCode(preset.code);
                      setNewGwHex(preset.hex);
                      setNewGwCategory(preset.category);
                      setNewGwDesc(preset.description);
                    }}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-press"
                    style={{
                      backgroundColor: newGwCode === preset.code ? preset.hex : 'var(--bg-surface)',
                      borderColor: newGwCode === preset.code ? preset.hex : 'var(--border-hairline)',
                      color: newGwCode === preset.code ? '#FFFFFF' : 'var(--text-secondary)',
                    }}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextInput
                  label="App / Gateway Name"
                  value={newGwName}
                  onChange={(e) => setNewGwName(e.target.value)}
                  placeholder="e.g. Payzy, eZ Cash, Stripe"
                />
                <SelectInput<PaymentGatewayCategory>
                  label="Category"
                  value={newGwCategory}
                  onChange={setNewGwCategory}
                  options={[
                    { value: 'BNPL (Installments)', label: 'BNPL (Installments)' },
                    { value: 'Digital Wallet', label: 'Digital Wallet' },
                    { value: 'Payment Gateway', label: 'Payment Gateway' },
                    { value: 'QR Payments', label: 'QR Payments' },
                  ]}
                />
                <TextInput
                  label="Linked Phone or Email"
                  value={newGwHandle}
                  onChange={(e) => setNewGwHandle(e.target.value)}
                  placeholder="+94 77 123 4567"
                  monospace
                />
                <TextInput
                  label="Short Note"
                  value={newGwDesc}
                  onChange={(e) => setNewGwDesc(e.target.value)}
                  placeholder="Tracks monthly splits & receipts"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="xs" onClick={() => setShowAddGateway(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="xs" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Add Payment App
                </Button>
              </div>
            </form>
          )}

          {/* Branded 2-Column Koko / Mintpay / FriMi / Genie / PayHere / LankaQR Card Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 min-w-0">
            {paymentGateways.map((gw) => (
              <VisualCardTile
                key={gw.id}
                active={gw.active}
                cardGradient={getGatewayGradient(gw.code, gw.brandHex)}
                topLeft={<BrandLogo code={gw.code} size="lg" />}
                topRight={<StatusPillOnCard active={gw.active} />}
                bottomLeft={
                  <div className="text-[11px] font-medium text-white/90 truncate">
                    {gw.accountHandle ?? 'Auto-Link Ready'}
                  </div>
                }
                bottomRight={
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-bold text-white backdrop-blur-sm">
                    {gw.category === 'BNPL (Installments)' ? '3x SPLIT' : gw.category.split(' ')[0].toUpperCase()}
                  </span>
                }
                title={gw.name}
                subtitle={gw.description}
                footerLeft={
                  <Badge tone={gw.category === 'BNPL (Installments)' ? 'purple' : 'blue'}>
                    {gw.category}
                  </Badge>
                }
                footerRight={
                  <>
                    <SwitchToggle
                      size="sm"
                      checked={gw.active}
                      onChange={(val) => toggleGateway(gw.id, val)}
                      ariaLabel={`Toggle ${gw.name}`}
                    />
                    <button
                      type="button"
                      onClick={() => removeGateway(gw.id)}
                      title="Remove Gateway"
                      aria-label={`Remove ${gw.name}`}
                      className="p-1 rounded-lg hover:bg-[#FFEBEA] text-[#8E8E93] hover:text-[#FF3B30] apple-spring"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: FINANCIAL HANDLING & ALERT RULES */}
      {subTab === 'rules' && (
        <div className="space-y-3 animate-spring-in">
          <SettingRow
            title="Auto-Track Koko & Card Installments"
            badge={<Badge tone="purple">BNPL</Badge>}
            subtitle="Split 3-month Koko, Mintpay, and credit card plans into upcoming monthly reminders"
            trailing={
              <SwitchToggle
                checked={handling.autoTrackInstallments}
                onChange={(val) => updateHandling('autoTrackInstallments', val)}
                ariaLabel="Toggle Auto-Track Installments"
              />
            }
          />

          <SettingRow
            title="Bill & Credit Card Due Reminders"
            subtitle="Remind me before credit card, Koko, or Mintpay due dates to avoid late fees"
            trailing={
              <SelectInput<FinancialHandlingConfigDto['dueReminderDays']>
                value={handling.dueReminderDays}
                onChange={(val) => updateHandling('dueReminderDays', val)}
                options={[
                  { value: '1', label: '1 day before' },
                  { value: '3', label: '3 days before' },
                  { value: '5', label: '5 days before' },
                  { value: '7', label: '7 days before' },
                ]}
                className="w-36"
              />
            }
          />

          <SettingRow
            title="Foreign Currency Auto-Convert (USD → LKR)"
            subtitle="Automatically convert USD, GBP, and EUR card alerts into Sri Lankan Rupees"
            trailing={
              <SwitchToggle
                checked={handling.autoConvertFxToLkr}
                onChange={(val) => updateHandling('autoConvertFxToLkr', val)}
                ariaLabel="Toggle Foreign Currency Conversion"
              />
            }
          />

          <SettingRow
            title="Duplicate Alert Protection"
            subtitle="Avoid counting the same purchase twice when both a bank SMS and paper receipt arrive"
            trailing={
              <SwitchToggle
                checked={handling.duplicateAlertProtection}
                onChange={(val) => updateHandling('duplicateAlertProtection', val)}
                ariaLabel="Toggle Duplicate Alert Protection"
              />
            }
          />

          <SettingRow
            title="Large Spend Safety Warning"
            subtitle="Send an instant alert whenever a single card or bank charge goes above this amount"
            trailing={
              <div className="w-40">
                <TextInput
                  value={String(handling.largeSpendAlertLkr)}
                  onChange={(e) =>
                    updateHandling(
                      'largeSpendAlertLkr',
                      Math.max(0, Number(e.target.value.replace(/\D/g, '')) || 0)
                    )
                  }
                  rightAdornment={
                    <span className="text-[10px] font-bold mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      LKR
                    </span>
                  }
                  monospace
                />
              </div>
            }
          />
        </div>
      )}
    </div>
  );
};
