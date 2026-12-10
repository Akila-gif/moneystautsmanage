import React, { useState } from 'react';
import { MessageSquare, X, Zap, Send } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Badge, Button, Card, Drawer } from '../../components/common';

export const CoPilotDrawer: React.FC = () => {
  const {
    coPilotOpen,
    setCoPilotOpen,
    coPilotMessages,
    sendCoPilotMessage,
    subscriptionEntitlements,
    openSettingsTab,
    pushToast,
  } = useAuraApp();

  const aiQuota = subscriptionEntitlements?.features?.ai_copilot_queries;

  const [draft, setDraft] = useState('');

  const handleSubmit = async () => {
    if (!draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    await sendCoPilotMessage(text);
  };

  return (
    <Drawer isOpen={coPilotOpen} onClose={() => setCoPilotOpen(false)} side="right">
      {/* Header */}
      <div
        className="px-4 py-3.5 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--border-hairline)', backgroundColor: 'var(--bg-header)' }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#007AFF] text-white flex items-center justify-center shadow-sm">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
              <span>Aura AI Helper</span>
              <Badge tone="blue">AI</Badge>
            </div>
            <div className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
              Ask simple questions about your money
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {aiQuota && (
            <button
              type="button"
              onClick={() => {
                setCoPilotOpen(false);
                openSettingsTab('subscription');
              }}
              title="AI CoPilot Monthly Quota (Managed by Subscription Platform)"
            >
              <Badge tone={aiQuota.limit === -1 ? 'green' : aiQuota.allowed ? 'blue' : 'orange'}>
                {aiQuota.limit === -1
                  ? 'Unlimited AI'
                  : `${aiQuota.remaining ?? 0}/${aiQuota.limit} left`}
              </Badge>
            </button>
          )}
          <Badge tone="green" dot pulse>
            Live
          </Badge>
          <button
            type="button"
            onClick={() => setCoPilotOpen(false)}
            className="p-1.5 rounded-lg hover:opacity-80"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Close Co-Pilot"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Partners Bar */}
      <div
        className="px-4 py-2 border-b flex items-center justify-between text-[11px]"
        style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-hairline)' }}
      >
        <span className="font-bold uppercase text-[10px]" style={{ color: 'var(--text-tertiary)' }}>
          Live Partners:
        </span>
        <div className="flex items-center gap-1.5">
          {['Keells Super', 'Cargills', 'CSE'].map((partner) => (
            <Badge key={partner} tone="neutral">
              {partner}
            </Badge>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto custom-scroll p-4 space-y-3.5">
        {coPilotMessages.map((msg) =>
          msg.role === 'user' ? (
            <div key={msg.id} className="flex justify-end">
              <div className="bg-[#007AFF] text-white rounded-2xl rounded-tr-sm p-3 max-w-[85%] text-xs shadow-sm leading-relaxed">
                {msg.text}
                <div className="text-[10px] text-white/75 text-right mt-1">{msg.timestamp}</div>
              </div>
            </div>
          ) : (
            <div key={msg.id} className="flex items-start gap-2">
              <div className="w-7 h-7 rounded-full bg-[#EBF5FF] text-[#007AFF] flex items-center justify-center shrink-0 mt-0.5">
                <Zap className="w-3.5 h-3.5" />
              </div>
              <Card muted padding="sm" className="max-w-[90%] space-y-2.5">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                  {msg.text}
                </p>

                {msg.hasAllocationOptions && (
                  <div className="space-y-2 pt-1">
                    <Card padding="sm" className="space-y-1 text-[11px]">
                      <div className="flex justify-between">
                        <span>Keells Super (5 visits):</span>
                        <strong className="mono-nums">Rs. 41,200</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Cargills Food City (3 visits):</span>
                        <strong className="mono-nums">Rs. 23,300</strong>
                      </div>
                      <div
                        className="pt-1 border-t flex justify-between text-[#34C759] font-bold"
                        style={{ borderColor: 'var(--border-hairline)' }}
                      >
                        <span>Under Planned Budget:</span>
                        <span className="mono-nums">+Rs. 12,500 Surplus</span>
                      </div>
                    </Card>

                    <Card padding="sm" className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px]">Option A: NDB Wealth</span>
                        <Badge tone="green">+11.2% p.a.</Badge>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        Instant T+0 liquidity to Commercial Bank account.
                      </p>
                      <Button
                        variant="success"
                        size="xs"
                        fullWidth
                        onClick={() =>
                          pushToast(
                            'Allocation Order Placed',
                            'Successfully routed Rs. 12,500 into NDB Wealth Money Market.'
                          )
                        }
                      >
                        Allocate Rs. 12,500 Now
                      </Button>
                    </Card>

                    <Card padding="sm" className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px]">Option B: John Keells (JKH)</span>
                        <Badge tone="blue">CSE Equity</Badge>
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        Add to 450 shares prior to Colombo West Port dividends.
                      </p>
                      <Button
                        variant="secondary"
                        size="xs"
                        fullWidth
                        onClick={() =>
                          pushToast(
                            'CSE Order Book Opened',
                            'Inspecting JKH.N000 depth for Rs. 12,500.'
                          )
                        }
                      >
                        Inspect CSE Order Depth →
                      </Button>
                    </Card>
                  </div>
                )}
              </Card>
            </div>
          )
        )}
      </div>

      {/* Prompt Footer */}
      <div
        className="p-3 border-t safe-pb space-y-2"
        style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-hairline)' }}
      >
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {['Keells itemized audit', 'CSE dividend date', 'Optimize monthly burn'].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setDraft(q)}
              className="px-2.5 py-1 rounded-full border text-[11px] shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              {q}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleSubmit()}
            placeholder="Ask Aura about spending, CSE stocks, or bills..."
            className="flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#007AFF]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }}
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleSubmit()}
            aria-label="Send Message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Drawer>
  );
};
