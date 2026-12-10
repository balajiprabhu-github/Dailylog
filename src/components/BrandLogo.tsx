import React from 'react';

interface BrandLogoProps {
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-8 w-8',
}) => {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="rl-hg-logo-bg"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient
          id="rl-hg-logo-flow"
          x1="32"
          y1="18"
          x2="32"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#rl-hg-logo-bg)" />
      <path
        d="M18 15H46"
        stroke="#E2E8F0"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M18 49H46"
        stroke="#E2E8F0"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M21 15.5L32 31.5L43 15.5M21 48.5L32 32.5L43 48.5"
        stroke="#94A3B8"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M24.5 19H39.5L32 29.5L24.5 19Z" fill="#38BDF8" opacity="0.9" />
      <path
        d="M32 29V42"
        stroke="url(#rl-hg-logo-flow)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M23.5 46.5C25.5 42.5 28.5 40.5 32 40.5C35.5 40.5 38.5 42.5 40.5 46.5H23.5Z"
        fill="#34D399"
      />
      <circle cx="32" cy="32" r="2.6" fill="#F8FAFC" />
    </svg>
  );
};
