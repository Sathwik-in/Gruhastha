import React, { useEffect, useRef } from 'react';
import { BottomNav, NavSection } from './BottomNav';
import { Header } from './Header';
import { useTheme } from '../../context/ThemeContext';
import { createLiquidGlass, LiquidGlassController } from '../../utils/liquidGlass';

interface ShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  timezone?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  pendingBillsCount?: number;
  userFullName?: string;
  userAvatarUrl?: string;
  onLogout?: () => void;
  children: React.ReactNode;
}

const SECTION_TITLES: Record<NavSection, string> = {
  home: 'Home',
  bills: 'Bills & Payments',
  transactions: 'Transactions',
  analytics: 'Analytics',
  vault: 'Document Vault',
  settings: 'Settings',
};

export const Shell: React.FC<ShellProps> = ({
  activeSection,
  onSelectSection,
  timezone,
  primaryActionLabel,
  onPrimaryAction,
  pendingBillsCount = 0,
  userFullName,
  userAvatarUrl,
  onLogout,
  children,
}) => {
  const { isDarkMode, isExtraDark } = useTheme();
  const glassAreaRef = useRef<HTMLDivElement>(null);
  const glassCtrlRef = useRef<LiquidGlassController | null>(null);

  useEffect(() => {
    if (!glassAreaRef.current) return;
    const ctrl = createLiquidGlass(glassAreaRef.current, {
      isDark: isDarkMode,
      isExtraDark,
      showGrid: false,
      rimWidth: 38,
      bend: 1.4,
      dispersion: 0.22,
      zoom: 1.06,
      highlight: 0.9,
    });
    glassCtrlRef.current = ctrl;
    return () => {
      ctrl.destroy();
      glassCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    glassCtrlRef.current?.set({ isDark: isDarkMode, isExtraDark });
  }, [isDarkMode, isExtraDark]);

  useEffect(() => {
    glassCtrlRef.current?.refresh();
  }, [activeSection]);

  return (
    <div
      ref={glassAreaRef}
      style={{ position: 'relative', isolation: 'isolate' }}
      className="min-h-screen bg-neutral-50 dark:bg-black text-neutral-950 dark:text-neutral-100 flex flex-col transition-colors selection:bg-neutral-900 selection:text-white dark:selection:bg-white dark:selection:text-black"
    >
      <Header
        title={SECTION_TITLES[activeSection]}
        timezone={timezone}
        primaryActionLabel={primaryActionLabel}
        onPrimaryAction={onPrimaryAction}
        onNavigateHome={() => onSelectSection('home')}
        userFullName={userFullName}
        userAvatarUrl={userAvatarUrl}
        onLogout={onLogout}
      />

      <main className="flex-1 w-full px-4 sm:px-6 pt-5 pb-24">
        {children}
      </main>

      <BottomNav
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        pendingBillsCount={pendingBillsCount}
        onDockChange={() => glassCtrlRef.current?.refresh()}
      />
    </div>
  );
};
