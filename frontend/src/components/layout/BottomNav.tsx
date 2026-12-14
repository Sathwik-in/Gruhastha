import React, { useState } from 'react';
import {
  Home,
  Receipt,
  ArrowLeftRight,
  BarChart2,
  FolderLock,
  Settings
} from 'lucide-react';

export type NavSection = 'home' | 'bills' | 'transactions' | 'analytics' | 'vault' | 'settings';

interface BottomNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  pendingBillsCount?: number;
  onDockChange?: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'bills', label: 'Bills', icon: Receipt },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
  { id: 'vault', label: 'Vault', icon: FolderLock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeSection,
  onSelectSection,
  pendingBillsCount = 0,
  onDockChange,
}) => {
  const [hoveredId, setHoveredId] = useState<NavSection | null>(null);
  const [isDockHovered, setIsDockHovered] = useState(false);

  const currentId = hoveredId ?? activeSection;
  const activeIndex = Math.max(
    0,
    NAV_ITEMS.findIndex(item => item.id === currentId)
  );

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-3 sm:bottom-5 left-0 right-0 z-40 flex justify-center pointer-events-none pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className="relative flex items-center pointer-events-auto"
        onMouseEnter={() => setIsDockHovered(true)}
        onMouseLeave={() => {
          setIsDockHovered(false);
          setHoveredId(null);
          onDockChange?.();
        }}
      >
        {/* Solid Opaque Pill Track (always remains intact) */}
        <div
          className="relative flex items-center px-3 sm:px-4 h-[56px] sm:h-[60px] rounded-full bg-white dark:bg-black border border-neutral-200 dark:border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.16)] dark:shadow-[0_14px_40px_rgba(0,0,0,0.85)]"
        >
          {/* Sliding Crystal Lens: minimized inside pill on idle/open, expands smoothly on hover */}
          <div
            style={{
              transform: `translate3d(${activeIndex * 100}%, 0, 0)`,
              transition: 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), top 280ms cubic-bezier(0.22, 1, 0.36, 1), bottom 280ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className={`absolute left-3 sm:left-4 w-[56px] sm:w-[90px] pointer-events-none z-10 bg-white dark:bg-[#060608] border border-neutral-300/90 dark:border-white/25 ${
              isDockHovered
                ? '-top-[10px] -bottom-[10px] rounded-[24px] sm:rounded-[28px] shadow-[0_10px_28px_rgba(0,0,0,0.14),inset_0_3px_6px_rgba(255,255,255,0.9),inset_0_-3px_6px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.9),inset_0_3px_8px_rgba(255,255,255,0.22),inset_0_-3px_8px_rgba(255,255,255,0.12)]'
                : 'top-1.5 bottom-1.5 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.1),inset_0_1px_2px_rgba(255,255,255,0.8)] dark:shadow-[0_4px_14px_rgba(0,0,0,0.75),inset_0_1px_3px_rgba(255,255,255,0.16)]'
            }`}
          />

          {NAV_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isHighlighted = idx === activeIndex;

            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                onMouseEnter={() => {
                  setHoveredId(item.id);
                  onDockChange?.();
                }}
                onClick={() => {
                  onSelectSection(item.id);
                  onDockChange?.();
                }}
                className="relative z-20 w-[56px] sm:w-[90px] h-[56px] sm:h-[60px] flex flex-col items-center justify-center focus:outline-none group select-none"
              >
                <div
                  className={`flex flex-col items-center justify-center transition-all duration-300 ease-out ${
                    isDockHovered && isHighlighted ? 'scale-105 -translate-y-0.5' : 'scale-100 translate-y-0'
                  }`}
                >
                  <div className="relative">
                    <Icon
                      className={`w-[18px] h-[18px] sm:w-5 sm:h-5 transition-all duration-300 ${
                        isHighlighted
                          ? 'text-neutral-950 dark:text-white dark:drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]'
                          : 'text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-300'
                      }`}
                    />
                    {item.id === 'bills' && pendingBillsCount > 0 && (
                      <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-black" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] sm:text-[11px] font-semibold tracking-tight text-neutral-950 dark:text-white overflow-hidden transition-all duration-300 ${
                      isDockHovered && isHighlighted ? 'max-h-5 opacity-100 mt-1' : 'max-h-0 opacity-0 mt-0'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
};
