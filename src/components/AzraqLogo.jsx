import React from 'react';

/**
 * Shared Precision Vector Squircle Emblem
 * Minimalist negative-space shopping tote handle + architectural letter 'A'
 * inside a crisp rounded azure squircle (#1463E3).
 */
export function AzraqMarkSvg({ variant = 'color', className = 'w-8 h-8' }) {
  const isLight = variant === 'light'; // For dark backgrounds: white squircle, deep navy bag
  const squircleFill = isLight ? '#FFFFFF' : '#1463E3';
  const bagFill = isLight ? '#0F172A' : '#FFFFFF';
  const cutoutFill = isLight ? '#FFFFFF' : '#1463E3';

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 select-none ${className}`}
      aria-hidden="true"
    >
      {/* Rounded Squircle Base */}
      <rect width="64" height="64" rx="17" fill={squircleFill} />

      {/* Sleek Geometric Tote Handle */}
      <path
        d="M23.5 23V19.5C23.5 14.8056 27.3056 11 32 11C36.6944 11 40.5 14.8056 40.5 19.5V23"
        stroke={bagFill}
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      {/* Minimalist Architectural Tote Bag Silhouette with Integrated 'A' Cutout */}
      <path
        d="M19.8 21.5H44.2C46.05 21.5 47.6 22.88 47.82 24.72L50.45 46.72C50.72 48.95 48.98 50.9 46.73 50.9H42.1C40.7 50.9 39.46 50.01 39.02 48.68L38.15 46.05H25.85L24.98 48.68C24.54 50.01 23.3 50.9 21.9 50.9H17.27C15.02 50.9 13.28 48.95 13.55 46.72L16.18 24.72C16.4 22.88 17.95 21.5 19.8 21.5Z"
        fill={bagFill}
      />

      {/* Subtle Handle Rivet Dots */}
      <circle cx="24" cy="26.5" r="2.1" fill={cutoutFill} />
      <circle cx="40" cy="26.5" r="2.1" fill={cutoutFill} />

      {/* Negative-Space Architectural Triangle Counter forming the 'A' */}
      <path
        d="M32 30.2L27.4 40.2H36.6L32 30.2Z"
        fill={cutoutFill}
      />
    </svg>
  );
}

/**
 * AZRAQ Official Brand Logo Component
 * Clean D2C flat vector identity: rounded azure blue squircle (#1463E3) tote-'A' mark
 * paired horizontally with crisp bold lowercase 'azraq' in deep navy (#0F172A) + azure dot accent.
 * Natively adapts to dark surfaces (variant="light") with pure white reversed styling.
 */
export default function AzraqLogo({
  variant = 'dark',
  size = 'md',
  showDescriptor = false,
  className = '',
  imgClassName = ''
}) {
  const isLight = variant === 'light';

  const presets = {
    xs: { icon: 'w-6 h-6', text: 'text-[17px]', dot: 'w-1.5 h-1.5', gap: 'gap-1.5' },
    sm: { icon: 'w-7 h-7 sm:w-8 sm:h-8', text: 'text-[21px] sm:text-[23px]', dot: 'w-1.5 h-1.5', gap: 'gap-2' },
    md: { icon: 'w-9 h-9 sm:w-10 sm:h-10', text: 'text-[26px] sm:text-[28px]', dot: 'w-2 h-2', gap: 'gap-2.5' },
    lg: { icon: 'w-11 h-11 sm:w-12 sm:h-12', text: 'text-3xl sm:text-4xl', dot: 'w-2.5 h-2.5', gap: 'gap-3' },
    xl: { icon: 'w-14 h-14 sm:w-16 sm:h-16', text: 'text-4xl sm:text-5xl', dot: 'w-3 h-3', gap: 'gap-3.5' }
  };

  const preset = presets[size] || presets.md;

  return (
    <div className={`inline-flex items-center ${preset.gap} shrink-0 select-none ${className}`}>
      <AzraqMarkSvg variant={isLight ? 'light' : 'color'} className={`${preset.icon} transition-transform duration-200 hover:scale-[1.03] ${imgClassName}`} />
      <div className="flex flex-col leading-none">
        <span
          className={`inline-flex items-baseline font-extrabold tracking-[-0.045em] leading-none ${preset.text} ${
            isLight ? 'text-white' : 'text-[#0F172A]'
          }`}
        >
          <span>azraq</span>
          <span
            className={`${preset.dot} rounded-full bg-[#1463E3] ml-0.5 inline-block shrink-0`}
            aria-hidden="true"
          />
        </span>
        {showDescriptor && (
          <span
            className={`text-[9px] font-semibold uppercase tracking-[0.22em] mt-1 ${
              isLight ? 'text-white/60' : 'text-slate-500'
            }`}
          >
            Store
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Isolated Brand Symbol Component
 * Crisp squircle tote-'A' app icon for compact icon contexts (checkout, badges, avatars)
 */
export function AzraqBrandSymbol({
  size = 'md',
  variant = 'color',
  className = ''
}) {
  const sizeClasses = {
    xs: 'w-6 h-6',
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  return (
    <AzraqMarkSvg
      variant={variant}
      className={`${sizeClasses[size] || sizeClasses.md} ${className}`}
    />
  );
}
