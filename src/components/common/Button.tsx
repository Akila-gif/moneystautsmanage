import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'success' | 'danger' | 'ghost';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'px-2.5 py-1 text-[11px] rounded-lg gap-1',
  sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
  md: 'px-4 py-2 text-xs rounded-xl gap-2',
  lg: 'px-5 py-2.5 text-sm rounded-xl gap-2',
};

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'text-white shadow-sm border border-transparent hover:brightness-95',
  secondary: 'border shadow-sm hover:opacity-85',
  subtle: 'hover:opacity-90 border border-transparent',
  success: 'bg-[#34C759] hover:bg-[#28A745] text-white shadow-sm border border-transparent',
  danger: 'bg-[#FF3B30] hover:bg-[#E0352B] text-white shadow-sm border border-transparent',
  ghost: 'bg-transparent hover:opacity-80 border border-transparent',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'sm',
  leftIcon,
  rightIcon,
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  style,
  children,
  ...rest
}) => {
  const resolvedStyle =
    variant === 'primary'
      ? {
          backgroundColor: 'var(--accent-primary, #007AFF)',
          ...style,
        }
      : variant === 'subtle'
      ? {
          backgroundColor: 'var(--accent-primary-subtle, rgba(0, 122, 255, 0.12))',
          color: 'var(--accent-primary, #007AFF)',
          ...style,
        }
      : variant === 'secondary'
      ? {
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
          ...style,
        }
      : variant === 'ghost'
      ? { color: 'var(--text-secondary)', ...style }
      : style;

  return (
    <button
      type={rest.type ?? 'button'}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold apple-spring apple-press disabled:opacity-45 disabled:pointer-events-none select-none ${
        SIZE_CLASSES[size]
      } ${VARIANT_CLASSES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      style={resolvedStyle}
      {...rest}
    >
      {loading ? (
        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      ) : (
        leftIcon
      )}
      {children && <span className="truncate">{children}</span>}
      {!loading && rightIcon}
    </button>
  );
};
