import React from 'react';
import { CategoryType } from '../../types/finance';

interface SFVectorIconBadgeProps {
  category: CategoryType | 'Entity' | 'Notification' | 'Asset' | 'Invoice';
  size?: 'sm' | 'md' | 'lg';
}

export const CATEGORY_COLORS: Record<string, string> = {
  Dining: '#FF9500',
  Residence: '#007AFF',
  Transit: '#5856D6',
  Retail: '#FF2D55',
  Payroll: '#34C759',
  Utilities: '#00C7BE',
  Investment: '#30B0C7',
  Tax: '#FF3B30',
  Entity: '#007AFF',
  Notification: '#5856D6',
  Asset: '#34C759',
  Invoice: '#FF9500',
};

export const SFVectorIconBadge: React.FC<SFVectorIconBadgeProps> = ({
  category,
  size = 'md',
}) => {
  const bg = CATEGORY_COLORS[category] || '#007AFF';
  const dim =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
      ? 'w-11 h-11 rounded-2xl'
      : 'w-9 h-9 rounded-2xl';
  const svgDim = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

  const renderVector = () => {
    switch (category) {
      case 'Dining':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
            <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
            <line x1="6" y1="1" x2="6" y2="4" />
            <line x1="10" y1="1" x2="10" y2="4" />
            <line x1="14" y1="1" x2="14" y2="4" />
          </svg>
        );
      case 'Residence':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        );
      case 'Transit':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
          </svg>
        );
      case 'Payroll':
      case 'Asset':
      case 'Investment':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
            <polyline points="17 6 23 6 23 12" />
          </svg>
        );
      case 'Utilities':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
        );
      case 'Entity':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="7" width="20" height="14" rx="2" />
            <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
          </svg>
        );
      case 'Notification':
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
        );
      default:
        return (
          <svg className={svgDim} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        );
    }
  };

  return (
    <span
      className={`${dim} inline-flex items-center justify-center text-white shadow-sm shrink-0`}
      style={{ backgroundColor: bg }}
    >
      {renderVector()}
    </span>
  );
};
