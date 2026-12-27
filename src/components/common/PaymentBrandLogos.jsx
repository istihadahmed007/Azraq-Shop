import React from 'react';

/**
 * Crisp, authentic, balanced vector emblems for Bangladesh MFS, Card & COD payment methods.
 * Ensures zero broken images, zero cramped text dots, and sharp rendering at every DPI.
 */

export function BkashLogo({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 88 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Stylized bKash Origami Bird Mark */}
      <path d="M12.6 4.2L4.8 11.4L13.1 13.8L12.6 4.2Z" fill="#E2136E" />
      <path d="M12.6 4.2L19.4 10.6L13.1 13.8L12.6 4.2Z" fill="#C40D5E" />
      <path d="M13.1 13.8L22.2 12.1L16.8 19.6L13.1 13.8Z" fill="#E2136E" />
      <path d="M4.8 11.4L9.2 18.8L13.1 13.8L4.8 11.4Z" fill="#9E0A4C" />
      <path d="M16.8 19.6L11.6 23.6L13.1 13.8L16.8 19.6Z" fill="#F23A8C" />
      <text x="27" y="19.5" fill="#D11265" fontFamily="Plus Jakarta Sans, Manrope, system-ui, sans-serif" fontWeight="800" fontSize="14.5" letterSpacing="-0.03em">
        bKash
      </text>
    </svg>
  );
}

export function NagadLogo({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 88 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Stylized Nagad Circle Flame Emblem */}
      <circle cx="13" cy="14" r="9.5" fill="#F15A29" />
      <path d="M13 7.5C15.8 9.8 17.2 12.4 16.4 15.6C15.9 17.6 14.3 19.1 12.5 19.5C14.1 17.7 14.1 15.1 12.6 13.4C11.2 14.7 10.7 16.5 11.3 18.4C9.5 17.3 8.8 15 9.6 12.6C10.2 10.6 11.5 8.9 13 7.5Z" fill="#FFFFFF" />
      <text x="27" y="19.5" fill="#E04B1B" fontFamily="Plus Jakarta Sans, Manrope, system-ui, sans-serif" fontWeight="800" fontSize="14.5" letterSpacing="-0.03em">
        Nagad
      </text>
    </svg>
  );
}

export function RocketLogo({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 92 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Stylized DBBL Rocket Purple Emblem */}
      <rect x="3" y="4.5" width="19" height="19" rx="5.5" fill="#8C3494" />
      <path d="M16.8 8.4C14.1 8.5 11.5 9.9 9.9 12.1L7.8 12.6L9.4 14.2L10.8 15.6L12.4 17.2L12.9 15.1C15.1 13.5 16.5 10.9 16.8 8.4Z" fill="#FFFFFF" />
      <circle cx="13.4" cy="11.6" r="1.2" fill="#8C3494" />
      <path d="M8.1 16.9L10.2 14.8" stroke="#F5D0FE" strokeWidth="1.5" strokeLinecap="round" />
      <text x="27" y="19.5" fill="#7A2682" fontFamily="Plus Jakarta Sans, Manrope, system-ui, sans-serif" fontWeight="800" fontSize="14" letterSpacing="-0.03em">
        Rocket
      </text>
    </svg>
  );
}

export function UpayLogo({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 80 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Stylized UCB Upay Blue + Gold Emblem */}
      <rect x="3" y="4.5" width="19" height="19" rx="5.5" fill="#00529B" />
      <path d="M8.5 9.8V14.8C8.5 16.9 10.2 18.6 12.5 18.6C14.8 18.6 16.5 16.9 16.5 14.8V9.8" stroke="#FFCB05" strokeWidth="2.8" strokeLinecap="round" />
      <text x="27" y="19.5" fill="#004A8D" fontFamily="Plus Jakarta Sans, Manrope, system-ui, sans-serif" fontWeight="800" fontSize="14.5" letterSpacing="-0.03em">
        upay
      </text>
    </svg>
  );
}

export function CardNetworksLogo({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 92 28" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      {/* Crisp Dual Mastercard Circles + VISA wordmark */}
      <rect x="2" y="5" width="32" height="18" rx="4" fill="#18181B" />
      <circle cx="14.5" cy="14" r="5.5" fill="#EB001B" />
      <circle cx="21.5" cy="14" r="5.5" fill="#F79E1B" fillOpacity="0.92" />
      <text x="40" y="18.8" fill="#1A1F71" fontFamily="Plus Jakarta Sans, Manrope, system-ui, sans-serif" fontWeight="900" fontStyle="italic" fontSize="13.5" letterSpacing="0.01em">
        VISA
      </text>
    </svg>
  );
}

export function PaymentChannelMark({ id, className = 'h-5 w-auto' }) {
  switch (id) {
    case 'bKash':
      return <BkashLogo className={className} />;
    case 'Nagad':
      return <NagadLogo className={className} />;
    case 'Rocket':
      return <RocketLogo className={className} />;
    case 'Upay':
      return <UpayLogo className={className} />;
    case 'Card':
      return <CardNetworksLogo className={className} />;
    default:
      return <BkashLogo className={className} />;
  }
}

/**
 * Compact aligned trust strip showing all supported Bangladesh payment logos.
 */
export function PaymentTrustStrip({ compact = false }) {
  const pillClass = compact
    ? 'inline-flex items-center justify-center px-1.5 py-1 rounded-lg bg-white border border-[#ECE9F6] shadow-2xs shrink-0'
    : 'inline-flex items-center justify-center px-2.5 py-1.5 rounded-xl bg-white border border-[#ECE9F6] shadow-2xs shrink-0';
  const iconClass = compact ? 'h-3 w-auto' : 'h-4 w-auto';

  return (
    <div className="flex flex-wrap items-center justify-center gap-1">
      <span className={pillClass} title="bKash"><BkashLogo className={iconClass} /></span>
      <span className={pillClass} title="Nagad"><NagadLogo className={iconClass} /></span>
      <span className={pillClass} title="Rocket"><RocketLogo className={iconClass} /></span>
      <span className={pillClass} title="Upay"><UpayLogo className={iconClass} /></span>
      <span className={pillClass} title="Visa & Mastercard"><CardNetworksLogo className={iconClass} /></span>
    </div>
  );
}
