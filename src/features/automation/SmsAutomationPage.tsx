import React, { useState } from 'react';
import { Radio, Copy, Check, Smartphone, Send, CreditCard, ShieldCheck } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Badge, Button, Card, PageHeader } from '../../components/common';
import { parseBankNotificationText } from '../../services/notificationService';

export const SmsAutomationPage: React.FC = () => {
  const { latestOtp, latestCardAlert, pushToast, simulateIncomingSms, goBack } = useAuraApp();
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [testRawText, setTestRawText] = useState(latestCardAlert.rawMessage);

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'http://192.168.100.101:5173';
  const webhookUrl = `${origin}/sms?`;

  const parsedPreview = parseBankNotificationText(testRawText);
  const otpMatch = testRawText.match(/\b(\d{6})\b/);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedWebhook(true);
    pushToast(`${label} Copied`, text);
    setTimeout(() => setCopiedWebhook(false), 2500);
  };

  return (
    <div className="max-w-[1440px] mx-auto space-y-5 pb-28 animate-spring-in">
      <PageHeader
        breadcrumb="Aura Wealth › Bank Alerts & OTP"
        title="Bank Alerts & OTP Setup"
        onBack={goBack}
        rightActions={
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Send className="w-3.5 h-3.5" />}
            onClick={() => void simulateIncomingSms()}
          >
            Send Test Alert
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Latest OTP & Card */}
        <Card
          title={
            <span className="inline-flex items-center gap-2 text-[#007AFF]">
              <Radio className="w-4 h-4" />
              <span>Latest Phone Messages</span>
            </span>
          }
          headerRight={
            <Badge tone="green" dot pulse>
              Live
            </Badge>
          }
          className="space-y-4"
        >
          <Card muted padding="sm" className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#007AFF] uppercase">
                {latestOtp.sender} OTP
              </span>
              <Badge tone="blue">Verified</Badge>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="text-3xl font-extrabold tracking-widest mono-nums" style={{ color: 'var(--text-primary)' }}>
                {otpMatch ? otpMatch[1] : latestOtp.code}
              </div>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => copyText(otpMatch ? otpMatch[1] : latestOtp.code, 'OTP Code')}
              >
                Copy Code
              </Button>
            </div>
            <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
              {latestOtp.portalUrl}
            </div>
          </Card>

          <Card muted padding="sm" className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <CreditCard className="w-4 h-4 text-[#34C759]" />
                <span>
                  {parsedPreview.merchantPlace} (•••• {parsedPreview.cardLast4})
                </span>
              </span>
              <span className="mono-nums font-extrabold text-[#FF3B30]">
                -{parsedPreview.currency} {parsedPreview.amount.toFixed(2)}
              </span>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {parsedPreview.transactionDate} • Category: <strong>{parsedPreview.inferredCategory}</strong>
            </div>
          </Card>

          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-wider block" style={{ color: 'var(--text-tertiary)' }}>
              Live Notification Parser Sandbox (SMS / iMessage / WhatsApp)
            </label>
            <textarea
              rows={3}
              value={testRawText}
              onChange={(e) => setTestRawText(e.target.value)}
              className="w-full rounded-xl border p-3 text-xs focus:outline-none focus:border-[#007AFF]"
              style={{
                backgroundColor: 'var(--bg-muted)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="xs" onClick={() => setTestRawText(latestCardAlert.rawMessage)}>
                Load Card Alert (4821)
              </Button>
              <Button variant="secondary" size="xs" onClick={() => setTestRawText(latestOtp.rawMessage)}>
                Load Nexus OTP (220128)
              </Button>
            </div>
          </div>
        </Card>

        {/* Cross-Platform Bridge Setup */}
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#34C759]" />
              <span>iOS Shortcuts &amp; Android Webhook Bridge</span>
            </span>
          }
          subtitle="POST /api/notifications or GET /sms?[payload]"
          className="space-y-4"
        >
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Forward incoming bank SMS, Nexus OTPs, and WhatsApp Credit Card alerts directly to your Aura REST gateway:
          </p>

          <div
            className="p-3 rounded-xl border mono-nums text-xs flex items-center justify-between gap-2"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          >
            <span className="truncate">{webhookUrl}</span>
            <Button
              variant="primary"
              size="xs"
              leftIcon={copiedWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              onClick={() => copyText(webhookUrl, 'Webhook URL')}
            >
              {copiedWebhook ? 'Copied' : 'Copy URL'}
            </Button>
          </div>

          <div className="space-y-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
            <Card muted padding="sm">
              <div className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                1. iPhone / iOS Shortcuts (Confirmed Working)
              </div>
              <p>Automation → Message Received → Run Immediately → Get Contents of URL <code className="mono-nums">{webhookUrl}[Shortcut Input]</code></p>
            </Card>

            <Card muted padding="sm">
              <div className="font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                2. Android Web App (MacroDroid / Tasker)
              </div>
              <p>Notification Received (Messages, WhatsApp, Bank App) → HTTP GET <code className="mono-nums">{webhookUrl}[not_text]</code></p>
            </Card>

            <Card muted padding="sm">
              <div className="font-bold mb-1 flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                <ShieldCheck className="w-3.5 h-3.5 text-[#34C759]" />
                <span>3. Native Play Store Build</span>
              </div>
              <p>Uses Android <code className="mono-nums">NotificationListenerService</code> built directly into the Capacitor APK — zero third-party app required.</p>
            </Card>
          </div>
        </Card>
      </div>
    </div>
  );
};
