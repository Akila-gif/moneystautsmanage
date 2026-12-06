import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Globe,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ChipSelector,
  Modal,
  PageHeader,
  SearchField,
  SegmentedControl,
  SelectInput,
  StatCard,
  TextInput,
  VisualCardTile,
} from '../../components/common';
import type { PromotionCategory, PromotionDto } from '../../types/domain';

type PromoViewTab = 'for-you' | 'all' | 'scraped' | 'manual' | 'saved';

const BRAND_PRESETS = [
  { code: 'KEELLS', name: 'Keells Super', accent: '#006B27' },
  { code: 'CARGILLS', name: 'Cargills Food City', accent: '#DC2626' },
  { code: 'KOKO', name: 'Koko', accent: '#6C2BD9' },
  { code: 'MINT', name: 'Mintpay', accent: '#0D9488' },
  { code: 'UBEREATS', name: 'Uber Eats', accent: '#16A34A' },
  { code: 'PICKME', name: 'PickMe', accent: '#CA8A04' },
  { code: 'COMB', name: 'Commercial Bank', accent: '#003A70' },
  { code: 'NTB', name: 'NTB Amex', accent: '#4F46E5' },
  { code: 'HNB', name: 'HNB', accent: '#0056A3' },
  { code: 'FRIMI', name: 'FriMi', accent: '#0284C7' },
];

function getPromoGradient(code: string, accentHex: string): string {
  switch (code.toUpperCase()) {
    case 'KEELLS':
      return 'linear-gradient(135deg, #064E3B 0%, #006B27 58%, #16A34A 100%)';
    case 'CARGILLS':
      return 'linear-gradient(135deg, #7F1D1D 0%, #B91C1C 58%, #DC2626 100%)';
    case 'KOKO':
      return 'linear-gradient(135deg, #4C1D95 0%, #6C2BD9 55%, #A855F7 100%)';
    case 'MINT':
      return 'linear-gradient(135deg, #064E3B 0%, #0D9488 58%, #14B8A6 100%)';
    case 'UBEREATS':
      return 'linear-gradient(135deg, #052E16 0%, #14532D 55%, #16A34A 100%)';
    case 'PICKME':
      return 'linear-gradient(135deg, #422006 0%, #A16207 58%, #CA8A04 100%)';
    case 'COMB':
      return 'linear-gradient(135deg, #001F3F 0%, #003A70 55%, #0058A8 100%)';
    case 'NTB':
      return 'linear-gradient(135deg, #1E1B4B 0%, #4F46E5 58%, #6366F1 100%)';
    case 'FRIMI':
      return 'linear-gradient(135deg, #0C4A6E 0%, #0284C7 58%, #38BDF8 100%)';
    case 'DIALOG':
      return 'linear-gradient(135deg, #881337 0%, #DC2626 58%, #F43F5E 100%)';
    default:
      return `linear-gradient(135deg, #18181B 0%, ${accentHex} 100%)`;
  }
}

