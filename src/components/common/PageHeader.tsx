import React from 'react';

export interface PageHeaderProps {
  breadcrumb: string;
  title: React.ReactNode;
  /** Kept optional for API compatibility; navigation back is handled by the single top-left header Back button */
  onBack?: () => void;
  backLabel?: string;
  rightActions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  breadcrumb,
  title,
  rightActions,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <div
          className="text-[11px] font-bold uppercase tracking-wider truncate"
          style={{ color: 'var(--text-tertiary)' }}
        >
          {breadcrumb}
        </div>
        <h1
          className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5 truncate"
          style={{ color: 'var(--text-primary)' }}
        >
          {title}
        </h1>
      </div>

      {rightActions && <div className="flex flex-wrap items-center gap-2 shrink-0">{rightActions}</div>}
    </div>
  );
};
