import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Crown,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  InfoBanner,
  SelectInput,
  TextInput,
} from '../../components/common';
import { formatRs } from '../../utils/formatters';

const FEATURE_LABELS: Record<string, string> = {
  ai_copilot_queries: 'AI Helper Monthly Chats',
  sms_auto_sync: 'iPhone & Android Bank SMS Auto-Sync',
  bucket_promo_matcher: 'AI Bucket List Deal Matcher',
  linked_banks_max: 'Linked Banks & Cards',
  quick_buy_max_items: 'Home 1-Tap Quick Buy Buttons',
  cloud_backup: 'Encrypted Multi-Device Backup',
};

function statusBadgeTone(status: string): 'green' | 'blue' | 'orange' | 'red' | 'neutral' {
  switch (status) {
    case 'ACTIVE':
      return 'green';
    case 'TRIALING':
      return 'blue';
    case 'GRACE_PERIOD':
      return 'orange';
    case 'SUSPENDED':
      return 'red';
    default:
      return 'neutral';
  }
}

function statusFriendlyLabel(status: string): string {
  switch (status) {
    case 'ACTIVE':
      return 'Active';
    case 'TRIALING':
      return 'Free Trial';
    case 'GRACE_PERIOD':
      return 'Grace Period';
    case 'SUSPENDED':
      return 'Paused';
    case 'CANCELED':
      return 'Canceling';
    default:
      return 'Free Plan';
  }
}

