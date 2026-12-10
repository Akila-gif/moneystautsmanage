import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Coins,
  Crown,
  Plus,
  RefreshCw,
  Sparkles,
  Tag,
  Target,
  Trash2,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { aiApi, type AiBucketMatchesResponseDto } from '../../services/api/aiApi';
import {
  Badge,
  Button,
  Card,
  ChipSelector,
  IconActionButton,
  Modal,
  PageHeader,
  ProgressBar,
  SearchField,
  SegmentedControl,
  SelectInput,
  StatCard,
  TextInput,
} from '../../components/common';
import type { BucketCategory, BucketPriority, SinkingFundDto } from '../../types/domain';

type BucketFilter = 'All' | BucketCategory | 'Completed';

const ACCENT_CHOICES = [
  { value: '#007AFF', label: 'Apple Blue' },
  { value: '#34C759', label: 'Emerald' },
  { value: '#5856D6', label: 'Indigo' },
  { value: '#FF9500', label: 'Amber' },
  { value: '#AF52DE', label: 'Purple' },
];

export const BucketListPage: React.FC = () => {
  const {
    sinkingFunds,
    addSinkingFund,
    topUpSinkingFund,
    deleteSinkingFund,
    setCoPilotOpen,
    sendCoPilotMessage,
    openSettingsTab,
    pushToast,
  } = useAuraApp();

  const [aiMatches, setAiMatches] = useState<AiBucketMatchesResponseDto | null>(null);
  const [loadingMatches, setLoadingMatches] = useState(false);

  const loadBucketMatches = async () => {
    setLoadingMatches(true);
    try {
      const res = await aiApi.getBucketMatches();
      setAiMatches(res);
    } finally {
      setLoadingMatches(false);
    }
  };

  useEffect(() => {
    void loadBucketMatches();
  }, [sinkingFunds.length]);

  const [filter, setFilter] = useState<BucketFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Goal Modal State
  const [addOpen, setAddOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalCategory, setGoalCategory] = useState<BucketCategory>('Travel');
  const [goalPriority, setGoalPriority] = useState<BucketPriority>('High');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalSaved, setGoalSaved] = useState('0');
  const [goalMonthly, setGoalMonthly] = useState('25000');
  const [goalDate, setGoalDate] = useState('Q4 2027');
  const [goalAccent, setGoalAccent] = useState('#007AFF');
  const [goalNote, setGoalNote] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  // Top-Up Modal State
  const [topUpTarget, setTopUpTarget] = useState<SinkingFundDto | null>(null);
  const [topUpAmount, setTopUpAmount] = useState('25000');
  const [toppingUp, setToppingUp] = useState(false);

  const totals = useMemo(() => {
    const saved = sinkingFunds.reduce((acc, f) => acc + f.savedLkr, 0);
    const target = sinkingFunds.reduce((acc, f) => acc + f.targetLkr, 0);
    const monthly = sinkingFunds.reduce((acc, f) => acc + f.autoSweepMonthlyLkr, 0);
    const completed = sinkingFunds.filter((f) => f.savedLkr >= f.targetLkr).length;
    return { saved, target, monthly, completed };
  }, [sinkingFunds]);

  const overallPct = totals.target > 0 ? Math.min(100, Math.round((totals.saved / totals.target) * 100)) : 0;

  const visibleGoals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sinkingFunds.filter((goal) => {
      const isDone = goal.savedLkr >= goal.targetLkr;
      const cat = goal.category ?? 'Other';
      const filterOk =
        filter === 'All'
          ? true
          : filter === 'Completed'
          ? isDone
          : cat === filter;
      const searchOk =
        !q ||
        goal.name.toLowerCase().includes(q) ||
        (goal.note ?? '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q);
      return filterOk && searchOk;
    });
  }, [sinkingFunds, filter, searchQuery]);

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = Number(goalTarget.replace(/[^0-9]/g, ''));
    const savedNum = Number(goalSaved.replace(/[^0-9]/g, '')) || 0;
    const monthlyNum = Number(goalMonthly.replace(/[^0-9]/g, '')) || 10000;

    if (!goalName.trim() || !Number.isFinite(targetNum) || targetNum <= 0) {
      pushToast('Check Goal Details', 'Please enter a goal name and a valid target amount.', 'error');
      return;
    }

    setSavingGoal(true);
    try {
      await addSinkingFund({
        name: goalName.trim(),
        category: goalCategory,
        priority: goalPriority,
        targetLkr: targetNum,
        savedLkr: savedNum,
        autoSweepMonthlyLkr: monthlyNum,
        targetDate: goalDate.trim() || '2027',
        accentHex: goalAccent,
        note: goalNote.trim() || undefined,
      });
      setGoalName('');
      setGoalTarget('');
      setGoalSaved('0');
      setGoalNote('');
      setAddOpen(false);
    } finally {
      setSavingGoal(false);
    }
  };

  const handleConfirmTopUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topUpTarget) return;
    const amount = Number(topUpAmount.replace(/[^0-9]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0) {
      pushToast('Enter Amount', 'Please enter a valid amount to add.', 'error');
      return;
    }
    setToppingUp(true);
    try {
      await topUpSinkingFund(topUpTarget.id, amount);
      setTopUpTarget(null);
    } finally {
      setToppingUp(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Bucket List"
        title="Bucket List Management"
        rightActions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-[#5856D6]" />}
              onClick={() => {
                setCoPilotOpen(true);
                void sendCoPilotMessage(
                  `Help me reach my ${sinkingFunds.length} bucket list goals faster (Rs. ${totals.saved.toLocaleString()} saved out of Rs. ${totals.target.toLocaleString()}).`
                );
              }}
            >
              Ask AI Plan
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setAddOpen(true)}
            >
              Add Bucket Goal
            </Button>
          </div>
        }
      />

      {/* Top 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Saved"
          value={`Rs. ${totals.saved.toLocaleString()}`}
          subLabel={`${overallPct}% of all goals funded`}
          accentColor="#34C759"
          badgeTone="green"
          badgeText="Growing"
        />
        <StatCard
          label="Total Goal Target"
          value={`Rs. ${totals.target.toLocaleString()}`}
          subLabel={`Rs. ${Math.max(0, totals.target - totals.saved).toLocaleString()} left to go`}
          badgeTone="blue"
          badgeText={`${sinkingFunds.length} Goals`}
        />
        <StatCard
          label="Monthly Auto-Save"
          value={`Rs. ${totals.monthly.toLocaleString()}`}
          subLabel="Set aside every month"
          accentColor="#5856D6"
          badgeTone="purple"
          badgeText="Active"
        />
        <StatCard
          label="Completed Goals"
          value={`${totals.completed} / ${sinkingFunds.length}`}
          subLabel="100% ready to enjoy"
          accentColor="#FF9500"
          badgeTone={totals.completed > 0 ? 'green' : 'orange'}
          badgeText={totals.completed > 0 ? 'Achieved' : 'In Progress'}
        />
      </div>

      {/* Dual-Source AI Bucket List <-> Promotion Matcher (Container #2 + Control Center Entitlement) */}
      <Card
        title={
          <span className="inline-flex items-center gap-2 flex-wrap">
            <Sparkles className="w-4 h-4 text-[#AF52DE]" />
            <span>AI Promotion Matches for Your Bucket List</span>
            {aiMatches && !aiMatches.lockedByPlan && (
              <Badge tone={aiMatches.aiEngineLive ? 'green' : 'neutral'} dot>
                {aiMatches.matches.length} Matched ({aiMatches.private_promos_scanned} Private SMS +{' '}
                {aiMatches.general_deals_scanned} General Deals)
              </Badge>
            )}
          </span>
        }
        subtitle="Dual-source TF-IDF AI matching across your private bank SMS offers and Sri Lanka general deals DB"
        headerRight={
          <Button
            variant="secondary"
            size="xs"
            loading={loadingMatches}
            leftIcon={<RefreshCw className="w-3 h-3" />}
            onClick={() => void loadBucketMatches()}
          >
            Rescan Deals
          </Button>
        }
      >
        {aiMatches?.lockedByPlan ? (
          <div
            className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#EBF5FF] text-[#007AFF] flex items-center justify-center shrink-0">
                <Crown className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                  AI Bucket List Deal Matcher is an Aura Pro Feature
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Upgrade your {aiMatches.planName ?? 'Aura Free'} plan to automatically match your Bucket List goals against private bank SMS offers &amp; live Sri Lanka card deals.
                </div>
              </div>
            </div>
            <Button variant="primary" size="xs" onClick={() => openSettingsTab('subscription')}>
              Upgrade Plan
            </Button>
          </div>
        ) : aiMatches && aiMatches.matches.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiMatches.matches.slice(0, 4).map((m) => (
              <div
                key={`${m.goal_id}-${m.promo_id}`}
                className="p-3.5 rounded-xl border space-y-2"
                style={{
                  backgroundColor: 'var(--bg-muted)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Tag className="w-3.5 h-3.5 text-[#007AFF] shrink-0" />
                    <span className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                      {m.goal_name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={m.source_type === 'PRIVATE_SMS' ? 'purple' : 'blue'}>
                      {m.source_type === 'PRIVATE_SMS' ? 'Private SMS' : 'General DB'}
                    </Badge>
                    <Badge tone="green">{m.match_score}% Match</Badge>
                  </div>
                </div>
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {m.merchant_name} — <span className="text-[#34C759]">{m.discount_badge}</span>
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {m.reason}
                </div>
                <div
                  className="pt-2 border-t flex items-center justify-between gap-2 text-[11px]"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <span style={{ color: 'var(--text-tertiary)' }}>
                    {m.promo_code ? `Code: ${m.promo_code}` : m.eligible_method}
                  </span>
                  <span className="font-bold text-[#34C759] mono-nums">
                    Save ~Rs. {Math.round(m.estimated_savings_lkr).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs py-2" style={{ color: 'var(--text-secondary)' }}>
            {sinkingFunds.length === 0
              ? 'Add a Bucket List goal (e.g. MacBook, Tokyo Trip, Home Solar) and our AI Matcher will automatically scan your private SMS offers and general bank deals.'
              : 'No active promotion matches found for your current Bucket List items yet.'}
          </div>
        )}
      </Card>

      {/* Filters & Search */}
      <Card className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <SegmentedControl<BucketFilter>
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'All', label: `All (${sinkingFunds.length})` },
                { value: 'Tech & Gear', label: 'Tech & Gear' },
                { value: 'Travel', label: 'Travel' },
                { value: 'Home & Life', label: 'Home & Life' },
                { value: 'Vehicle', label: 'Vehicle' },
                { value: 'Completed', label: `Completed (${totals.completed})` },
              ]}
            />
          </div>

          <SearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search bucket list goals..."
            shortcutHint=""
            className="w-full lg:w-64"
          />
        </div>

        {/* Bucket List Goal Cards Grid */}
        {visibleGoals.length === 0 ? (
          <div
            className="p-8 rounded-2xl border border-dashed text-center space-y-2"
            style={{ borderColor: 'var(--border-hairline)', color: 'var(--text-secondary)' }}
          >
            <Target className="w-7 h-7 mx-auto opacity-50" />
            <div className="text-xs font-semibold">No bucket list goals match this filter yet.</div>
            <Button
              variant="subtle"
              size="xs"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setAddOpen(true)}
            >
              Create Your Next Goal
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleGoals.map((goal) => {
              const pct = goal.targetLkr > 0 ? Math.min(100, Math.round((goal.savedLkr / goal.targetLkr) * 100)) : 0;
              const remaining = Math.max(0, goal.targetLkr - goal.savedLkr);
              const isDone = remaining === 0;
              const monthsLeft =
                isDone
                  ? 0
                  : goal.autoSweepMonthlyLkr > 0
                  ? Math.ceil(remaining / goal.autoSweepMonthlyLkr)
                  : null;
              const priority = goal.priority ?? 'Medium';
              const priorityTone =
                priority === 'High' ? 'red' : priority === 'Dream' ? 'purple' : 'blue';

              return (
                <div
                  key={goal.id}
                  className="p-4 rounded-2xl border space-y-3.5 apple-spring apple-card-hover flex flex-col justify-between"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: isDone ? '#34C759' : 'var(--border-hairline)',
                  }}
                >
                  <div className="space-y-3">
                    {/* Top Row: Icon, Title, Badges & Delete */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm"
                          style={{ backgroundColor: isDone ? '#34C759' : goal.accentHex }}
                        >
                          {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Target className="w-5 h-5" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                              {goal.name}
                            </h3>
                            <Badge tone={isDone ? 'green' : priorityTone}>
                              {isDone ? 'Completed' : `${priority} Priority`}
                            </Badge>
                          </div>
                          <div className="text-[11px] mt-0.5 flex flex-wrap items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                            <span>{goal.category ?? 'Savings Goal'}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> {goal.targetDate}
                            </span>
                          </div>
                        </div>
                      </div>

                      <IconActionButton
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                        label={`Remove ${goal.name}`}
                        title="Remove Goal"
                        tone="danger"
                        onClick={() => void deleteSinkingFund(goal.id)}
                      />
                    </div>

                    {goal.note && (
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {goal.note}
                      </p>
                    )}

                    {/* Progress Section */}
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-lg font-extrabold mono-nums" style={{ color: 'var(--text-primary)' }}>
                          Rs. {goal.savedLkr.toLocaleString()}
                        </span>
                        <span className="text-xs mono-nums font-semibold" style={{ color: 'var(--text-tertiary)' }}>
                          of Rs. {goal.targetLkr.toLocaleString()} ({pct}%)
                        </span>
                      </div>

                      <ProgressBar
                        heightClass="h-2.5"
                        showLegend={false}
                        segments={[
                          {
                            id: goal.id,
                            label: goal.name,
                            pct,
                            color: isDone ? '#34C759' : goal.accentHex,
                          },
                        ]}
                      />
                    </div>
                  </div>

                  {/* Footer Action Row */}
                  <div
                    className="pt-3 border-t flex flex-wrap items-center justify-between gap-2"
                    style={{ borderColor: 'var(--border-hairline)' }}
                  >
                    <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      {isDone ? (
                        <span className="font-bold text-[#34C759]">100% funded — ready to buy!</span>
                      ) : (
                        <>
                          Auto-save{' '}
                          <strong className="mono-nums" style={{ color: 'var(--text-primary)' }}>
                            Rs. {goal.autoSweepMonthlyLkr.toLocaleString()}/mo
                          </strong>
                          {monthsLeft !== null && ` • ~${monthsLeft} mo left`}
                        </>
                      )}
                    </div>

                    <Button
                      variant={isDone ? 'success' : 'primary'}
                      size="xs"
                      leftIcon={<Coins className="w-3.5 h-3.5" />}
                      onClick={() => {
                        setTopUpTarget(goal);
                        setTopUpAmount(String(Math.min(25000, Math.max(5000, remaining || 25000))));
                      }}
                    >
                      {isDone ? 'Add Bonus' : 'Top Up Savings'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modal 1: Add New Bucket List Goal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add New Bucket List Goal"
        subtitle="Plan a dream purchase, trip, or milestone and track your progress"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={savingGoal}
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={(e) => void handleCreateGoal(e)}
            >
              Save Goal
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleCreateGoal(e)} className="space-y-3.5">
          <TextInput
            label="Goal Name"
            value={goalName}
            onChange={(e) => setGoalName(e.target.value)}
            placeholder="e.g. Europe Summer Trip, iPhone 17 Pro, New Car Downpayment"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectInput<BucketCategory>
              label="Category"
              value={goalCategory}
              onChange={setGoalCategory}
              options={[
                { value: 'Travel', label: 'Travel' },
                { value: 'Tech & Gear', label: 'Tech & Gear' },
                { value: 'Home & Life', label: 'Home & Life' },
                { value: 'Vehicle', label: 'Vehicle' },
                { value: 'Other', label: 'Other' },
              ]}
            />
            <ChipSelector<BucketPriority>
              label="Priority"
              value={goalPriority}
              onChange={setGoalPriority}
              options={[
                { value: 'High', label: 'High' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Dream', label: 'Dream' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Target Amount (LKR)"
              type="number"
              min={1000}
              value={goalTarget}
              onChange={(e) => setGoalTarget(e.target.value)}
              placeholder="500000"
              monospace
            />
            <TextInput
              label="Already Saved (LKR)"
              type="number"
              min={0}
              value={goalSaved}
              onChange={(e) => setGoalSaved(e.target.value)}
              placeholder="0"
              monospace
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextInput
              label="Monthly Auto-Save (LKR)"
              type="number"
              min={0}
              value={goalMonthly}
              onChange={(e) => setGoalMonthly(e.target.value)}
              placeholder="25000"
              monospace
            />
            <TextInput
              label="Target Date"
              value={goalDate}
              onChange={(e) => setGoalDate(e.target.value)}
              placeholder="e.g. Dec 2027"
            />
          </div>

          <ChipSelector
            label="Card Color"
            value={goalAccent}
            onChange={setGoalAccent}
            options={ACCENT_CHOICES}
          />

          <TextInput
            label="Short Note (Optional)"
            value={goalNote}
            onChange={(e) => setGoalNote(e.target.value)}
            placeholder="e.g. Flights + hotel + spending money"
          />
        </form>
      </Modal>

      {/* Modal 2: Top Up Savings */}
      <Modal
        isOpen={Boolean(topUpTarget)}
        onClose={() => setTopUpTarget(null)}
        title={`Add Savings: ${topUpTarget?.name ?? ''}`}
        subtitle="Move money into this bucket list goal"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setTopUpTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              loading={toppingUp}
              onClick={(e) => void handleConfirmTopUp(e)}
            >
              Add Savings
            </Button>
          </>
        }
      >
        <form onSubmit={(e) => void handleConfirmTopUp(e)} className="space-y-3.5">
          <div className="flex flex-wrap gap-1.5">
            {[10000, 25000, 50000, 100000].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTopUpAmount(String(preset))}
                className="px-2.5 py-1 rounded-lg border text-xs font-semibold mono-nums apple-press"
                style={{
                  backgroundColor:
                    topUpAmount === String(preset)
                      ? 'var(--accent-primary, #007AFF)'
                      : 'var(--bg-muted)',
                  borderColor:
                    topUpAmount === String(preset)
                      ? 'var(--accent-primary, #007AFF)'
                      : 'var(--border-hairline)',
                  color: topUpAmount === String(preset) ? '#FFFFFF' : 'var(--text-primary)',
                }}
              >
                +Rs. {(preset / 1000).toFixed(0)}k
              </button>
            ))}
          </div>

          <TextInput
            label="Amount to Add (LKR)"
            type="number"
            min={100}
            value={topUpAmount}
            onChange={(e) => setTopUpAmount(e.target.value)}
            monospace
          />

          {topUpTarget && (
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Remaining needed:{' '}
              <strong className="mono-nums" style={{ color: 'var(--text-primary)' }}>
                Rs. {Math.max(0, topUpTarget.targetLkr - topUpTarget.savedLkr).toLocaleString()}
              </strong>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
};
