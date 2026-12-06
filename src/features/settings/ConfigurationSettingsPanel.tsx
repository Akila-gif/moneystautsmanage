import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  MessageSquareText,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Wifi,
} from 'lucide-react';
import { SEED_USER_SETTINGS } from '../../services/api/mockSeedData';
import { downloadAppleShortcutFile } from '../../services/shortcuts/appleShortcutGenerator';
import type {
  AppConfigurationDto,
  CurrencyFormatStyle,
  FinancialHandlingConfigDto,
  UserSettingsDto,
} from '../../types/domain';
import {
  Badge,
  Button,
  ChipSelector,
  SegmentedControl,
  SelectInput,
  SettingRow,
  SwitchToggle,
  TextInput,
} from '../../components/common';

type ConfigSubTab = 'sms' | 'currency' | 'general';
type PhonePlatformTab = 'ios' | 'android';

const DEFAULT_SENDERS = [
  'ComBank',
  'Sampath',
  'HNB',
  'NTB',
  'BOC',
  'Seylan',
  'Koko',
  'Mintpay',
  'FriMi',
  'Uber',
  'PickMe',
  'Keells',
  'Cargills',
];

function detectCurrentPlatform(): { label: string; phoneTab: PhonePlatformTab } {
  if (typeof navigator === 'undefined') {
    return { label: 'Desktop Browser', phoneTab: 'ios' };
  }
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return { label: 'iPhone / iOS', phoneTab: 'ios' };
  if (/Android/i.test(ua)) return { label: 'Android', phoneTab: 'android' };
  if (/Macintosh/i.test(ua)) return { label: 'macOS', phoneTab: 'ios' };
  if (/Windows/i.test(ua)) return { label: 'Windows PC', phoneTab: 'android' };
  return { label: 'Web', phoneTab: 'ios' };
}

export interface ConfigurationSettingsPanelProps {
  draft: UserSettingsDto;
  updateDraft: <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => void;
  onTestSms: () => Promise<void>;
  onNotify: (title: string, message: string, tone?: 'success' | 'info' | 'error') => void;
}

