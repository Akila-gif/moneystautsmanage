import React from 'react';

export interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  rightAdornment?: React.ReactNode;
  leftIcon?: React.ReactNode;
  monospace?: boolean;
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  rightAdornment,
  leftIcon,
  monospace = false,
  className = '',
  ...rest
}) => {
  return (
    <div className={className}>
      {label && (
        <label
          className="text-[10px] font-bold uppercase tracking-wider block mb-1"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 pointer-events-none" style={{ color: 'var(--text-tertiary)' }}>
            {leftIcon}
          </span>
        )}
        <input
          className={`w-full rounded-xl border py-2 text-xs font-semibold focus:outline-none focus:border-[#007AFF] apple-spring ${
            leftIcon ? 'pl-9' : 'px-3'
          } ${rightAdornment ? 'pr-24' : 'pr-3'} ${monospace ? 'mono-nums' : ''}`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
          }}
          {...rest}
        />
        {rightAdornment && <div className="absolute right-2 flex items-center">{rightAdornment}</div>}
      </div>
    </div>
  );
};

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectInputProps<T extends string> {
  label?: string;
  value: T;
  options: Array<SelectOption<T>>;
  onChange: (value: T) => void;
  className?: string;
}

export function SelectInput<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: SelectInputProps<T>): React.ReactElement {
  return (
    <div className={className}>
      {label && (
        <label
          className="text-[10px] font-bold uppercase tracking-wider block mb-1"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {label}
        </label>
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#007AFF] cursor-pointer"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export interface ChipSelectorProps<T extends string> {
  label?: string;
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (val: T) => void;
  className?: string;
}

export function ChipSelector<T extends string>({
  label,
  options,
  value,
  onChange,
  className = '',
}: ChipSelectorProps<T>): React.ReactElement {
  return (
    <div className={className}>
      {label && (
        <label
          className="text-[10px] font-bold uppercase tracking-wider block mb-1.5"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {label}
        </label>
      )}
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border apple-spring ${
                active ? 'bg-[#007AFF] text-white border-[#007AFF]' : 'hover:opacity-85'
              }`}
              style={
                !active
                  ? {
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-hairline)',
                      color: 'var(--text-secondary)',
                    }
                  : undefined
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
