import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Camera,
  ChevronRight,
  CloudUpload,
  RotateCcw,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import type { SettingsTabId, UserSettingsDto } from '../../types/domain';
import {
  Badge,
  Button,
  Card,
  ProgressBar,
  SearchField,
} from '../../components/common';
import { getInitials } from '../../utils/formatters';
import { SETTINGS_GROUPS, SETTINGS_NAV_ITEMS } from './settingsConfig';
import {
  ProfileKycCard,
  ProfileSettingsPanel,
  ProfileSubscriptionCard,
} from './ProfileSettingsPanel';
import { SubscriptionSettingsPanel } from './SubscriptionSettingsPanel';
import { AppearanceSettingsPanel } from './AppearanceSettingsPanel';
import {
  BackupServerSettingsPanel,
  CopilotSettingsPanel,
  ScannerSettingsPanel,
  SecuritySettingsPanel,
} from './SystemSettingsPanels';
import { BankingConnectionsPanel } from './BankingConnectionsPanel';
import { ConfigurationSettingsPanel } from './ConfigurationSettingsPanel';

export type MobileSettingsView = 'menu' | 'detail';

export interface SettingsStudioContentProps {
  mode: 'page' | 'dialog';
  onBack?: () => void;
  initialTab?: SettingsTabId;
  /** Controlled mobile drill-down view (desktop lg+ always renders both panes side-by-side) */
  mobileView?: MobileSettingsView;
  onMobileViewChange?: (view: MobileSettingsView) => void;
  onActiveTabChange?: (tab: SettingsTabId, label: string) => void;
}

