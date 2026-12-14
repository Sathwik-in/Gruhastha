import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'glass' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-semibold rounded-full transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none select-none';

  const sizeStyles = {
    sm: 'text-xs px-3.5 py-2 gap-1.5',
    md: 'text-sm px-5 py-2.5 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5',
  };

  const variantStyles = {
    primary: 'bg-black hover:bg-neutral-800 text-white border border-black shadow-[0_1px_2px_rgba(0,0,0,0.08)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.12)] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] dark:text-white dark:border-white/15 dark:shadow-sm',
    secondary: 'bg-white hover:bg-neutral-50 text-neutral-900 border border-neutral-200/90 hover:border-neutral-300 shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_2px_8px_rgba(0,0,0,0.06)] dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:text-white dark:border-white/10 dark:shadow-sm',
    glass: 'bg-white/90 hover:bg-white text-neutral-900 border border-neutral-200/80 hover:border-neutral-300/90 shadow-[0_1px_3px_rgba(0,0,0,0.05)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.07)] dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:text-white dark:backdrop-blur-xl dark:border-white/10 dark:shadow-sm',
    outline: 'border border-neutral-300 dark:border-white/20 text-neutral-800 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/[0.06] backdrop-blur-md',
    danger: 'bg-rose-600/90 hover:bg-rose-600 text-white shadow-sm border border-rose-500/60',
    ghost: 'text-neutral-600 dark:text-neutral-400 hover:text-black dark:hover:text-white hover:bg-neutral-100/70 dark:hover:bg-white/[0.06]',
  };

  const usesGlass = variant === 'primary' || variant === 'secondary' || variant === 'glass';

  return (
    <button
      data-glass={usesGlass ? '' : undefined}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
        </svg>
      ) : icon ? (
        <span className="flex-shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
};