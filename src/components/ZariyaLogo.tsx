import React from 'react';

interface ZariyaLogoProps {
  variant?: 'light' | 'dark';
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Custom geometric brand mark for Zariya ("bridge / channel").
 * Minimal interlocking Z-channel monogram in Sovereign Emerald & Burnished Brass.
 */
export function ZariyaLogo({
  variant = 'light',
  showWordmark = true,
  size = 'md',
  className = '',
}: ZariyaLogoProps) {
  const iconDims = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const wordmarkSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-[21px]';

  const isDarkBg = variant === 'dark';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconDims} shrink-0`}
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="9"
          fill={isDarkBg ? '#134634' : '#0D3B2B'}
          stroke={isDarkBg ? 'rgba(210,180,112,0.45)' : 'rgba(176,141,69,0.28)'}
          strokeWidth="1"
        />
        {/* Subtle inner architectural frame */}
        <rect
          x="4.5"
          y="4.5"
          width="31"
          height="31"
          rx="5.5"
          stroke={isDarkBg ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.14)'}
          strokeWidth="0.75"
        />
        {/* Zariya Bridge Monogram */}
        <path
          d="M11 13.5H29L14.5 26.5H29"
          stroke="#FFFFFF"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Peer-to-peer connection nodes in Burnished Brass */}
        <circle cx="11" cy="26.5" r="2.15" fill="#D2B470" />
        <circle cx="29" cy="13.5" r="2.15" fill="#D2B470" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-semibold tracking-[-0.025em] leading-none ${wordmarkSize} ${
            isDarkBg ? 'text-white' : 'text-[#0B1F18]'
          }`}
        >
          Zariya
        </span>
      )}
    </span>
  );
}