export const SettingsStudioContent: React.FC<SettingsStudioContentProps> = ({
  mode,
  onBack,
  initialTab = 'profile',
  mobileView,
  onMobileViewChange,
  onActiveTabChange,
}) => {
  const {
    setAppearancePreview,
    userSettings,
    saveUserSettings,
    resetUserSettings,
    simulateIncomingSms,
    apiBaseUrl,
    updateApiBaseUrl,
    apiSourceMode,
    refreshAllFromRest,
    subscriptionEntitlements,
    subscriptionLiveConnected,
    pushToast,
  } = useAuraApp();

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [internalMobileView, setInternalMobileView] = useState<MobileSettingsView>('menu');
  const currentMobileView = mobileView ?? internalMobileView;
  const setMobileView = (next: MobileSettingsView) => {
    setInternalMobileView(next);
    onMobileViewChange?.(next);
  };

  const handleSelectTab = (tabId: SettingsTabId) => {
    setActiveTab(tabId);
    const meta = SETTINGS_NAV_ITEMS.find((i) => i.id === tabId);
    if (meta) onActiveTabChange?.(tabId, meta.label);
    setMobileView('detail');
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState<UserSettingsDto>(userSettings);
  const [draftApiUrl, setDraftApiUrl] = useState(apiBaseUrl);
  const [saving, setSaving] = useState(false);
  const [pingingSms, setPingingSms] = useState(false);
  const [syncingApi, setSyncingApi] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Invalid File', 'Please pick a JPG or PNG photo.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraft('avatarDataUrl', reader.result);
        pushToast('Photo Ready', 'Click Save Settings to keep your new profile photo.', 'info');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Sync active tab when dialog opens to a specific tab (e.g. Plan & Billing from header badge)
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Sync draft when persisted settings change (e.g. after Reset Defaults or REST refresh)
  useEffect(() => {
    setDraft(userSettings);
  }, [userSettings]);

  useEffect(() => {
    setDraftApiUrl(apiBaseUrl);
  }, [apiBaseUrl]);

  const isDirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(userSettings),
    [draft, userSettings]
  );

  const filteredNavItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SETTINGS_NAV_ITEMS;
    return SETTINGS_NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.panelTitle.toLowerCase().includes(q) ||
        item.panelSubtitle.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [searchQuery]);

  const activeNav = useMemo(
    () => SETTINGS_NAV_ITEMS.find((i) => i.id === activeTab) ?? SETTINGS_NAV_ITEMS[3],
    [activeTab]
  );

  const initials = useMemo(() => getInitials(draft.fullName, 'AS'), [draft.fullName]);

  const updateDraft = <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'appearanceMode' || key === 'glassBlurPx' || key === 'accentColor') {
        setAppearancePreview({
          appearanceMode: next.appearanceMode,
          glassBlurPx: next.glassBlurPx,
          accentColor: next.accentColor,
        });
      }
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveUserSettings(draft);
    } finally {
      setSaving(false);
    }
  };

  const handleRevert = () => {
    setDraft(userSettings);
    setDraftApiUrl(apiBaseUrl);
    setAppearancePreview(null);
    pushToast('Changes Undone', 'Returned to your last saved settings.', 'info');
  };

  const handleResetDefaults = async () => {
    await resetUserSettings();
  };

  const handlePingSms = async () => {
    setPingingSms(true);
    try {
      await simulateIncomingSms();
    } finally {
      setPingingSms(false);
    }
  };

  const handleTestApiConnection = async () => {
    setSyncingApi(true);
    try {
      updateApiBaseUrl(draftApiUrl);
      await refreshAllFromRest();
    } finally {
      setSyncingApi(false);
    }
  };

  const handleClearDemoCache = () => {
    try {
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('aura_rest_')) localStorage.removeItem(k);
      });
    } catch {
      // ignore storage errors
    }
    void refreshAllFromRest();
    pushToast('Demo Data Reset', 'Restored clean sample data on this device.', 'info');
  };

  const ActiveIcon = activeNav.icon;

  return (
    <div
      className={`mx-auto w-full max-w-[1200px] space-y-5 ${
        mode === 'page' ? 'pb-28' : 'pb-4'
      }`}
    >
      {/* Top Command Ribbon / Preference Title Bar (hidden on mobile Menu root for clean iOS Settings list, always shown on desktop lg+) */}
      <div
        className={`${
          currentMobileView === 'menu' ? 'hidden lg:flex' : 'flex'
        } flex-col md:flex-row md:items-center justify-between gap-3`}
      >
        <div className="flex items-start gap-3 min-w-0">
          {mode === 'page' && onBack && (
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
              onClick={onBack}
              className="mt-0.5 shrink-0"
            >
              Back
            </Button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
              <span style={{ color: 'var(--text-secondary)' }}>AURA WEALTH</span>
              <span style={{ color: 'var(--text-tertiary)' }}>/</span>
              <span style={{ color: 'var(--text-secondary)' }}>SETTINGS</span>
              <span style={{ color: 'var(--text-tertiary)' }}>/</span>
              <span className="text-[#007AFF]">{activeNav.breadcrumbLabel}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 mt-1">
              <h1
                className="text-xl sm:text-2xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {activeNav.pageTitle}
              </h1>
              <span
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium mono-nums"
                style={{
                  backgroundColor: 'var(--bg-hover)',
                  color: 'var(--text-secondary)',
                }}
              >
                {activeNav.versionBadge}
              </span>
            </div>
          </div>
        </div>

        {/* Right Telemetry & Reset Defaults */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs shadow-sm"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <span className="w-2 h-2 rounded-full bg-[#34C759] animate-pulse" />
            <span style={{ color: 'var(--text-secondary)' }}>Security:</span>
            <span className="font-bold uppercase tracking-wide text-[#34C759]">
              {draft.vaultEncrypted ? 'PROTECTED' : 'STANDARD'}
            </span>
          </div>

          <Button
            variant="secondary"
            size="sm"
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            onClick={() => void handleResetDefaults()}
          >
            Reset Defaults
          </Button>
        </div>
      </div>

      {/* Main macOS Dual-Pane Settings Shell (Desktop lg+: side-by-side; Mobile <lg: iOS drill-down menu -> detail) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-w-0">
        {/* PANE 1: Left Settings Sidebar (Profile + Search + 7 Pillars + Device Health) */}
        <aside
          className={`lg:col-span-4 space-y-3.5 min-w-0 ${
            currentMobileView === 'detail' ? 'hidden lg:block' : 'block animate-spring-in'
          }`}
        >
          {/* Profile Capsule Card */}
          <div
            onClick={() => handleSelectTab('profile')}
            className="relative overflow-hidden p-4 rounded-2xl border shadow-sm flex items-center justify-between gap-3 apple-card cursor-pointer lg:cursor-default"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {/* Subtle Apple Blue Radial Glow */}
            <div
              className="pointer-events-none absolute -right-4 -bottom-4 w-24 h-24 rounded-full blur-2xl opacity-70"
              style={{ background: 'rgba(0, 122, 255, 0.16)' }}
            />

            <div className="flex items-center gap-3.5 min-w-0">
              {/* Avatar + Edit Camera Badge */}
              <div className="relative shrink-0">
                {draft.avatarDataUrl ? (
                  <img
                    src={draft.avatarDataUrl}
                    alt={draft.fullName}
                    className="w-14 h-14 rounded-full object-cover border shadow-sm"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-full bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white font-bold text-base flex items-center justify-center border shadow-sm"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {initials.toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectTab('profile');
                    fileInputRef.current?.click();
                  }}
                  title="Change Profile Photo"
                  aria-label="Change Profile Photo"
                  className="absolute -right-1 -bottom-1 w-5 h-5 rounded-full bg-[#007AFF] text-white flex items-center justify-center shadow-sm hover:opacity-90 apple-press"
                >
                  <Camera className="w-2.5 h-2.5" />
                </button>
              </div>

              <div className="min-w-0 relative z-10">
                <div className="flex items-center gap-1.5">
                  <span
                    className="text-sm font-bold truncate"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {draft.fullName}
                  </span>
                  <BadgeCheck className="w-4 h-4 text-[#007AFF] shrink-0" />
                </div>
                <div
                  className="text-xs truncate mt-0.5"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {draft.email}
                </div>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide ${
                      subscriptionEntitlements?.inGracePeriod
                        ? 'bg-[#FFF4E5] text-[#D97706]'
                        : subscriptionEntitlements?.inTrial
                        ? 'bg-[#EBF5FF] text-[#007AFF]'
                        : subscriptionEntitlements?.status === 'ACTIVE'
                        ? 'bg-[#EAF9EE] text-[#28A745]'
                        : 'bg-[#EFEBFF] text-[#5856D6]'
                    }`}
                  >
                    {subscriptionEntitlements
                      ? subscriptionEntitlements.inGracePeriod
                        ? `GRACE (${subscriptionEntitlements.daysLeftInGrace}d)`
                        : subscriptionEntitlements.inTrial
                        ? `TRIAL (${subscriptionEntitlements.daysLeftInTrial}d)`
                        : subscriptionEntitlements.planName.replace(' (Offline Fallback)', '')
                      : draft.planBadge}
                  </span>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
                    {subscriptionLiveConnected ? 'Billing Live' : draft.syncStatusLabel}
                  </span>
                </div>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 shrink-0 lg:hidden opacity-60" style={{ color: 'var(--text-tertiary)' }} />
          </div>

          {/* Quick Search Bar inside Settings (⌘F) */}
          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search settings, banks, lock..."
            shortcutHint="⌘F"
            enableShortcut
          />

          {/* 7-Pillar Category Navigation Card */}
          <nav
            aria-label="Settings Categories"
            className="p-2 rounded-2xl border shadow-sm space-y-1"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            {SETTINGS_GROUPS.map((group, groupIndex) => {
              const items = filteredNavItems.filter((item) => item.group === group.id);
              if (items.length === 0) return null;

              return (
                <div key={group.id} className={groupIndex > 0 ? 'pt-2' : ''}>
                  <div
                    className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    {group.label}
                  </div>
                  <div className="space-y-1 mt-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      const indicator =
                        item.id === 'subscription' && subscriptionEntitlements
                          ? {
                              kind: 'pill' as const,
                              text: subscriptionEntitlements.inGracePeriod
                                ? `GRACE ${subscriptionEntitlements.daysLeftInGrace}d`
                                : subscriptionEntitlements.inTrial
                                ? `TRIAL ${subscriptionEntitlements.daysLeftInTrial}d`
                                : subscriptionEntitlements.status,
                              tone:
                                subscriptionEntitlements.status === 'ACTIVE'
                                  ? ('green' as const)
                                  : ('blue' as const),
                            }
                          : item.getIndicator?.(draft);

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectTab(item.id)}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 lg:py-2 rounded-xl text-left apple-spring ${
                            isActive
                              ? 'max-lg:hover:bg-black/[0.04] lg:bg-[var(--accent-primary)] lg:hover:bg-[var(--accent-primary-hover)] lg:text-white lg:shadow-sm font-semibold'
                              : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                          }`}
                          style={{ color: isActive ? undefined : 'var(--text-primary)' }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border bg-[var(--bg-muted)] border-[var(--border-hairline)] text-[var(--text-primary)] ${
                                isActive ? 'lg:border-transparent lg:bg-white/20 lg:text-white' : ''
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span
                              className={`text-xs truncate ${isActive ? 'lg:text-white' : ''}`}
                              style={!isActive ? { color: 'var(--text-primary)' } : undefined}
                            >
                              {item.label}
                            </span>
                          </div>

                          {/* Right indicator matching Figma (+ chevron on mobile drill-down) */}
                          <div className="shrink-0 flex items-center gap-1.5">
                            {indicator?.kind === 'chevron' && (
                              <ChevronRight
                                className="w-3.5 h-3.5 opacity-70"
                                style={!isActive ? { color: 'var(--text-secondary)' } : undefined}
                              />
                            )}
                            {indicator?.kind === 'dot' && (
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{
                                  backgroundColor: isActive ? '#FFFFFF' : indicator.color,
                                }}
                              />
                            )}
                            {indicator?.kind === 'mono' && (
                              <span
                                className="text-[10px] mono-nums font-medium"
                                style={{
                                  color: isActive ? 'rgba(255,255,255,0.85)' : 'var(--text-tertiary)',
                                }}
                              >
                                {indicator.text}
                              </span>
                            )}
                            {indicator?.kind === 'pill' && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold mono-nums ${
                                  indicator.tone === 'green'
                                    ? 'bg-[#EAF9EE] text-[#34C759]'
                                    : isActive
                                    ? 'bg-white/20 text-white'
                                    : 'bg-[#EBF5FF] text-[#007AFF]'
                                }`}
                              >
                                {indicator.text}
                              </span>
                            )}
                            {indicator?.kind === 'cloud' && (
                              <CloudUpload
                                className="w-3.5 h-3.5"
                                style={{
                                  color: isActive ? 'rgba(255,255,255,0.9)' : 'var(--text-tertiary)',
                                }}
                              />
                            )}
                            {indicator?.kind !== 'chevron' && (
                              <ChevronRight
                                className="w-3.5 h-3.5 lg:hidden opacity-55"
                                style={{ color: 'var(--text-tertiary)' }}
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredNavItems.length === 0 && (
              <div className="px-3 py-6 text-center text-xs" style={{ color: 'var(--text-tertiary)' }}>
                No settings match "{searchQuery}".
              </div>
            )}
          </nav>

          {/* Device & Storage Health Sub-Widget */}
          <Card padding="sm" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {draft.deviceName}
              </span>
              <span className="text-[11px] font-medium mono-nums text-[#34C759] shrink-0">
                {draft.healthPct}% Ready
              </span>
            </div>

            <ProgressBar
              heightClass="h-1.5"
              showLegend={false}
              segments={[{ id: 'cache', label: 'Local Storage', pct: 28, color: '#007AFF' }]}
            />

            <div
              className="flex items-center justify-between text-[10px] mono-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Local Storage: {draft.localCacheMb} MB</span>
              <span>128-bit Protected</span>
            </div>
          </Card>
        </aside>

        {/* PANE 2: Right Settings Stage (Active Tab Card + Bottom Action Bar) */}
        <section
          className={`lg:col-span-8 space-y-4 min-w-0 ${
            currentMobileView === 'menu' ? 'hidden lg:block' : 'block animate-spring-in'
          }`}
        >
          {/* Hidden Photo Upload Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
          />

          {/* Active Settings Card */}
          <Card
            key={activeTab}
            padding="none"
            className="p-3.5 sm:p-5 space-y-4 animate-spring-in min-w-0"
          >
            {/* Card Header (Profile tab has custom photo header matching Figma) */}
            {activeTab === 'profile' ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {draft.avatarDataUrl ? (
                    <img
                      src={draft.avatarDataUrl}
                      alt={draft.fullName}
                      className="w-12 h-12 rounded-xl object-cover border shadow-sm shrink-0"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    />
                  ) : (
                    <div
                      className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#007AFF] to-[#5856D6] text-white font-bold text-sm flex items-center justify-center border shadow-sm shrink-0"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      {initials.toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-base font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {activeNav.panelTitle}
                    </h2>
                    <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                      {activeNav.panelSubtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Change Photo
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!draft.avatarDataUrl}
                    onClick={() => updateDraft('avatarDataUrl', null)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                    {activeNav.panelTitle}
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {activeNav.panelSubtitle}
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#EBF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
                  <ActiveIcon className="w-5 h-5" />
                </div>
              </div>
            )}

            {/* TAB 1: PROFILE & IDENTITY */}
            {activeTab === 'profile' && (
              <ProfileSettingsPanel draft={draft} updateDraft={updateDraft} />
            )}

            {/* TAB 1B: SUBSCRIPTION, TRIAL & GRACE BILLING */}
            {activeTab === 'subscription' && <SubscriptionSettingsPanel />}

            {/* TAB 2: LOOK & THEME (Fully Live Interactive Appearance & Glass Engine) */}
            {activeTab === 'appearance' && (
              <AppearanceSettingsPanel draft={draft} updateDraft={updateDraft} />
            )}

            {/* TAB 3: LOCK & SECURITY */}
            {activeTab === 'security' && (
              <SecuritySettingsPanel draft={draft} updateDraft={updateDraft} />
            )}

            {/* TAB 4: BANKS, CARDS & PAYMENT GATEWAYS */}
            {activeTab === 'banking' && (
              <BankingConnectionsPanel
                draft={draft}
                updateDraft={updateDraft}
                pingingSms={pingingSms}
                onPingSms={() => void handlePingSms()}
                onNotify={pushToast}
              />
            )}

            {/* TAB 5: CONFIGURATION (iPhone Shortcuts, Android SMS, Currency & FX, General) */}
            {activeTab === 'configuration' && (
              <ConfigurationSettingsPanel
                draft={draft}
                updateDraft={updateDraft}
                onTestSms={simulateIncomingSms}
                onNotify={pushToast}
              />
            )}

            {/* TAB 6: RECEIPT SCANNER */}
            {activeTab === 'scanner' && (
              <ScannerSettingsPanel draft={draft} updateDraft={updateDraft} />
            )}

            {/* TAB 7: AI HELPER & RULES */}
            {activeTab === 'copilot' && (
              <CopilotSettingsPanel draft={draft} updateDraft={updateDraft} />
            )}

            {/* TAB 8: BACKUP & SERVER (Includes REST API Configuration) */}
            {activeTab === 'backup' && (
              <BackupServerSettingsPanel
                draft={draft}
                updateDraft={updateDraft}
                apiSourceMode={apiSourceMode}
                draftApiUrl={draftApiUrl}
                setDraftApiUrl={setDraftApiUrl}
                syncingApi={syncingApi}
                onTestApiConnection={() => void handleTestApiConnection()}
                onClearDemoCache={handleClearDemoCache}
              />
            )}
          </Card>

          {/* Secondary Profile Cards: Live User Subscription + Identity Check (KYC Tier 3) */}
          {activeTab === 'profile' && (
            <>
              <ProfileSubscriptionCard
                entitlements={subscriptionEntitlements}
                liveConnected={subscriptionLiveConnected}
                onManagePlan={() => handleSelectTab('subscription')}
              />
              <ProfileKycCard draft={draft} />
            </>
          )}

          {/* Bottom Action Bar (Save & Undo) */}
          <Card
            padding="sm"
            className="sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {isDirty ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF9500] shrink-0 animate-pulse" />
                  <span>You have unsaved changes. Click Save Settings to keep them.</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" />
                  <span>All changes are safely saved on your device.</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleRevert}
                disabled={!isDirty}
              >
                Undo Changes
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={saving}
                leftIcon={<Save className="w-3.5 h-3.5" />}
                onClick={() => void handleSave()}
              >
                Save Settings
              </Button>
            </div>
          </Card>
        </section>
      </div>
    </div>
  );
};
