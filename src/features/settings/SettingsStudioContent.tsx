import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Briefcase,
  Camera,
  Check,
  ChevronRight,
  CloudUpload,
  IdCard,
  KeyRound,
  Landmark,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { APPLE_ACCENT_COLORS, getAccentToken } from '../../config/themeTokens';
import { REST_ENDPOINTS } from '../../services/api/endpoints';
import type { AccentColorId, AppearanceMode, SettingsTabId, UserSettingsDto } from '../../types/domain';
import {
  Badge,
  Button,
  ChipSelector,
  ProgressBar,
  SearchField,
  SelectInput,
  SettingRow,
  Slider,
  SwitchToggle,
  TextInput,
} from '../../components/common';
import { SETTINGS_GROUPS, SETTINGS_NAV_ITEMS } from './settingsConfig';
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
  const [editingLocale, setEditingLocale] = useState(false);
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

  const CURRENCY_LABELS: Record<UserSettingsDto['baseCurrencyCode'], { pill: string; name: string; symbol: string }> = {
    LKR: { pill: 'LKR (Rs.)', name: 'Sri Lankan Rupee (LKR)', symbol: 'රු' },
    USD: { pill: 'USD ($)', name: 'US Dollar (USD)', symbol: '$' },
    GBP: { pill: 'GBP (£)', name: 'British Pound (GBP)', symbol: '£' },
    EUR: { pill: 'EUR (€)', name: 'Euro (EUR)', symbol: '€' },
  };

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

  const initials = useMemo(() => {
    const parts = draft.fullName.trim().split(/\s+/);
    return (parts[0]?.[0] ?? 'A') + (parts[1]?.[0] ?? 'S');
  }, [draft.fullName]);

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

  const activeAccent = getAccentToken(draft.accentColor);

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
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-[#EFEBFF] text-[#5856D6]">
                    {draft.planBadge}
                  </span>
                  <span className="text-[10px] font-medium" style={{ color: 'var(--text-tertiary)' }}>
                    {draft.syncStatusLabel}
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
                      const indicator = item.getIndicator?.(draft);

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
          <div
            className="p-3.5 rounded-2xl border shadow-sm space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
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
          </div>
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
          <div
            key={activeTab}
            className="p-3.5 sm:p-5 rounded-2xl border shadow-sm space-y-4 animate-spring-in min-w-0 overflow-hidden"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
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
            )}

            {/* TAB 2: LOOK & THEME (Fully Live Interactive Appearance & Glass Engine) */}
            {activeTab === 'appearance' && (
              <div className="space-y-5 pt-1">
                {/* 3 Theme Mode Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {(
                    [
                      {
                        id: 'light' as AppearanceMode,
                        title: 'Cupertino Light',
                        subtitle: 'Clean Solid Studio White',
                      },
                      {
                        id: 'dark' as AppearanceMode,
                        title: 'Pro Midnight Dark',
                        subtitle: 'OLED High-Contrast Black',
                      },
                      {
                        id: 'auto' as AppearanceMode,
                        title: 'Auto Sensor Match',
                        subtitle: 'Matches System Appearance',
                      },
                    ]
                  ).map((option) => {
                    const selected = draft.appearanceMode === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => updateDraft('appearanceMode', option.id)}
                        className="text-left p-3 rounded-2xl border-2 apple-spring apple-press"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: selected
                            ? 'var(--accent-primary, #007AFF)'
                            : 'var(--border-hairline)',
                          boxShadow: selected
                            ? '0 4px 16px var(--accent-primary-subtle, rgba(0,122,255,0.16))'
                            : undefined,
                        }}
                      >
                        {/* Mini macOS Window Preview */}
                        <div
                          className="h-20 rounded-xl border p-2.5 flex flex-col justify-between overflow-hidden mb-3"
                          style={{
                            borderColor:
                              option.id === 'dark' ? 'rgba(255,255,255,0.12)' : 'var(--border-hairline)',
                            background:
                              option.id === 'light'
                                ? '#FFFFFF'
                                : option.id === 'dark'
                                ? '#161618'
                                : 'linear-gradient(115deg, #F5F5F7 0%, #D1D1D6 48%, #2C2C2E 82%, #141416 100%)',
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#FF5F56]" />
                            <span className="w-2 h-2 rounded-full bg-[#FFBD2E]" />
                            <span className="w-2 h-2 rounded-full bg-[#27C93F]" />
                          </div>
                          <div
                            className="h-4 w-3/4 rounded-md"
                            style={{
                              backgroundColor:
                                option.id === 'light'
                                  ? '#F2F2F7'
                                  : option.id === 'dark'
                                  ? 'rgba(255,255,255,0.09)'
                                  : 'rgba(255,255,255,0.28)',
                            }}
                          />
                        </div>

                        {/* Label + Radio Check Circle */}
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="text-xs font-bold truncate"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {option.title}
                          </span>
                          <span
                            className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 border"
                            style={
                              selected
                                ? {
                                    borderColor: 'var(--accent-primary, #007AFF)',
                                    backgroundColor: 'var(--accent-primary, #007AFF)',
                                    color: '#FFFFFF',
                                  }
                                : {
                                    borderColor: 'var(--text-tertiary)',
                                    backgroundColor: 'transparent',
                                  }
                            }
                          >
                            {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </span>
                        </div>
                        <div
                          className="text-[10px] mt-0.5 truncate"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {option.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Glass Engine Blur Intensity + Live Frosted Preview */}
                <div
                  className="p-4 rounded-2xl border space-y-3.5"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        Glass Blur Strength
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                        Live frosted glass backdrop effect across menus and headers
                      </div>
                    </div>
                    <span
                      className="text-xs font-bold mono-nums shrink-0"
                      style={{ color: 'var(--accent-primary, #007AFF)' }}
                    >
                      {draft.glassBlurPx}px Blur
                    </span>
                  </div>

                  <Slider
                    min={0}
                    max={40}
                    step={1}
                    value={draft.glassBlurPx}
                    onChange={(px) => {
                      updateDraft('glassBlurPx', px);
                      updateDraft('glassBlurEnabled', px > 0);
                    }}
                    ariaLabel="Glass Blur Strength"
                  />

                  {/* Live Frosted Translucency Test Preview Banner */}
                  <div
                    className="relative h-16 rounded-xl overflow-hidden flex items-center justify-center px-4"
                    style={{
                      background: `linear-gradient(90deg, ${activeAccent.hex} 0%, #5856D6 45%, #34D399 100%)`,
                    }}
                  >
                    {/* High-contrast shapes behind the frosted pill so blur intensity is clearly visible */}
                    <span className="pointer-events-none absolute left-10 -top-3 w-12 h-12 rounded-full bg-white/45" />
                    <span className="pointer-events-none absolute right-14 -bottom-3 w-14 h-14 rounded-full bg-yellow-300/45" />
                    <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-white/30" />

                    <div
                      className="relative z-10 px-5 py-2 rounded-xl border border-white/50 text-xs font-semibold shadow-sm"
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.58)',
                        color: '#1C1C1E',
                        backdropFilter: `blur(${draft.glassBlurPx}px) saturate(180%)`,
                        WebkitBackdropFilter: `blur(${draft.glassBlurPx}px) saturate(180%)`,
                      }}
                    >
                      Frosted Glass Live Preview ({draft.glassBlurPx}px)
                    </div>
                  </div>
                </div>

                {/* System Accent Shading (5 Live Color Swatches) */}
                <div className="space-y-2.5">
                  <div
                    className="text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    App Accent Color
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2.5">
                      {APPLE_ACCENT_COLORS.map((swatch) => {
                        const isSelected = draft.accentColor === swatch.id;
                        return (
                          <button
                            key={swatch.id}
                            type="button"
                            onClick={() => updateDraft('accentColor', swatch.id as AccentColorId)}
                            title={`${swatch.name} (${swatch.hex})`}
                            aria-label={`Select ${swatch.name} accent color`}
                            className="w-8 h-8 rounded-full flex items-center justify-center apple-spring-snappy hover:scale-110 active:scale-95 cursor-pointer"
                            style={{
                              backgroundColor: swatch.hex,
                              boxShadow: isSelected
                                ? `0 0 0 2.5px var(--bg-surface), 0 0 0 4.5px ${swatch.hex}`
                                : 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                            }}
                          >
                            {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                          </button>
                        );
                      })}
                    </div>

                    <span
                      className="text-xs font-medium mono-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {activeAccent.name} {activeAccent.hex} Active
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: LOCK & SECURITY */}
            {activeTab === 'security' && (
              <div className="space-y-3 pt-1">
                <SettingRow
                  leading={
                    <div className="w-10 h-10 rounded-xl bg-[#34C759] text-white flex items-center justify-center shadow-sm">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                  }
                  title="Touch ID / Face ID Lock"
                  badge={
                    <Badge tone={draft.biometricLockEnabled ? 'green' : 'neutral'}>
                      {draft.biometricLockEnabled ? 'ACTIVE' : 'OFF'}
                    </Badge>
                  }
                  subtitle="Ask for fingerprint or face unlock before opening your balances"
                  trailing={
                    <SwitchToggle
                      checked={draft.biometricLockEnabled}
                      onChange={(val) => updateDraft('biometricLockEnabled', val)}
                      ariaLabel="Toggle Biometric Lock"
                    />
                  }
                />

                <SettingRow
                  title="Auto-Lock Timer"
                  subtitle="Lock the app automatically when you step away"
                  trailing={
                    <SelectInput
                      value={draft.autoLockMinutes}
                      onChange={(val) => updateDraft('autoLockMinutes', val)}
                      options={[
                        { value: '1', label: 'After 1 min' },
                        { value: '5', label: 'After 5 mins' },
                        { value: '15', label: 'After 15 mins' },
                        { value: 'never', label: 'Never' },
                      ]}
                      className="w-36"
                    />
                  }
                />

                <SettingRow
                  title="Device Data Encryption"
                  badge={<Badge tone="green">ON</Badge>}
                  subtitle="Your bills and bank alerts stay encrypted locally on your device"
                  trailing={
                    <SwitchToggle
                      checked={draft.vaultEncrypted}
                      onChange={(val) => updateDraft('vaultEncrypted', val)}
                      ariaLabel="Toggle Device Encryption"
                    />
                  }
                />
              </div>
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

            {/* TAB 5: RECEIPT SCANNER */}
            {activeTab === 'scanner' && (
              <div className="space-y-3 pt-1">
                <SettingRow
                  title="Camera Speed"
                  subtitle="Higher frame rate reads paper bills faster in low light"
                  trailing={
                    <ChipSelector
                      value={draft.cameraFps}
                      onChange={(val) => updateDraft('cameraFps', val)}
                      options={[
                        { value: '60 FPS', label: '60 FPS (Fast)' },
                        { value: '30 FPS', label: '30 FPS (Battery)' },
                      ]}
                    />
                  }
                />
                <SettingRow
                  title="Auto-Crop Receipts"
                  subtitle="Trim the edges of paper bills automatically when scanning"
                  trailing={
                    <SwitchToggle
                      checked={draft.autoCropReceipts}
                      onChange={(val) => updateDraft('autoCropReceipts', val)}
                      ariaLabel="Toggle Auto-Crop Receipts"
                    />
                  }
                />
                <SettingRow
                  title="Auto-Sort into Budgets"
                  subtitle="Put Keells into Groceries, Uber into Transport automatically"
                  trailing={
                    <SwitchToggle
                      checked={draft.autoCategorizeBills}
                      onChange={(val) => updateDraft('autoCategorizeBills', val)}
                      ariaLabel="Toggle Auto-Sort into Budgets"
                    />
                  }
                />
              </div>
            )}

            {/* TAB 6: AI HELPER & RULES */}
            {activeTab === 'copilot' && (
              <div className="space-y-3 pt-1">
                <SettingRow
                  title="Smart Auto Mode"
                  badge={<Badge tone="blue">{draft.aiAutoMode ? 'AUTO' : 'MANUAL'}</Badge>}
                  subtitle="Let AI Helper automatically check monthly spending and extra cash"
                  trailing={
                    <SwitchToggle
                      checked={draft.aiAutoMode}
                      onChange={(val) => updateDraft('aiAutoMode', val)}
                      ariaLabel="Toggle Smart Auto Mode"
                    />
                  }
                />
                <SettingRow
                  title="Budget Warning Level"
                  subtitle="Warn me when any monthly budget reaches this amount"
                  trailing={
                    <SelectInput
                      value={draft.budgetAlertPct}
                      onChange={(val) => updateDraft('budgetAlertPct', val)}
                      options={[
                        { value: '75', label: 'At 75% used' },
                        { value: '85', label: 'At 85% used' },
                        { value: '95', label: 'At 95% used' },
                      ]}
                      className="w-36"
                    />
                  }
                />
                <SettingRow
                  title="Savings Suggestions"
                  subtitle="Show simple tips when you have unspent budget money left over"
                  trailing={
                    <SwitchToggle
                      checked={draft.autoSuggestSavings}
                      onChange={(val) => updateDraft('autoSuggestSavings', val)}
                      ariaLabel="Toggle Savings Suggestions"
                    />
                  }
                />
              </div>
            )}

            {/* TAB 7: BACKUP & SERVER (Includes REST API Configuration) */}
            {activeTab === 'backup' && (
              <div className="space-y-4 pt-1">
                <div className="space-y-3">
                  <SettingRow
                    title="Cloud Backup"
                    badge={
                      <Badge tone={draft.cloudBackupEnabled ? 'green' : 'neutral'}>
                        {draft.cloudBackupEnabled ? 'ON' : 'OFF'}
                      </Badge>
                    }
                    subtitle="Keep a safe copy of your bills and goals synced across your devices"
                    trailing={
                      <SwitchToggle
                        checked={draft.cloudBackupEnabled}
                        onChange={(val) => updateDraft('cloudBackupEnabled', val)}
                        ariaLabel="Toggle Cloud Backup"
                      />
                    }
                  />
                  <SettingRow
                    title="Weekly Offline Copy"
                    subtitle="Save a local backup copy every Sunday night"
                    trailing={
                      <SwitchToggle
                        checked={draft.weeklyColdBackup}
                        onChange={(val) => updateDraft('weeklyColdBackup', val)}
                        ariaLabel="Toggle Weekly Offline Copy"
                      />
                    }
                  />
                </div>

                {/* Backend Server (REST API) Box */}
                <div
                  className="p-4 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Landmark className="w-4 h-4 text-[#007AFF]" />
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        Backend Server (REST API)
                      </span>
                    </div>
                    <Badge tone={apiSourceMode === 'rest-api' ? 'green' : 'blue'}>
                      {apiSourceMode === 'rest-api' ? 'Server Connected' : 'Local Demo Mode'}
                    </Badge>
                  </div>

                  <TextInput
                    label="Server Address"
                    value={draftApiUrl}
                    onChange={(e) => setDraftApiUrl(e.target.value)}
                    monospace
                  />

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={syncingApi}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                      onClick={() => void handleTestApiConnection()}
                    >
                      Save &amp; Connect
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<Trash2 className="w-3.5 h-3.5 text-[#FF3B30]" />}
                      onClick={handleClearDemoCache}
                    >
                      Reset Demo Data
                    </Button>
                  </div>

                  <details className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    <summary className="cursor-pointer font-semibold select-none hover:text-[#007AFF]">
                      View connected API paths ({Object.keys(REST_ENDPOINTS).length})
                    </summary>
                    <div
                      className="mt-2 p-2.5 rounded-lg border mono-nums space-y-1"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-hairline)',
                      }}
                    >
                      {Object.entries(REST_ENDPOINTS).map(([key, route]) => (
                        <div key={key} className="flex justify-between gap-2">
                          <span>{key}</span>
                          <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                            {typeof route === 'function' ? route(':id') : route}
                          </span>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              </div>
            )}
          </div>

          {/* Secondary Profile Card: Identity Check (KYC Tier 3) matching Figma */}
          {activeTab === 'profile' && (
            <div
              className="p-5 rounded-2xl border shadow-sm space-y-4 animate-spring-in"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    Identity Check (KYC Tier 3)
                  </h3>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Verified for Central Bank of Sri Lanka &amp; local compliance rules
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF9EE] text-[#34C759] text-[11px] font-bold uppercase tracking-wide shrink-0 self-start sm:self-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" />
                  <span>{draft.kycVerified ? 'FULLY VERIFIED' : 'PENDING CHECK'}</span>
                </span>
              </div>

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
                    {draft.baseCurrencyCode}{' '}
                    {draft.annualWealthCapLkr.toLocaleString('en-US')}
                  </div>
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Tier 3 High-Limit Max
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bottom Action Bar (Save & Undo) */}
          <div
            className="p-4 rounded-2xl border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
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
          </div>
        </section>
      </div>
    </div>
  );
};