export const ConfigurationSettingsPanel: React.FC<ConfigurationSettingsPanelProps> = ({
  draft,
  updateDraft,
  onTestSms,
  onNotify,
}) => {
  const detected = useMemo(() => detectCurrentPlatform(), []);
  const [subTab, setSubTab] = useState<ConfigSubTab>('sms');
  const [phoneTab, setPhoneTab] = useState<PhonePlatformTab>(detected.phoneTab);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newSenderInput, setNewSenderInput] = useState('');
  const [icloudShortcutUrl, setIcloudShortcutUrl] = useState('');

  const appConfig: AppConfigurationDto = {
    ...SEED_USER_SETTINGS.appConfig,
    ...(draft.appConfig ?? {}),
    fxRatesToLkr: {
      ...SEED_USER_SETTINGS.appConfig.fxRatesToLkr,
      ...(draft.appConfig?.fxRatesToLkr ?? {}),
    },
  };

  const handling: FinancialHandlingConfigDto = {
    ...SEED_USER_SETTINGS.financialHandling,
    ...(draft.financialHandling ?? {}),
  };

  const updateAppConfig = <K extends keyof AppConfigurationDto>(
    key: K,
    value: AppConfigurationDto[K]
  ) => {
    updateDraft('appConfig', { ...appConfig, [key]: value });
  };

  const updateHandling = <K extends keyof FinancialHandlingConfigDto>(
    key: K,
    value: FinancialHandlingConfigDto[K]
  ) => {
    updateDraft('financialHandling', { ...handling, [key]: value });
  };

  const updateFxRate = (code: keyof AppConfigurationDto['fxRatesToLkr'], raw: string) => {
    const val = Number.parseFloat(raw);
    updateAppConfig('fxRatesToLkr', {
      ...appConfig.fxRatesToLkr,
      [code]: Number.isFinite(val) && val > 0 ? val : 0,
    });
  };

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173';

  const iosWebhookPostUrl = `${origin}/api/notifications`;
  const iosWebhookQuickUrl = `${origin}/api/notifications?source=iPhone+Shortcut&token=${encodeURIComponent(
    appConfig.iosShortcutSecret
  )}&text=`;

  const iosJsonBodyExample = JSON.stringify(
    {
      source: 'iPhone Shortcut',
      token: appConfig.iosShortcutSecret,
      text: '<Shortcut Input: Bank SMS Text>',
    },
    null,
    2
  );

  const handleCopy = (key: string, text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
    onNotify('Copied', `${label} copied to clipboard.`);
  };

  const handleRegenerateSecret = () => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    updateAppConfig('iosShortcutSecret', `AURA-IOS-${rand}`);
    onNotify('New Key Ready', 'Click Save Settings to activate your new iPhone Shortcut key.', 'info');
  };

  const handleTestPhoneSms = async (platform: PhonePlatformTab) => {
    setTestingWebhook(true);
    try {
      try {
        await fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            source: platform === 'ios' ? 'iPhone Shortcut Test' : 'Android Direct SMS Listener',
            text:
              platform === 'ios'
                ? 'ComBank Alert: Card 4821 paid LKR 1,850.00 at KEELLS SUPER via iPhone Shortcut'
                : 'ComBank Alert: Card 4821 paid LKR 650.00 at PICKME RIDE via Android SMS Access',
          }),
        });
      } catch {
        // Offline/static fallback continues cleanly
      }
      await onTestSms();
    } finally {
      setTestingWebhook(false);
    }
  };

  const toggleSender = (sender: string) => {
    const current = appConfig.monitoredSmsSenders;
    const exists = current.includes(sender);
    updateAppConfig(
      'monitoredSmsSenders',
      exists ? current.filter((s) => s !== sender) : [...current, sender]
    );
  };

  const handleAddCustomSender = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newSenderInput.trim();
    if (!clean) return;
    if (!appConfig.monitoredSmsSenders.includes(clean)) {
      updateAppConfig('monitoredSmsSenders', [...appConfig.monitoredSmsSenders, clean]);
    }
    setNewSenderInput('');
  };

  const handleRefreshRates = () => {
    updateAppConfig('fxRatesToLkr', { USD: 298.5, GBP: 382.0, EUR: 324.0, AUD: 196.0 });
    onNotify('Reference Rates Restored', 'Updated USD, GBP, EUR, and AUD rates to LKR.', 'info');
  };

  const handleDownloadShortcut = () => {
    downloadAppleShortcutFile({
      webhookUrl: iosWebhookPostUrl,
      securityToken: appConfig.iosShortcutSecret,
      shortcutName: 'Aura Bank SMS Sync',
    });
    onNotify(
      'Shortcut File Generated',
      'Downloaded Aura-Bank-SMS-Sync.shortcut. Sign via macOS (`shortcuts sign`) or host as an iCloud Shortcut link for iOS 15+.',
      'info'
    );
  };

  const handleOpenShortcutsApp = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(iosWebhookPostUrl);
    }
    onNotify('URL Copied', 'Copied Webhook URL & opening Apple Shortcuts app...', 'info');
    window.location.href = 'shortcuts://';
  };

  const handleInstallIcloudShortcut = () => {
    const clean = icloudShortcutUrl.trim();
    if (!clean.startsWith('https://www.icloud.com/shortcuts/')) {
      onNotify(
        'Enter iCloud Shortcut Link',
        'Paste your signed iCloud link starting with https://www.icloud.com/shortcuts/...',
        'error'
      );
      return;
    }
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(iosWebhookPostUrl);
    }
    window.open(clean, '_blank', 'noopener,noreferrer');
  };

  const sampleUsd = 20;
  const sampleLkrWithMarkup =
    sampleUsd * (appConfig.fxRatesToLkr.USD || 298.5) * (1 + (appConfig.cardFxMarkupPct || 0) / 100);

  return (
    <div className="space-y-4 pt-1 min-w-0">
      {/* Sub-Section Switcher */}
      <div className="w-full min-w-0">
        <SegmentedControl<ConfigSubTab>
          fullWidth
          value={subTab}
          onChange={setSubTab}
          options={[
            { value: 'sms', label: 'Phone SMS Setup', icon: <MessageSquareText className="w-3.5 h-3.5" /> },
            { value: 'currency', label: 'Currency & FX', icon: <Coins className="w-3.5 h-3.5" /> },
            { value: 'general', label: 'General & Alerts', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
          ]}
        />
      </div>

      {/* SUB-TAB 1: PHONE SMS AUTO-CAPTURE (iPHONE SHORTCUTS vs ANDROID DIRECT) */}
      {subTab === 'sms' && (
        <div className="space-y-4 animate-spring-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="blue" dot>
              <Smartphone className="w-3 h-3" />
              <span>Detected: {detected.label}</span>
            </Badge>

            <SegmentedControl<PhonePlatformTab>
              value={phoneTab}
              onChange={setPhoneTab}
              options={[
                { value: 'ios', label: 'iPhone (Shortcuts)' },
                { value: 'android', label: 'Android (Direct)' },
              ]}
            />
          </div>

          {phoneTab === 'ios' ? (
            <div className="space-y-3.5 animate-spring-in">
              <SettingRow
                leading={
                  <div className="w-10 h-10 rounded-xl bg-[#1C1C1E] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                    iOS
                  </div>
                }
                title="iPhone Apple Shortcuts Bridge"
                badge={
                  <Badge tone={appConfig.iosShortcutEnabled ? 'green' : 'neutral'}>
                    {appConfig.iosShortcutEnabled ? 'READY' : 'OFF'}
                  </Badge>
                }
                subtitle="Apple blocks direct SMS access on iPhone — iOS Shortcuts forwards bank SMS safely in 1 second"
                trailing={
                  <SwitchToggle
                    checked={appConfig.iosShortcutEnabled}
                    onChange={(val) => updateAppConfig('iosShortcutEnabled', val)}
                    ariaLabel="Toggle iPhone Shortcuts Bridge"
                  />
                }
              />

              {/* Webhook URL & Key */}
              <div
                className="p-3.5 rounded-xl border space-y-3"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    iPhone Shortcut Webhook URL
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      variant="secondary"
                      size="xs"
                      leftIcon={copiedKey === 'post' ? <Check className="w-3 h-3 text-[#34C759]" /> : <Copy className="w-3 h-3" />}
                      onClick={() => handleCopy('post', iosWebhookPostUrl, 'Webhook URL')}
                    >
                      {copiedKey === 'post' ? 'Copied' : 'Copy URL'}
                    </Button>
                    <Button
                      variant="subtle"
                      size="xs"
                      loading={testingWebhook}
                      leftIcon={<Wifi className="w-3 h-3" />}
                      onClick={() => void handleTestPhoneSms('ios')}
                    >
                      Test Ping
                    </Button>
                  </div>
                </div>

                <div
                  className="p-2.5 rounded-lg border mono-nums text-[11px] break-all select-all"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {iosWebhookPostUrl}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Shortcut Security Key"
                    value={appConfig.iosShortcutSecret}
                    onChange={(e) => updateAppConfig('iosShortcutSecret', e.target.value)}
                    monospace
                    rightAdornment={
                      <button
                        type="button"
                        onClick={handleRegenerateSecret}
                        className="text-[10px] font-bold text-[#007AFF] hover:underline px-1"
                      >
                        New Key
                      </button>
                    }
                  />
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        className="text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        Quick GET Link
                      </label>
                      <button
                        type="button"
                        onClick={() => handleCopy('get', iosWebhookQuickUrl, 'Quick GET URL')}
                        className="text-[10px] font-bold text-[#007AFF] hover:underline"
                      >
                        {copiedKey === 'get' ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div
                      className="p-2 rounded-xl border mono-nums text-[11px] truncate"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                      title={iosWebhookQuickUrl}
                    >
                      {iosWebhookQuickUrl}
                    </div>
                  </div>
                </div>

                <details className="text-xs">
                  <summary
                    className="cursor-pointer font-semibold select-none inline-flex items-center gap-1.5"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#007AFF]" />
                    <span>Show iPhone Shortcut Steps &amp; JSON Body</span>
                  </summary>
                  <div className="mt-2.5 space-y-2.5">
                    <ol className="list-decimal list-inside space-y-1 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      <li>Open Apple <strong>Shortcuts</strong> → <strong>Automation</strong> → tap <strong>+</strong>.</li>
                      <li>Choose <strong>Message</strong> → add bank sender/keywords → choose <strong>Run Immediately</strong>.</li>
                      <li>Add <strong>Get Contents of URL</strong> → paste URL above → Method <strong>POST</strong> with JSON below.</li>
                      <li>Turn off <em>Notify When Run</em> for silent automatic tracking.</li>
                    </ol>
                    <div className="relative">
                      <pre
                        className="p-2.5 rounded-lg border mono-nums text-[10px] overflow-x-auto"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {iosJsonBodyExample}
                      </pre>
                      <Button
                        variant="secondary"
                        size="xs"
                        className="absolute top-1.5 right-1.5"
                        onClick={() => handleCopy('json', iosJsonBodyExample, 'JSON Body')}
                      >
                        {copiedKey === 'json' ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                  </div>
                </details>

                {/* Apple Shortcut Generator & 1-Tap iPhone Installer */}
                <div
                  className="pt-3 border-t space-y-3"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      <Sparkles className="w-3.5 h-3.5 text-[#007AFF]" />
                      <span>Generate &amp; Install Apple Shortcut</span>
                    </div>
                    <Badge tone="blue">iOS 15–18 Ready</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="xs"
                      leftIcon={<Download className="w-3.5 h-3.5" />}
                      onClick={handleDownloadShortcut}
                    >
                      Generate .shortcut File
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      onClick={handleOpenShortcutsApp}
                    >
                      Copy URL &amp; Open Shortcuts App
                    </Button>
                  </div>

                  {/* Signed iCloud Link 1-Tap Installer */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <TextInput
                      value={icloudShortcutUrl}
                      onChange={(e) => setIcloudShortcutUrl(e.target.value)}
                      placeholder="Paste signed iCloud link (https://www.icloud.com/shortcuts/...)"
                      monospace
                      className="flex-1"
                    />
                    <Button
                      variant="subtle"
                      size="sm"
                      leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                      onClick={handleInstallIcloudShortcut}
                    >
                      1-Tap iPhone Install
                    </Button>
                  </div>

                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-tertiary)' }}>
                    <strong>Apple iOS 15+ note:</strong> Unsigned <code className="mono-nums">.shortcut</code> files must be signed once on macOS (
                    <code className="mono-nums">shortcuts sign -i Aura-Bank-SMS-Sync.shortcut -o signed.shortcut</code>) or shared as an official iCloud Shortcut link before iPhone will import them. Then create one 10-second <strong>Message Automation → Run Shortcut</strong> trigger on iPhone.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 animate-spring-in">
              <div
                className="p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#34C759] text-white font-bold text-[11px] flex items-center justify-center shrink-0">
                    APK
                  </div>
                  <div>
                    <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      Android Direct Access (No Extra App Needed)
                    </div>
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                      On Android, the app reads bank SMS and app alerts directly with standard Android permission — parsed privately on your phone.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="xs"
                  loading={testingWebhook}
                  leftIcon={<Wifi className="w-3.5 h-3.5" />}
                  onClick={() => void handleTestPhoneSms('android')}
                  className="shrink-0 self-start sm:self-center"
                >
                  Test Android SMS
                </Button>
              </div>

              <SettingRow
                title="Direct SMS Permission (READ_SMS)"
                badge={
                  <Badge tone={appConfig.androidDirectSmsPermission ? 'green' : 'orange'}>
                    {appConfig.androidDirectSmsPermission ? 'GRANTED' : 'OFF'}
                  </Badge>
                }
                subtitle="Reads incoming ComBank, Sampath, HNB, NTB & Koko SMS directly"
                trailing={
                  <SwitchToggle
                    checked={appConfig.androidDirectSmsPermission}
                    onChange={(val) => updateAppConfig('androidDirectSmsPermission', val)}
                    ariaLabel="Toggle Android Direct SMS Permission"
                  />
                }
              />

              <SettingRow
                title="Notification Access (NotificationListenerService)"
                badge={
                  <Badge tone={appConfig.androidNotificationListener ? 'green' : 'neutral'}>
                    {appConfig.androidNotificationListener ? 'ACTIVE' : 'OFF'}
                  </Badge>
                }
                subtitle="Reads FriMi, Genie, Uber, PickMe & banking app push alerts"
                trailing={
                  <SwitchToggle
                    checked={appConfig.androidNotificationListener}
                    onChange={(val) => updateAppConfig('androidNotificationListener', val)}
                    ariaLabel="Toggle Android Notification Listener"
                  />
                }
              />

              <SettingRow
                title="Unrestricted Background Sync"
                subtitle="Keeps instant SMS & OTP capture active while your phone screen is off"
                trailing={
                  <SwitchToggle
                    checked={appConfig.androidBackgroundUnrestricted}
                    onChange={(val) => updateAppConfig('androidBackgroundUnrestricted', val)}
                    ariaLabel="Toggle Background Battery Mode"
                  />
                }
              />
            </div>
          )}

          {/* Allowed Bank & App Senders */}
          <div
            className="p-3.5 rounded-xl border space-y-2.5"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Allowed Bank &amp; App Senders ({appConfig.monitoredSmsSenders.length})
              </span>
              <Badge tone="green">
                <ShieldCheck className="w-3 h-3" /> Personal Chats Ignored
              </Badge>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {Array.from(new Set([...DEFAULT_SENDERS, ...appConfig.monitoredSmsSenders])).map((sender) => {
                const active = appConfig.monitoredSmsSenders.includes(sender);
                return (
                  <button
                    key={sender}
                    type="button"
                    onClick={() => toggleSender(sender)}
                    className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-spring apple-press"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--accent-primary, #007AFF)',
                            borderColor: 'var(--accent-primary, #007AFF)',
                            color: '#FFFFFF',
                          }
                        : {
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border-hairline)',
                            color: 'var(--text-secondary)',
                          }
                    }
                  >
                    {active ? '✓ ' : '+ '}
                    {sender}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleAddCustomSender} className="flex gap-2">
              <TextInput
                value={newSenderInput}
                onChange={(e) => setNewSenderInput(e.target.value)}
                placeholder="Add another sender (e.g. DFCC, Payzy)..."
                className="flex-1"
              />
              <Button type="submit" variant="secondary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
                Add
              </Button>
            </form>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: CURRENCY & EXCHANGE RATES */}
      {subTab === 'currency' && (
        <div className="space-y-3.5 animate-spring-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <SelectInput<CurrencyFormatStyle>
              label="Number Display Style"
              value={appConfig.currencyFormatStyle}
              onChange={(val) => updateAppConfig('currencyFormatStyle', val)}
              options={[
                { value: 'Rs. 12,500.00', label: 'Rs. 12,500.00 (Standard)' },
                { value: 'LKR 12,500.00', label: 'LKR 12,500.00 (Bank Style)' },
                { value: 'Rs. 12.5k', label: 'Rs. 12.5k (Compact)' },
              ]}
            />
          </div>

          <SettingRow
            title="Auto-Convert Foreign Card Spends to LKR"
            subtitle="Converts USD, GBP, EUR & AUD alerts (Spotify, Netflix, Apple, AWS) automatically"
            trailing={
              <SwitchToggle
                checked={handling.autoConvertFxToLkr}
                onChange={(val) => updateHandling('autoConvertFxToLkr', val)}
                ariaLabel="Toggle Foreign Currency Auto-Convert"
              />
            }
          />

          <SettingRow
            title="Bank Card Foreign Fee / Stamp Duty (%)"
            subtitle="Sri Lankan banks typically add 2.5%–3.5% on foreign currency charges"
            trailing={
              <div className="w-24">
                <TextInput
                  type="number"
                  min={0}
                  max={15}
                  step={0.1}
                  value={String(appConfig.cardFxMarkupPct)}
                  onChange={(e) =>
                    updateAppConfig('cardFxMarkupPct', Math.max(0, Number.parseFloat(e.target.value) || 0))
                  }
                  rightAdornment={
                    <span className="text-[10px] font-bold mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      %
                    </span>
                  }
                  monospace
                />
              </div>
            }
          />

          {/* Exchange Rates Box */}
          <div
            className="p-3.5 rounded-xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                Reference Exchange Rates to LKR
              </span>
              <Button
                variant="secondary"
                size="xs"
                leftIcon={<RefreshCw className="w-3 h-3" />}
                onClick={handleRefreshRates}
              >
                Reset Rates
              </Button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(['USD', 'GBP', 'EUR', 'AUD'] as const).map((code) => (
                <TextInput
                  key={code}
                  label={`1 ${code}`}
                  type="number"
                  step={0.5}
                  min={1}
                  value={String(appConfig.fxRatesToLkr[code])}
                  onChange={(e) => updateFxRate(code, e.target.value)}
                  monospace
                />
              ))}
            </div>

            <div
              className="p-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>
                Preview: <strong>USD {sampleUsd}.00</strong> (+{appConfig.cardFxMarkupPct}% fee)
              </span>
              <strong className="mono-nums text-[#34C759]">
                ≈ Rs. {sampleLkrWithMarkup.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: GENERAL, BUDGET CYCLE, TAX & PRIVACY */}
      {subTab === 'general' && (
        <div className="space-y-3.5 animate-spring-in">
          <ChipSelector<AppConfigurationDto['budgetResetDay']>
            label="Monthly Budget Reset Day"
            value={appConfig.budgetResetDay}
            onChange={(val) => updateAppConfig('budgetResetDay', val)}
            options={[
              { value: '1', label: '1st of Month' },
              { value: '25', label: '25th (Salary Day)' },
              { value: '28', label: '28th' },
              { value: 'last', label: 'Last Day' },
            ]}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Default Tax / VAT Rate (%)"
              type="number"
              min={0}
              max={30}
              value={String(appConfig.defaultVatPct)}
              onChange={(e) =>
                updateAppConfig('defaultVatPct', Math.max(0, Number.parseFloat(e.target.value) || 0))
              }
              rightAdornment={
                <span className="text-[10px] font-bold mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                  %
                </span>
              }
              monospace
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

          <SettingRow
            title="Instant Budget Limit Warnings"
            subtitle="Warn immediately when any monthly spending category passes 85%"
            trailing={
              <SwitchToggle
                checked={appConfig.instantBudgetAlerts}
                onChange={(val) => updateAppConfig('instantBudgetAlerts', val)}
                ariaLabel="Toggle Instant Budget Warnings"
              />
            }
          />

          <SettingRow
            title="Auto-Match SMS with Scanned Bills"
            subtitle="Link camera-scanned receipts with matching ComBank/HNB SMS alerts"
            trailing={
              <SwitchToggle
                checked={appConfig.autoMatchSmsWithReceipts}
                onChange={(val) => updateAppConfig('autoMatchSmsWithReceipts', val)}
                ariaLabel="Toggle Auto-Match SMS with Receipts"
              />
            }
          />

          <SettingRow
            title="Hide Balances on App Open (Privacy Mode)"
            subtitle="Blur LKR totals in public places until tapped"
            trailing={
              <SwitchToggle
                checked={appConfig.maskBalancesOnLaunch}
                onChange={(val) => updateAppConfig('maskBalancesOnLaunch', val)}
                ariaLabel="Toggle Privacy Mode"
              />
            }
          />
        </div>
      )}
    </div>
  );
};
