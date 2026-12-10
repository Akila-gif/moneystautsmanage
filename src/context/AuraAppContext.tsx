import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ENV } from '../config/env';
import { getAccentToken } from '../config/themeTokens';
import { financeApi } from '../services/api/financeApi';
import { authApi, type AuthUserDto } from '../services/api/authApi';
import { subscriptionApi } from '../services/api/subscriptionApi';
import { httpClient } from '../services/api/httpClient';
import {
  SEED_ASSET_PILLARS,
  SEED_CARD_ALERT,
  SEED_COPILOT_MESSAGES,
  SEED_DASHBOARD,
  SEED_ENVELOPES,
  SEED_INCOME_STREAMS,
  SEED_OTP,
  SEED_PROMOTIONS,
  SEED_QUICK_PRESETS,
  SEED_SINKING_FUNDS,
  SEED_SMS_QUEUE,
  SEED_SURPLUS_RULES,
  SEED_USER_SETTINGS,
} from '../services/api/mockSeedData';
import type {
  AccentColorId,
  AppearanceMode,
  AppRouteId,
  AssetPillarDto,
  CardAlertDto,
  CoPilotMessageDto,
  DashboardSummaryDto,
  EnvelopeDto,
  IncomeStreamDto,
  MerchantCategoryKey,
  OtpCaptureDto,
  PromotionDto,
  PublicSubscriptionPackageDto,
  QuickExpensePresetDto,
  ScannedBillPayloadDto,
  SettingsTabId,
  SinkingFundDto,
  SmsQueueItemDto,
  SubscriptionEntitlementsDto,
  SurplusRuleDto,
  ThemeAppearance,
  UserSettingsDto,
  WorkspaceMode,
} from '../types/domain';
import type { ToastItem } from '../components/common';

interface AppearancePreview {
  appearanceMode: AppearanceMode;
  glassBlurPx: number;
  accentColor: AccentColorId;
}

