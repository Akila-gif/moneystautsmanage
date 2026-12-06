import React, { useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  MessageSquareText,
  Plus,
  RefreshCw,
  ShoppingCart,
  Sparkles,
  Trash2,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  SegmentedControl,
  SelectInput,
  SwitchToggle,
  TextInput,
  VisualCardTile,
} from '../../components/common';
import {
  classifyMerchantMessage,
  createSyncSampleForMerchant,
  DIRECT_MERCHANT_FEEDS,
  EXTRA_SHOP_PRESETS,
  getCategoryGradient,
  getCategoryLabel,
  type DirectMerchantFeedConfig,
  type MerchantGroupKey,
} from '../../services/merchants/merchantClassifier';

type FeedFilter = 'All' | MerchantGroupKey;

const CUSTOM_SHOPS_STORAGE_KEY = 'aura_custom_merchant_feeds_v1';

function loadCustomShops(): DirectMerchantFeedConfig[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SHOPS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DirectMerchantFeedConfig[]) : [];
  } catch {
    return [];
  }
}

function saveCustomShops(list: DirectMerchantFeedConfig[]): void {
  try {
    localStorage.setItem(CUSTOM_SHOPS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

function matchTransactionToFeedId(
  merchant: string,
  subtitle: string,
  allFeeds: DirectMerchantFeedConfig[]
): string | null {
  const combined = `${merchant} ${subtitle}`.toLowerCase();

  // Priority check: Uber Eats before Uber, PickMe Food before PickMe
  if (/uber\s*eats|ubereats/i.test(combined)) return 'uber-eats';
  if (/pick\s*me\s*food|pickmefood/i.test(combined)) return 'pickme-food';
  if (/\buber\b/i.test(combined)) return 'uber-ride';
  if (/pick\s*me|pickme/i.test(combined)) return 'pickme-ride';
  if (/keells/i.test(combined)) return 'keells';
  if (/cargills|food\s*city/i.test(combined)) return 'cargills';

  for (const feed of allFeeds) {
    if (
      feed.isCustom &&
      merchant.trim().toLowerCase().includes(feed.name.trim().toLowerCase())
    ) {
      return feed.id;
    }
  }
  return null;
}

export interface MerchantFeedsSectionProps {
  onCategoryFilterChange?: (cat: 'All' | MerchantGroupKey) => void;
}

export const MerchantFeedsSection: React.FC<MerchantFeedsSectionProps> = ({
  onCategoryFilterChange,
}) => {
  const { smsQueue, logQuickExpense, pushToast } = useAuraApp();

  const [filter, setFilter] = useState<FeedFilter>('All');
  const [customFeeds, setCustomFeeds] = useState<DirectMerchantFeedConfig[]>(() => loadCustomShops());
  const [enabledFeeds, setEnabledFeeds] = useState<Record<string, boolean>>(() => {
    const map: Record<string, boolean> = {};
    DIRECT_MERCHANT_FEEDS.forEach((f) => {
      map[f.id] = true;
    });
    return map;
  });
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [rawInput, setRawInput] = useState('');

  // Add Any Custom Shop Form State
  const [showAddShop, setShowAddShop] = useState(false);
  const [shopName, setShopName] = useState('');
  const [shopCode, setShopCode] = useState('');
  const [shopDomain, setShopDomain] = useState('');
  const [shopCategory, setShopCategory] = useState<MerchantGroupKey>('Groceries');
  const [shopDesc, setShopDesc] = useState('');

  // Combine default 6 + user-added shops + auto-discovered shops from any other payment in smsQueue!
  const { allFeeds, merchantStats } = useMemo(() => {
    const pinned: DirectMerchantFeedConfig[] = [...DIRECT_MERCHANT_FEEDS, ...customFeeds];
    const stats: Record<string, { amount: number; count: number }> = {};
    pinned.forEach((f) => {
      stats[f.id] = { amount: 0, count: 0 };
    });

    // Auto-discover any OTHER shop paid via Manual Entry, OCR Scan, or Bank SMS!
    const discoveredMap = new Map<string, DirectMerchantFeedConfig>();

    smsQueue.forEach((item) => {
      const matchedId = matchTransactionToFeedId(item.merchant, item.subtitle, pinned);
      if (matchedId && stats[matchedId]) {
        stats[matchedId].amount += item.amountLkr;
        stats[matchedId].count += 1;
        return;
      }

      const normKey = `auto-${item.merchant.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      if (!discoveredMap.has(normKey)) {
        const upperMerchant = item.merchant.toUpperCase();
        const inferredCode = upperMerchant.includes('ARPICO')
          ? 'ARPICO'
          : upperMerchant.includes('GLOMARK')
          ? 'GLOMARK'
          : upperMerchant.includes('SPAR')
          ? 'SPAR'
          : upperMerchant.includes('BARISTA')
          ? 'BARISTA'
          : upperMerchant.includes('PIZZA')
          ? 'PIZZAHUT'
          : upperMerchant.includes('DIALOG')
          ? 'DIALOG'
          : upperMerchant.includes('SLT')
          ? 'SLT'
          : upperMerchant.includes('CEB')
          ? 'CEB'
          : item.initials || item.merchant.slice(0, 4).toUpperCase();

        discoveredMap.set(normKey, {
          id: normKey,
          brandCode: inferredCode,
          name: item.merchant,
          categoryKey: item.categoryKey,
          categoryLabel: getCategoryLabel(item.categoryKey),
          syncChannel: item.source || 'Auto-Detected Payment',
          description: `Auto-grouped into ${getCategoryLabel(item.categoryKey)}`,
          gradient: getCategoryGradient(item.categoryKey),
          sampleSms: `Paid LKR ${item.amountLkr.toFixed(2)} at ${item.merchant}`,
          defaultPaymentMethod: item.source || 'Card / Bank SMS',
          isCustom: false,
        });
        stats[normKey] = { amount: 0, count: 0 };
      }

      stats[normKey].amount += item.amountLkr;
      stats[normKey].count += 1;
    });

    const combined = [...pinned, ...Array.from(discoveredMap.values())];
    return { allFeeds: combined, merchantStats: stats };
  }, [customFeeds, smsQueue]);

  const countsByCategory = useMemo(() => {
    return {
      All: allFeeds.length,
      Transport: allFeeds.filter((f) => f.categoryKey === 'Transport').length,
      Food: allFeeds.filter((f) => f.categoryKey === 'Food').length,
      Groceries: allFeeds.filter((f) => f.categoryKey === 'Groceries').length,
      Utilities: allFeeds.filter((f) => f.categoryKey === 'Utilities').length,
    };
  }, [allFeeds]);

  const visibleFeeds = useMemo(() => {
    if (filter === 'All') return allFeeds;
    return allFeeds.filter((f) => f.categoryKey === filter);
  }, [allFeeds, filter]);

  const liveClassification = useMemo(() => classifyMerchantMessage(rawInput), [rawInput]);

  const handleFilterChange = (next: FeedFilter) => {
    setFilter(next);
    onCategoryFilterChange?.(next);
  };

  const handleAddCustomShop = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = shopName.trim();
    if (!trimmed) {
      pushToast('Enter Shop Name', 'Please choose a preset or enter any shop name.', 'error');
      return;
    }

    const newFeed: DirectMerchantFeedConfig = {
      id: `shop-${Date.now()}`,
      brandCode: (shopCode.trim() || trimmed.replace(/[^A-Za-z0-9]/g, '').slice(0, 8)).toUpperCase(),
      customDomain: shopDomain.trim() || undefined,
      name: trimmed,
      categoryKey: shopCategory,
      categoryLabel: getCategoryLabel(shopCategory),
      syncChannel: 'SMS + Receipt Auto-Match',
      description: shopDesc.trim() || `Grouped under ${getCategoryLabel(shopCategory)}`,
      gradient: getCategoryGradient(shopCategory),
      sampleSms: `ComBank Alert: Paid LKR 2,500.00 at ${trimmed.toUpperCase()}.`,
      defaultPaymentMethod: 'ComBank Visa •••• 4821',
      isCustom: true,
    };

    const nextList = [newFeed, ...customFeeds];
    setCustomFeeds(nextList);
    saveCustomShops(nextList);
    setEnabledFeeds((prev) => ({ ...prev, [newFeed.id]: true }));
    setShopName('');
    setShopCode('');
    setShopDomain('');
    setShopDesc('');
    setShowAddShop(false);
    handleFilterChange(shopCategory);
    pushToast('Shop Added', `${newFeed.name} added under ${newFeed.categoryLabel}.`);
  };

  const handleRemoveCustomShop = (id: string) => {
    const nextList = customFeeds.filter((f) => f.id !== id);
    setCustomFeeds(nextList);
    saveCustomShops(nextList);
    pushToast('Shop Removed', 'Removed custom shop card.', 'info');
  };

  const handleSyncOne = async (feed: DirectMerchantFeedConfig) => {
    setSyncingId(feed.id);
    try {
      const sample = createSyncSampleForMerchant(feed);
      await logQuickExpense(sample);
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAllActive = async () => {
    const activeFeeds = visibleFeeds.filter((f) => enabledFeeds[f.id] ?? true);
    if (activeFeeds.length === 0) {
      pushToast('No Active Shops', 'Turn on at least one shop feed to sync.', 'info');
      return;
    }
    setSyncingId('all');
    try {
      for (const feed of activeFeeds) {
        const sample = createSyncSampleForMerchant(feed);
        await logQuickExpense(sample);
      }
      pushToast(
        'Feeds Synced',
        `Pulled and sorted ${activeFeeds.length} updates into their matching categories.`
      );
    } finally {
      setSyncingId(null);
    }
  };

  const handleLogParsedMessage = async () => {
    if (!liveClassification) return;
    await logQuickExpense({
      merchant: liveClassification.merchantName,
      categoryKey: liveClassification.categoryKey,
      amountLkr: liveClassification.amountLkr,
      paymentMethod: liveClassification.paymentMethod,
      note: liveClassification.note,
    });
    setRawInput('');
  };

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
          <span>Shops &amp; Direct App Feeds</span>
        </span>
      }
      subtitle="Uber, PickMe, Keells, Cargills, plus any other shop you pay — automatically sorted into its right category"
      headerRight={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="subtle"
            size="xs"
            leftIcon={showAddShop ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            onClick={() => setShowAddShop((v) => !v)}
          >
            {showAddShop ? 'Close' : 'Add Any Shop'}
          </Button>
          <Button
            variant="primary"
            size="xs"
            loading={syncingId === 'all'}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            onClick={() => void handleSyncAllActive()}
          >
            Sync Active
          </Button>
        </div>
      }
      className="space-y-4"
    >
      {/* Add Any Custom Shop / Sri Lankan Brand Form */}
      {showAddShop && (
        <form
          onSubmit={handleAddCustomShop}
          className="p-4 rounded-2xl border space-y-3 animate-spring-in"
          style={{
            backgroundColor: 'var(--bg-muted)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Add Another Shop, App, or Utility Provider
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Pick a popular Sri Lankan shop below or type any local shop name — it will appear under its category automatically.
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EXTRA_SHOP_PRESETS.map((preset) => (
              <button
                key={preset.brandCode}
                type="button"
                onClick={() => {
                  setShopName(preset.name);
                  setShopCode(preset.brandCode);
                  setShopDomain(preset.customDomain ?? '');
                  setShopCategory(preset.categoryKey);
                  setShopDesc(preset.description);
                }}
                className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-press"
                style={{
                  backgroundColor:
                    shopCode === preset.brandCode ? 'var(--accent-primary, #007AFF)' : 'var(--bg-surface)',
                  borderColor:
                    shopCode === preset.brandCode ? 'var(--accent-primary, #007AFF)' : 'var(--border-hairline)',
                  color: shopCode === preset.brandCode ? '#FFFFFF' : 'var(--text-secondary)',
                }}
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Shop / App Name"
              value={shopName}
              onChange={(e) => {
                setShopName(e.target.value);
                setShopCode('');
              }}
              placeholder="e.g. Arpico, Barista, Nimal Pharmacy"
            />
            <SelectInput<MerchantGroupKey>
              label="Suitable Category"
              value={shopCategory}
              onChange={setShopCategory}
              options={[
                { value: 'Groceries', label: 'Groceries' },
                { value: 'Food', label: 'Food & Delivery' },
                { value: 'Transport', label: 'Transport (Rides & Fuel)' },
                { value: 'Utilities', label: 'Utilities & Bills' },
              ]}
            />
            <TextInput
              label="Official Website (Optional — for Logo)"
              value={shopDomain}
              onChange={(e) => setShopDomain(e.target.value)}
              placeholder="e.g. glomark.lk or dialog.lk"
              monospace
            />
            <TextInput
              label="Short Note (Optional)"
              value={shopDesc}
              onChange={(e) => setShopDesc(e.target.value)}
              placeholder="e.g. Weekly family shopping"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="xs" onClick={() => setShowAddShop(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="xs" leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Add to {getCategoryLabel(shopCategory)}
            </Button>
          </div>
        </form>
      )}

      {/* Category Filter Bar (Now includes Utilities & Dynamic Counts) */}
      <SegmentedControl<FeedFilter>
        fullWidth
        value={filter}
        onChange={handleFilterChange}
        options={[
          { value: 'All', label: `All (${countsByCategory.All})` },
          { value: 'Transport', label: `Transport (${countsByCategory.Transport})`, icon: <Car className="w-3.5 h-3.5" /> },
          { value: 'Food', label: `Food (${countsByCategory.Food})`, icon: <Utensils className="w-3.5 h-3.5" /> },
          { value: 'Groceries', label: `Groceries (${countsByCategory.Groceries})`, icon: <ShoppingCart className="w-3.5 h-3.5" /> },
          { value: 'Utilities', label: `Bills (${countsByCategory.Utilities})`, icon: <Zap className="w-3.5 h-3.5" /> },
        ]}
      />

      {/* Visual Merchant Cards with Larger Official Icons */}
      {visibleFeeds.length === 0 ? (
        <div
          className="p-6 rounded-2xl border border-dashed text-center space-y-2"
          style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
        >
          <div className="text-xs font-semibold">No shops linked under {filter} yet.</div>
          <Button
            variant="subtle"
            size="xs"
            leftIcon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => {
              if (filter !== 'All') setShopCategory(filter);
              setShowAddShop(true);
            }}
          >
            Add a {filter} Shop or Bill Provider
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 min-w-0">
          {visibleFeeds.map((feed) => {
            const isOn = enabledFeeds[feed.id] ?? true;
            const stat = merchantStats[feed.id] ?? { amount: 0, count: 0 };
            const isAutoDetected = feed.id.startsWith('auto-');
            const categoryTone =
              feed.categoryKey === 'Transport'
                ? 'indigo'
                : feed.categoryKey === 'Food'
                ? 'orange'
                : feed.categoryKey === 'Utilities'
                ? 'purple'
                : 'green';

            return (
              <VisualCardTile
                key={feed.id}
                active={isOn}
                cardGradient={feed.gradient}
                topLeft={
                  <BrandLogo
                    code={feed.brandCode}
                    size="lg"
                    fallbackLabel={feed.isCustom || isAutoDetected ? feed.name : undefined}
                    customDomain={feed.customDomain}
                  />
                }
                topRight={
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md border ${
                      isOn
                        ? 'bg-[#34C759]/25 text-white border-[#34C759]/50'
                        : 'bg-black/35 text-white/75 border-white/20'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isOn ? 'bg-[#4ADE80]' : 'bg-white/50'}`} />
                    <span>{isAutoDetected ? 'DETECTED' : isOn ? 'AUTO-SORT' : 'PAUSED'}</span>
                  </span>
                }
                bottomLeft={
                  <div className="leading-tight">
                    <div className="text-[10px] text-white/75 truncate">{feed.syncChannel}</div>
                    <div className="text-xs font-extrabold mono-nums text-white mt-0.5">
                      Rs. {stat.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                  </div>
                }
                bottomRight={
                  <span className="px-2 py-0.5 rounded-md bg-white/20 text-[10px] font-bold text-white backdrop-blur-sm">
                    {stat.count} {stat.count === 1 ? 'bill' : 'bills'}
                  </span>
                }
                title={feed.name}
                subtitle={feed.description}
                footerLeft={<Badge tone={categoryTone}>{feed.categoryLabel}</Badge>}
                footerRight={
                  <>
                    <Button
                      variant="secondary"
                      size="xs"
                      disabled={!isOn}
                      loading={syncingId === feed.id}
                      onClick={() => void handleSyncOne(feed)}
                    >
                      Sync
                    </Button>
                    <SwitchToggle
                      size="sm"
                      checked={isOn}
                      onChange={(val) =>
                        setEnabledFeeds((prev) => ({
                          ...prev,
                          [feed.id]: val,
                        }))
                      }
                      ariaLabel={`Toggle ${feed.name} auto-sync`}
                    />
                    {feed.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomShop(feed.id)}
                        title="Remove Shop"
                        aria-label={`Remove ${feed.name}`}
                        className="p-1 rounded-lg hover:bg-[#FFEBEA] text-[#8E8E93] hover:text-[#FF3B30] apple-spring"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {/* Live Auto-Sort Tester (Works for Uber, PickMe, Keells, Cargills AND ANY other shop!) */}
      <details
        className="rounded-2xl border p-3.5 text-xs"
        style={{
          backgroundColor: 'var(--bg-muted)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <summary
          className="cursor-pointer font-bold flex items-center justify-between gap-2 select-none"
          style={{ color: 'var(--text-primary)' }}
        >
          <span className="inline-flex items-center gap-2">
            <MessageSquareText className="w-4 h-4" style={{ color: 'var(--accent-primary, #007AFF)' }} />
            <span>Test Smart Auto-Sort (Paste Any Shop SMS or Receipt Email)</span>
          </span>
          <Badge tone="blue">Live Classifier</Badge>
        </summary>

        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {DIRECT_MERCHANT_FEEDS.map((feed) => (
              <button
                key={feed.id}
                type="button"
                onClick={() => setRawInput(feed.sampleSms)}
                className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-press"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                Sample: {feed.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                setRawInput('ComBank Alert: Paid LKR 4,250.00 at ARPICO SUPERCENTRE HYDE PARK.')
              }
              className="px-2.5 py-1 rounded-lg border text-[11px] font-semibold apple-press"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              Sample: Other Shop (Arpico)
            </button>
          </div>

          <textarea
            rows={2}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="Paste any bank SMS or receipt email (e.g. 'Paid LKR 2,400.00 at BARISTA COFFEE COLOMBO')..."
            className="w-full rounded-xl border p-3 text-xs font-medium focus:outline-none focus:border-[#007AFF]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />

          {liveClassification && (
            <div
              className="p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-spring-in"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0" />
                <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                  {liveClassification.merchantName}
                </span>
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
                <Badge
                  tone={
                    liveClassification.categoryKey === 'Transport'
                      ? 'indigo'
                      : liveClassification.categoryKey === 'Food'
                      ? 'orange'
                      : liveClassification.categoryKey === 'Utilities'
                      ? 'purple'
                      : 'green'
                  }
                >
                  {liveClassification.categoryLabel}
                </Badge>
                <span className="mono-nums font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  LKR {liveClassification.amountLkr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>

              <Button variant="primary" size="xs" onClick={() => void handleLogParsedMessage()}>
                Add to {liveClassification.categoryKey}
              </Button>
            </div>
          )}
        </div>
      </details>
    </Card>
  );
};
