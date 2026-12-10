import React, { useEffect, useState } from 'react';
import { AlertTriangle, BarChart3, BrainCircuit, CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { aiApi, type AiForecastDto } from '../../services/api/aiApi';
import { Badge, Button, Card, PageHeader, ProgressBar, StatCard } from '../../components/common';

export const CashflowAnalyticsPage: React.FC = () => {
  const { dashboard, envelopes, smsQueue, goBack } = useAuraApp();
  const [forecast, setForecast] = useState<AiForecastDto | null>(null);
  const [loadingMl, setLoadingMl] = useState(false);

  const loadForecast = async () => {
    setLoadingMl(true);
    try {
      const data = await aiApi.getForecast();
      setForecast(data);
    } finally {
      setLoadingMl(false);
    }
  };

  useEffect(() => {
    void loadForecast();
  }, [dashboard.monthlyOutflowLkr, smsQueue.length]);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = forecast?.days_left_in_month ?? Math.max(1, daysInMonth - now.getDate() + 1);
  const safeDaily =
    forecast?.safe_daily_limit_lkr ??
    Math.round(Math.max(0, dashboard.monthlyCapLkr - dashboard.monthlyOutflowLkr) / daysLeft);
  const projectedEnd = forecast?.projected_month_end_lkr ?? dashboard.monthlyOutflowLkr;
  const savingsRatePct =
    forecast?.projected_savings_rate_pct ??
    (dashboard.monthlyIncomeLkr > 0
      ? Math.round(((dashboard.monthlyIncomeLkr - dashboard.monthlyOutflowLkr) / dashboard.monthlyIncomeLkr) * 1000) / 10
      : 0);

  const riskTone =
    forecast?.risk_level === 'OVER_BUDGET'
      ? 'red'
      : forecast?.risk_level === 'WATCH'
      ? 'orange'
      : 'green';

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Reports & ML Forecasting"
        title="Spending Reports"
        onBack={goBack}
        rightActions={
          <Button
            variant="secondary"
            size="sm"
            loading={loadingMl}
            leftIcon={<RefreshCw className="w-3.5 h-3.5 text-[#007AFF]" />}
            onClick={() => void loadForecast()}
          >
            Refresh ML Forecast
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="ML Projected Month-End"
          value={`Rs. ${Math.round(projectedEnd).toLocaleString()}`}
          subLabel={`Budget cap: Rs. ${dashboard.monthlyCapLkr.toLocaleString()}`}
          accentColor={riskTone === 'red' ? '#FF3B30' : riskTone === 'orange' ? '#FF9500' : '#34C759'}
          badgeTone={riskTone}
          badgeText={forecast?.risk_level ? forecast.risk_level.replace('_', ' ') : 'Live'}
        />
        <StatCard
          label="Projected Savings Rate"
          value={`${savingsRatePct}%`}
          subLabel={`Income: Rs. ${dashboard.monthlyIncomeLkr.toLocaleString()} / mo`}
          accentColor="#007AFF"
          badgeTone="blue"
          badgeText={forecast?.aiEngineLive ? 'ML Active' : 'Computed'}
        />
        <StatCard
          label="Safe Daily Limit"
          value={`Rs. ${Math.round(safeDaily).toLocaleString()}`}
          subLabel={`${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining this month`}
          accentColor="#FF9500"
          badgeTone="orange"
          badgeText="Daily Pace"
        />
      </div>

      {/* Live Tier 1 ML Forecast & IsolationForest Anomaly Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card
          className="lg:col-span-7"
          title={
            <span className="inline-flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-[#007AFF]" />
              <span>AI/ML Category Projections</span>
              <Badge tone={forecast?.aiEngineLive ? 'green' : 'neutral'} dot>
                {forecast?.model_engine ?? 'Loading ML Engine'}
              </Badge>
            </span>
          }
          subtitle="scikit-learn Ridge trajectory vs your monthly envelope caps"
        >
          {forecast && forecast.category_projections.length > 0 ? (
            <div className="space-y-4">
              {forecast.category_projections.map((cat) => {
                const pctBar = Math.min(100, Math.round(cat.projected_pct));
                const tone =
                  cat.status === 'OVER_BUDGET'
                    ? 'red'
                    : cat.status === 'WATCH'
                    ? 'orange'
                    : 'green';
                const color =
                  cat.status === 'OVER_BUDGET'
                    ? '#FF3B30'
                    : cat.status === 'WATCH'
                    ? '#FF9500'
                    : '#34C759';
                return (
                  <div key={cat.category_key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold" style={{ color: 'var(--text-primary)' }}>
                        {cat.title}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="mono-nums" style={{ color: 'var(--text-secondary)' }}>
                          Now: Rs. {Math.round(cat.spent_lkr).toLocaleString()} → Proj: Rs.{' '}
                          {Math.round(cat.projected_end_lkr).toLocaleString()}
                        </span>
                        <Badge tone={tone}>{Math.round(cat.projected_pct)}%</Badge>
                      </div>
                    </div>
                    <ProgressBar
                      heightClass="h-2"
                      showLegend={false}
                      segments={[{ id: cat.category_key, label: cat.title, pct: pctBar, color }]}
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {envelopes.map((env) => {
                const pct = env.capLkr > 0 ? Math.min(100, Math.round((env.spentLkr / env.capLkr) * 100)) : 0;
                return (
                  <div key={env.id} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span style={{ color: 'var(--text-primary)' }}>{env.title}</span>
                      <span className="mono-nums" style={{ color: 'var(--text-secondary)' }}>
                        Rs. {env.spentLkr.toLocaleString()} / Rs. {env.capLkr.toLocaleString()} ({pct}%)
                      </span>
                    </div>
                    <ProgressBar
                      heightClass="h-2"
                      showLegend={false}
                      segments={[{ id: env.id, label: env.title, pct, color: env.accentHex }]}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          className="lg:col-span-5"
          title={
            <span className="inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#AF52DE]" />
              <span>IsolationForest Anomaly Radar</span>
            </span>
          }
          subtitle="Detects unusual high-value charges privately on anonymous amounts"
        >
          {forecast && forecast.anomalies.length > 0 ? (
            <div className="space-y-2.5">
              {forecast.anomalies.map((item) => (
                <div
                  key={item.transaction_id}
                  className="p-3 rounded-xl border space-y-1"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor:
                      item.severity === 'HIGH'
                        ? 'rgba(255, 59, 48, 0.35)'
                        : 'rgba(255, 149, 0, 0.35)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                      <AlertTriangle
                        className="w-3.5 h-3.5"
                        style={{ color: item.severity === 'HIGH' ? '#FF3B30' : '#FF9500' }}
                      />
                      {item.merchant}
                    </span>
                    <Badge tone={item.severity === 'HIGH' ? 'red' : 'orange'}>
                      Rs. {Math.round(item.amount_lkr).toLocaleString()}
                    </Badge>
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {item.reason}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="p-5 rounded-xl border flex flex-col items-center text-center gap-2"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <CheckCircle2 className="w-6 h-6 text-[#34C759]" />
              <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                {forecast?.risk_level === 'FRESH'
                  ? 'Fresh Account — Ready for ML Tracking'
                  : 'No Unusual Spending Spikes Detected'}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {forecast?.risk_level === 'FRESH'
                  ? 'Log expenses or scan receipts and IsolationForest will automatically watch for anomalies.'
                  : 'All recent transactions fall within your normal Sri Lankan spending range.'}
              </div>
            </div>
          )}

          <div
            className="mt-4 pt-3 border-t flex items-center justify-between text-[11px]"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-tertiary)',
            }}
          >
            <span className="inline-flex items-center gap-1.5">
              <BarChart3 className="w-3.5 h-3.5" />
              Zero-PII ML Telemetry
            </span>
            <span>Container #2 (:8000)</span>
          </div>
        </Card>
      </div>
    </div>
  );
};
