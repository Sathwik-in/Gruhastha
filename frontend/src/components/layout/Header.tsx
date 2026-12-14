import React, { useState, useRef, useEffect } from 'react';
import { Plus, LogOut } from 'lucide-react';

interface HeaderProps {
  title: string;
  timezone?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  onNavigateHome: () => void;
  userFullName?: string;
  userAvatarUrl?: string;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  timezone = 'Asia/Kolkata',
  primaryActionLabel,
  onPrimaryAction,
  onNavigateHome,
  userFullName = 'User',
  userAvatarUrl,
  onLogout,
}) => {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const profileRef = useRef<HTMLDivElement>(null);

  const userInitial = (userFullName || 'U').trim().charAt(0).toUpperCase();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 bg-white/95 dark:bg-black/95 backdrop-blur-xl border-b border-neutral-200/70 dark:border-white/[0.06] transition-colors">
      <div className="relative w-full px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Gruhastha Brand + Contextual Page Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-1.5 shrink-0"
          >
            <span className="flex items-baseline text-base font-bold tracking-tight text-neutral-950 dark:text-white">
              <span>Gruhastha</span>
              <span className="w-1.5 h-1.5 ml-0.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] inline-block" />
            </span>
          </button>
          <span className="text-neutral-300 dark:text-neutral-700 text-sm">/</span>
          <h1 className="text-sm font-medium text-neutral-600 dark:text-neutral-300 truncate">
            {title}
          </h1>
        </div>

        {/* Center: Live Running Clock with Seconds & Date */}
        <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-2 text-xs font-medium tabular-nums text-neutral-600 dark:text-neutral-300 select-none pointer-events-none">
          <span>
            {now.toLocaleDateString('en-IN', {
              timeZone: timezone,
              weekday: 'short',
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })}
          </span>
          <span className="text-neutral-300 dark:text-neutral-700">•</span>
          <span className="font-semibold text-neutral-950 dark:text-white">
            {now.toLocaleTimeString('en-IN', {
              timeZone: timezone,
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
              hour12: true,
            })}
          </span>
        </div>

        {/* Right: Contextual Primary Action + Profile */}
        <div className="flex items-center gap-2.5 shrink-0">
          {onPrimaryAction && primaryActionLabel && (
            <button
              type="button"
              data-glass=""
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-black hover:bg-neutral-800 text-white border border-black dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white dark:border-white/15 text-xs font-semibold transition-all active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{primaryActionLabel}</span>
            </button>
          )}

          {/* Profile Avatar & Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setShowProfileMenu(prev => !prev)}
              aria-label="User Profile"
              className="w-8 h-8 rounded-full overflow-hidden bg-black text-white dark:bg-white dark:text-black text-xs font-bold flex items-center justify-center border border-neutral-200 dark:border-white/20 transition-transform active:scale-95"
            >
              {userAvatarUrl ? (
                <img src={userAvatarUrl} alt={userFullName} className="w-full h-full object-cover" />
              ) : (
                userInitial
              )}
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-neutral-950 border border-neutral-200 dark:border-white/[0.1] shadow-2xl p-3 z-50 space-y-2">
                <div className="px-2 py-1.5 border-b border-neutral-100 dark:border-white/[0.08]">
                  <p className="text-xs font-semibold text-neutral-950 dark:text-white truncate">
                    {userFullName}
                  </p>
                </div>
                {onLogout && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
