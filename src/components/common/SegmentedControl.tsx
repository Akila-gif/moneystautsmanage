import React, { useLayoutEffect, useRef, useState } from 'react';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string;
}

export interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (nextValue: T) => void;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  fullWidth = false,
  size = 'sm',
  className = '',
}: SegmentedControlProps<T>): React.ReactElement {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [thumbStyle, setThumbStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useLayoutEffect(() => {
    const updateThumb = () => {
      const idx = options.findIndex((o) => o.value === value);
      const activeBtn = tabRefs.current[idx];
      if (!activeBtn) return;
      setThumbStyle({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
        ready: true,
      });
    };

    updateThumb();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateThumb) : null;
    if (ro && trackRef.current) ro.observe(trackRef.current);
    return () => ro?.disconnect();
  }, [value, options]);

  const handleSelect = (optValue: T, idx: number) => {
    onChange(optValue);
    const btn = tabRefs.current[idx];
    btn?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  };

  return (
    <div
      className={`max-w-full overflow-x-auto no-scrollbar rounded-xl p-1 select-none ${
        fullWidth ? 'w-full' : 'inline-block'
      } ${className}`}
      style={{ backgroundColor: 'var(--bg-segmented)' }}
    >
      <div
        ref={trackRef}
        className={`relative flex items-center gap-1 ${fullWidth ? 'min-w-full w-max' : 'w-max'}`}
        role="tablist"
      >
        {/* Apple Sliding Pill Indicator (aligned to inner scrollable track) */}
        {thumbStyle.ready && (
          <span
            aria-hidden="true"
            className="absolute top-0 bottom-0 rounded-lg shadow-sm pointer-events-none apple-spring-snappy"
            style={{
              left: 0,
              width: `${thumbStyle.width}px`,
              transform: `translate3d(${thumbStyle.left}px, 0, 0)`,
              backgroundColor: 'var(--bg-surface)',
            }}
          />
        )}

        {options.map((opt, i) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelect(opt.value, i)}
              className={`relative z-10 shrink-0 whitespace-nowrap ${
                fullWidth ? 'flex-1' : ''
              } inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors duration-200 apple-press ${
                size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-xs'
              }`}
              style={{
                color: active ? 'var(--accent-primary, var(--accent-blue))' : 'var(--text-secondary)',
              }}
            >
              {opt.icon && <span className="shrink-0">{opt.icon}</span>}
              <span>{opt.label}</span>
              {opt.badge && (
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#007AFF]/15 text-[#007AFF] font-bold">
                  {opt.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
