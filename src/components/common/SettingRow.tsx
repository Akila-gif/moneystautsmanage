import React from 'react';

export interface SettingRowProps {
  leading?: React.ReactNode;
  title: React.ReactNode;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  leading,
  title,
  badge,
  subtitle,
  trailing,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border apple-spring ${className}`}
      style={{
        backgroundColor: 'var(--bg-muted)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold leading-4" style={{ color: 'var(--text-primary)' }}>
              {title}
            </span>
            {badge}
          </div>
          {subtitle && (
            <div className="text-[11px] leading-4 mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
              {subtitle}
            </div>
          )}
        </div>
      </div>

      {trailing && <div className="flex items-center gap-2 shrink-0 sm:justify-end">{trailing}</div>}
    </div>
  );
};
