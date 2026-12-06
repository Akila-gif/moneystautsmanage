import React from 'react';
import { X } from 'lucide-react';
import { Card } from './Card';
import { IconActionButton } from './IconActionButton';

export interface InfoBannerProps {
  /** Leading icon element */
  icon: React.ReactNode;
  /** Background tint of the leading icon box */
  iconBg?: string;
  /** Foreground color of the leading icon */
  iconColor?: string;
  /** Optional left edge highlight bar */
  accentStripeColor?: string;
  /** Small uppercase eyebrow text */
  eyebrow?: React.ReactNode;
  /** Optional inline badge next to eyebrow/title */
  badge?: React.ReactNode;
  /** Optional bold headline */
  title?: React.ReactNode;
  /** Main body description */
  description: React.ReactNode;
  /** Optional muted caption below description */
  meta?: React.ReactNode;
  /** Right-hand action controls (buttons, links) */
  actions?: React.ReactNode;
  /** When supplied, renders a dismiss button */
  onDismiss?: () => void;
  /** Use muted canvas background instead of elevated surface */
  muted?: boolean;
  className?: string;
}

export const InfoBanner: React.FC<InfoBannerProps> = ({
  icon,
  iconBg = '#EBF5FF',
  iconColor = '#007AFF',
  accentStripeColor,
  eyebrow,
  badge,
  title,
  description,
  meta,
  actions,
  onDismiss,
  muted = false,
  className = '',
}) => {
  return (
    <Card
      accentStripeColor={accentStripeColor}
      muted={muted}
      padding="md"
      className={className}
    >
      <div
        className={`flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
          accentStripeColor ? 'pl-2' : ''
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
            style={{ backgroundColor: iconBg, color: iconColor }}
          >
            {icon}
          </div>
          <div className="min-w-0">
            {(eyebrow || badge) && (
              <div className="flex items-center gap-2 flex-wrap">
                {eyebrow && (
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: iconColor }}
                  >
                    {eyebrow}
                  </span>
                )}
                {badge}
              </div>
            )}
            {title && (
              <div
                className="text-sm font-bold mt-0.5"
                style={{ color: 'var(--text-primary)' }}
              >
                {title}
              </div>
            )}
            <div
              className="text-xs sm:text-sm font-medium mt-1 leading-relaxed"
              style={{ color: 'var(--text-primary)' }}
            >
              {description}
            </div>
            {meta && (
              <div className="text-[11px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                {meta}
              </div>
            )}
          </div>
        </div>

        {(actions || onDismiss) && (
          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            {actions}
            {onDismiss && (
              <IconActionButton
                icon={<X className="w-4 h-4" />}
                label="Dismiss"
                onClick={onDismiss}
              />
            )}
          </div>
        )}
      </div>
    </Card>
  );
};