interface AuraAppContextValue {
  authUser: AuthUserDto | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  theme: ThemeAppearance;
  toggleTheme: () => void;
  setAppearancePreview: (preview: AppearancePreview | null) => void;
  workspace: WorkspaceMode;
  switchWorkspace: (mode: WorkspaceMode) => void;
  activeRoute: AppRouteId;
  canGoBack: boolean;
  navigate: (route: AppRouteId, category?: MerchantCategoryKey) => void;
  goBack: () => void;
  categoryFilter: MerchantCategoryKey;
  setCategoryFilter: (cat: MerchantCategoryKey) => void;
  sidebarDesktopOpen: boolean;
  setSidebarDesktopOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sidebarMobileOpen: boolean;
  setSidebarMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  coPilotOpen: boolean;
  setCoPilotOpen: React.Dispatch<React.SetStateAction<boolean>>;
  settingsDialogOpen: boolean;
  setSettingsDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  settingsDialogTab: SettingsTabId;
  openSettingsTab: (tab: SettingsTabId) => void;
  activeSubscriberId: string;
  setActiveSubscriberId: (id: string) => void;
  subscriptionEntitlements: SubscriptionEntitlementsDto | null;
  subscriptionPackages: PublicSubscriptionPackageDto[];
  subscriptionLiveConnected: boolean;
  refreshSubscription: (subscriberId?: string) => Promise<void>;
  checkoutSubscription: (params: {
    packageCode: string;
    channel: 'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY';
    currency: 'LKR' | 'USD';
    startTrial: boolean;
    couponCode?: string;
  }) => Promise<void>;
  cancelActiveSubscription: () => Promise<void>;
  userSettings: UserSettingsDto;
  saveUserSettings: (next: UserSettingsDto) => Promise<void>;
  resetUserSettings: () => Promise<void>;
  apiBaseUrl: string;
  updateApiBaseUrl: (url: string) => void;
  apiSourceMode: 'rest-api' | 'local-fallback';
  dashboard: DashboardSummaryDto;
  envelopes: EnvelopeDto[];
  smsQueue: SmsQueueItemDto[];
  assetPillars: AssetPillarDto[];
  incomeStreams: IncomeStreamDto[];
  sinkingFunds: SinkingFundDto[];
  promotions: PromotionDto[];
  quickPresets: QuickExpensePresetDto[];
  surplusRules: SurplusRuleDto[];
  latestOtp: OtpCaptureDto;
  latestCardAlert: CardAlertDto;
  coPilotMessages: CoPilotMessageDto[];
  inspectedSms: SmsQueueItemDto | null;
  setInspectedSms: (item: SmsQueueItemDto | null) => void;
  toasts: ToastItem[];
  pushToast: (title: string, message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  confirmSmsItem: (id: string) => Promise<void>;
  simulateIncomingSms: () => Promise<void>;
  commitScannedBill: (payload: ScannedBillPayloadDto) => Promise<void>;
  updateEnvelopeCap: (id: string, capLkr: number) => Promise<void>;
  logQuickExpense: (payload: {
    merchant: string;
    categoryKey: Exclude<MerchantCategoryKey, 'All'>;
    amountLkr: number;
    paymentMethod: string;
    note?: string;
  }) => Promise<void>;
  addAssetPillar: (pillar: Omit<AssetPillarDto, 'id'>) => Promise<void>;
  addIncomeStream: (income: Omit<IncomeStreamDto, 'id'>) => Promise<void>;
  addSinkingFund: (fund: Omit<SinkingFundDto, 'id'>) => Promise<void>;
  topUpSinkingFund: (id: string, addLkr: number) => Promise<void>;
  deleteSinkingFund: (id: string) => Promise<void>;
  addPromotion: (promo: Omit<PromotionDto, 'id'>) => Promise<void>;
  toggleSavePromotion: (id: string) => Promise<void>;
  deletePromotion: (id: string) => Promise<void>;
  syncScrapedPromotions: () => Promise<void>;
  toggleSurplusRule: (id: string) => Promise<void>;
  addQuickPreset: (preset: Omit<QuickExpensePresetDto, 'id'>) => Promise<void>;
  editQuickPreset: (id: string, patch: Partial<Omit<QuickExpensePresetDto, 'id'>>) => Promise<void>;
  deleteQuickPreset: (id: string) => Promise<void>;
  triggerQuickPreset: (preset: QuickExpensePresetDto) => Promise<void>;
  sendCoPilotMessage: (text: string) => Promise<void>;
  refreshAllFromRest: () => Promise<void>;
}

const AuraAppContext = createContext<AuraAppContextValue | null>(null);

export const AuraAppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUserDto | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [appearancePreview, setAppearancePreview] = useState<AppearancePreview | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceMode>('personal');
  const [activeRoute, setActiveRoute] = useState<AppRouteId>('overview');
  const [routeHistory, setRouteHistory] = useState<AppRouteId[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<MerchantCategoryKey>('All');
  const [sidebarDesktopOpen, setSidebarDesktopOpen] = useState(true);
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [coPilotOpen, setCoPilotOpen] = useState(false);
  const [settingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [settingsDialogTab, setSettingsDialogTab] = useState<SettingsTabId>('profile');
  const activeSubscriberId = authUser?.externalUserId ?? ENV.defaultSubscriberId;
  const setActiveSubscriberId = useCallback((_id: string) => {
    // Subscriber identity is strictly derived from the authenticated user's JWT
  }, []);
  const [subscriptionEntitlements, setSubscriptionEntitlements] =
    useState<SubscriptionEntitlementsDto | null>(null);
  const [subscriptionPackages, setSubscriptionPackages] = useState<PublicSubscriptionPackageDto[]>([]);
  const [subscriptionLiveConnected, setSubscriptionLiveConnected] = useState<boolean>(false);
  const [userSettings, setUserSettings] = useState<UserSettingsDto>(SEED_USER_SETTINGS);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(ENV.apiBaseUrl);
  const [apiSourceMode, setApiSourceMode] = useState<'rest-api' | 'local-fallback'>('local-fallback');

  const [dashboard, setDashboard] = useState<DashboardSummaryDto>(SEED_DASHBOARD);
  const [envelopes, setEnvelopes] = useState<EnvelopeDto[]>(SEED_ENVELOPES);
  const [smsQueue, setSmsQueue] = useState<SmsQueueItemDto[]>(SEED_SMS_QUEUE);
  const [assetPillars, setAssetPillars] = useState<AssetPillarDto[]>(SEED_ASSET_PILLARS);
  const [incomeStreams, setIncomeStreams] = useState<IncomeStreamDto[]>(SEED_INCOME_STREAMS);
  const [sinkingFunds, setSinkingFunds] = useState<SinkingFundDto[]>(SEED_SINKING_FUNDS);
  const [promotions, setPromotions] = useState<PromotionDto[]>(SEED_PROMOTIONS);
  const [quickPresets, setQuickPresets] = useState<QuickExpensePresetDto[]>(SEED_QUICK_PRESETS);
  const [surplusRules, setSurplusRules] = useState<SurplusRuleDto[]>(SEED_SURPLUS_RULES);
  const [latestOtp] = useState<OtpCaptureDto>(SEED_OTP);
  const [latestCardAlert] = useState<CardAlertDto>(SEED_CARD_ALERT);
  const [coPilotMessages, setCoPilotMessages] = useState<CoPilotMessageDto[]>(SEED_COPILOT_MESSAGES);
  const [inspectedSms, setInspectedSms] = useState<SmsQueueItemDto | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (title: string, message: string, tone: ToastItem['tone'] = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [{ id, title, message, tone }, ...prev.slice(0, 3)]);
      setTimeout(() => dismissToast(id), 3500);
    },
    [dismissToast]
  );

