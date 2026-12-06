import React, { useState } from 'react';
import {
  TrendingUp,
  Plus,
  ArrowDownCircle,
  Target,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import {
  Badge,
  Button,
  Card,
  Modal,
  PageHeader,
  ProgressBar,
  SelectInput,
  StatCard,
  TextInput,
} from '../../components/common';
import type { AppRouteId, IncomeStreamDto } from '../../types/domain';

interface WealthPortfolioPageProps {
  section: Extract<AppRouteId, 'wealth-pillars' | 'income-hub' | 'bucket-list'>;
}

export const WealthPortfolioPage: React.FC<WealthPortfolioPageProps> = ({ section }) => {
  const {
    assetPillars,
    incomeStreams,
    sinkingFunds,
    surplusRules,
    addAssetPillar,
    addIncomeStream,
    addSinkingFund,
    toggleSurplusRule,
    goBack,
  } = useAuraApp();

  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  // Asset form
  const [assetName, setAssetName] = useState('Treasury Bond Series 2028');
  const [assetValue, setAssetValue] = useState('1250000');
  const [assetYield, setAssetYield] = useState('11.4');

  // Income form
  const [incSource, setIncSource] = useState('Quarterly Tech Consulting');
  const [incAmount, setIncAmount] = useState('145000');
  const [incType, setIncType] = useState<IncomeStreamDto['type']>('Advisory');

  // Goal form
  const [goalName, setGoalName] = useState('Studio Display Pro');
  const [goalTarget, setGoalTarget] = useState('520000');

  const totalAssetsLkr = assetPillars.reduce((acc, p) => acc + p.valueLkr, 0);
  const totalIncomeLkr = incomeStreams.reduce((acc, i) => acc + i.monthlyAmountLkr, 0);

  const handleSaveAsset = async () => {
    const val = Math.max(0, Number(assetValue) || 0);
    await addAssetPillar({
      code: `2.${assetPillars.length + 1}`,
      name: assetName.trim() || 'New Asset Pillar',
      valueLkr: val,
      allocationPct: Number(((val / Math.max(1, totalAssetsLkr + val)) * 100).toFixed(1)),
      holdingsSummary: 'Added via REST POST /v1/wealth/pillars',
      yieldPct: Number(assetYield) || 8.0,
      accentHex: '#007AFF',
    });
    setAssetModalOpen(false);
  };

  const handleSaveIncome = async () => {
    await addIncomeStream({
      source: incSource.trim() || 'New Income Stream',
      schedule: 'Monthly',
      monthlyAmountLkr: Math.max(0, Number(incAmount) || 0),
      type: incType,
    });
    setIncomeModalOpen(false);
  };

  const handleSaveGoal = async () => {
    await addSinkingFund({
      name: goalName.trim() || 'New Sinking Fund',
      savedLkr: 50000,
      targetLkr: Math.max(10000, Number(goalTarget) || 500000),
      targetDate: 'Q4 2027',
      autoSweepMonthlyLkr: 25000,
      accentHex: '#007AFF',
    });
    setGoalModalOpen(false);
  };

  if (section === 'income-hub') {
    return (
      <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
        <PageHeader
          breadcrumb="Savings & Wealth › My Income"
          title={<span className="mono-nums">Monthly Income: Rs. {totalIncomeLkr.toLocaleString()}</span>}
          onBack={goBack}
          rightActions={
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setIncomeModalOpen(true)}>
              Add Income
            </Button>
          }
        />

        <Card title="Where Your Money Comes From" subtitle="Your monthly salary, dividends, and side income">
          <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
            {incomeStreams.map((inc) => (
              <div key={inc.id} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <ArrowDownCircle className="w-5 h-5 text-[#34C759] shrink-0" />
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {inc.source}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {inc.type} • {inc.schedule}
                    </div>
                  </div>
                </div>
                <span className="mono-nums font-extrabold text-sm text-[#34C759]">
                  Rs. {inc.monthlyAmountLkr.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Modal
          isOpen={incomeModalOpen}
          onClose={() => setIncomeModalOpen(false)}
          title="Add Personal Income Stream"
          subtitle="Persisted via POST /v1/income-streams"
          footer={
            <>
              <Button variant="secondary" onClick={() => setIncomeModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => void handleSaveIncome()}>Save Income</Button>
            </>
          }
        >
          <div className="space-y-3">
            <TextInput label="Income Source" value={incSource} onChange={(e) => setIncSource(e.target.value)} />
            <TextInput label="Monthly Amount (LKR)" type="number" value={incAmount} onChange={(e) => setIncAmount(e.target.value)} monospace />
            <SelectInput<IncomeStreamDto['type']>
              label="Stream Type"
              value={incType}
              onChange={setIncType}
              options={[
                { value: 'Salary', label: 'Salary' },
                { value: 'Dividend', label: 'Dividend / Coupon' },
                { value: 'Advisory', label: 'Advisory Retainer' },
                { value: 'Rental', label: 'Rental Income' },
              ]}
            />
          </div>
        </Modal>
      </div>
    );
  }

  if (section === 'bucket-list') {
    return (
      <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
        <PageHeader
          breadcrumb="Savings & Wealth › Savings Goals"
          title="My Savings Goals"
          onBack={goBack}
          rightActions={
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setGoalModalOpen(true)}>
              Add Goal
            </Button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sinkingFunds.map((g) => {
            const pct = Math.min(100, Math.round((g.savedLkr / g.targetLkr) * 100));
            return (
              <Card key={g.id} interactive className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4" style={{ color: g.accentHex }} />
                    <span className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                      {g.name}
                    </span>
                  </div>
                  <span className="mono-nums text-xs font-bold" style={{ color: g.accentHex }}>
                    {pct}%
                  </span>
                </div>
                <ProgressBar
                  heightClass="h-2.5"
                  showLegend={false}
                  segments={[{ id: g.id, label: g.name, pct, color: g.accentHex }]}
                />
                <div className="flex justify-between text-xs" style={{ color: 'var(--text-secondary)' }}>
                  <span className="mono-nums font-semibold">
                    Rs. {g.savedLkr.toLocaleString()} / Rs. {g.targetLkr.toLocaleString()}
                  </span>
                  <span>
                    {g.targetDate} • +Rs. {g.autoSweepMonthlyLkr.toLocaleString()}/mo
                  </span>
                </div>
              </Card>
            );
          })}
        </div>

        <Modal
          isOpen={goalModalOpen}
          onClose={() => setGoalModalOpen(false)}
          title="Create Sinking Fund Goal"
          subtitle="Persisted via POST /v1/sinking-funds"
          footer={
            <>
              <Button variant="secondary" onClick={() => setGoalModalOpen(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => void handleSaveGoal()}>Create Goal</Button>
            </>
          }
        >
          <div className="space-y-3">
            <TextInput label="Goal Name" value={goalName} onChange={(e) => setGoalName(e.target.value)} />
            <TextInput label="Target Amount (LKR)" type="number" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} monospace />
          </div>
        </Modal>
      </div>
    );
  }

  // Default: My Investments + Auto-Save Rules
  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Savings & Wealth › My Investments"
        title={<span className="mono-nums">Total Savings &amp; Assets: Rs. {totalAssetsLkr.toLocaleString()} (+2.13%)</span>}
        onBack={goBack}
        rightActions={
          <div className="flex items-center gap-2">
            <Badge tone="green">
              <TrendingUp className="w-3.5 h-3.5" /> +Rs. 384,500 This Month
            </Badge>
            <Button variant="primary" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />} onClick={() => setAssetModalOpen(true)}>
              Add Investment
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {assetPillars.map((p) => (
          <StatCard
            key={p.id}
            label={`${p.code} ${p.name}`}
            value={`Rs. ${p.valueLkr.toLocaleString()}`}
            subLabel={p.holdingsSummary}
            accentColor="var(--text-primary)"
            badgeTone="green"
            badgeText={`${p.allocationPct}% • ${p.yieldPct}% APY`}
          />
        ))}
      </div>

      {/* Auto-Save Rules */}
      <Card
        title={
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#AF52DE]" />
            <span>Auto-Save Rules</span>
          </span>
        }
        subtitle="Automatically move extra money into savings"
      >
        <div className="divide-y" style={{ borderColor: 'var(--border-hairline)' }}>
          {surplusRules.map((rule) => (
            <div key={rule.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <span>{rule.name}</span>
                  <Badge tone={rule.active ? 'green' : 'neutral'}>{rule.active ? 'Active' : 'Paused'}</Badge>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {rule.triggerCondition} → <strong>{rule.targetDestination}</strong>
                </div>
              </div>
              <Button
                variant={rule.active ? 'secondary' : 'primary'}
                size="xs"
                leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                onClick={() => void toggleSurplusRule(rule.id)}
              >
                {rule.active ? 'Pause Rule' : 'Enable Rule'}
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Modal
        isOpen={assetModalOpen}
        onClose={() => setAssetModalOpen(false)}
        title="Add Asset Holding"
        subtitle="Persisted via POST /v1/wealth/pillars"
        footer={
          <>
            <Button variant="secondary" onClick={() => setAssetModalOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={() => void handleSaveAsset()}>Save Asset</Button>
          </>
        }
      >
        <div className="space-y-3">
          <TextInput label="Asset Pillar Name" value={assetName} onChange={(e) => setAssetName(e.target.value)} />
          <TextInput label="Market Value (LKR)" type="number" value={assetValue} onChange={(e) => setAssetValue(e.target.value)} monospace />
          <TextInput label="Expected Annual Yield (%)" type="number" value={assetYield} onChange={(e) => setAssetYield(e.target.value)} monospace />
        </div>
      </Modal>
    </div>
  );
};
