import React from 'react';

export interface ProgressSegment {
  id: string;
  label: string;
  pct: number;
  color: string;
  highlight?: boolean;
}

export interface ProgressBarProps {
  segments: ProgressSegment[];
  heightClass?: string;
  showLegend?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  segments,
  heightClass = 'h-3',
  showLegend = true,
  className = '',
}) => {
  return (
    <div className={className}>
      <div
        className={`w-full rounded-full overflow-hidden flex ${heightClass}`}
        style={{ backgroundColor: 'var(--bg-segmented)' }}
      >
        {segments.map((seg) => (
          <div
            key={seg.id}
            className="h-full apple-progress-fill"
            style={{ width: `${Math.max(0, Math.min(100, seg.pct))}%`, backgroundColor: seg.color }}
            title={`${seg.label} (${seg.pct}%)`}
          />
        ))}
      </div>

      {showLegend && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 text-xs mt-3"
          style={{ color: 'var(--text-secondary)' }}
        >
          {segments.map((seg) => (
            <span
              key={seg.id}
              className={`inline-flex items-center gap-1.5 ${seg.highlight ? 'font-bold' : ''}`}
              style={seg.highlight ? { color: seg.color } : undefined}
            >
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: seg.color }} />
              <span>
                {seg.label} ({seg.pct}%)
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