  const refreshAllFromRest = useCallback(async () => {
    const [d, env, sms, pil, inc, sf, prom, presets, sr, prefs, cpMsgs] = await Promise.all([
      financeApi.getDashboardSummary(),
      financeApi.getEnvelopes(),
      financeApi.getSmsQueue(),
      financeApi.getAssetPillars(),
      financeApi.getIncomeStreams(),
      financeApi.getSinkingFunds(),
      financeApi.getPromotions(),
      financeApi.getQuickPresets(),
      financeApi.getSurplusRules(),
      financeApi.getUserSettings(),
      financeApi.getCoPilotMessages(),
    ]);
    setDashboard(d.data);
    setEnvelopes(env.data);
    setSmsQueue(sms.data);
    setAssetPillars(pil.data);
    setIncomeStreams(inc.data);
    setSinkingFunds(sf.data);
    setPromotions(prom.data);
    setQuickPresets(presets.data);
    setSurplusRules(sr.data);
    setUserSettings(prefs.data);
    if (cpMsgs.meta.source === 'rest-api') {
      setCoPilotMessages(cpMsgs.data);
    } else if (cpMsgs.data.length > 0) {
      setCoPilotMessages(cpMsgs.data);
    }
    setApiSourceMode(d.meta.source);
  }, []);

  // Register automatic HttpOnly refresh handler and restore session on initial boot
  useEffect(() => {
    httpClient.setRefreshHandler(async () => {
      const session = await authApi.refresh();
      if (session) {
        setAuthUser(session.user);
        return session.accessToken;
      }
      setAuthUser(null);
      return null;
    });

    let mounted = true;
    (async () => {
      try {
        const session = await authApi.refresh();
        if (mounted && session) {
          setAuthUser(session.user);
        }
      } finally {
        if (mounted) setAuthReady(true);
      }
    })();

    return () => {
      mounted = false;
      httpClient.setRefreshHandler(null);
    };
  }, []);

  useEffect(() => {
    if (!authUser) return;
    void refreshAllFromRest();
  }, [authUser, refreshAllFromRest]);

  // macOS standard Preferences shortcut: Cmd+, / Ctrl+,
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setSettingsDialogOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  // Listen to real OS Light/Dark mode for "Auto Sensor Match"
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const activeAppearanceMode = appearancePreview?.appearanceMode ?? userSettings.appearanceMode;
  const activeGlassBlurPx = appearancePreview?.glassBlurPx ?? userSettings.glassBlurPx;
  const activeAccentColor = appearancePreview?.accentColor ?? userSettings.accentColor;

  const theme: ThemeAppearance =
    activeAppearanceMode === 'auto'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : activeAppearanceMode;

