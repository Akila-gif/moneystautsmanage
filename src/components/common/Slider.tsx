import React from 'react';

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  ariaLabel?: string;
  className?: string;
}

export const Slider: React.FC<SliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  ariaLabel,
  className = '',
}) => {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;

  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={ariaLabel}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`apple-slider w-full cursor-pointer ${className}`}
      style={{
        background: `linear-gradient(to right, var(--accent-primary, #007AFF) 0%, var(--accent-primary, #007AFF) ${pct}%, var(--border-hairline, #E5E5EA) ${pct}%, var(--border-hairline, #E5E5EA) 100%)`,
      }}
    />
  );
};
