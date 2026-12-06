import React from 'react';

interface Option<T extends string> {
  label: string;
  value: T;
}

interface AppleSegmentedControlProps<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (val: T) => void;
}

export function AppleSegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: AppleSegmentedControlProps<T>) {
  return (
    <div
      className="inline-flex items-center p-1 rounded-2xl"
      style={{ backgroundColor: 'var(--bg-segmented)' }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className="apple-spring apple-press px-3 py-1.5 rounded-xl text-xs font-semibold"
            style={{
              backgroundColor: active ? 'var(--bg-card)' : 'transparent',
              color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: active ? '0 2px 8px rgba(0,0,0,0.08)' : 'none',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
