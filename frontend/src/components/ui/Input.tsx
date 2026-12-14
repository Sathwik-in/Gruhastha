import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  hint?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  hint,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          className={`w-full rounded-2xl bg-white/50 dark:bg-white/[0.04] backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm transition-all duration-200 placeholder:text-slate-400 focus:outline-none focus:bg-white/85 dark:focus:bg-[#0c1222]/85 focus:ring-2 focus:ring-white/20 focus:border-white/30 shadow-[inset_0_1px_2px_rgba(0,0,0,0.02)] ${
            icon ? 'pl-10' : ''
          } ${error ? 'border-rose-500 focus:ring-rose-500/30' : ''} ${className}`}
          {...props}
        />
      </div>
      {hint && !error && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rose-500 font-medium">{error}</p>}
    </div>
  );
};