import React, { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';

export interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  shortcutHint?: string;
  enableShortcut?: boolean;
  className?: string;
}

export const SearchField: React.FC<SearchFieldProps> = ({
  value,
  onChange,
  placeholder = 'Search...',
  shortcutHint = '⌘F',
  enableShortcut = false,
  className = '',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enableShortcut) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enableShortcut]);

  return (
    <div className={`relative flex items-center ${className}`}>
      <Search
        className="w-3.5 h-3.5 absolute left-3.5 pointer-events-none"
        style={{ color: 'var(--text-tertiary)' }}
      />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-[38px] pl-9 pr-14 rounded-xl border text-xs font-medium shadow-sm focus:outline-none focus:border-[#007AFF] apple-spring"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 p-1 rounded-md hover:opacity-80 apple-press"
          style={{ color: 'var(--text-tertiary)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : (
        shortcutHint && (
          <kbd
            className="absolute right-2.5 px-1.5 py-0.5 rounded border text-[10px] mono-nums pointer-events-none"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-tertiary)',
            }}
          >
            {shortcutHint}
          </kbd>
        )
      )}
    </div>
  );
};
