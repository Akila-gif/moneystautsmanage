import React, { useState, useEffect } from 'react';
import { useFinance } from '../../context/FinanceContext';
import {
  detectDeviceCapabilities,
  requestAndSendDeviceNotification,
} from '../../services/notificationService';
import { SFVectorIconBadge } from '../ui/SFVectorIconBadge';

const PRESET_CARD_ALERTS = [
  {
    label: 'Visa *4821 • $42.50 at Apple Park Cafe',
    raw: 'BANK ALERT: Your Credit Card ending 4821 was charged USD 42.50 at APPLE PARK VISITOR CAFE on 07-Nov-2026 18:15.',
  },
  {
    label: 'Amex *9012 • LKR 14,500 at Keells Super',
    raw: 'CREDIT CARD ALERT: Card ending 9012 used for LKR 14,500.00 at KEELLS SUPER COLOMBO on 07-Nov-2026 18:18.',
  },
  {
    label: 'Mastercard *4821 • $128.00 at Shell EV',
    raw: 'CHASE ALERT: Card ending 4821 charged USD 128.00 at SHELL EV SUPERCHARGE STATION on 07-Nov-2026 18:20.',
  },
];

export const LiveNotificationLab: React.FC = () => {
  const { parsedNotifications, simulateIncomingBankAlert } = useFinance();
  const [capabilities, setCapabilities] = useState(() => detectDeviceCapabilities());
  const [customAlertText, setCustomAlertText] = useState(
    'Your Credit Card ending 4821 was charged USD 64.00 at STARBUCKS COFFEE on 07-Nov-2026 18:22.'
  );
  const [nativeStatusMsg, setNativeStatusMsg] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    setCapabilities(detectDeviceCapabilities());
  }, []);

  const handleTriggerPreset = async (raw: string) => {
    setIsSending(true);
    const parsed = await simulateIncomingBankAlert(raw, `${capabilities.deviceName} Trigger`);
    await requestAndSendDeviceNotification(
      `Card *${parsed.cardLast4} Charged ${parsed.currency} ${parsed.amount.toFixed(2)}`,
      `Place: ${parsed.merchantPlace} • Date: ${parsed.transactionDate}`
    );
    setIsSending(false);
  };

  const handleTriggerCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customAlertText.trim()) return;
    setIsSending(true);
    const parsed = await simulateIncomingBankAlert(
      customAlertText,
      `${capabilities.deviceName} Custom Input`
    );
    const res = await requestAndSendDeviceNotification(
      `Card *${parsed.cardLast4}: ${parsed.currency} ${parsed.amount.toFixed(2)}`,
      `At ${parsed.merchantPlace} on ${parsed.transactionDate}`
    );
    setNativeStatusMsg(res.message);
    setIsSending(false);
  };

  const handleTestOSNotificationPermission = async () => {
    const res = await requestAndSendDeviceNotification(
      'FinFlow Credit Card Alert',
      'Card *4821 charged USD 42.50 at Apple Park Cafe on 07 Nov 2026'
    );
    setNativeStatusMsg(res.message);
    setCapabilities(detectDeviceCapabilities());
  };

  return (
    <div className="space-y-4 animate-spring-in">
      {/* Device & Browser Capability Status Card */}
      <div
        className="rounded-3xl p-5 shadow-sm"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <SFVectorIconBadge category="Notification" size="lg" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold sf-display">
                  iPhone &amp; Device Notification Live Inspector
                </h2>
                <span
                  className="px-2.5 py-0.5 rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-green)' }}
                >
                  Live Sync Active
                </span>
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Detected Environment: <strong style={{ color: 'var(--text-primary)' }}>{capabilities.deviceName}</strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleTestOSNotificationPermission}
            className="apple-spring apple-press px-3.5 py-2 rounded-2xl text-xs font-semibold text-white shadow-sm"
            style={{ backgroundColor: 'var(--accent-blue)' }}
          >
            Test OS Notification Permission
          </button>
        </div>

        {/* Status Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <p className="font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              1. Cross-Device Notification Stream
            </p>
            <p className="font-bold text-sm" style={{ color: 'var(--accent-green)' }}>
              Connected (Real-Time)
            </p>
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
              Firing a credit card alert on PC or iPhone immediately displays the parsed Date, Amount &amp; Place on your iPhone browser.
            </p>
          </div>

          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <p className="font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              2. iOS Shortcut / Bank SMS Bridge
            </p>
            <p className="font-bold text-sm" style={{ color: 'var(--accent-blue)' }}>
              Ready (?alert= &amp; /api/notifications)
            </p>
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
              iPhone Shortcuts ("When Bank SMS Arrives" or "When Apple Pay Used") sends the notification straight to this page.
            </p>
          </div>

          <div
            className="rounded-2xl p-3.5"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <p className="font-semibold mb-1" style={{ color: 'var(--text-secondary)' }}>
              3. Native Browser Notification API
            </p>
            <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
              {capabilities.webNotificationSupported
                ? `Supported (Permission: ${capabilities.permissionStatus})`
                : 'iOS Safari Tab Mode (Add to Home Screen for Lock-Screen Push)'}
            </p>
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
              {capabilities.isIOS && !capabilities.isStandalonePWA
                ? 'On iPhone, tap Share -> "Add to Home Screen" for lock-screen push, or test live in-browser alerts below!'
                : 'Native OS notification popups supported directly.'}
            </p>
          </div>
        </div>

        {nativeStatusMsg && (
          <div
            className="mt-3 p-3 rounded-2xl text-xs font-medium flex items-center justify-between"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--accent-blue)',
              border: '1px solid var(--border-hairline)',
            }}
          >
            <span>{nativeStatusMsg}</span>
            <button
              type="button"
              onClick={() => setNativeStatusMsg(null)}
              className="underline ml-2"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {/* Interactive Credit Card Notification Simulator & Parser Input */}
      <div
        className="rounded-3xl p-5 shadow-sm space-y-4"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div>
          <h3 className="text-sm font-bold sf-display">
            Simulate or Paste a Credit Card Bank Notification
          </h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Tap any preset Credit Card swipe below (or paste a real SMS/notification from your bank) to watch the app extract the <strong>Date</strong>, <strong>Amount</strong>, <strong>Place (Merchant)</strong>, and <strong>Card</strong>:
          </p>
        </div>

        {/* 1-Tap Preset Credit Card Swipes */}
        <div className="flex flex-wrap gap-2">
          {PRESET_CARD_ALERTS.map((preset, i) => (
            <button
              key={i}
              type="button"
              disabled={isSending}
              onClick={() => handleTriggerPreset(preset.raw)}
              className="apple-spring apple-press px-3.5 py-2 rounded-2xl text-xs font-semibold shadow-sm"
              style={{
                backgroundColor: i === 0 ? 'var(--accent-blue)' : 'var(--bg-subtle)',
                color: i === 0 ? '#FFFFFF' : 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
            >
              + {preset.label}
            </button>
          ))}
        </div>

        {/* Custom Notification Text Input */}
        <form onSubmit={handleTriggerCustom} className="space-y-2.5">
          <label className="text-xs font-semibold block" style={{ color: 'var(--text-secondary)' }}>
            Or Paste / Edit Any Bank Credit Card Notification Message:
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customAlertText}
              onChange={(e) => setCustomAlertText(e.target.value)}
              className="flex-1 rounded-2xl px-3.5 py-2.5 text-xs font-medium focus:outline-none"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-hairline)',
              }}
              placeholder="Paste bank SMS or credit card alert..."
            />
            <button
              type="submit"
              disabled={isSending}
              className="apple-spring apple-press px-5 py-2.5 rounded-2xl text-xs font-semibold text-white shadow-sm shrink-0"
              style={{ backgroundColor: 'var(--accent-green)' }}
            >
              Read &amp; Extract Details
            </button>
          </div>
        </form>
      </div>

      {/* Extracted Notification Details Feed (Shows Date, Amount, Place, Card, Raw Text) */}
      <div
        className="rounded-3xl p-5 shadow-sm space-y-3"
        style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold sf-display">
              Captured Bank Notifications &amp; Extracted Details ({parsedNotifications.length})
            </h3>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Real-time breakdown of Date, Amount, Place (Merchant), Card &amp; Category
            </p>
          </div>
          <span
            className="px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--accent-blue)' }}
          >
            Auto-Synced to Ledger
          </span>
        </div>

        <div className="space-y-3">
          {parsedNotifications.map((notif, idx) => (
            <div
              key={notif.id}
              className="rounded-2xl p-4 space-y-3 transition-all"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                border:
                  idx === 0
                    ? '1.5px solid var(--accent-blue)'
                    : '1px solid var(--border-hairline)',
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <SFVectorIconBadge category={notif.inferredCategory} size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold sf-display">
                        {notif.merchantPlace}
                      </span>
                      {idx === 0 && (
                        <span
                          className="px-2 py-0.5 rounded-full text-xs font-semibold text-white"
                          style={{ backgroundColor: 'var(--accent-blue)' }}
                        >
                          Latest Captured
                        </span>
                      )}
                    </div>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Source: {notif.source}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p
                    className="text-base font-bold sf-display"
                    style={{
                      color:
                        notif.type === 'income'
                          ? 'var(--accent-green)'
                          : 'var(--text-primary)',
                    }}
                  >
                    {notif.type === 'income' ? '+' : '-'}
                    {notif.currency} {notif.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--accent-green)' }}>
                    Saved to Activity Ledger
                  </p>
                </div>
              </div>

              {/* 4 Extracted Detail Pills: Date, Amount, Place, Card/Category */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div
                  className="p-2.5 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                >
                  <p style={{ color: 'var(--text-secondary)' }}>Extracted Date</p>
                  <p className="font-bold sf-display mt-0.5">{notif.transactionDate}</p>
                </div>

                <div
                  className="p-2.5 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                >
                  <p style={{ color: 'var(--text-secondary)' }}>Extracted Amount</p>
                  <p className="font-bold sf-display mt-0.5" style={{ color: 'var(--accent-blue)' }}>
                    {notif.currency} {notif.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>

                <div
                  className="p-2.5 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                >
                  <p style={{ color: 'var(--text-secondary)' }}>Extracted Place</p>
                  <p className="font-bold mt-0.5">{notif.merchantPlace}</p>
                </div>

                <div
                  className="p-2.5 rounded-xl"
                  style={{ backgroundColor: 'var(--bg-card)' }}
                >
                  <p style={{ color: 'var(--text-secondary)' }}>Card &amp; Category</p>
                  <p className="font-bold mt-0.5">
                    Card *{notif.cardLast4} • {notif.inferredCategory}
                  </p>
                </div>
              </div>

              {/* Raw Notification Text Box */}
              <div
                className="px-3 py-2 rounded-xl text-xs"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                }}
              >
                <strong style={{ color: 'var(--text-primary)' }}>Raw Notification Read: </strong>
                "{notif.rawText}"
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
