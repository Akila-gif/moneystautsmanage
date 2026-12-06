import React from 'react';

export interface SwitchToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
  activeColor?: string;
  size?: 'sm' | 'md';
}

export const SwitchToggle: React.FC<SwitchToggleProps> = ({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  activeColor = 'var(--accent-primary, #007AFF)',
  size = 'md',
}) => {
  const isSm = size === 'sm';
  const trackW = isSm ? 38 : 44;
  const trackH = isSm ? 22 : 24;
  const thumbSize = isSm ? 18 : 20;
  const translateX = checked ? trackW - thumbSize - 2 : 2;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`relative inline-flex shrink-0 items-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF]/50 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
      style={{
        width: trackW,
        height: trackH,
        backgroundColor: checked ? activeColor : 'var(--border-hairline)',
        transition: 'background-color 240ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <span
        className="pointer-events-none inline-block rounded-full bg-white shadow-sm"
        style={{
          width: thumbSize,
          height: thumbSize,
          border: checked ? '1px solid #FFFFFF' : '1px solid rgba(0,0,0,0.08)',
          transform: `translate3d(${translateX}px, 0, 0)`,
          transition: 'transform 280ms cubic-bezier(0.32, 1.24, 0.54, 1)',
        }}
      />
    </button>
  );
};
