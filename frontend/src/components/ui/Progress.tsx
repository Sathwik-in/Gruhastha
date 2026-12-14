import React from 'react';

interface ProgressProps {
  value: number; // 0 to 100+
  max?: number;
  height?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  colorScheme?: 'dynamic' | 'blue' | 'emerald' | 'amber' | 'rose';
  className?: string;
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  height = 'md',
  showLabel = false,
  colorScheme = 'dynamic',
  className = '',
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const heightStyles = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-4',
  };

  const getDynamicColor = (pct: number) => {
    if (pct < 70) return 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]';
    if (pct < 90) return 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]';
    return 'bg-gradient-to-r from-rose-500 to-red-500 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.5)]';
  };

  const colorStyles = {
    dynamic: getDynamicColor(percentage),
    blue: 'bg-gradient-to-r from-neutral-200 to-white shadow-[0_0_8px_rgba(255,255,255,0.3)]',
    emerald: 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_12px_rgba(16,185,129,0.4)]',
    amber: 'bg-gradient-to-r from-amber-500 to-yellow-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]',
    rose: 'bg-gradient-to-r from-rose-500 to-red-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]',
  };

  return (
    <div className={`w-full ${className}`}>
      {showLabel && (
        <div className="flex justify-between items-center text-xs mb-1.5 text-slate-500 dark:text-slate-400 font-semibold">
          <span>{percentage.toFixed(0)}%</span>
          <span>Max {max}%</span>
        </div>
      )}
      <div className={`w-full bg-slate-200/60 dark:bg-white/[0.06] backdrop-blur-md rounded-full overflow-hidden p-[1px] border border-white/40 dark:border-white/5 ${heightStyles[height]}`}>
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${colorStyles[colorScheme]}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};