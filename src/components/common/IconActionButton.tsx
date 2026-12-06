import React from 'react';

export type IconActionTone = 'default' | 'subtle' | 'accent' | 'danger' | 'success';
export type IconActionSize = 'sm' | 'md';

export interface IconActionButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ReactNode;
  label: string;
  tone?: IconActionTone;
  size?: IconActionSize;
  active?: boolean;
}

const SIZE_MAP: Record<IconActionSize, string> = {
  sm: 'w-7 h-7 rounded-lg',
  md: 'w-9 h-9 rounded-xl',
};

export const IconActionButton: React.FC<IconActionButtonProps> = ({
  icon,
  label,
  tone = 'default',
  size = 'sm',
  active = false,
  className = '',
  style,
  ...rest
}) => {
  const toneStyle: React.CSSProperties =
    tone === 'danger'
      ? {
          color: '#FF3B30',
          backgroundColor: active ? 'rgba(255, 59, 48, 0.14)' : 'transparent',
        }
      : tone === 'accent'
      ? {
          color: 'var(--accent-primary, #007AFF)',
          backgroundColor: active
            ? 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.14))'
            : 'transparent',
        }
      : tone === 'success'
      ? {
          color: '#34C759',
          backgroundColor: active ? 'rgba(52, 199, 89, 0.14)' : 'transparent',
        }
      : tone === 'subtle'
      ? {
          color: 'var(--text-secondary)',
          backgroundColor: 'var(--bg-muted)',
          borderColor: 'var(--border-hairline)',
        }
      : {
          color: 'var(--text-secondary)',
          backgroundColor: active ? 'var(--bg-muted)' : 'transparent',
        };

  return (
    <button
      type={rest.type ?? 'button'}
      aria-label={label}
      title={rest.title ?? label}
      className={`inline-flex items-center justify-center shrink-0 apple-spring apple-press transition-opacity hover:opacity-100 disabled:opacity-40 disabled:pointer-events-none ${
        tone === 'subtle' ? 'border' : 'opacity-75 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]'
      } ${SIZE_MAP[size]} ${className}`}
      style={{ ...toneStyle, ...style }}
      {...rest}
    >
      {icon}
    </button>
  );
};
