import React, { useState } from 'react';

export interface BrandLogoProps {
  code: string;
  size?: 'sm' | 'md' | 'lg';
  /** Optional display name for custom user-added shops */
  fallbackLabel?: string;
  /** Optional official domain (e.g. "glomark.lk") for dynamic custom shop icons */
  customDomain?: string;
  className?: string;
}

interface OfficialBrandMeta {
  iconUrl: string;
  label?: string;
  accentWord?: string;
  accentColor?: string;
  transparentIcon?: boolean;
}

const favicon = (domain: string) =>
  `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;

const OFFICIAL_BRANDS: Record<string, OfficialBrandMeta> = {
  // Rides, Food Delivery & Groceries
  UBER: {
    iconUrl: 'https://cdn.simpleicons.org/uber/000000',
    label: 'Uber',
    accentWord: 'Ride',
    accentColor: '#CBD5E1',
  },
  UBEREATS: {
    iconUrl: 'https://cdn.simpleicons.org/ubereats/06C167',
    label: 'Uber',
    accentWord: 'Eats',
    accentColor: '#4ADE80',
  },
  PICKME: {
    iconUrl: favicon('pickme.lk'),
    label: 'PickMe',
    accentWord: 'Ride',
    accentColor: '#FEF08A',
  },
  PICKMEFOOD: {
    iconUrl: favicon('pickme.lk'),
    label: 'PickMe',
    accentWord: 'Food',
    accentColor: '#FEF08A',
  },
  KEELLS: {
    iconUrl: favicon('keellssuper.com'),
    label: 'Keells',
    accentWord: 'Super',
    accentColor: '#BBF7D0',
  },
  CARGILLS: {
    iconUrl: favicon('cargillsonline.com'),
    label: 'Cargills',
    accentWord: 'Food City',
    accentColor: '#FECACA',
  },

  // Additional Popular Sri Lankan Shops & Utilities
  ARPICO: {
    iconUrl: favicon('arpicosupercentre.com'),
    label: 'Arpico',
  },
  GLOMARK: {
    iconUrl: favicon('glomark.lk'),
    label: 'Glomark',
  },
  SPAR: {
    iconUrl: favicon('spar2u.lk'),
    label: 'SPAR',
  },
  LAUGFS: {
    iconUrl: favicon('laugfssuper.lk'),
    label: 'Laugfs',
  },
  BARISTA: {
    iconUrl: favicon('barista.lk'),
    label: 'Barista',
  },
  PIZZAHUT: {
    iconUrl: favicon('pizzahut.lk'),
    label: 'Pizza Hut',
  },
  DIALOG: {
    iconUrl: favicon('dialog.lk'),
    label: 'Dialog',
  },
  SLT: {
    iconUrl: favicon('slt.lk'),
    label: 'SLT',
    accentWord: 'Mobitel',
    accentColor: '#BAE6FD',
  },
  CEB: {
    iconUrl: favicon('ceb.lk'),
    label: 'CEB',
  },

  // BNPL, Digital Wallets & Payment Gateways
  KOKO: {
    iconUrl: favicon('paykoko.com'),
    label: 'Koko',
  },
  MINT: {
    iconUrl: favicon('mintpay.lk'),
    label: 'Mintpay',
  },
  MINTPAY: {
    iconUrl: favicon('mintpay.lk'),
    label: 'Mintpay',
  },
  FRIMI: {
    iconUrl: favicon('frimi.lk'),
    label: 'FriMi',
  },
  GENIE: {
    iconUrl: favicon('genie.lk'),
    label: 'Genie',
  },
  PAYH: {
    iconUrl: favicon('payhere.lk'),
    label: 'PayHere',
  },
  PAYHERE: {
    iconUrl: favicon('payhere.lk'),
    label: 'PayHere',
  },
  LQR: {
    iconUrl: favicon('lankapay.net'),
    label: 'LankaQR',
  },
  PZY: {
    iconUrl: favicon('payzy.lk'),
    label: 'Payzy',
  },
  EZC: {
    iconUrl: favicon('ezcash.lk'),
    label: 'eZ Cash',
  },
  MCSH: {
    iconUrl: favicon('mcash.lk'),
    label: 'mCash',
  },
  APAY: {
    iconUrl: 'https://cdn.simpleicons.org/applepay/ffffff',
    transparentIcon: true,
  },
  PPAL: {
    iconUrl: 'https://cdn.simpleicons.org/paypal/ffffff',
    label: 'PayPal',
    transparentIcon: true,
  },

  // Card Networks
  VISA: {
    iconUrl: 'https://cdn.simpleicons.org/visa/ffffff',
    transparentIcon: true,
  },
  MASTERCARD: {
    iconUrl: 'https://cdn.simpleicons.org/mastercard',
    transparentIcon: true,
  },
  MC: {
    iconUrl: 'https://cdn.simpleicons.org/mastercard',
    transparentIcon: true,
  },
  AMEX: {
    iconUrl: 'https://cdn.simpleicons.org/americanexpress/ffffff',
    transparentIcon: true,
  },

  // Sri Lankan Banks & Stock Exchange
  COMB: {
    iconUrl: favicon('combank.lk'),
    label: 'ComBank',
  },
  SAMP: {
    iconUrl: favicon('sampath.lk'),
    label: 'Sampath',
  },
  CSE: {
    iconUrl: favicon('cse.lk'),
    label: 'CSE',
    accentWord: 'Live',
    accentColor: '#86EFAC',
  },
  HNB: {
    iconUrl: favicon('hnb.net'),
    label: 'HNB',
  },
  NTB: {
    iconUrl: favicon('nationstrust.com'),
    label: 'NTB',
  },
  BOC: {
    iconUrl: favicon('boc.lk'),
    label: 'BOC',
  },
  PB: {
    iconUrl: favicon('peoplesbank.lk'),
    label: "People's",
  },
  SEYL: {
    iconUrl: favicon('seylan.lk'),
    label: 'Seylan',
  },
  DFCC: {
    iconUrl: favicon('dfcc.lk'),
    label: 'DFCC',
  },
  NDB: {
    iconUrl: favicon('ndbbank.com'),
    label: 'NDB',
  },
  PABC: {
    iconUrl: favicon('pabcbank.com'),
    label: 'Pan Asia',
  },
};

function getInitials(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return text.trim().slice(0, 2).toUpperCase() || 'SH';
}

const OfflineFallbackBadge: React.FC<{
  code: string;
  size: 'sm' | 'md' | 'lg';
  fallbackLabel?: string;
}> = ({ code, size, fallbackLabel }) => {
  const key = code.trim().toUpperCase();
  const hClass = size === 'sm' ? 'h-6' : size === 'lg' ? 'h-10' : 'h-8';
  const boxClass =
    size === 'sm'
      ? 'w-6 h-6 rounded-lg text-[10px]'
      : size === 'lg'
      ? 'w-10 h-10 rounded-xl text-xs'
      : 'w-8 h-8 rounded-xl text-[11px]';
  const textClass = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-[15px]' : 'text-sm';

  if (key === 'MASTERCARD' || key === 'MC') {
    return (
      <svg viewBox="0 0 54 32" className={`${hClass} w-auto`} aria-label="Mastercard">
        <circle cx="19" cy="16" r="11" fill="#EB001B" />
        <circle cx="33" cy="16" r="11" fill="#F79E1B" fillOpacity="0.9" />
      </svg>
    );
  }
  if (key === 'VISA') {
    return <span className="text-white font-black italic tracking-wider text-base select-none">VISA</span>;
  }

  const meta = OFFICIAL_BRANDS[key];
  const display = fallbackLabel ?? meta?.label ?? code;

  return (
    <span className="inline-flex items-center gap-2 min-w-0 select-none">
      <span
        className={`${boxClass} shrink-0 bg-white/20 backdrop-blur-md border border-white/25 text-white font-extrabold flex items-center justify-center shadow-sm`}
      >
        {getInitials(display)}
      </span>
      <span className={`${textClass} font-extrabold tracking-tight text-white truncate leading-none`}>
        {display}
        {meta?.accentWord && (
          <span className="ml-1 font-bold" style={{ color: meta.accentColor ?? 'rgba(255,255,255,0.85)' }}>
            {meta.accentWord}
          </span>
        )}
      </span>
    </span>
  );
};

/**
 * Generic Official Brand Logo component:
 * Displays larger, crisp official brand icons inside an Apple-style white app-icon squircle
 * (or transparent SVG wordmark) with custom-domain support & automatic offline fallback.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  code,
  size = 'md',
  fallbackLabel,
  customDomain,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const key = code.trim().toUpperCase();
  const known = OFFICIAL_BRANDS[key];

  const meta: OfficialBrandMeta | null =
    known ??
    (customDomain
      ? {
          iconUrl: favicon(customDomain),
          label: fallbackLabel ?? code,
        }
      : null);

  if (!meta || failed) {
    return <OfflineFallbackBadge code={key} size={size} fallbackLabel={fallbackLabel} />;
  }

  const boxClass =
    size === 'sm'
      ? 'w-7 h-7 rounded-lg p-1'
      : size === 'lg'
      ? 'w-11 h-11 rounded-xl p-1.5'
      : 'w-9 h-9 rounded-xl p-1.5';
  const standaloneH = size === 'sm' ? 'h-6' : size === 'lg' ? 'h-9' : 'h-7';
  const textClass = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-[15px]' : 'text-sm';

  if (meta.transparentIcon && !meta.label) {
    return (
      <img
        src={meta.iconUrl}
        alt={key}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`${standaloneH} w-auto object-contain select-none ${className}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 select-none ${className}`}>
      <span
        className={`${boxClass} shrink-0 flex items-center justify-center overflow-hidden ${
          meta.transparentIcon ? 'bg-white/15' : 'bg-white shadow-md ring-1 ring-black/10'
        }`}
      >
        <img
          src={meta.iconUrl}
          alt={fallbackLabel ?? meta.label ?? key}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      </span>

      {(fallbackLabel ?? meta.label) && (
        <span className={`${textClass} font-extrabold tracking-tight text-white truncate leading-none`}>
          {fallbackLabel ?? meta.label}
          {!fallbackLabel && meta.accentWord && (
            <span
              className="ml-1 font-bold"
              style={{ color: meta.accentColor ?? 'rgba(255,255,255,0.85)' }}
            >
              {meta.accentWord}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
