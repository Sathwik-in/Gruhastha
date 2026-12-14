import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'blue' | 'emerald' | 'amber' | 'rose' | 'purple' | 'slate' | 'cyan';
  size?: 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'slate',
  size = 'md',
  dot = false,
}) => {
  const sizeStyles = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-1.5',
  };

  const variantStyles = {
    blue: 'bg-white/[0.08] text-neutral-200 border-white/15 backdrop-blur-md shadow-sm',
    emerald: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 backdrop-blur-md shadow-[0_2px_8px_rgba(16,185,129,0.12)]',
    amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 backdrop-blur-md shadow-[0_2px_8px_rgba(245,158,11,0.12)]',
    rose: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 backdrop-blur-md shadow-[0_2px_8px_rgba(244,63,94,0.12)]',
    purple: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 backdrop-blur-md shadow-[0_2px_8px_rgba(168,85,247,0.12)]',
    cyan: 'bg-neutral-800 text-neutral-300 border-white/10 backdrop-blur-md',
    slate: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20 backdrop-blur-md',
  };

  const dotColors = {
    blue: 'bg-white shadow-[0_0_6px_rgba(255,255,255,0.6)]',
    emerald: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]',
    amber: 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.6)]',
    rose: 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.6)]',
    purple: 'bg-purple-500 shadow-[0_0_6px_rgba(168,85,247,0.6)]',
    cyan: 'bg-neutral-400',
    slate: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full border ${sizeStyles[size]} ${variantStyles[variant]}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]} animate-pulse`} />}
      {children}
    </span>
  );
};