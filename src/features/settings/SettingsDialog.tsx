import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Maximize2, Minimize2, Moon, Plus, Sun, X } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';
import { Button } from '../../components/common';
import { SettingsStudioContent, type MobileSettingsView } from './SettingsStudioContent';

/**
 * macOS Unified Window Dialog for System Settings (matching the 1232px Figma window frame).
 * Desktop (lg+): Dual-pane macOS Settings window.
 * Mobile/Tablet (<lg): Native iOS drill-down menu -> tap any category -> slides into panel with "← Settings" back.
 */
export const SettingsDialog: React.FC = () => {
  const {
    settingsDialogOpen,
    setSettingsDialogOpen,
    settingsDialogTab,
    theme,
    toggleTheme,
    navigate,
    userSettings,
  } = useAuraApp();

  const [expanded, setExpanded] = useState(false);
  const [mobileView, setMobileView] = useState<MobileSettingsView>('menu');
  const [activeTabLabel, setActiveTabLabel] = useState('Profile & Identity');
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  // Reset mobile view back to clean Settings Menu (or jump to detail if opened directly to subscription)
  useEffect(() => {
    if (settingsDialogOpen) {
      setMobileView(settingsDialogTab === 'subscription' ? 'detail' : 'menu');
      if (settingsDialogTab === 'subscription') {
        setActiveTabLabel('Plan & Billing');
      }
    }
  }, [settingsDialogOpen, settingsDialogTab]);

  // Scroll body to top when switching between mobile menu and detail pane
  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [mobileView]);

  useEffect(() => {
    if (!settingsDialogOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (mobileView === 'detail' && window.innerWidth < 1024) {
          setMobileView('menu');
        } else {
          setSettingsDialogOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsDialogOpen, setSettingsDialogOpen, mobileView]);

  if (!settingsDialogOpen || typeof document === 'undefined') return null;

  const initials = userSettings.fullName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleMobileBack = () => {
    if (mobileView === 'detail') {
      setMobileView('menu');
    } else {
      setSettingsDialogOpen(false);
    }
  };

  return createPortal(
    <div className="sf-ui fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6">
      {/* Frosted Backdrop */}
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-sm animate-backdrop"
        onClick={() => setSettingsDialogOpen(false)}
      />

      {/* Main macOS Window Frame (1232px baseline, expandable to 1480px) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings Window"
        className={`relative z-10 w-full ${
          expanded ? 'max-w-[1480px] h-[94vh]' : 'max-w-[1232px] max-h-[92vh]'
        } rounded-2xl border overflow-hidden flex flex-col animate-sheet-in apple-spring`}
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'var(--border-hairline)',
          boxShadow: '0px 20px 50px rgba(0, 0, 0, 0.18), 0px 4px 12px rgba(0, 0, 0, 0.08)',
        }}
      >
        {/* Top macOS Unified Window Header & Toolbar (48px) */}
        <header
          className="h-12 px-3 sm:px-4 border-b flex items-center justify-between gap-2 shrink-0"
          style={{
            backgroundColor: 'var(--bg-header)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          {/* Left: Mobile Drill-Down Back Button + Desktop Traffic Lights + Breadcrumb */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={handleMobileBack}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-semibold apple-press shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: mobileView === 'detail' ? 'var(--accent-primary, #007AFF)' : 'var(--text-primary)',
              }}
              aria-label={mobileView === 'detail' ? 'Back to Settings Menu' : 'Close Settings'}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{mobileView === 'detail' ? 'Settings' : 'Back'}</span>
            </button>

            <div className="hidden lg:flex items-center gap-2 group">
              <button
                type="button"
                onClick={() => setSettingsDialogOpen(false)}
                title="Close (Esc)"
                aria-label="Close Settings Window"
                className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] flex items-center justify-center text-[8px] font-bold text-[#800000] cursor-pointer"
              >
                <span className="opacity-0 group-hover:opacity-100 leading-none">×</span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsDialogOpen(false)}
                title="Minimize"
                aria-label="Minimize Settings Window"
                className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123] flex items-center justify-center text-[8px] font-bold text-[#664D00] cursor-pointer"
              >
                <span className="opacity-0 group-hover:opacity-100 leading-none">–</span>
              </button>
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                title={expanded ? 'Restore Window Size' : 'Expand Window'}
                aria-label={expanded ? 'Restore Window Size' : 'Expand Window'}
                className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] flex items-center justify-center text-[7px] font-bold text-[#004D00] cursor-pointer"
              >
                <span className="opacity-0 group-hover:opacity-100 leading-none">+</span>
              </button>
            </div>

            <div className="hidden lg:block h-4 w-px" style={{ backgroundColor: 'var(--border-hairline)' }} />

            {/* Desktop breadcrumb */}
            <div className="hidden lg:flex items-center gap-1.5 text-xs font-medium min-w-0">
              <span className="font-semibold text-[#007AFF] shrink-0">Aura Wealth</span>
              <span style={{ color: 'var(--text-tertiary)' }}>/</span>
              <span className="truncate font-semibold" style={{ color: 'var(--text-primary)' }}>
                Settings
              </span>
            </div>

            {/* Mobile/Tablet dynamic header title */}
            <div className="flex lg:hidden items-center gap-1.5 text-xs font-bold min-w-0">
              <span className="truncate" style={{ color: 'var(--text-primary)' }}>
                {mobileView === 'detail' ? activeTabLabel : 'Settings'}
              </span>
            </div>
          </div>

          {/* Center Status Badges (Desktop lg+) */}
          <div className="hidden lg:flex items-center gap-2">
            <div
              className="flex items-center gap-2 px-3 py-1 rounded-full border text-xs shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <span className="w-2 h-2 rounded-full bg-[#34C759]" />
              <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                Colombo Sync
              </span>
              <span style={{ color: 'var(--text-tertiary)' }}>|</span>
              <span className="font-semibold text-[#34C759]">Market Live</span>
            </div>
            <div
              className="hidden xl:flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="w-2 h-2 rounded-full bg-[#007AFF]" />
              <span>ComBank SMS Active (v4.8)</span>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="primary"
              size="xs"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => {
                setSettingsDialogOpen(false);
                navigate('scanner');
              }}
              className="hidden sm:inline-flex"
            >
              Scan Bill
            </Button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Switch Light / Dark"
              aria-label="Switch Theme"
              className="p-1.5 rounded-lg hover:opacity-80 apple-press"
              style={{ color: 'var(--text-secondary)' }}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              title={expanded ? 'Restore Size' : 'Expand Window'}
              aria-label={expanded ? 'Restore Size' : 'Expand Window'}
              className="p-1.5 rounded-lg hover:opacity-80 apple-press hidden lg:inline-flex"
              style={{ color: 'var(--text-secondary)' }}
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <div
              className="hidden md:flex items-center gap-2 pl-2 border-l"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              {userSettings.avatarDataUrl ? (
                <img
                  src={userSettings.avatarDataUrl}
                  alt={userSettings.fullName}
                  className="w-7 h-7 rounded-full object-cover border border-white shadow-sm"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[#007AFF] text-white font-bold text-xs flex items-center justify-center shadow-sm">
                  {initials}
                </div>
              )}
              <div className="leading-none">
                <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {userSettings.fullName}
                </div>
                <div className="text-[10px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                  {userSettings.roleTitle}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSettingsDialogOpen(false)}
              title="Close (Esc)"
              aria-label="Close Settings"
              className="p-1.5 rounded-lg hover:opacity-80 apple-press"
              style={{ color: 'var(--text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Settings Body */}
        <div ref={scrollBodyRef} className="flex-1 overflow-y-auto overflow-x-hidden custom-scroll p-3 sm:p-6">
          <SettingsStudioContent
            mode="dialog"
            initialTab={settingsDialogTab}
            mobileView={mobileView}
            onMobileViewChange={setMobileView}
            onActiveTabChange={(_tab, label) => setActiveTabLabel(label)}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};
