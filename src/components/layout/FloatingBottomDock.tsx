import React from 'react';
import { MessageSquare, Bell, Plus, Settings, LayoutGrid } from 'lucide-react';
import { useAuraApp } from '../../context/AuraAppContext';

export const FloatingBottomDock: React.FC = () => {
  const {
    theme,
    activeRoute,
    navigate,
    coPilotOpen,
    setCoPilotOpen,
    settingsDialogOpen,
    setSettingsDialogOpen,
    smsQueue,
  } = useAuraApp();

  const pendingCount = smsQueue.filter((item) => !item.confirmed).length;

  return (
    <nav
      aria-label="Quick Island Navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 frosted-glass border shadow-2xl rounded-full px-3 sm:px-5 py-2 flex items-center justify-between gap-2 sm:gap-4 w-[calc(100%-1.5rem)] max-w-[500px] z-40 apple-spring"
      style={{
        backgroundColor: theme === 'light' ? 'rgba(255, 255, 255, 0.88)' : 'rgba(28, 28, 30, 0.88)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <button
        type="button"
        onClick={() => setCoPilotOpen(true)}
        className="flex flex-col items-center justify-center flex-1 py-0.5 apple-press group"
        style={{ color: coPilotOpen ? 'var(--accent-blue)' : 'var(--text-tertiary)' }}
      >
        <MessageSquare className="w-5 h-5 apple-spring-snappy group-hover:scale-110" />
        <span className="text-[10px] font-semibold mt-0.5">AI Chat</span>
      </button>

      <button
        type="button"
        onClick={() => navigate('automation')}
        className="flex flex-col items-center justify-center flex-1 py-0.5 apple-press relative group"
        style={{ color: activeRoute === 'automation' ? 'var(--accent-blue)' : 'var(--text-tertiary)' }}
      >
        <Bell className="w-5 h-5 apple-spring-snappy group-hover:scale-110" />
        {pendingCount > 0 && (
          <span className="absolute top-0 right-3 w-2 h-2 rounded-full bg-[#FF3B30] animate-pulse" />
        )}
        <span className="text-[10px] font-semibold mt-0.5">Alerts</span>
      </button>

      <div className="relative -my-4 mx-1 shrink-0 flex flex-col items-center">
        <button
          type="button"
          onClick={() => navigate('scanner')}
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#2563EB] via-[#007AFF] to-[#10B981] text-white flex items-center justify-center apple-spring-snappy hover:scale-110 active:scale-95 apple-orb-glow"
          title="Scan a Bill"
          aria-label="Scan a Bill"
        >
          <Plus className="w-6 h-6 stroke-[2.5]" />
        </button>
        <span className="text-[10px] font-bold text-[#007AFF] mt-0.5">Scan</span>
      </div>

      <button
        type="button"
        onClick={() => setSettingsDialogOpen(true)}
        className="flex flex-col items-center justify-center flex-1 py-0.5 apple-press group"
        style={{ color: settingsDialogOpen ? 'var(--accent-blue)' : 'var(--text-tertiary)' }}
      >
        <Settings className="w-5 h-5 apple-spring-snappy group-hover:scale-110" />
        <span className="text-[10px] font-semibold mt-0.5">Settings</span>
      </button>

      <button
        type="button"
        onClick={() => navigate('overview')}
        className="flex flex-col items-center justify-center flex-1 py-0.5 apple-press group"
        style={{ color: activeRoute === 'overview' ? 'var(--accent-blue)' : 'var(--text-tertiary)' }}
      >
        <LayoutGrid className="w-5 h-5 apple-spring-snappy group-hover:scale-110" />
        <span className="text-[10px] font-semibold mt-0.5">Home</span>
      </button>
    </nav>
  );
};
