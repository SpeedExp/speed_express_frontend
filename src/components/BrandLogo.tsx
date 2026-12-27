import React from 'react';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  layout?: 'horizontal' | 'stacked' | 'mark';
  className?: string;
  height?: number;
}

/**
 * Speed Express brand logo component using processed transparent PNG assets.
 * - `variant="light"`: use on WHITE / light backgrounds (navy + cyan chevron)
 * - `variant="dark"`: use on DARK BLUE backgrounds (white + cyan chevron)
 */
export function BrandLogo({
  variant = 'light',
  layout = 'horizontal',
  className,
  height = 36,
}: BrandLogoProps) {
  if (layout === 'stacked') {
    const src = variant === 'dark' ? '/brand/logo-full-dark.png' : '/brand/logo-full-light.png';
    return (
      <img
        src={src}
        alt="Speed Express — speedxpress.in"
        style={{ height }}
        className={cn('w-auto select-none object-contain', className)}
      />
    );
  }

  const markSrc = variant === 'dark' ? '/brand/logo-mark-dark.png' : '/brand/logo-mark-light.png';

  if (layout === 'mark') {
    return (
      <img
        src={markSrc}
        alt="Speed Express"
        style={{ height, width: 'auto' }}
        className={cn('select-none object-contain', className)}
      />
    );
  }

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src={markSrc}
        alt="Speed Express logo"
        style={{ height, width: 'auto' }}
        className="object-contain"
      />
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[18px] font-bold tracking-tight',
            variant === 'dark' ? 'text-white' : 'text-brand-900',
          )}
        >
          speed <span className={variant === 'dark' ? 'text-cyanbrand-400' : 'text-brand-600'}>express</span>
        </span>
        <span
          className={cn(
            'mt-0.5 text-[10px] font-medium tracking-[0.14em]',
            variant === 'dark' ? 'text-cyanbrand-400/90' : 'text-brand-600/80',
          )}
        >
          speedxpress.in
        </span>
      </span>
    </span>
  );
}
