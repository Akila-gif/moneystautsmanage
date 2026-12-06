import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Coins,
  Copy,
  Globe,
  KeyRound,
  MessageSquareText,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Wifi,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { SEED_USER_SETTINGS } from '../../services/api/mockSeedData';
import type {
  AppConfigurationDto,
  CurrencyFormatStyle,
  FinancialHandlingConfigDto,
  UserSettingsDto,
} from '../../types/domain';
import {
  Badge,
  Button,
  Card,
  ChipSelector,
  PageHeader,
  SegmentedControl,
  SelectInput,
  SettingRow,
  SwitchToggle,
  TextInput,
} from '../../components/common';

type ConfigSectionTab = 'sms' | 'currency' | 'general';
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
  if (/iPhone|iPad|iPod/i.test(ua)) return { label: 'iPhone / iOS Detected', phoneTab: 'ios' };
  if (/Android/i.test(ua)) return { label: 'Android Device Detected', phoneTab: 'android' };
  if (/Macintosh/i.test(ua)) return { label: 'macOS Desktop', phoneTab: 'ios' };
  if (/Windows/i.test(ua)) return { label: 'Windows PC', phoneTab: 'android' };
  return { label: 'Web Browser', phoneTab: 'ios' };
}

export const ConfigurationPage: React.FC = () => {
  const {
    userSettings,
    saveUserSettings,
    simulateIncomingSms,
    pushToast,
  } = useAuraApp();

  const detected = useMemo(() => detectCurrentPlatform(), []);
  const [sectionTab, setSectionTab] = useState<ConfigSectionTab>('sms');
  const [phoneTab, setPhoneTab] = useState<PhonePlatformTab>(detected.phoneTab);

  // Merge safely with seed defaults in case older localStorage exists
  const normalizedSaved = useMemo<UserSettingsDto>(
    () => ({
      ...SEED_USER_SETTINGS,
      ...userSettings,
      appConfig: {
        ...SEED_USER_SETTINGS.appConfig,
        ...(userSettings.appConfig ?? {}),
        fxRatesToLkr: {
          ...SEED_USER_SETTINGS.appConfig.fxRatesToLkr,
          ...(userSettings.appConfig?.fxRatesToLkr ?? {}),
        },
      },
      financialHandling: {
        ...SEED_USER_SETTINGS.financialHandling,
        ...(userSettings.financialHandling ?? {}),
      },
    }),
    [userSettings]
  );

  const [draft, setDraft] = useState<UserSettingsDto>(normalizedSaved);
  const [saving, setSaving] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newSenderInput, setNewSenderInput] = useState('');

  useEffect(() => {
    setDraft(normalizedSaved);
  }, [normalizedSaved]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(normalizedSaved),
    [draft, normalizedSaved]
  );

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:5173';

  const iosWebhookPostUrl = `${origin}/api/notifications`;
  const iosWebhookQuickUrl = `${origin}/api/notifications?source=iPhone+Shortcut&token=${encodeURIComponent(
    draft.appConfig.iosShortcutSecret
  )}&text=`;

  const iosJsonBodyExample = JSON.stringify(
    {
      source: 'iPhone Shortcut',
      token: draft.appConfig.iosShortcutSecret,
      text: '<Shortcut Input: Bank SMS Text>',
    },
    null,
    2
  );

  const updateAppConfig = <K extends keyof AppConfigurationDto>(
    key: K,
    value: AppConfigurationDto[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      appConfig: {
        ...prev.appConfig,
        [key]: value,
      },
    }));
  };

  const updateHandling = <K extends keyof FinancialHandlingConfigDto>(
    key: K,
    value: FinancialHandlingConfigDto[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      financialHandling: {
        ...prev.financialHandling,
        [key]: value,
      },
    }));
  };

  const updateFxRate = (code: keyof AppConfigurationDto['fxRatesToLkr'], raw: string) => {
    const val = Number.parseFloat(raw);
    updateAppConfig('fxRatesToLkr', {
      ...draft.appConfig.fxRatesToLkr,
      [code]: Number.isFinite(val) && val > 0 ? val : 0,
    });
  };

  const handleCopy = (key: string, text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
    pushToast('Copied', `${label} copied to clipboard.`);
  };

  const handleRegenerateSecret = () => {
    const rand = Math.floor(1000 + Math.random() * 9000);
    updateAppConfig('iosShortcutSecret', `AURA-IOS-${rand}`);
    pushToast('New Key Generated', 'Click Save Configuration to activate your new iPhone Shortcut key.', 'info');
  };

  const handleTestPhoneSms = async (platform: PhonePlatformTab) => {
    setTestingWebhook(true);
    try {
      // Send a live ping to the local/ngrok notification bridge middleware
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
        // Offline/static build fallback continues cleanly below
      }
      await simulateIncomingSms();
    } finally {
      setTestingWebhook(false);
    }
  };

  const toggleSender = (sender: string) => {
    const current = draft.appConfig.monitoredSmsSenders;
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
    if (!draft.appConfig.monitoredSmsSenders.includes(clean)) {
      updateAppConfig('monitoredSmsSenders', [...draft.appConfig.monitoredSmsSenders, clean]);
    }
    setNewSenderInput('');
  };

  const handleRefreshReferenceRates = () => {
    updateAppConfig('fxRatesToLkr', {
      USD: 298.5,
      GBP: 382.0,
      EUR: 324.0,
      AUD: 196.0,
    });
    pushToast('Reference Rates Loaded', 'Updated LKR reference rates (USD, GBP, EUR, AUD).', 'info');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveUserSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = () => {
    setDraft(normalizedSaved);
    pushToast('Changes Undone', 'Restored your last saved configuration.', 'info');
  };

  // Live FX sample preview (USD 20 subscription -> LKR with card markup)
  const sampleUsd = 20;
  const sampleLkrWithMarkup =
    sampleUsd *
    (draft.appConfig.fxRatesToLkr.USD || 298.5) *
    (1 + (draft.appConfig.cardFxMarkupPct || 0) / 100);

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Configuration"
        title="App Configuration"
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="blue" dot>
              <Smartphone className="w-3 h-3" />
              <span>{detected.label}</span>
            </Badge>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!isDirty}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              onClick={() => void handleSave()}
            >
              Save Changes
            </Button>
          </div>
        }
      />

      {/* Centered Section Switcher */}
      <div className="flex justify-center">
        <SegmentedControl<ConfigSectionTab>
          value={sectionTab}
          onChange={setSectionTab}
          size="md"
          options={[
            {
              value: 'sms',
              label: 'Phone SMS Setup',
              icon: <MessageSquareText className="w-3.5 h-3.5" />,
            },
            {
              value: 'currency',
              label: 'Currency & Rates',
              icon: <Coins className="w-3.5 h-3.5" />,
            },
            {
              value: 'general',
              label: 'General & Alerts',
              icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
            },
          ]}
        />
      </div>

      {/* ================================================================= */}
      {/* TAB 1: PHONE SMS AUTO-CAPTURE (iPHONE SHORTCUTS vs ANDROID DIRECT) */}
      {/* ================================================================= */}
      {sectionTab === 'sms' && (
        <div key="cfg-sms" className="space-y-5 animate-spring-in">
          <Card
            title={
              <span className="inline-flex items-center gap-2">
                <Smartphone className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
                <span>Phone SMS Auto-Capture Setup</span>
              </span>
            }
            subtitle="Choose your phone type: iPhone uses Apple Shortcuts automation; Android uses direct SMS & notification permission"
            headerRight={
              <SegmentedControl<PhonePlatformTab>
                value={phoneTab}
                onChange={setPhoneTab}
                options={[
                  { value: 'ios', label: 'iPhone (iOS Shortcuts)' },
                  { value: 'android', label: 'Android (Direct Access)' },
                ]}
              />
            }
            className="space-y-4"
          >
            {/* iPHONE (iOS SHORTCUTS) SETUP */}
            {phoneTab === 'ios' ? (
              <div className="space-y-4 animate-spring-in">
                <SettingRow
                  leading={
                    <div className="w-10 h-10 rounded-xl bg-[#1C1C1E] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                      iOS
                    </div>
                  }
                  title="iPhone Apple Shortcuts Bridge"
                  badge={
                    <Badge tone={draft.appConfig.iosShortcutEnabled ? 'green' : 'neutral'}>
                      {draft.appConfig.iosShortcutEnabled ? 'READY' : 'OFF'}
                    </Badge>
                  }
                  subtitle="Apple restricts direct SMS reading on iPhone — iOS Shortcuts forwards bank alerts cleanly in 1 second"
                  trailing={
                    <SwitchToggle
                      checked={draft.appConfig.iosShortcutEnabled}
                      onChange={(val) => updateAppConfig('iosShortcutEnabled', val)}
                      ariaLabel="Toggle iPhone Shortcuts Bridge"
                    />
                  }
                />

                {/* Live Webhook Endpoint Box */}
                <div
                  className="p-4 rounded-2xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      Your Live iPhone Shortcut Webhook URL
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="xs"
                        leftIcon={copiedKey === 'post' ? <Check className="w-3 h-3 text-[#34C759]" /> : <Copy className="w-3 h-3" />}
                        onClick={() => handleCopy('post', iosWebhookPostUrl, 'POST Webhook URL')}
                      >
                        {copiedKey === 'post' ? 'Copied' : 'Copy POST URL'}
                      </Button>
                      <Button
                        variant="subtle"
                        size="xs"
                        loading={testingWebhook}
                        leftIcon={<Wifi className="w-3 h-3" />}
                        onClick={() => void handleTestPhoneSms('ios')}
                      >
                        Test iPhone Ping
                      </Button>
                    </div>
                  </div>

                  <div
                    className="p-2.5 rounded-xl border mono-nums text-xs break-all select-all"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    {iosWebhookPostUrl}
                  </div>

                  {/* Secret Key + Quick GET URL */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <TextInput
                      label="Shortcut Security Key"
                      value={draft.appConfig.iosShortcutSecret}
                      onChange={(e) => updateAppConfig('iosShortcutSecret', e.target.value)}
                      monospace
                      rightAdornment={
                        <button
                          type="button"
                          onClick={handleRegenerateSecret}
                          className="text-[10px] font-bold text-[#007AFF] hover:underline px-1.5"
                          title="Generate New Key"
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
                          Quick GET Link (Simple Shortcut Option)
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

                  {/* JSON Body Sample for POST */}
                  <details className="text-xs">
                    <summary
                      className="cursor-pointer font-semibold select-none inline-flex items-center gap-1.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#007AFF]" />
                      <span>View JSON Body for iPhone Shortcuts (POST Method)</span>
                    </summary>
                    <div className="relative mt-2">
                      <pre
                        className="p-3 rounded-xl border mono-nums text-[11px] overflow-x-auto"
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
                        className="absolute top-2 right-2"
                        onClick={() => handleCopy('json', iosJsonBodyExample, 'JSON Body')}
                      >
                        {copiedKey === 'json' ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                  </details>
                </div>

                {/* Clear 4-Step iPhone Setup Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    {
                      step: '1',
                      title: 'Open Shortcuts App',
                      desc: 'Open Apple Shortcuts on your iPhone → tap Automation → tap +.',
                    },
                    {
                      step: '2',
                      title: 'Pick Message Trigger',
                      desc: 'Choose Message → add sender or word (e.g. ComBank, HNB, Koko) → select Run Immediately.',
                    },
                    {
                      step: '3',
                      title: 'Add URL Action',
                      desc: 'Add "Get Contents of URL" → paste your Webhook URL → set Method POST with Shortcut Input.',
                    },
                    {
                      step: '4',
                      title: 'Silent Auto-Sync',
                      desc: 'Turn off "Notify When Run" — every bank SMS logs into Aura Wealth automatically.',
                    },
                  ].map((s) => (
                    <div
                      key={s.step}
                      className="p-3.5 rounded-2xl border space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      <span
                        className="w-6 h-6 rounded-full text-white text-xs font-extrabold flex items-center justify-center"
                        style={{ backgroundColor: 'var(--accent-primary, #007AFF)' }}
                      >
                        {s.step}
                      </span>
                      <div className="text-xs font-bold pt-0.5" style={{ color: 'var(--text-primary)' }}>
                        {s.title}
                      </div>
                      <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {s.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* ANDROID DIRECT ACCESS SETUP */
              <div className="space-y-3.5 animate-spring-in">
                <div
                  className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#34C759] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                      APK
                    </div>
                    <div>
                      <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        Android Direct Permission Mode (No Extra App Needed)
                      </div>
                      <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        When installed on Android (Play Store / Capacitor APK), Aura Wealth reads bank SMS and push alerts directly with your permission — everything is parsed privately on your phone.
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
                    Test Android Capture
                  </Button>
                </div>

                <SettingRow
                  title="Direct SMS Permission (READ_SMS / RECEIVE_SMS)"
                  badge={
                    <Badge tone={draft.appConfig.androidDirectSmsPermission ? 'green' : 'orange'}>
                      {draft.appConfig.androidDirectSmsPermission ? 'GRANTED' : 'OFF'}
                    </Badge>
                  }
                  subtitle="Reads incoming ComBank, Sampath, HNB, NTB, and Koko SMS alerts directly on Android"
                  trailing={
                    <SwitchToggle
                      checked={draft.appConfig.androidDirectSmsPermission}
                      onChange={(val) => updateAppConfig('androidDirectSmsPermission', val)}
                      ariaLabel="Toggle Android Direct SMS Permission"
                    />
                  }
                />

                <SettingRow
                  title="App Notification Access (NotificationListenerService)"
                  badge={
                    <Badge tone={draft.appConfig.androidNotificationListener ? 'green' : 'neutral'}>
                      {draft.appConfig.androidNotificationListener ? 'ACTIVE' : 'OFF'}
                    </Badge>
                  }
                  subtitle="Captures push notifications from FriMi, Genie, Uber, PickMe & banking apps even without SMS"
                  trailing={
                    <SwitchToggle
                      checked={draft.appConfig.androidNotificationListener}
                      onChange={(val) => updateAppConfig('androidNotificationListener', val)}
                      ariaLabel="Toggle Android Notification Listener"
                    />
                  }
                />

                <SettingRow
                  title="Unrestricted Background Battery Mode"
                  subtitle="Keeps instant SMS and OTP capture running reliably when your phone screen is locked"
                  trailing={
                    <SwitchToggle
                      checked={draft.appConfig.androidBackgroundUnrestricted}
                      onChange={(val) => updateAppConfig('androidBackgroundUnrestricted', val)}
                      ariaLabel="Toggle Unrestricted Background Mode"
                    />
                  }
                />
              </div>
            )}

            {/* Shared: Monitored Bank & App Sender Filter List */}
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                    Allowed Bank &amp; App Senders ({draft.appConfig.monitoredSmsSenders.length} active)
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    Only messages from these banks and apps are read — personal chats are ignored for your privacy.
                  </div>
                </div>
                <Badge tone="green">
                  <ShieldCheck className="w-3 h-3" /> Private Filter
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...DEFAULT_SENDERS, ...draft.appConfig.monitoredSmsSenders])).map(
                  (sender) => {
                    const active = draft.appConfig.monitoredSmsSenders.includes(sender);
                    return (
                      <button
                        key={sender}
                        type="button"
                        onClick={() => toggleSender(sender)}
                        className="px-2.5 py-1 rounded-xl border text-xs font-semibold apple-spring apple-press"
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
                  }
                )}
              </div>

              <form onSubmit={handleAddCustomSender} className="flex gap-2 max-w-sm">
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
          </Card>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: CURRENCY & EXCHANGE RATES CONFIGURATION                     */}
      {/* ================================================================= */}
      {sectionTab === 'currency' && (
        <div key="cfg-currency" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-spring-in">
          <Card
            className="lg:col-span-7 space-y-4"
            title={
              <span className="inline-flex items-center gap-2">
                <Coins className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
                <span>Main Currency &amp; Formatting</span>
              </span>
            }
            subtitle="Set your home currency, card FX fee, and how numbers appear across the app"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <SelectInput<UserSettingsDto['baseCurrencyCode']>
                label="Main Currency"
                value={draft.baseCurrencyCode}
                onChange={(val) => setDraft((prev) => ({ ...prev, baseCurrencyCode: val }))}
                options={[
                  { value: 'LKR', label: 'Sri Lankan Rupee — LKR (Rs.)' },
                  { value: 'USD', label: 'US Dollar — USD ($)' },
                  { value: 'GBP', label: 'British Pound — GBP (£)' },
                  { value: 'EUR', label: 'Euro — EUR (€)' },
                ]}
              />

              <SelectInput<CurrencyFormatStyle>
                label="Number Display Style"
                value={draft.appConfig.currencyFormatStyle}
                onChange={(val) => updateAppConfig('currencyFormatStyle', val)}
                options={[
                  { value: 'Rs. 12,500.00', label: 'Rs. 12,500.00 (Standard)' },
                  { value: 'LKR 12,500.00', label: 'LKR 12,500.00 (Bank Style)' },
                  { value: 'Rs. 12.5k', label: 'Rs. 12.5k (Short Compact)' },
                ]}
              />
            </div>

            <SettingRow
              title="Auto-Convert Foreign Card Spends to LKR"
              subtitle="Automatically convert USD, GBP, EUR, and AUD card alerts (Spotify, Netflix, Apple, AWS) into LKR"
              trailing={
                <SwitchToggle
                  checked={draft.financialHandling.autoConvertFxToLkr}
                  onChange={(val) => updateHandling('autoConvertFxToLkr', val)}
                  ariaLabel="Toggle Foreign Currency Auto-Convert"
                />
              }
            />

            <SettingRow
              title="Bank Card Foreign Fee / Stamp Duty (%)"
              subtitle="Sri Lankan banks typically add 2.5%–3.5% on foreign currency card charges"
              trailing={
                <div className="w-28">
                  <TextInput
                    type="number"
                    min={0}
                    max={15}
                    step={0.1}
                    value={String(draft.appConfig.cardFxMarkupPct)}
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

            {/* Live FX Preview Calculation */}
            <div
              className="p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>
                Example: <strong>USD {sampleUsd}.00</strong> card spend (+{draft.appConfig.cardFxMarkupPct}% bank fee)
              </span>
              <strong className="mono-nums text-sm text-[#34C759]">
                ≈ Rs. {sampleLkrWithMarkup.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
          </Card>

          <Card
            className="lg:col-span-5 space-y-4"
            title={
              <span className="inline-flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#34C759]" />
                <span>Exchange Rates to LKR</span>
              </span>
            }
            subtitle="Used for offline & instant foreign card conversion"
            headerRight={
              <Button
                variant="secondary"
                size="xs"
                leftIcon={<RefreshCw className="w-3 h-3" />}
                onClick={handleRefreshReferenceRates}
              >
                Reset Rates
              </Button>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(['USD', 'GBP', 'EUR', 'AUD'] as const).map((code) => (
                <TextInput
                  key={code}
                  label={`1 ${code} in LKR`}
                  type="number"
                  step={0.5}
                  min={1}
                  value={String(draft.appConfig.fxRatesToLkr[code])}
                  onChange={(e) => updateFxRate(code, e.target.value)}
                  rightAdornment={
                    <span className="text-[10px] font-bold mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      LKR
                    </span>
                  }
                  monospace
                />
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: GENERAL, CYCLE, TAX & PRIVACY CONFIGURATION                 */}
      {/* ================================================================= */}
      {sectionTab === 'general' && (
        <div key="cfg-general" className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start animate-spring-in">
          <Card
            className="lg:col-span-6 space-y-4"
            title={
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
                <span>Budget Cycle, Tax &amp; Time Zone</span>
              </span>
            }
            subtitle="Match your salary date, Sri Lanka VAT rate, and local time"
          >
            <ChipSelector<AppConfigurationDto['budgetResetDay']>
              label="Monthly Budget Reset Day"
              value={draft.appConfig.budgetResetDay}
              onChange={(val) => updateAppConfig('budgetResetDay', val)}
              options={[
                { value: '1', label: '1st of Month' },
                { value: '25', label: '25th (Salary Day)' },
                { value: '28', label: '28th' },
                { value: 'last', label: 'Last Day' },
              ]}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <TextInput
                label="Default Tax / VAT Rate (%)"
                type="number"
                min={0}
                max={30}
                value={String(draft.appConfig.defaultVatPct)}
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
                onChange={(val) => setDraft((prev) => ({ ...prev, timeZone: val }))}
                options={[
                  { value: 'Asia/Colombo (UTC +05:30)', label: 'Asia/Colombo (UTC +05:30)' },
                  { value: 'Asia/Singapore (UTC +08:00)', label: 'Asia/Singapore (UTC +08:00)' },
                  { value: 'Europe/London (UTC +00:00)', label: 'Europe/London (UTC +00:00)' },
                  { value: 'America/New_York (UTC -05:00)', label: 'America/New_York (UTC -05:00)' },
                ]}
              />
            </div>

            <SettingRow
              title="Card & Koko Due Reminders"
              subtitle="Warn me before monthly credit card or Koko installment due dates"
              trailing={
                <SelectInput<FinancialHandlingConfigDto['dueReminderDays']>
                  value={draft.financialHandling.dueReminderDays}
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
          </Card>

          <Card
            className="lg:col-span-6 space-y-3"
            title={
              <span className="inline-flex items-center gap-2">
                <BellRing className="w-4 h-4 text-[#FF9500]" />
                <span>Smart Alerts &amp; Privacy Controls</span>
              </span>
            }
            subtitle="Control notifications, receipt matching, and balance privacy"
          >
            <SettingRow
              title="Instant Budget Limit Warnings"
              subtitle="Notify immediately when any monthly spending category goes past 85%"
              trailing={
                <SwitchToggle
                  checked={draft.appConfig.instantBudgetAlerts}
                  onChange={(val) => updateAppConfig('instantBudgetAlerts', val)}
                  ariaLabel="Toggle Instant Budget Warnings"
                />
              }
            />

            <SettingRow
              title="Auto-Match SMS with Scanned Bills"
              subtitle="Link paper receipts scanned via camera with matching ComBank/HNB SMS alerts"
              trailing={
                <SwitchToggle
                  checked={draft.appConfig.autoMatchSmsWithReceipts}
                  onChange={(val) => updateAppConfig('autoMatchSmsWithReceipts', val)}
                  ariaLabel="Toggle Auto-Match SMS with Receipts"
                />
              }
            />

            <SettingRow
              title="Hide Balances on App Open (Privacy Mode)"
              subtitle="Blur LKR totals when opening the app in public places until tapped"
              trailing={
                <SwitchToggle
                  checked={draft.appConfig.maskBalancesOnLaunch}
                  onChange={(val) => updateAppConfig('maskBalancesOnLaunch', val)}
                  ariaLabel="Toggle Mask Balances on Launch"
                />
              }
            />
          </Card>
        </div>
      )}

      {/* Bottom Save / Undo Action Bar */}
      <Card padding="sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {isDirty ? (
              <>
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF9500] animate-pulse shrink-0" />
                <span>You have unsaved configuration changes.</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" />
                <span>All configuration settings are saved on your device and ready for REST sync.</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" disabled={!isDirty} onClick={handleUndo}>
              Undo Changes
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!isDirty}
              leftIcon={<Save className="w-3.5 h-3.5" />}
              onClick={() => void handleSave()}
            >
              Save Configuration
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
