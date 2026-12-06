import React from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div
      className="rounded-2xl border p-8 text-center flex flex-col items-center justify-center gap-3"
      style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
    >
      {icon && (
        <div className="w-11 h-11 rounded-2xl bg-[#EBF5FF] text-[#007AFF] flex items-center justify-center">
          {icon}
        </div>
      )}
      <div>
        <h3 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h3>
        <p className="text-xs mt-1 max-w-sm" style={{ color: 'var(--text-secondary)' }}>
          {description}
        </p>
      </div>
      {actionLabel && onAction && (
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
};
