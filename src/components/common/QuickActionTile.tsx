import React from 'react';
import { Check } from 'lucide-react';

export interface QuickActionTileProps {
  icon: React.ReactNode;
  accentHex: string;
  title: string;
  subtitle?: string;
  amountText: string;
  justLogged?: boolean;
  loading?: boolean;
  /** 'grid' fills a 2-col Bento cell cleanly; 'inline' fits wrapping pill rows */
  layout?: 'grid' | 'inline';
  onTrigger: () => void;
  /** Optional inline edit/delete actions shown right beside the button in manage mode */
  manageActions?: React.ReactNode;
  className?: string;
}

/**
 * Compact 1-tap Apple button displaying an icon, item name, and LKR price.
 * Clicking immediately logs the expense with instant green check feedback.
 */
export const QuickActionTile: React.FC<QuickActionTileProps> = ({
  icon,
  accentHex,
  title,
  subtitle,
  amountText,
  justLogged = false,
  loading = false,
  layout = 'inline',
  onTrigger,
  manageActions,
  className = '',
}) => {
  const isGrid = layout === 'grid';

  const buttonEl = (
    <button
      type="button"
      onClick={onTrigger}
      disabled={loading}
      title={
        subtitle
          ? `${title} (${subtitle}) — Tap to add ${amountText}`
          : `Tap to add ${title} (${amountText})`
      }
      className={`${
        isGrid
          ? 'w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left'
          : 'inline-flex items-center gap-2 px-3 py-2 rounded-xl'
      } border text-xs font-semibold apple-spring apple-press transition-all disabled:opacity-50 select-none ${
        justLogged ? 'ring-2 ring-[#34C759]/40' : 'hover:shadow-sm'
      } ${className}`}
      style={
        justLogged
          ? {
              backgroundColor: '#34C759',
              borderColor: '#34C759',
              color: '#FFFFFF',
            }
          : {
              backgroundColor: isGrid ? 'var(--bg-muted)' : 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-primary)',
            }
      }
    >
      <span className="flex items-center gap-2 min-w-0">
        <span
          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
          style={
            justLogged
              ? { backgroundColor: 'rgba(255,255,255,0.22)', color: '#FFFFFF' }
              : { backgroundColor: `${accentHex}1F`, color: accentHex }
          }
        >
          {justLogged ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : icon}
        </span>

        {isGrid ? (
          <span className="min-w-0">
            <span className="block text-[11px] font-bold truncate leading-tight">
              {justLogged ? 'Added!' : title}
            </span>
            <span
              className="block text-[11px] font-extrabold mono-nums leading-tight mt-0.5"
              style={{
                color: justLogged ? '#FFFFFF' : accentHex,
              }}
            >
              {amountText}
            </span>
          </span>
        ) : (
          <span className="truncate max-w-[140px]">
            {justLogged ? 'Added!' : title}
          </span>
        )}
      </span>

      {!isGrid && (
        <span
          className="px-1.5 py-0.5 rounded-md text-[11px] font-bold mono-nums shrink-0"
          style={
            justLogged
              ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
              : {
                  backgroundColor: 'var(--bg-muted)',
                  color: 'var(--text-primary)',
                }
          }
        >
          {amountText}
        </span>
      )}
    </button>
  );

  if (!manageActions) {
    return buttonEl;
  }

  return (
    <div className="inline-flex items-center gap-1">
      {buttonEl}
      <div className="inline-flex items-center gap-0.5">{manageActions}</div>
    </div>
  );
};