  // Apply live CSS variables and theme class onto <html> so portaled Modals & Drawers inherit theme tokens
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('theme-light', 'theme-dark');
    root.classList.add(theme === 'light' ? 'theme-light' : 'theme-dark', 'sf-ui');
    const accent = getAccentToken(activeAccentColor);
    root.style.setProperty('--glass-blur', `${activeGlassBlurPx}px`);
    root.style.setProperty('--accent-primary', accent.hex);
    root.style.setProperty('--accent-primary-hover', accent.hoverHex);
    root.style.setProperty('--accent-primary-subtle', accent.subtleRgba);
    root.style.setProperty('--accent-blue', accent.hex);
  }, [theme, activeGlassBlurPx, activeAccentColor]);

  // Clear live preview when Settings Dialog closes without saving
  useEffect(() => {
    if (!settingsDialogOpen) {
      setAppearancePreview(null);
    }
  }, [settingsDialogOpen]);

  const saveUserSettings = async (next: UserSettingsDto) => {
    const res = await financeApi.updateUserSettings(next);
    setUserSettings(res.data);
    setAppearancePreview(null);
    pushToast('Settings Saved', 'Your preferences have been updated safely.');
  };

  const resetUserSettings = async () => {
    const res = await financeApi.resetUserSettings();
    setUserSettings(res.data);
    setAppearancePreview(null);
    pushToast('Defaults Restored', 'All settings have been reset to default values.', 'info');
  };

  const updateApiBaseUrl = (url: string) => {
    setApiBaseUrl(url);
    httpClient.setBaseUrl(url);
    pushToast('Server Address Saved', `Now connected to ${url}`, 'info');
    void refreshAllFromRest();
  };

  const toggleTheme = () => {
    const nextMode: AppearanceMode = theme === 'light' ? 'dark' : 'light';
    const updated: UserSettingsDto = { ...userSettings, appearanceMode: nextMode };
    setUserSettings(updated);
    setAppearancePreview((prev) => (prev ? { ...prev, appearanceMode: nextMode } : null));
    void financeApi.updateUserSettings(updated);
  };

  const switchWorkspace = (mode: WorkspaceMode) => {
    setWorkspace(mode);
    const nextRoute: AppRouteId = mode === 'personal' ? 'overview' : 'wealth-pillars';
    if (nextRoute !== activeRoute) {
      setRouteHistory((prev) => [...prev.slice(-9), activeRoute]);
    }
    setActiveRoute(nextRoute);
    pushToast(
      'View Switched',
      mode === 'personal' ? 'Now viewing Personal Money.' : 'Now viewing Investments & Goals.'
    );
  };

  const applyWorkspaceForRoute = (route: AppRouteId) => {
    if (route === 'wealth-pillars' || route === 'income-hub') {
      setWorkspace('wealth');
    } else if (
      route === 'overview' ||
      route === 'monthly-spending' ||
      route === 'bank-alerts' ||
      route === 'bills' ||
      route === 'analytics' ||
      route === 'automation' ||
      route === 'bucket-list' ||
      route === 'promotions'
    ) {
      setWorkspace('personal');
    }
  };

  const navigate = (route: AppRouteId, category?: MerchantCategoryKey) => {
    if (route === 'settings') {
      setSettingsDialogOpen(true);
      setSidebarMobileOpen(false);
      return;
    }
    applyWorkspaceForRoute(route);
    if (category) setCategoryFilter(category);
    if (route !== activeRoute) {
      setRouteHistory((prev) => [...prev.slice(-9), activeRoute]);
    }
    setActiveRoute(route);
    setSidebarMobileOpen(false);
  };

  const canGoBack = activeRoute !== 'overview' || routeHistory.length > 0;

  const goBack = () => {
    if (routeHistory.length > 0) {
      const prevRoute = routeHistory[routeHistory.length - 1];
      setRouteHistory((prev) => prev.slice(0, -1));
      applyWorkspaceForRoute(prevRoute);
      setActiveRoute(prevRoute);
    } else {
      setWorkspace('personal');
      setActiveRoute('overview');
    }
    setSidebarMobileOpen(false);
  };

  const confirmSmsItem = async (id: string) => {
    const res = await financeApi.confirmSmsItem(id);
    setSmsQueue((prev) => prev.map((it) => (it.id === id ? res.data : it)));
    if (res.meta.source === 'rest-api') {
      const [d, env] = await Promise.all([
        financeApi.getDashboardSummary(),
        financeApi.getEnvelopes(),
      ]);
      setDashboard(d.data);
      setEnvelopes(env.data);
    }
    pushToast('Payment Confirmed', `${res.data.merchant} has been saved.`);
  };

  const simulateIncomingSms = async () => {
    const item: SmsQueueItemDto = {
      id: `sms-${Date.now()}`,
      initials: 'PM',
      badgeBg: '#E1F5FE',
      badgeText: '#0288D1',
      merchant: 'PickMe Sri Lanka',
      subtitle: 'Ride • Bank SMS',
      category: 'Transport',
      categoryKey: 'Transport',
      amountLkr: 650.0,
      currency: 'LKR',
      source: 'ComBank SMS (Just now)',
      status: 'Auto-Added',
      statusTone: 'green',
      timestamp: 'Just now',
      breakdown: 'Colombo 03 to Bambalapitiya • Added from ComBank SMS',
      confirmed: false,
    };
    const res = await financeApi.addSmsQueueItem(item);
    setSmsQueue((prev) => [res.data, ...prev]);
    pushToast('New Bank SMS Added', 'ComBank: "Paid LKR 650.00 at PickMe Sri Lanka"');
  };

  const commitScannedBill = async (payload: ScannedBillPayloadDto) => {
    const res = await financeApi.commitScannedBill(payload);
    setSmsQueue((prev) => [res.data, ...prev]);
    if (res.meta.source === 'rest-api') {
      const [d, env] = await Promise.all([
        financeApi.getDashboardSummary(),
        financeApi.getEnvelopes(),
      ]);
      setDashboard(d.data);
      setEnvelopes(env.data);
    }
    setActiveRoute('overview');
    pushToast(
      'Bill Saved',
      `${payload.merchant} — LKR ${payload.totalLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
    );
  };

  const updateEnvelopeCap = async (id: string, capLkr: number) => {
    const cleanCap = Math.max(1000, Math.round(capLkr));
    const res = await financeApi.updateEnvelope(id, { capLkr: cleanCap });
    setEnvelopes((prev) => prev.map((e) => (e.id === id ? res.data : e)));
    pushToast('Budget Updated', `${res.data.title} monthly limit set to Rs. ${cleanCap.toLocaleString()}.`);
  };

  const logQuickExpense = async (payload: {
    merchant: string;
    categoryKey: Exclude<MerchantCategoryKey, 'All'>;
    amountLkr: number;
    paymentMethod: string;
    note?: string;
  }) => {
    const categoryNames: Record<Exclude<MerchantCategoryKey, 'All'>, string> = {
      Groceries: 'Home & Groceries',
      Transport: 'Transport',
      Food: 'Food & Cafes',
      Utilities: 'Utilities & Bills',
    };
    const item: SmsQueueItemDto = {
      id: `exp-${Date.now()}`,
      initials: payload.merchant
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'EX',
      badgeBg: '#EBF5FF',
      badgeText: '#007AFF',
      merchant: payload.merchant.trim(),
      subtitle: `${payload.paymentMethod} • Manual Entry`,
      category: categoryNames[payload.categoryKey],
      categoryKey: payload.categoryKey,
      amountLkr: payload.amountLkr,
      currency: 'LKR',
      source: payload.paymentMethod,
      status: 'Confirmed',
      statusTone: 'green',
      timestamp: 'Just now',
      breakdown: payload.note?.trim() || `${payload.merchant.trim()} paid via ${payload.paymentMethod}`,
      confirmed: true,
    };

    const res = await financeApi.addSmsQueueItem(item);
    setSmsQueue((prev) => [res.data, ...prev]);

    if (res.meta.source === 'rest-api') {
      // Core API already incremented the matching envelope atomically inside Prisma $transaction
      const [d, env] = await Promise.all([
        financeApi.getDashboardSummary(),
        financeApi.getEnvelopes(),
      ]);
      setDashboard(d.data);
      setEnvelopes(env.data);
    } else {
      const matchedEnv = envelopes.find((e) => e.categoryKey === payload.categoryKey);
      if (matchedEnv) {
        const updatedEnv = await financeApi.updateEnvelope(matchedEnv.id, {
          spentLkr: matchedEnv.spentLkr + payload.amountLkr,
        });
        setEnvelopes((prev) => prev.map((e) => (e.id === matchedEnv.id ? updatedEnv.data : e)));
      }
      setDashboard((prev) => ({
        ...prev,
        monthlyOutflowLkr: prev.monthlyOutflowLkr + payload.amountLkr,
      }));
    }

    pushToast(
      'Expense Added',
      `${payload.merchant} — LKR ${payload.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}`
    );
  };

  const addAssetPillar = async (pillar: Omit<AssetPillarDto, 'id'>) => {
    const res = await financeApi.createAssetPillar(pillar);
    setAssetPillars((prev) => [...prev, res.data]);
    pushToast('Investment Added', `${res.data.name} has been saved.`);
  };

  const addIncomeStream = async (income: Omit<IncomeStreamDto, 'id'>) => {
    const res = await financeApi.createIncomeStream(income);
    setIncomeStreams((prev) => [...prev, res.data]);
    pushToast('Income Added', `${res.data.source} added to My Income.`);
  };

  const addSinkingFund = async (fund: Omit<SinkingFundDto, 'id'>) => {
    const res = await financeApi.createSinkingFund(fund);
    setSinkingFunds((prev) => [res.data, ...prev]);
    pushToast('Bucket Goal Added', `${res.data.name} added to your Bucket List.`);
  };

  const topUpSinkingFund = async (id: string, addLkr: number) => {
    const res = await financeApi.topUpSinkingFund(id, addLkr);
    setSinkingFunds((prev) => prev.map((f) => (f.id === id ? res.data : f)));
    const done = res.data.savedLkr >= res.data.targetLkr;
    pushToast(
      done ? 'Goal Reached!' : 'Savings Added',
      done
        ? `${res.data.name} is now 100% funded!`
        : `Added Rs. ${addLkr.toLocaleString()} to ${res.data.name}.`
    );
  };

  const deleteSinkingFund = async (id: string) => {
    await financeApi.deleteSinkingFund(id);
    setSinkingFunds((prev) => prev.filter((f) => f.id !== id));
    pushToast('Goal Removed', 'Removed goal from your Bucket List.', 'info');
  };

  const addPromotion = async (promo: Omit<PromotionDto, 'id'>) => {
    const res = await financeApi.createPromotion(promo);
    setPromotions((prev) => [res.data, ...prev]);
    pushToast('Promotion Added', `${res.data.merchantName} — ${res.data.discountBadge} saved.`);
  };

  const toggleSavePromotion = async (id: string) => {
    const res = await financeApi.toggleSavePromotion(id);
    setPromotions((prev) => prev.map((p) => (p.id === id ? res.data : p)));
    pushToast(
      res.data.saved ? 'Deal Saved' : 'Removed from Saved',
      res.data.title,
      'info'
    );
  };

  const deletePromotion = async (id: string) => {
    await financeApi.deletePromotion(id);
    setPromotions((prev) => prev.filter((p) => p.id !== id));
    pushToast('Promotion Removed', 'Deleted promotion from your list.', 'info');
  };

  const syncScrapedPromotions = async () => {
    const prevCount = promotions.length;
    const res = await financeApi.syncScrapedPromotions();
    setPromotions(res.data);
    const added = Math.max(0, res.data.length - prevCount);
    pushToast(
      'Promotions Synced',
      added > 0
        ? `Found ${added} new bank, card & Koko deals via deal scraper!`
        : 'All bank, card & Koko scraped deals are already up to date.',
      added > 0 ? 'success' : 'info'
    );
  };

  const toggleSurplusRule = async (id: string) => {
    const res = await financeApi.toggleSurplusRule(id);
    setSurplusRules((prev) => prev.map((r) => (r.id === id ? res.data : r)));
    pushToast('Rule Updated', `${res.data.name} is now ${res.data.active ? 'On' : 'Paused'}.`);
  };

  const addQuickPreset = async (preset: Omit<QuickExpensePresetDto, 'id'>) => {
    const res = await financeApi.createQuickPreset(preset);
    setQuickPresets((prev) => [res.data, ...prev]);
    pushToast(
      'Quick Buy Saved',
      `${res.data.label} (Rs. ${res.data.amountLkr.toLocaleString()}) is now ready for 1-tap on Home.`
    );
  };

  const editQuickPreset = async (
    id: string,
    patch: Partial<Omit<QuickExpensePresetDto, 'id'>>
  ) => {
    const res = await financeApi.updateQuickPreset(id, patch);
    setQuickPresets((prev) => prev.map((item) => (item.id === id ? res.data : item)));
    pushToast('Quick Buy Updated', `Updated "${res.data.label}" preset.`);
  };

  const deleteQuickPreset = async (id: string) => {
    await financeApi.deleteQuickPreset(id);
    setQuickPresets((prev) => prev.filter((item) => item.id !== id));
    pushToast('Quick Buy Removed', 'Deleted item from your 1-tap list.', 'info');
  };

  const triggerQuickPreset = async (preset: QuickExpensePresetDto) => {
    await logQuickExpense({
      merchant: preset.merchant,
      categoryKey: preset.categoryKey,
      amountLkr: preset.amountLkr,
      paymentMethod: preset.paymentMethod,
      note: preset.note?.trim()
        ? `1-Tap Buy (${preset.label}) • ${preset.note.trim()}`
        : `1-Tap Instant Buy: ${preset.label}`,
    });
    const res = await financeApi.updateQuickPreset(preset.id, {
      tapCount: (preset.tapCount ?? 0) + 1,
    });
    setQuickPresets((prev) => prev.map((item) => (item.id === preset.id ? res.data : item)));
  };

  const openSettingsTab = useCallback((tab: SettingsTabId) => {
    setSettingsDialogTab(tab);
    setSettingsDialogOpen(true);
    setSidebarMobileOpen(false);
  }, []);

  const refreshSubscription = useCallback(
    async (_subscriberId?: string) => {
      if (!authUser) return;
      const [entRes, pkgRes] = await Promise.all([
        subscriptionApi.getEntitlements(true),
        subscriptionApi.getPublicPackages(),
      ]);
      setSubscriptionEntitlements(entRes.data);
      setSubscriptionPackages(pkgRes.data);
      setSubscriptionLiveConnected(entRes.live || pkgRes.live);
    },
    [authUser]
  );

  useEffect(() => {
    if (!authUser) {
      setSubscriptionEntitlements(null);
      setSubscriptionLiveConnected(false);
      return;
    }
    void refreshSubscription();
  }, [authUser, refreshSubscription]);

  const login = async (email: string, password: string) => {
    const session = await authApi.login({ email, password });
    setAuthUser(session.user);
    setActiveRoute('overview');
    setWorkspace('personal');
    setRouteHistory([]);
    pushToast('Signed In', `Welcome back, ${session.user.fullName}.`);
  };

  const register = async (fullName: string, email: string, password: string) => {
    const session = await authApi.register({ fullName, email, password });
    setAuthUser(session.user);
    setActiveRoute('overview');
    setWorkspace('personal');
    setRouteHistory([]);
    pushToast('Account Created', `Welcome to Aura Wealth, ${session.user.fullName}!`);
  };

  const logout = async () => {
    await authApi.logout();
    setAuthUser(null);
    setSettingsDialogOpen(false);
    setCoPilotOpen(false);
    setSubscriptionEntitlements(null);
    setDashboard({
      monthlyOutflowLkr: 0,
      monthlyCapLkr: 120000,
      netWorthLkr: 0,
      netWorthGrowthPct: 0,
      monthlyCapitalGainLkr: 0,
      groceryTotalLkr: 0,
      grocerySurplusLkr: 0,
      monthlyIncomeLkr: 0,
      smsLatencyMs: 0,
    });
    setEnvelopes([]);
    setSmsQueue([]);
    setAssetPillars([]);
    setIncomeStreams([]);
    setSinkingFunds([]);
    setPromotions([]);
    setQuickPresets([]);
    setSurplusRules([]);
    setCoPilotMessages([]);
    pushToast('Signed Out', 'You have been signed out safely.', 'info');
  };

  const checkoutSubscription = async (params: {
    packageCode: string;
    channel: 'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY';
    currency: 'LKR' | 'USD';
    startTrial: boolean;
    couponCode?: string;
  }) => {
    const res = await subscriptionApi.startCheckout(params);
    await refreshSubscription();
    pushToast(
      params.startTrial ? 'Free Trial Started' : 'Subscription Activated',
      `${params.packageCode} is now ${res.subscription.status}${
        res.amountCharged > 0
          ? ` (${res.currency} ${res.amountCharged.toLocaleString()})`
          : ''
      }.`
    );
  };

  const cancelActiveSubscription = async () => {
    await subscriptionApi.cancelSubscription();
    await refreshSubscription();
    pushToast(
      'Subscription Canceled',
      'Your plan will remain active until the end of the current billing period.',
      'info'
    );
  };

  const sendCoPilotMessage = async (text: string) => {
    const userMsg: CoPilotMessageDto = {
      id: `u-${Date.now()}`,
      role: 'user',
      text,
      timestamp: 'Just now',
    };
    setCoPilotMessages((prev) => [...prev, userMsg]);
    try {
      // aura-core-api enforces metered ai_copilot_queries quota atomically inside /api/v1/copilot/chat
      const res = await financeApi.sendCoPilotPrompt(text);
      setCoPilotMessages((prev) => [...prev, res.data]);
      void refreshSubscription();
    } catch (err) {
      const e = err as { status?: number; code?: string; message?: string };
      setCoPilotMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      if (e.status === 402 || e.code === 'QUOTA_EXCEEDED') {
        pushToast(
          'AI Monthly Quota Reached',
          e.message ?? 'Upgrade to Aura Pro for unlimited AI Helper chats.',
          'error'
        );
        openSettingsTab('subscription');
        return;
      }
      pushToast('AI Helper Unavailable', e.message ?? 'Could not reach AI Helper right now.', 'error');
    }
  };

  return (
    <AuraAppContext.Provider
      value={{
        authUser,
        authReady,
        login,
        register,
        logout,
        theme,
        toggleTheme,
        setAppearancePreview,
        workspace,
        switchWorkspace,
        activeRoute,
        canGoBack,
        navigate,
        goBack,
        categoryFilter,
        setCategoryFilter,
        sidebarDesktopOpen,
        setSidebarDesktopOpen,
        sidebarMobileOpen,
        setSidebarMobileOpen,
        coPilotOpen,
        setCoPilotOpen,
        settingsDialogOpen,
        setSettingsDialogOpen,
        settingsDialogTab,
        openSettingsTab,
        activeSubscriberId,
        setActiveSubscriberId,
        subscriptionEntitlements,
        subscriptionPackages,
        subscriptionLiveConnected,
        refreshSubscription,
        checkoutSubscription,
        cancelActiveSubscription,
        userSettings,
        saveUserSettings,
        resetUserSettings,
        apiBaseUrl,
        updateApiBaseUrl,
        apiSourceMode,
        dashboard,
        envelopes,
        smsQueue,
        assetPillars,
        incomeStreams,
        sinkingFunds,
        promotions,
        quickPresets,
        surplusRules,
        latestOtp,
        latestCardAlert,
        coPilotMessages,
        inspectedSms,
        setInspectedSms,
        toasts,
        pushToast,
        dismissToast,
        confirmSmsItem,
        simulateIncomingSms,
        commitScannedBill,
        updateEnvelopeCap,
        logQuickExpense,
        addAssetPillar,
        addIncomeStream,
        addSinkingFund,
        topUpSinkingFund,
        deleteSinkingFund,
        addPromotion,
        toggleSavePromotion,
        deletePromotion,
        syncScrapedPromotions,
        toggleSurplusRule,
        addQuickPreset,
        editQuickPreset,
        deleteQuickPreset,
        triggerQuickPreset,
        sendCoPilotMessage,
        refreshAllFromRest,
      }}
    >
      {children}
    </AuraAppContext.Provider>
  );
};

export function useAuraApp(): AuraAppContextValue {
  const ctx = useContext(AuraAppContext);
  if (!ctx) {
    throw new Error('useAuraApp must be used inside AuraAppProvider');
  }
  return ctx;
}