export const SubscriptionSettingsPanel: React.FC = () => {
  const {
    subscriptionEntitlements,
    subscriptionPackages,
    subscriptionLiveConnected,
    refreshSubscription,
    checkoutSubscription,
    cancelActiveSubscription,
    pushToast,
  } = useAuraApp();

  const [couponCode, setCouponCode] = useState('');
  const [channel, setChannel] = useState<'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY'>(
    'PAYHERE'
  );
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleCheckout = async (packageCode: string, startTrial: boolean) => {
    setBusyCode(`${packageCode}-${startTrial ? 'trial' : 'paid'}`);
    try {
      await checkoutSubscription({
        packageCode,
        channel,
        currency: channel === 'PAYHERE' ? 'LKR' : 'USD',
        startTrial,
        couponCode: couponCode.trim() || undefined,
      });
      setCouponCode('');
    } catch (err) {
      pushToast(
        'Subscription Notice',
        err instanceof Error ? err.message : 'Unable to update your plan right now.',
        'error'
      );
    } finally {
      setBusyCode(null);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshSubscription();
      pushToast(
        'Plan Status Updated',
        'Your Aura Wealth subscription and feature limits are up to date.'
      );
    } finally {
      setRefreshing(false);
    }
  };

  const ent = subscriptionEntitlements;
  const featureEntries = Object.entries(ent?.features ?? {});
  const displayPlanName =
    ent?.planName?.replace(' (Offline Fallback)', '') ?? 'Aura Free';

  return (
    <div className="space-y-4 pt-1">
      {/* Current User Membership Summary */}
      <div
        className="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          backgroundColor: 'var(--bg-muted)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: ent?.inGracePeriod
                ? '#FFF4E5'
                : 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
              color: ent?.inGracePeriod
                ? '#D97706'
                : 'var(--accent-primary, #007AFF)',
            }}
          >
            <Crown className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                {displayPlanName}
              </span>
              <Badge tone={statusBadgeTone(ent?.status ?? 'FREE')}>
                {statusFriendlyLabel(ent?.status ?? 'FREE')}
              </Badge>
            </div>
            <div className="text-[11px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              {ent?.inGracePeriod
                ? `Grace Period active — ${ent.daysLeftInGrace} day(s) remaining to renew`
                : ent?.inTrial
                ? `Free Trial active — ${ent.daysLeftInTrial} day(s) left`
                : ent?.currentPeriodEnd
                ? `Active through ${new Date(ent.currentPeriodEnd).toLocaleDateString('en-US', {
                    month: 'short',
                    day: '2-digit',
                    year: 'numeric',
                  })}`
                : 'Upgrade anytime to unlock unlimited AI Helper & Bank SMS sync'}
            </div>
          </div>
        </div>

        <Button
          variant="secondary"
          size="xs"
          loading={refreshing}
          leftIcon={<RefreshCw className="w-3 h-3" />}
          onClick={() => void handleRefresh()}
          className="shrink-0 self-start sm:self-center"
        >
          Refresh Status
        </Button>
      </div>

      {/* Live Grace Period or Trial Warning Banner */}
      {ent?.bannerMessage && (
        <InfoBanner
          accentStripeColor={ent.inGracePeriod ? '#FF9500' : '#007AFF'}
          icon={
            ent.inGracePeriod ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4" />
            )
          }
          iconBg={ent.inGracePeriod ? '#FFF4E5' : '#EBF5FF'}
          iconColor={ent.inGracePeriod ? '#D97706' : '#007AFF'}
          eyebrow={ent.inGracePeriod ? 'Renewal Attention Needed' : 'Free Trial Ending Soon'}
          description={ent.bannerMessage}
        />
      )}

      {/* User's Included Features & Monthly Usage */}
      {featureEntries.length > 0 && (
        <Card
          muted
          padding="sm"
          title="Your Included Features & Usage"
          subtitle="Features and monthly limits active on your current plan"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {featureEntries.map(([code, feat]) => (
              <div
                key={code}
                className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <span className="font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {FEATURE_LABELS[code] ?? code.replace(/_/g, ' ')}
                </span>
                <Badge tone={feat.allowed ? 'green' : 'neutral'}>
                  {feat.valueType === 'BOOLEAN'
                    ? feat.allowed
                      ? 'Included'
                      : 'Pro Only'
                    : feat.limit === -1
                    ? 'Unlimited'
                    : `${feat.used} / ${feat.limit}`}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Payment Method & Promo Code */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SelectInput<'PAYHERE' | 'STRIPE' | 'APPLE_IAP' | 'GOOGLE_PLAY'>
          label="Payment Method"
          value={channel}
          onChange={setChannel}
          options={[
            { value: 'PAYHERE', label: 'PayHere (Sri Lanka LKR Cards / FriMi)' },
            { value: 'STRIPE', label: 'International Card (USD — Stripe)' },
            { value: 'APPLE_IAP', label: 'Apple App Store (iOS)' },
            { value: 'GOOGLE_PLAY', label: 'Google Play Billing (Android)' },
          ]}
        />
        <TextInput
          label="Promo / Trial Code (Optional)"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
          placeholder="Enter promo code (e.g. LAUNCH50)"
          rightAdornment={<Tag className="w-3.5 h-3.5 text-[#007AFF]" />}
          monospace
        />
      </div>

      {/* Self-Service Plan Comparison & Upgrade Cards */}
      <div className="space-y-2.5">
        <div
          className="text-[10px] font-bold uppercase tracking-wider"
          style={{ color: 'var(--text-tertiary)' }}
        >
          Choose or Switch Your Aura Wealth Plan
        </div>

        {subscriptionPackages.length === 0 ? (
          <div
            className="p-4 rounded-xl border text-xs text-center"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            {subscriptionLiveConnected
              ? 'No public upgrade plans are currently available.'
              : 'Unable to load available plans right now. Please click Refresh Status in a moment.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {subscriptionPackages.map((pkg) => {
              const isCurrent =
                ent?.planCode === pkg.code &&
                (pkg.isDefaultFree ? ent?.status === 'FREE' : ent?.status !== 'FREE');
              return (
                <div
                  key={pkg.id}
                  className="p-3.5 rounded-2xl border flex flex-col justify-between gap-3"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: isCurrent
                      ? 'var(--accent-primary, #007AFF)'
                      : 'var(--border-hairline)',
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {pkg.name}
                      </span>
                      {isCurrent && <Badge tone="blue">Current Plan</Badge>}
                    </div>

                    <div className="flex items-baseline justify-between">
                      <span
                        className="text-lg font-extrabold mono-nums"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {pkg.priceLkr === 0 ? 'Free' : formatRs(pkg.priceLkr)}
                      </span>
                      {pkg.priceUsd > 0 && (
                        <span
                          className="text-[11px] mono-nums"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          ${pkg.priceUsd.toFixed(2)}/{pkg.billingCycle === 'YEARLY' ? 'yr' : 'mo'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {pkg.trialDays > 0 && (
                        <Badge tone="blue">{pkg.trialDays}-Day Free Trial</Badge>
                      )}
                      {pkg.gracePeriodDays > 0 && (
                        <Badge tone="orange">{pkg.gracePeriodDays}-Day Grace</Badge>
                      )}
                    </div>

                    <div className="space-y-1 pt-1">
                      {pkg.entitlements.slice(0, 5).map((e) => (
                        <div
                          key={e.id}
                          className="flex items-center gap-1.5 text-[11px]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          <Check className="w-3 h-3 text-[#34C759] shrink-0" />
                          <span className="truncate">
                            {e.feature.name}:{' '}
                            <strong>
                              {e.feature.valueType === 'BOOLEAN'
                                ? e.boolValue
                                  ? 'Yes'
                                  : 'No'
                                : e.numericLimit === -1
                                ? 'Unlimited'
                                : e.numericLimit}
                            </strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div
                    className="space-y-1.5 pt-2 border-t"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    {!isCurrent && pkg.trialDays > 0 && (
                      <Button
                        variant="subtle"
                        size="xs"
                        fullWidth
                        loading={busyCode === `${pkg.code}-trial`}
                        leftIcon={<Sparkles className="w-3 h-3" />}
                        onClick={() => void handleCheckout(pkg.code, true)}
                      >
                        Start {pkg.trialDays}-Day Free Trial
                      </Button>
                    )}
                    <Button
                      variant={isCurrent ? 'secondary' : pkg.isDefaultFree ? 'secondary' : 'primary'}
                      size="xs"
                      fullWidth
                      disabled={isCurrent}
                      loading={busyCode === `${pkg.code}-paid`}
                      leftIcon={<ShieldCheck className="w-3 h-3" />}
                      onClick={() => void handleCheckout(pkg.code, false)}
                    >
                      {isCurrent
                        ? 'Current Active Plan'
                        : pkg.isDefaultFree
                        ? 'Switch to Free'
                        : `Choose ${pkg.name}`}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Self-Service Cancel */}
      {ent && (ent.status === 'ACTIVE' || ent.status === 'TRIALING' || ent.status === 'GRACE_PERIOD') && (
        <div className="flex justify-end pt-1">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => void cancelActiveSubscription()}
            className="!text-[#FF3B30]"
          >
            Cancel Subscription at End of Period
          </Button>
        </div>
      )}
    </div>
  );
};
