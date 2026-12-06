import React from 'react';

export interface MerchantCellProps {
  /** Primary display name (e.g., merchant, bank, or biller) */
  title: React.ReactNode;
  /** Secondary line (e.g., timestamp, location, or payment channel) */
  subtitle?: React.ReactNode;
  /** 1-3 character initials shown when no custom leading node is supplied */
  initials?: string;
  /** Background color for the initials pill */
  badgeBg?: string;
  /** Foreground color for the initials pill */
  badgeText?: string;
  /** Optional custom avatar/logo node (e.g., <BrandLogo />) */
  leading?: React.ReactNode;
  /** Visual size of the avatar and typography */
  size?: 'sm' | 'md';
  className?: string;
}

export const MerchantCell: React.FC<MerchantCellProps> = ({
  title,
  subtitle,
  initials = 'AU',
  badgeBg = '#EBF5FF',
  badgeText = '#007AFF',
  leading,
  size = 'sm',
  className = '',
}) => {
  const avatarClasses =
    size === 'md'
      ? 'w-9 h-9 rounded-xl text-xs'
      : 'w-7 h-7 rounded-lg text-[11px]';

  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      {leading ? (
        <div className="shrink-0">{leading}</div>
      ) : (
        <span
          className={`${avatarClasses} flex items-center justify-center font-bold shrink-0 select-none`}
          style={{ backgroundColor: badgeBg, color: badgeText }}
        >
          {initials}
        </span>
      )}
      <div className="min-w-0">
        <div
          className={`${size === 'md' ? 'text-sm' : 'text-xs'} font-bold truncate`}
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </div>
        {subtitle && (
          <div className="text-[11px] truncate" style={{ color: 'var(--text-tertiary)' }}>
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
