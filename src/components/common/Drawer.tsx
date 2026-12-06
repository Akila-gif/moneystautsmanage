import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  side?: 'left' | 'right';
  widthClass?: string;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  side = 'right',
  widthClass = 'w-full sm:w-[400px]',
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={`sf-ui fixed inset-0 z-[90] flex ${
        side === 'right' ? 'justify-end' : 'justify-start'
      }`}
    >
      <div
        className="fixed inset-0 bg-black/35 backdrop-blur-sm animate-backdrop"
        onClick={onClose}
      />
      <aside
        className={`relative z-10 h-full max-w-full shadow-2xl flex flex-col ${
          side === 'right' ? 'border-l animate-drawer-right' : 'border-r animate-drawer-left'
        } ${widthClass}`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        {children}
      </aside>
    </div>,
    document.body
  );
};
