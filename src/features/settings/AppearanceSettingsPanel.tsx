import React from 'react';
import { Check } from 'lucide-react';
import { APPLE_ACCENT_COLORS, getAccentToken } from '../../config/themeTokens';
import type { AccentColorId, AppearanceMode, UserSettingsDto } from '../../types/domain';
import { Slider } from '../../components/common';

const THEME_MODES: Array<{
  id: AppearanceMode;
  title: string;
  subtitle: string;
}> = [
  {
    id: 'light',
    title: 'Cupertino Light',
    subtitle: 'Clean Solid Studio White',
  },
  {
    id: 'dark',
    title: 'Pro Midnight Dark',
    subtitle: 'OLED High-Contrast Black',
  },
  {
    id: 'auto',
    title: 'Auto Sensor Match',
    subtitle: 'Matches System Appearance',
  },
];

export interface AppearanceSettingsPanelProps {
  draft: UserSettingsDto;
  updateDraft: <K extends keyof UserSettingsDto>(key: K, value: UserSettingsDto[K]) => void;
}

export const AppearanceSettingsPanel: React.FC<AppearanceSettingsPanelProps> = ({
  draft,
  updateDraft,
}) => {
  const activeAccent = getAccentToken(draft.accentColor);

  return (
    <div className="space-y-5 pt-1">
      {/* 3 Theme Mode Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {THEME_MODES.map((option) => {
          const selected = draft.appearanceMode === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => updateDraft('appearanceMode', option.id)}
              className="text-left p-3 rounded-2xl border-2 apple-spring apple-press"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: selected
                  ? 'var(--accent-primary, #007AFF)'
                  : 'var(--border-hairline)',
                boxShadow: selected
                  ? '0 4px 16px var(--accent-primary-subtle, rgba(0,122,255,0.16))'
                  : undefined,
              }}
            >
              {/* Mini macOS Window Preview */}
              <div
                className="h-20 rounded-xl border p-2.5 flex flex-col justify-between overflow-hidden mb-3"
                style={{
                  borderColor:
                    option.id === 'dark' ? 'rgba(255,255,255,0.12)' : 'var(--border-hairline)',
                  background:
                    option.id === 'light'
                      ? '#FFFFFF'
                      : option.id === 'dark'
                      ? '#161618'
                      : 'linear-gradient(115deg, #F5F5F7 0%, #D1D1D6 48%, #2C2C2E 82%, #141416 100%)',
                }}
              >
                <div className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#FF5F56]" />
                  <span className="w-2 h-2 rounded-full bg-[#FFBD2E]" />
                  <span className="w-2 h-2 rounded-full bg-[#27C93F]" />
                </div>
                <div
                  className="h-4 w-3/4 rounded-md"
                  style={{
                    backgroundColor:
                      option.id === 'light'
                        ? '#F2F2F7'
                        : option.id === 'dark'
                        ? 'rgba(255,255,255,0.09)'
                        : 'rgba(255,255,255,0.28)',
                  }}
                />
              </div>

              {/* Label + Radio Check Circle */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-bold truncate"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {option.title}
                </span>
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 border"
                  style={
                    selected
                      ? {
                          borderColor: 'var(--accent-primary, #007AFF)',
                          backgroundColor: 'var(--accent-primary, #007AFF)',
                          color: '#FFFFFF',
                        }
                      : {
                          borderColor: 'var(--text-tertiary)',
                          backgroundColor: 'transparent',
                        }
                  }
                >
                  {selected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              </div>
              <div
                className="text-[10px] mt-0.5 truncate"
                style={{ color: 'var(--text-secondary)' }}
              >
                {option.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Glass Engine Blur Intensity + Live Frosted Preview */}
      <div
        className="p-4 rounded-2xl border space-y-3.5"
        style={{
          backgroundColor: 'var(--bg-muted)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
              Glass Blur Strength
            </div>
            <div className="text-[11px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Live frosted glass backdrop effect across menus and headers
            </div>
          </div>
          <span
            className="text-xs font-bold mono-nums shrink-0"
            style={{ color: 'var(--accent-primary, #007AFF)' }}
          >
            {draft.glassBlurPx}px Blur
          </span>
        </div>

        <Slider
          min={0}
          max={40}
          step={1}
          value={draft.glassBlurPx}
          onChange={(px) => {
            updateDraft('glassBlurPx', px);
            updateDraft('glassBlurEnabled', px > 0);
          }}
          ariaLabel="Glass Blur Strength"
        />

        {/* Live Frosted Translucency Test Preview Banner */}
        <div
          className="relative h-16 rounded-xl overflow-hidden flex items-center justify-center px-4"
          style={{
            background: `linear-gradient(90deg, ${activeAccent.hex} 0%, #5856D6 45%, #34D399 100%)`,
          }}
        >
          <span className="pointer-events-none absolute left-10 -top-3 w-12 h-12 rounded-full bg-white/45" />
          <span className="pointer-events-none absolute right-14 -bottom-3 w-14 h-14 rounded-full bg-yellow-300/45" />
          <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 w-24 h-6 rounded-full bg-white/30" />

          <div
            className="relative z-10 px-5 py-2 rounded-xl border border-white/50 text-xs font-semibold shadow-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.58)',
              color: '#1C1C1E',
              backdropFilter: `blur(${draft.glassBlurPx}px) saturate(180%)`,
              WebkitBackdropFilter: `blur(${draft.glassBlurPx}px) saturate(180%)`,
            }}
          >
            Frosted Glass Live Preview ({draft.glassBlurPx}px)
          </div>
        </div>
      </div>

      {/* System Accent Shading (5 Live Color Swatches) */}
      <div className="space-y-2.5">
        <div
          className="text-[10px] font-bold uppercase tracking-wider"
          style={{ color: 'var(--text-tertiary)' }}
        >
          App Accent Color
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            {APPLE_ACCENT_COLORS.map((swatch) => {
              const isSelected = draft.accentColor === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  onClick={() => updateDraft('accentColor', swatch.id as AccentColorId)}
                  title={`${swatch.name} (${swatch.hex})`}
                  aria-label={`Select ${swatch.name} accent color`}
                  className="w-8 h-8 rounded-full flex items-center justify-center apple-spring-snappy hover:scale-110 active:scale-95 cursor-pointer"
                  style={{
                    backgroundColor: swatch.hex,
                    boxShadow: isSelected
                      ? `0 0 0 2.5px var(--bg-surface), 0 0 0 4.5px ${swatch.hex}`
                      : 'inset 0 0 0 1px rgba(0,0,0,0.08)',
                  }}
                >
                  {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                </button>
              );
            })}
          </div>

          <span
            className="text-xs font-medium mono-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            {activeAccent.name} {activeAccent.hex} Active
          </span>
        </div>
      </div>
    </div>
  );
};
