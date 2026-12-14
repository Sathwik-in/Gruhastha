import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  glow?: boolean;
  frosted?: boolean;
  interactive?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  glow = false,
  frosted = true,
  interactive = false,
  padding = 'md',
  className = '',
  ...props
}) => {
  const paddingStyles = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    md: 'p-4 sm:p-6',
    lg: 'p-6 sm:p-8',
  };

  const frostedStyles = frosted
    ? 'minimal-dark-card'
    : 'bg-white dark:bg-[#121319] border border-neutral-200 dark:border-white/10 shadow-sm rounded-2xl';

  const glowStyles = glow
    ? 'relative before:absolute before:-inset-[1px] before:rounded-3xl before:bg-gradient-to-r before:from-white/15 before:via-white/5 before:to-white/15 before:-z-10 before:blur-md'
    : '';

  const interactiveStyles = interactive
    ? 'glass-card-interactive cursor-pointer'
    : '';

  return (
    <div
      data-glass={frosted ? '' : undefined}
      className={`rounded-3xl transition-all duration-300 ${frostedStyles} ${glowStyles} ${interactiveStyles} ${paddingStyles[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};