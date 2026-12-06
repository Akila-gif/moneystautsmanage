import React from 'react';
import { Card } from './Card';
import { Badge, type BadgeTone } from './Badge';

export interface StatCardProps {
  label: string;
  value: string;
  subLabel?: string;
  badgeText?: string;
  badgeTone?: BadgeTone;
  icon?: React.ReactNode;
  accentColor?: string;
  onClick?: () => void;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subLabel,
  badgeText,
  badgeTone = 'neutral',
  icon,
  accentColor,
  onClick,
  className = '',
}) => {
  return (
    <Card interactive onClick={onClick} className={className}>
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-bold uppercase tracking-wider truncate"
          style={{ color: 'var(--text-secondary)' }}
        >
          {label}
        </span>
        {badgeText ? (
          <Badge tone={badgeTone}>{badgeText}</Badge>
        ) : (
          icon
        )}
      </div>

      <div
        className="text-2xl font-extrabold mono-nums mt-2 tracking-tight"
        style={{ color: accentColor || 'var(--text-primary)' }}
      >
        {value}
      </div>

      {subLabel && (
        <div className="text-xs mt-1.5" style={{ color: 'var(--text-secondary)' }}>
          {subLabel}
        </div>
      )}
    </Card>
  );
};