export const PromotionsPage: React.FC = () => {
  const {
    promotions,
    userSettings,
    addPromotion,
    toggleSavePromotion,
    deletePromotion,
    syncScrapedPromotions,
    pushToast,
  } = useAuraApp();

  const [viewTab, setViewTab] = useState<PromoViewTab>('for-you');
  const [categoryFilter, setCategoryFilter] = useState<'All' | PromotionCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Add Promotion Manually Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [brandCode, setBrandCode] = useState('KEELLS');
  const [merchantName, setMerchantName] = useState('Keells Super');
  const [accentHex, setAccentHex] = useState('#006B27');
  const [title, setTitle] = useState('');
  const [discountBadge, setDiscountBadge] = useState('20% OFF');
  const [category, setCategory] = useState<PromotionCategory>('Groceries');
  const [eligibleMethod, setEligibleMethod] = useState('ComBank Visa •••• 4821');
  const [promoCode, setPromoCode] = useState('');
  const [expiresOn, setExpiresOn] = useState('Dec 31, 2026');
  const [minSpend, setMinSpend] = useState('3000');
  const [terms, setTerms] = useState('');
  const [savingPromo, setSavingPromo] = useState(false);

  // Build live lowercase profile of the user's linked Banks, Credit/Debit Cards & Payment Apps (Koko, Mintpay, FriMi...)
  const userLinkedProfileText = useMemo(() => {
    const tokens: string[] = [];
    if (userSettings.comBankSmsActive) tokens.push('commercial', 'combank', 'visa');
    if (userSettings.sampathApiActive) tokens.push('sampath', 'vishwa');
    (userSettings.linkedBanks ?? []).forEach((b) => {
      if (b.active) tokens.push(b.bankName, b.code);
    });
    (userSettings.linkedCards ?? []).forEach((c) => {
      tokens.push(c.nickname, c.bankName, c.network, c.kind);
    });
    (userSettings.paymentGateways ?? []).forEach((g) => {
      if (g.active) tokens.push(g.name, g.code, g.category);
    });
    return tokens.join(' ').toLowerCase();
  }, [userSettings]);

  const isMatchedForUser = (promo: PromotionDto): boolean => {
    if (promo.sourceType === 'manual') return true;
    if (promo.matchKeywords.includes('any')) return true;
    return promo.matchKeywords.some((kw) => userLinkedProfileText.includes(kw.toLowerCase()));
  };

  const counts = useMemo(() => {
    const matched = promotions.filter((p) => isMatchedForUser(p)).length;
    const scraped = promotions.filter((p) => p.sourceType === 'scraped').length;
    const manual = promotions.filter((p) => p.sourceType === 'manual').length;
    const saved = promotions.filter((p) => p.saved).length;
    return { matched, scraped, manual, saved, total: promotions.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promotions, userLinkedProfileText]);

  const visiblePromos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return promotions.filter((promo) => {
      const tabOk =
        viewTab === 'all'
          ? true
          : viewTab === 'for-you'
          ? isMatchedForUser(promo)
          : viewTab === 'scraped'
          ? promo.sourceType === 'scraped'
          : viewTab === 'manual'
          ? promo.sourceType === 'manual'
          : Boolean(promo.saved);

      const catOk = categoryFilter === 'All' || promo.category === categoryFilter;
      const searchOk =
        !q ||
        promo.merchantName.toLowerCase().includes(q) ||
        promo.title.toLowerCase().includes(q) ||
        promo.eligibleMethod.toLowerCase().includes(q) ||
        (promo.promoCode ?? '').toLowerCase().includes(q);
      return tabOk && catOk && searchOk;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promotions, viewTab, categoryFilter, searchQuery, userLinkedProfileText]);

  const handleSyncScraper = async () => {
    setSyncing(true);
    try {
      await syncScrapedPromotions();
    } finally {
      setSyncing(false);
    }
  };

  const handleCopyCode = (promo: PromotionDto) => {
    if (!promo.promoCode) return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(promo.promoCode);
    }
    setCopiedId(promo.id);
    setTimeout(() => setCopiedId(null), 1800);
    pushToast('Promo Code Copied', `Copied "${promo.promoCode}" for ${promo.merchantName}.`);
  };

  const handleCreateManualPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantName.trim() || !title.trim() || !discountBadge.trim()) {
      pushToast('Check Promotion', 'Please fill in the shop name, offer title, and discount badge.', 'error');
      return;
    }

    setSavingPromo(true);
    try {
      const lowerMethod = eligibleMethod.toLowerCase();
      const keywords = lowerMethod.includes('any')
        ? ['any']
        : lowerMethod.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);

      await addPromotion({
        brandCode: brandCode.trim().toUpperCase() || merchantName.slice(0, 5).toUpperCase(),
        merchantName: merchantName.trim(),
        title: title.trim(),
        discountBadge: discountBadge.trim().toUpperCase(),
        category,
        eligibleMethod: eligibleMethod.trim() || 'Any Card / Cash',
        matchKeywords: keywords.length > 0 ? keywords : ['any'],
        promoCode: promoCode.trim() ? promoCode.trim().toUpperCase() : undefined,
        expiresOn: expiresOn.trim() || 'Dec 31, 2026',
        minSpendLkr: Number(minSpend.replace(/[^0-9]/g, '')) || undefined,
        sourceType: 'manual',
        sourceLabel: 'Added Manually by You',
        terms: terms.trim() || 'Saved manually for quick use at checkout.',
        saved: true,
        accentHex,
      });

      setTitle('');
      setPromoCode('');
      setTerms('');
      setAddOpen(false);
    } finally {
      setSavingPromo(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Promotions & Deals"
        title="Promotions & Deals"
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              loading={syncing}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void handleSyncScraper()}
            >
              Sync Scraped Deals
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setAddOpen(true)}
            >
              Add Promotion
            </Button>
          </div>
        }
      />

      {/* Top 4 Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Matched For Your Cards"
          value={String(counts.matched)}
          subLabel="Ready for your ComBank, Amex, HNB & Koko"
          accentColor="#34C759"
          badgeTone="green"
          badgeText="For You"
        />
        <StatCard
          label="Auto-Scraped Deals"
          value={String(counts.scraped)}
          subLabel="Collected from bank, Koko & shop feeds"
          accentColor="#007AFF"
          badgeTone="blue"
          badgeText="Live Feed"
        />
        <StatCard
          label="Added Manually"
          value={String(counts.manual)}
          subLabel="Your personal vouchers & SMS codes"
          accentColor="#5856D6"
          badgeTone="purple"
          badgeText="Personal"
        />
        <StatCard
          label="Saved Bookmarks"
          value={String(counts.saved)}
          subLabel="Pinned for fast checkout use"
          accentColor="#FF9500"
          badgeTone="orange"
          badgeText="Pinned"
        />
      </div>

      {/* Live Auto-Scraper Source Ribbon */}
      <Card muted padding="sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#EAF9EE] text-[#34C759] flex items-center justify-center shrink-0 mt-0.5">
              <Globe className="w-4 h-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  Auto-Deal Scraper &amp; Card Matcher Active
                </span>
                <Badge tone="green" dot>
                  Live Sources
                </Badge>
              </div>
              <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Automatically scans Sri Lankan bank portals (ComBank, NTB Amex, HNB), BNPL apps (Koko, Mintpay, FriMi), and Keells/Cargills/Uber Eats offers, then highlights deals matching your linked cards.
              </p>
            </div>
          </div>

          <Button
            variant="subtle"
            size="xs"
            loading={syncing}
            leftIcon={<Sparkles className="w-3.5 h-3.5" />}
            onClick={() => void handleSyncScraper()}
            className="shrink-0 self-start md:self-center"
          >
            Check New Deals
          </Button>
        </div>
      </Card>

      {/* Main Deals Explorer Card */}
      <Card className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <SegmentedControl<PromoViewTab>
              value={viewTab}
              onChange={setViewTab}
              options={[
                { value: 'for-you', label: `For Your Cards (${counts.matched})` },
                { value: 'all', label: `All Deals (${counts.total})` },
                { value: 'scraped', label: `Auto-Scraped (${counts.scraped})` },
                { value: 'manual', label: `Added by Me (${counts.manual})` },
                { value: 'saved', label: `Saved (${counts.saved})` },
              ]}
            />
          </div>

          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search Koko, Keells, Visa, code..."
            shortcutHint=""
            className="w-full lg:w-64"
          />
        </div>

        <ChipSelector<'All' | PromotionCategory>
          value={categoryFilter}
          onChange={setCategoryFilter}
          options={[
            { value: 'All', label: 'All Categories' },
            { value: 'Groceries', label: 'Groceries' },
            { value: 'Food & Delivery', label: 'Food & Delivery' },
            { value: 'Transport', label: 'Transport' },
            { value: 'Shopping', label: 'Shopping' },
            { value: 'Bills', label: 'Bills' },
          ]}
        />

        {/* Branded Visual Promotion Cards Grid */}
        {visiblePromos.length === 0 ? (
          <div
            className="p-8 rounded-2xl border border-dashed text-center space-y-2"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
          >
            <Tag className="w-7 h-7 mx-auto opacity-50" />
            <div className="text-xs font-semibold">No promotions found for this filter.</div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button variant="secondary" size="xs" onClick={() => void handleSyncScraper()}>
                Sync Scraped Deals
              </Button>
              <Button variant="primary" size="xs" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setAddOpen(true)}>
                Add Promotion Manually
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 min-w-0">
            {visiblePromos.map((promo) => {
              const matched = isMatchedForUser(promo);
              const isCopied = copiedId === promo.id;

              return (
                <VisualCardTile
                  key={promo.id}
                  active={matched}
                  cardGradient={getPromoGradient(promo.brandCode, promo.accentHex)}
                  topLeft={
                    <BrandLogo
                      code={promo.brandCode}
                      size="lg"
                      fallbackLabel={promo.merchantName}
                    />
                  }
                  topRight={
                    <span className="px-2.5 py-1 rounded-full bg-white text-[#1C1C1E] text-[11px] font-extrabold mono-nums shadow-sm">
                      {promo.discountBadge}
                    </span>
                  }
                  bottomLeft={
                    <div className="leading-tight">
                      <div className="text-[10px] text-white/80">{promo.eligibleMethod}</div>
                      <div className="text-[11px] font-bold text-white mt-0.5">
                        Ends {promo.expiresOn}
                      </div>
                    </div>
                  }
                  bottomRight={
                    matched ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#34C759]/30 text-white border border-[#4ADE80]/50 text-[10px] font-bold backdrop-blur-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4ADE80]" />
                        <span>Your Card</span>
                      </span>
                    ) : undefined
                  }
                  title={promo.title}
                  subtitle={`${promo.terms}${
                    promo.minSpendLkr ? ` • Min Rs. ${promo.minSpendLkr.toLocaleString()}` : ''
                  }`}
                  footerLeft={
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone={promo.sourceType === 'scraped' ? 'blue' : 'purple'}>
                        {promo.sourceType === 'scraped' ? 'Auto-Scraped' : 'Manual'}
                      </Badge>
                      <Badge tone="neutral">{promo.category}</Badge>
                    </div>
                  }
                  footerRight={
                    <>
                      {promo.promoCode && (
                        <Button
                          variant="subtle"
                          size="xs"
                          leftIcon={isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          onClick={() => handleCopyCode(promo)}
                        >
                          {isCopied ? 'Copied' : promo.promoCode}
                        </Button>
                      )}

                      <button
                        type="button"
                        onClick={() => void toggleSavePromotion(promo.id)}
                        title={promo.saved ? 'Remove Bookmark' : 'Save Deal'}
                        aria-label={promo.saved ? 'Remove Bookmark' : 'Save Deal'}
                        className={`p-1.5 rounded-lg border apple-press ${
                          promo.saved ? 'text-[#FF9500] border-[#FF9500]/40 bg-[#FFF4E5]' : ''
                        }`}
                        style={
                          !promo.saved
                            ? {
                                backgroundColor: 'var(--bg-muted)',
                                borderColor: 'var(--border-hairline)',
                                color: 'var(--text-tertiary)',
                              }
                            : undefined
                        }
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${promo.saved ? 'fill-current' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => void deletePromotion(promo.id)}
                        title="Remove Promotion"
                        aria-label={`Remove ${promo.title}`}
                        className="p-1.5 rounded-lg hover:bg-[#FFEBEA] text-[#8E8E93] hover:text-[#FF3B30] apple-spring"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  }
                />
              );
            })}
          </div>
        )}
      </Card>

      {/* Modal: Add Promotion Manually */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Promotion Manually"
        subtitle="Save any bank card offer, SMS promo code, or shop discount"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={savingPromo}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={(e) => void handleCreateManualPromo(e)}
            >
              Save Promotion
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleCreateManualPromo(e)} className="space-y-3.5">
          {/* Brand Presets */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
              Quick Pick Brand (or type any shop below)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {BRAND_PRESETS.map((b) => (
                <button
                  key={b.code}
                  type="button"
                  onClick={() => {
                    setBrandCode(b.code);
                    setMerchantName(b.name);
                    setAccentHex(b.accent);
                  }}
                  className="px-2 py-1 rounded-lg border text-[11px] font-semibold apple-press"
                  style={{
                    backgroundColor: brandCode === b.code ? b.accent : 'var(--bg-muted)',
                    borderColor: brandCode === b.code ? b.accent : 'var(--border-hairline)',
                    color: brandCode === b.code ? '#FFFFFF' : 'var(--text-secondary)',
                  }}
                >
                  {b.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Shop / Brand Name"
              value={merchantName}
              onChange={(e) => {
                setMerchantName(e.target.value);
                setBrandCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase());
              }}
              placeholder="e.g. Keells, Koko, Pizza Hut"
            />
            <TextInput
              label="Discount Badge"
              value={discountBadge}
              onChange={(e) => setDiscountBadge(e.target.value)}
              placeholder="e.g. 25% OFF or Rs. 1,000 OFF"
            />
          </div>

          <TextInput
            label="Offer Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. 20% Off Weekend Grocery Shopping"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectInput<PromotionCategory>
              label="Category"
              value={category}
              onChange={setCategory}
              options={[
                { value: 'Groceries', label: 'Groceries' },
                { value: 'Food & Delivery', label: 'Food & Delivery' },
                { value: 'Transport', label: 'Transport' },
                { value: 'Shopping', label: 'Shopping' },
                { value: 'Bills', label: 'Bills' },
              ]}
            />
            <SelectInput
              label="Required Card / Payment App"
              value={eligibleMethod}
              onChange={setEligibleMethod}
              options={[
                { value: 'ComBank Visa •••• 4821', label: 'ComBank Visa •••• 4821' },
                { value: 'NTB Amex •••• 1042', label: 'NTB Amex •••• 1042' },
                { value: 'HNB Debit •••• 6619', label: 'HNB Debit •••• 6619' },
                { value: 'Koko (BNPL)', label: 'Koko (BNPL)' },
                { value: 'Mintpay (BNPL)', label: 'Mintpay (BNPL)' },
                { value: 'FriMi Wallet', label: 'FriMi Wallet' },
                { value: 'Any Card / Cash', label: 'Any Card / Cash' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <TextInput
              label="Promo Code (Optional)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="SAVE20"
              monospace
            />
            <TextInput
              label="Expiry Date"
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              placeholder="Dec 31, 2026"
            />
            <TextInput
              label="Min Spend (LKR)"
              type="number"
              min={0}
              value={minSpend}
              onChange={(e) => setMinSpend(e.target.value)}
              placeholder="3000"
              monospace
            />
          </div>

          <TextInput
            label="Terms / Note (Optional)"
            value={terms}
            onChange={(e) => setTerms(e.target.value)}
            placeholder="e.g. Valid on weekends only, max Rs. 2,000 off"
          />
        </form>
      </Modal>
    </div>
  );
};
