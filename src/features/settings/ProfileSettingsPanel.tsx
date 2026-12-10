import React, { useState } from 'react';
import {
  Briefcase,
  Crown,
  IdCard,
  KeyRound,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { SubscriptionEntitlementsDto, UserSettingsDto } from '../../types/domain';
import { Badge, Button, Card, SelectInput } from '../../components/common';

const CURRENCY_LABELS: Record<
  UserSettingsDto['baseCurrencyCode'],
  { pill: string; name: string; symbol: string }
> = {
  LKR: { pill: 'LKR (Rs.)', name: 'Sri Lankan Rupee (LKR)', symbol: 'රු' },
  USD: { pill: 'USD ($)', name: 'US Dollar (USD)', symbol: '$' },
  GBP: { pill: 'GBP (£)', name: 'British Pound (GBP)', symbol: '£' },
  EUR: { pill: 'EUR (€)', name: 'Euro (EUR)', symbol: '€' },
};

export interface ProfileSettingsPanelProps {
  draft: UserSettingsDto;
  updateDraft: <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => void;
}

export const ProfileSettingsPanel: React.FC<ProfileSettingsPanelProps> = ({
  draft,
  updateDraft,
}) => {
  const [editingLocale, setEditingLocale] = useState(false);

  return (
    <div className="space-y-4 pt-1">
      {/* 2x2 Identity Form Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Legal Full Name */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Legal Full Name
            </label>
          </div>
          <div className="relative flex items-center">
            <input
              type="text"
              value={draft.legalFullName}
              onChange={(e) => {
                const val = e.target.value;
                updateDraft('legalFullName', val);
                const words = val.trim().split(/\s+/);
                if (words.length >= 2) {
                  updateDraft('fullName', `${words[0]} ${words[words.length - 1]}`);
                } else if (words[0]) {
                  updateDraft('fullName', words[0]);
                }
              }}
              className="w-full rounded-xl border py-2.5 pl-3.5 pr-9 text-xs font-semibold focus:outline-none focus:border-[#007AFF] apple-spring"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <IdCard
              className="w-4 h-4 absolute right-3 pointer-events-none"
              style={{ color: 'var(--text-tertiary)' }}
            />
          </div>
        </div>

        {/* Role & Account Tier */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Role &amp; Account Tier
            </label>
          </div>
          <div className="relative flex items-center">
            <input
              type="text"
              value={draft.officialRoleEntity}
              onChange={(e) => {
                const val = e.target.value;
                updateDraft('officialRoleEntity', val);
                updateDraft('roleTitle', val.split('•')[0].trim() || val);
              }}
              className="w-full rounded-xl border py-2.5 pl-3.5 pr-9 text-xs font-semibold focus:outline-none focus:border-[#007AFF] apple-spring"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <Briefcase
              className="w-4 h-4 absolute right-3 pointer-events-none"
              style={{ color: 'var(--text-tertiary)' }}
            />
          </div>
        </div>

        {/* Verified Email Address */}
        <div>
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Verified Email Address
            </label>
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#34C759]">
              <KeyRound className="w-3 h-3" />
              <span>Keychain synced</span>
            </span>
          </div>
          <div className="relative flex items-center">
            <input
              type="email"
              value={draft.email}
              onChange={(e) => updateDraft('email', e.target.value)}
              className="w-full rounded-xl border py-2.5 pl-3.5 pr-9 text-xs font-semibold focus:outline-none focus:border-[#007AFF] apple-spring"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <ShieldCheck className="w-4 h-4 absolute right-3 pointer-events-none text-[#34C759]" />
          </div>
        </div>

        {/* Bank SMS Phone Number */}
        <div>
          <div className="flex items-center justify-between mb-1.5 gap-2">
            <label
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-tertiary)' }}
            >
              Bank SMS Mobile
            </label>
            <span className="text-[10px] font-bold uppercase tracking-wide text-[#007AFF]">
              COMBANK LINKED
            </span>
          </div>
          <div className="relative flex items-center">
            <input
              type="tel"
              value={draft.comBankPhone}
              onChange={(e) => updateDraft('comBankPhone', e.target.value)}
              className="w-full rounded-xl border py-2.5 pl-3.5 pr-9 text-xs font-semibold mono-nums focus:outline-none focus:border-[#007AFF] apple-spring"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <Smartphone
              className="w-4 h-4 absolute right-3 pointer-events-none"
              style={{ color: 'var(--text-tertiary)' }}
            />
          </div>
        </div>
      </div>

      {/* Main Currency & Colombo Time Row */}
      <div
        className="p-3.5 rounded-xl border space-y-3"
        style={{
          backgroundColor: 'var(--bg-muted)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl border flex items-center justify-center text-sm font-bold text-[#007AFF] shrink-0 shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              {CURRENCY_LABELS[draft.baseCurrencyCode].symbol}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Main Currency &amp; Colombo Time
              </div>
              <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {CURRENCY_LABELS[draft.baseCurrencyCode].name} • {draft.timeZone}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold mono-nums"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              {CURRENCY_LABELS[draft.baseCurrencyCode].pill}
            </span>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => setEditingLocale((v) => !v)}
              className="!text-[#007AFF]"
            >
              {editingLocale ? 'Done' : 'Edit Locale'}
            </Button>
          </div>
        </div>

        {editingLocale && (
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t animate-spring-in"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <SelectInput<UserSettingsDto['baseCurrencyCode']>
              label="Main Currency"
              value={draft.baseCurrencyCode}
              onChange={(val) => updateDraft('baseCurrencyCode', val)}
              options={[
                { value: 'LKR', label: 'Sri Lankan Rupee — LKR (Rs.)' },
                { value: 'USD', label: 'US Dollar — USD ($)' },
                { value: 'GBP', label: 'British Pound — GBP (£)' },
                { value: 'EUR', label: 'Euro — EUR (€)' },
              ]}
            />
            <SelectInput
              label="Time Zone"
              value={draft.timeZone}
              onChange={(val) => updateDraft('timeZone', val)}
              options={[
                { value: 'Asia/Colombo (UTC +05:30)', label: 'Asia/Colombo (UTC +05:30)' },
                { value: 'Asia/Singapore (UTC +08:00)', label: 'Asia/Singapore (UTC +08:00)' },
                { value: 'Europe/London (UTC +00:00)', label: 'Europe/London (UTC +00:00)' },
                { value: 'America/New_York (UTC -05:00)', label: 'America/New_York (UTC -05:00)' },
              ]}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export const ProfileSubscriptionCard: React.FC<{
  entitlements: SubscriptionEntitlementsDto | null;
  liveConnected: boolean;
  onManagePlan: () => void;
}> = ({ entitlements, liveConnected, onManagePlan }) => {
  const status = entitlements?.status ?? 'FREE';
  const planName =
    entitlements?.planName?.replace(' (Offline Fallback)', '') ?? 'Aura Free';
  const aiQuota = entitlements?.features?.ai_copilot_queries;
  const smsAllowed = entitlements?.features?.sms_auto_sync?.allowed ?? false;
  const promoAllowed = entitlements?.features?.bucket_promo_matcher?.allowed ?? false;

  const badgeTone: 'green' | 'blue' | 'orange' | 'red' | 'neutral' =
    status === 'ACTIVE'
      ? 'green'
      : status === 'TRIALING'
      ? 'blue'
      : status === 'GRACE_PERIOD'
      ? 'orange'
      : status === 'SUSPENDED'
      ? 'red'
      : 'neutral';

  const validityHeadline = entitlements?.inGracePeriod
    ? `${entitlements.daysLeftInGrace} day(s) left`
    : entitlements?.inTrial
    ? `${entitlements.daysLeftInTrial} day(s) left`
    : entitlements?.currentPeriodEnd
    ? new Date(entitlements.currentPeriodEnd).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : 'Free Forever';

  const validitySub = entitlements?.inGracePeriod
    ? 'Grace period active — renew to keep access'
    : entitlements?.inTrial
    ? 'Free trial period active'
    : entitlements?.currentPeriodEnd
    ? 'Next renewal / period end'
    : 'Upgrade anytime for Pro AI & SMS sync';

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2 flex-wrap">
          <Crown className="w-4 h-4 text-[#007AFF]" />
          <span>My Subscription</span>
          <Badge tone={badgeTone}>{status}</Badge>
          {liveConnected && <Badge tone="green">Live</Badge>}
        </span>
      }
      subtitle="Your current Aura Wealth plan, validity, and unlocked features"
      headerRight={
        <Button variant="subtle" size="xs" onClick={onManagePlan}>
          Manage Plan →
        </Button>
      }
      className="animate-spring-in"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Active Plan & Renewal / Trial / Grace */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Current Plan
          </div>
          <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {planName}
          </div>
          <div
            className={`text-[11px] font-semibold ${
              entitlements?.inGracePeriod
                ? 'text-[#D97706]'
                : entitlements?.inTrial
                ? 'text-[#007AFF]'
                : 'text-[#34C759]'
            }`}
          >
            {validityHeadline} • {validitySub}
          </div>
        </div>

        {/* AI CoPilot Quota */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            AI CoPilot Quota
          </div>
          <div className="text-sm font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
            {!aiQuota || aiQuota.limit === -1
              ? 'Unlimited'
              : `${aiQuota.used} / ${aiQuota.limit} used`}
          </div>
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            {!aiQuota || aiQuota.limit === -1
              ? 'Full Pro AI insights & chat'
              : `${aiQuota.remaining ?? 0} chats remaining this month`}
          </div>
        </div>

        {/* Smart Features Status */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Smart Automations
          </div>
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            {smsAllowed && promoAllowed ? 'All Pro Features On' : 'Standard Free Tier'}
          </div>
          <div
            className={`text-[11px] font-semibold ${
              smsAllowed ? 'text-[#34C759]' : 'text-[#8E8E93]'
            }`}
          >
            {smsAllowed ? 'Bank SMS Sync + Promo AI active' : 'Upgrade for Bank SMS & Promo AI'}
          </div>
        </div>
      </div>
    </Card>
  );
};

export const ProfileKycCard: React.FC<{ draft: UserSettingsDto }> = ({ draft }) => {
  return (
    <Card
      title="Identity Check (KYC Tier 3)"
      subtitle="Verified for Central Bank of Sri Lanka & local compliance rules"
      headerRight={
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF9EE] text-[#34C759] text-[11px] font-bold uppercase tracking-wide shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" />
          <span>{draft.kycVerified ? 'FULLY VERIFIED' : 'PENDING CHECK'}</span>
        </span>
      }
      className="animate-spring-in"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* NIC Number */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            NIC Number
          </div>
          <div className="text-sm font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
            {draft.nicNumber}
          </div>
          <div className="text-[11px] font-semibold text-[#34C759]">Verified via DRP LK</div>
        </div>

        {/* CSE Broker Account */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            CSE Broker Account
          </div>
          <div className="text-sm font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
            {draft.cdsBrokerAccount}
          </div>
          <div className="text-[11px] font-semibold text-[#007AFF]">Live Stock Sync Active</div>
        </div>

        {/* Annual Wealth Limit */}
        <div
          className="p-3.5 rounded-xl border space-y-1"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div
            className="text-[10px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-tertiary)' }}
          >
            Annual Wealth Limit
          </div>
          <div className="text-sm font-bold mono-nums" style={{ color: 'var(--text-primary)' }}>
            {draft.baseCurrencyCode} {draft.annualWealthCapLkr.toLocaleString('en-US')}
          </div>
          <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
            Tier 3 High-Limit Max
          </div>
        </div>
      </div>
    </Card>
  );
};
