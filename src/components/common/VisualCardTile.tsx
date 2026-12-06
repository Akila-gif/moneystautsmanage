import React from 'react';
import { Wifi } from 'lucide-react';

export interface VisualCardTileProps {
  active?: boolean;
  cardGradient: string;
  topLeft: React.ReactNode;
  topRight?: React.ReactNode;
  bottomLeft?: React.ReactNode;
  bottomRight?: React.ReactNode;
  showCardChip?: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  className?: string;
}

/**
 * Generic Apple Wallet / macOS Studio visual preview card tile.
 * Used for Banks, Physical Credit/Debit Cards, and BNPL / Payment Gateways (Koko, Mintpay, etc.).
 */
export const VisualCardTile: React.FC<VisualCardTileProps> = ({
  active = false,
  cardGradient,
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  showCardChip = false,
  title,
  subtitle,
  footerLeft,
  footerRight,
  className = '',
}) => {
  return (
    <div
      className={`p-3 rounded-2xl border-2 flex flex-col justify-between gap-3 apple-spring apple-card-hover ${className}`}
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor: active ? 'var(--accent-primary, #007AFF)' : 'var(--border-hairline)',
        boxShadow: active
          ? '0 6px 20px var(--accent-primary-subtle, rgba(0, 122, 255, 0.14))'
          : undefined,
      }}
    >
      {/* Top Visual Card Face */}
      <div
        className="relative h-[116px] rounded-xl p-3.5 flex flex-col justify-between overflow-hidden select-none"
        style={{ background: cardGradient }}
      >
        {/* Subtle Apple metallic sheen circles */}
        <span
          className="pointer-events-none absolute -right-7 -top-7 w-28 h-28 rounded-full"
          style={{ background: 'rgba(255, 255, 255, 0.14)' }}
        />
        <span
          className="pointer-events-none absolute -left-8 -bottom-10 w-32 h-32 rounded-full"
          style={{ background: 'rgba(0, 0, 0, 0.16)' }}
        />

        {/* Card Top Row */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0 flex items-center">{topLeft}</div>
          {topRight && <div className="shrink-0">{topRight}</div>}
        </div>

        {/* Optional Metallic EMV Chip + Contactless Wave (for physical Bank Cards) */}
        {showCardChip && (
          <div className="relative z-10 flex items-center gap-2 my-0.5">
            <div className="w-7 h-5 rounded-[4px] bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#D97706] border border-white/40 shadow-inner flex items-center justify-center">
              <div className="w-4 h-2.5 border border-black/25 rounded-[2px]" />
            </div>
            <Wifi className="w-3.5 h-3.5 text-white/75 rotate-90" />
          </div>
        )}

        {/* Card Bottom Row */}
        <div className="relative z-10 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0 truncate">{bottomLeft}</div>
          {bottomRight && <div className="shrink-0">{bottomRight}</div>}
        </div>
      </div>

      {/* Card Caption & Interactive Controls */}
      <div className="space-y-2.5 px-0.5">
        <div className="min-w-0">
          <div className="text-xs font-bold truncate" style={{ color: 'var(--text-primary)' }}>
            {title}
          </div>
          {subtitle && (
            <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              {subtitle}
            </div>
          )}
        </div>

        {(footerLeft || footerRight) && (
          <div
            className="pt-2 border-t flex items-center justify-between gap-2"
            style={{ borderColor: 'var(--border-hairline)' }}
          >
            <div className="min-w-0 flex items-center gap-1.5">{footerLeft}</div>
            <div className="shrink-0 flex items-center gap-1.5">{footerRight}</div>
          </div>
        )}
      </div>
    </div>
  );
};
