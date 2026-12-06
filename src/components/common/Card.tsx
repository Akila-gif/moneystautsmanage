import React from 'react';

export interface CardProps {
  children: React.ReactNode;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  accentStripeColor?: string;
  interactive?: boolean;
  muted?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
}

const PAD_MAP = {
  none: 'p-0',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  headerRight,
  footer,
  accentStripeColor,
  interactive = false,
  muted = false,
  padding = 'md',
  className = '',
  onClick,
}) => {
  const clickable = Boolean(onClick);
  const Tag = clickable ? 'button' : 'section';

  return (
    <Tag
      type={clickable ? 'button' : undefined}
      onClick={onClick}
      className={`relative border rounded-2xl shadow-sm overflow-hidden ${
        clickable ? 'w-full text-left apple-press' : ''
      } ${interactive ? 'apple-card-hover' : ''} ${PAD_MAP[padding]} ${className}`}
      style={{
        backgroundColor: muted ? 'var(--bg-muted)' : 'var(--bg-surface)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      {accentStripeColor && (
        <div
          className="absolute left-0 top-0 bottom-0 w-1.5"
          style={{ backgroundColor: accentStripeColor }}
        />
      )}

      {(title || subtitle || headerRight) && (
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0">
            {title && (
              <div className="text-sm font-bold truncate" style={{ color: 'var(--text-primary)' }}>
                {title}
              </div>
            )}
            {subtitle && (
              <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {subtitle}
              </div>
            )}
          </div>
          {headerRight && <div className="shrink-0">{headerRight}</div>}
        </div>
      )}

      {children}

      {footer && (
        <div
          className="mt-4 pt-3 border-t"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          {footer}
        </div>
      )}
    </Tag>
  );
};
