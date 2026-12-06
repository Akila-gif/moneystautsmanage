import React from 'react';

export type BadgeTone = 'blue' | 'green' | 'orange' | 'red' | 'indigo' | 'purple' | 'neutral';

export interface BadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  pulse?: boolean;
  solid?: boolean;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, { bg: string; fg: string; solidBg: string }> = {
  blue: { bg: 'rgba(0,122,255,0.12)', fg: '#007AFF', solidBg: '#007AFF' },
  green: { bg: 'rgba(52,199,89,0.14)', fg: '#34C759', solidBg: '#34C759' },
  orange: { bg: 'rgba(255,149,0,0.14)', fg: '#FF9500', solidBg: '#FF9500' },
  red: { bg: 'rgba(255,59,48,0.14)', fg: '#FF3B30', solidBg: '#FF3B30' },
  indigo: { bg: 'rgba(88,86,214,0.14)', fg: '#5856D6', solidBg: '#5856D6' },
  purple: { bg: 'rgba(175,82,222,0.14)', fg: '#AF52DE', solidBg: '#AF52DE' },
  neutral: { bg: 'var(--bg-muted)', fg: 'var(--text-secondary)', solidBg: '#636366' },
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  dot = false,
  pulse = false,
  solid = false,
  className = '',
}) => {
  const t = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold leading-tight whitespace-nowrap ${className}`}
      style={{
        backgroundColor: solid ? t.solidBg : t.bg,
        color: solid ? '#FFFFFF' : t.fg,
      }}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${pulse ? 'animate-pulse' : ''}`}
          style={{ backgroundColor: solid ? '#FFFFFF' : t.fg }}
        />
      )}
      <span>{children}</span>
    </span>
  );
};
