import React from 'react';

interface LogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

/** Logo oficial GFS Drive Service. "light" = para fundos escuros (dourada); "dark" = para fundos claros. */
export const Logo: React.FC<LogoProps> = ({ variant = 'light', className = '' }) => (
  <img
    src={variant === 'light' ? '/img/logo-gfs-dourado.png' : '/img/logo-gfs-escuro.png'}
    alt="GFS Drive Service"
    width={1400}
    height={618}
    decoding="async"
    className={`h-11 sm:h-12 w-auto shrink-0 select-none ${className}`}
  />
);
