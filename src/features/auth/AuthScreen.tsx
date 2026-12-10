import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Crown,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Badge, Button, Card, TextInput } from '../../components/common';

interface DemoPackageAccount {
  name: string;
  email: string;
  password: string;
  planLabel: string;
  stateLabel: string;
  tone: 'green' | 'blue' | 'orange' | 'neutral';
  summary: string;
}

const DEMO_ACCOUNTS: DemoPackageAccount[] = [
  {
    name: 'Alex Silva',
    email: 'alex.silva@aurawealth.lk',
    password: 'AuraDemo2026!',
    planLabel: 'Aura Pro Annual',
    stateLabel: 'Active',
    tone: 'green',
    summary: 'Unlimited AI Helper, SMS Auto-Sync, Bucket List Matcher & 25 Banks',
  },
  {
    name: 'Nadia Perera',
    email: 'nadia.perera@gmail.com',
    password: 'AuraDemo2026!',
    planLabel: 'Aura Pro Monthly',
    stateLabel: '14-Day Trial',
    tone: 'blue',
    summary: 'Full Pro trial with live trial countdown banner from Control Center',
  },
  {
    name: 'Kasun Fernando',
    email: 'kasun.fernando@outlook.com',
    password: 'AuraDemo2026!',
    planLabel: 'Aura Pro Monthly',
    stateLabel: 'Grace Period',
    tone: 'orange',
    summary: 'Grace renewal warning banner with uninterrupted Pro access window',
  },
  {
    name: 'Dinithi Jayawardena',
    email: 'free.user@aurawealth.lk',
    password: 'AuraDemo2026!',
    planLabel: 'Aura Free',
    stateLabel: 'Free Tier',
    tone: 'neutral',
    summary: 'Metered 10 AI Helper chats/month, up to 2 banks & 6 Quick Buy items',
  },
];

export const AuthScreen: React.FC = () => {
  const { login, register } = useAuraApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('alex.silva@aurawealth.lk');
  const [password, setPassword] = useState('AuraDemo2026!');
  const [submitting, setSubmitting] = useState(false);
  const [quickEmail, setQuickEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(fullName.trim(), email.trim(), password);
      }
    } catch (err) {
      const eObj = err as { message?: string };
      setErrorMsg(eObj?.message || 'Unable to authenticate. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (acct: DemoPackageAccount) => {
    setErrorMsg(null);
    setQuickEmail(acct.email);
    setEmail(acct.email);
    setPassword(acct.password);
    try {
      await login(acct.email, acct.password);
    } catch (err) {
      const eObj = err as { message?: string };
      setErrorMsg(eObj?.message || 'Demo login failed. Ensure aura-core-api is running on port 4000.');
    } finally {
      setQuickEmail(null);
    }
  };

  return (
    <div
      className="sf-ui min-h-screen w-full flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <div className="w-full max-w-[980px] grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Standard Sign In / Create Account Card */}
        <Card className="lg:col-span-6 flex flex-col justify-between" padding="lg">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#007AFF] text-white flex items-center justify-center shadow-sm">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base font-extrabold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    Aura Wealth
                  </div>
                  <div className="text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Personal Finance &amp; Sri Lanka Wealth OS
                  </div>
                </div>
              </div>
              <Badge tone="green" dot>
                Encrypted BFF
              </Badge>
            </div>

            {/* Segmented Mode Switch */}
            <div
              className="grid grid-cols-2 p-1 rounded-xl border"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg(null);
                }}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  mode === 'login' ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: mode === 'login' ? 'var(--bg-surface)' : 'transparent',
                  color: 'var(--text-primary)',
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg(null);
                }}
                className={`py-1.5 text-xs font-bold rounded-lg transition-all ${
                  mode === 'register' ? 'shadow-sm' : 'opacity-70 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: mode === 'register' ? 'var(--bg-surface)' : 'transparent',
                  color: 'var(--text-primary)',
                }}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
              {mode === 'register' && (
                <TextInput
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Kavinda Perera"
                  rightAdornment={<User className="w-3.5 h-3.5 text-[#8E8E93]" />}
                  required
                />
              )}

              <TextInput
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@aurawealth.lk"
                rightAdornment={<Mail className="w-3.5 h-3.5 text-[#8E8E93]" />}
                required
              />

              <TextInput
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                rightAdornment={<Lock className="w-3.5 h-3.5 text-[#8E8E93]" />}
                required
              />

              {errorMsg && (
                <div
                  className="p-3 rounded-xl border text-xs font-medium flex items-center gap-2"
                  style={{
                    backgroundColor: 'rgba(255, 59, 48, 0.08)',
                    borderColor: 'rgba(255, 59, 48, 0.25)',
                    color: '#DC2626',
                  }}
                >
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                loading={submitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {mode === 'login' ? 'Sign In to Aura Wealth' : 'Create Free Account'}
              </Button>
            </form>
          </div>

          <div
            className="mt-5 pt-4 border-t flex items-center gap-2 text-[11px]"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <ShieldCheck className="w-4 h-4 text-[#34C759] shrink-0" />
            <span>
              Protected by HttpOnly rotating sessions, AES-256-GCM field encryption &amp; zero-PII backend sync.
            </span>
          </div>
        </Card>

        {/* Right: 1-Click Package Demo Accounts (Connected Live to Subscription Control Center) */}
        <Card
          className="lg:col-span-6 flex flex-col justify-between"
          padding="lg"
          title="Demo Package Accounts"
          subtitle="Sign in with one click to test every live subscription tier synced with Control Center"
          headerRight={<Crown className="w-4 h-4 text-[#007AFF]" />}
        >
          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acct) => {
              const isBusy = quickEmail === acct.email;
              return (
                <button
                  key={acct.email}
                  type="button"
                  disabled={Boolean(quickEmail) || submitting}
                  onClick={() => void handleDemoLogin(acct)}
                  className="w-full text-left p-3 rounded-2xl border transition-all hover:border-[#007AFF] apple-press flex items-center justify-between gap-3 disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                        {acct.name}
                      </span>
                      <Badge tone={acct.tone}>{acct.stateLabel}</Badge>
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: 'var(--accent-primary, #007AFF)' }}
                      >
                        {acct.planLabel}
                      </span>
                    </div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                      {acct.summary}
                    </div>
                    <div className="text-[10px] mono-nums" style={{ color: 'var(--text-tertiary)' }}>
                      {acct.email}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {isBusy ? (
                      <span
                        className="inline-block w-4 h-4 rounded-full border-2 border-t-transparent animate-spin"
                        style={{
                          borderColor: 'var(--accent-primary, #007AFF)',
                          borderTopColor: 'transparent',
                        }}
                      />
                    ) : acct.tone === 'orange' ? (
                      <AlertTriangle className="w-4 h-4 text-[#D97706]" />
                    ) : acct.tone === 'blue' ? (
                      <Clock className="w-4 h-4 text-[#007AFF]" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#007AFF]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="mt-4 pt-3 border-t text-[11px] flex items-center justify-between gap-2"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-tertiary)',
            }}
          >
            <span>Demo Password:</span>
            <code className="font-mono font-bold" style={{ color: 'var(--text-primary)' }}>
              AuraDemo2026!
            </code>
          </div>
        </Card>
      </div>
    </div>
  );
};
