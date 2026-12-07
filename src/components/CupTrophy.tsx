import React, { useId } from 'react';
import { CupLeagueTier } from '../utils/championship';

export type TrophyVariant = 'WINNER';

interface CupTrophyProps {
  tier: CupLeagueTier;
  variant?: TrophyVariant;
  className?: string;
}

const TROPHY_TITLES: Record<CupLeagueTier, string> = {
  CHAMPIONS: 'Grande Coppa Dalle Grandi Orecchie Golden League',
  SILVER: 'Anfora Reale d’Argento Silver League',
  BRONZE: 'Calice Solare in Bronzo Dorato Bronze League',
};

export const CupTrophy: React.FC<CupTrophyProps> = ({
  tier,
  className = 'w-16 h-16',
}) => {
  const uid = useId().replace(/:/g, '');
  const title = TROPHY_TITLES[tier];

  return (
    <svg
      viewBox="0 0 80 80"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={`bg-${tier}-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#121E31" />
          <stop offset="100%" stopColor="#09101B" />
        </linearGradient>
        <linearGradient id={`goldCupGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`silverCupGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`bronzeCupGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="48%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
      </defs>

      <rect width="80" height="80" rx="14" fill={`url(#bg-${tier}-${uid})`} />
      <rect
        x="1.5"
        y="1.5"
        width="77"
        height="77"
        rx="12.5"
        fill="none"
        stroke={
          tier === 'CHAMPIONS'
            ? '#FBBF24'
            : tier === 'SILVER'
            ? '#E2E8F0'
            : '#FB923C'
        }
        strokeOpacity="0.5"
        strokeWidth="1.5"
      />

      {/* 1. GOLD LEAGUE — WINNER: Iconic Big-Ears Gold Trophy */}
      {tier === 'CHAMPIONS' && (
        <g>
          <path
            d="M25 22 C11 19, 10 42, 27 44"
            fill="none"
            stroke={`url(#goldCupGrad-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M55 22 C69 19, 70 42, 53 44"
            fill="none"
            stroke={`url(#goldCupGrad-${uid})`}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M25 18 H55 L51 43 C49.5 50 44.5 53.5 40 54 C35.5 53.5 30.5 50 29 43 Z"
            fill={`url(#goldCupGrad-${uid})`}
            stroke="#FEF9C3"
            strokeWidth="0.9"
          />
          <path d="M26.8 25 H53.2 L52.5 30 H27.5 Z" fill="#1E3A8A" />
          <polygon
            points="40,21.5 41.4,24.4 44.6,24.8 42.2,27 42.8,30.2 40,28.6 37.2,30.2 37.8,27 35.4,24.8 38.6,24.4"
            fill="#FEF08A"
          />
          <ellipse cx="40" cy="18" rx="15" ry="2.6" fill="#FEF08A" />
          <rect x="37" y="53" width="6" height="8" rx="1.5" fill={`url(#goldCupGrad-${uid})`} />
          <ellipse cx="40" cy="61" rx="8.5" ry="2.2" fill="#FBBF24" />
          <rect x="26" y="62.5" width="28" height="4.5" rx="1.2" fill="#1E3A8A" stroke="#FBBF24" strokeWidth="0.8" />
          <rect x="21" y="67" width="38" height="5.5" rx="1.5" fill="#0F172A" stroke="#F59E0B" strokeWidth="0.9" />
          <rect x="31" y="68.5" width="18" height="2.4" rx="1" fill="#FDE047" />
        </g>
      )}

      {/* 2. SILVER LEAGUE — WINNER: Sculpted Platinum Winged Amphora */}
      {tier === 'SILVER' && (
        <g>
          <path
            d="M29 25 L16 20 L19 37 L29 41"
            fill="none"
            stroke={`url(#silverCupGrad-${uid})`}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <path
            d="M51 25 L64 20 L61 37 L51 41"
            fill="none"
            stroke={`url(#silverCupGrad-${uid})`}
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          <polygon points="40,9 43,14 40,17 37,14" fill="#FFFFFF" />
          <path d="M29 21 Q40 15 51 21 Z" fill="#E2E8F0" />
          <path
            d="M28 21 H52 L48 44 L43 54 H37 L32 44 Z"
            fill={`url(#silverCupGrad-${uid})`}
            stroke="#FFFFFF"
            strokeWidth="0.9"
          />
          <polygon points="40,28 45,35 40,42 35,35" fill="#1E293B" stroke="#FFFFFF" strokeWidth="1" />
          <polygon points="40,31 42.5,35 40,39 37.5,35" fill="#F8FAFC" />
          <rect x="37.5" y="54" width="5" height="7" fill={`url(#silverCupGrad-${uid})`} />
          <polygon points="31,61 49,61 52,65 28,65" fill="#94A3B8" />
          <rect x="23" y="65" width="34" height="7" rx="1.6" fill="#0F172A" stroke="#E2E8F0" strokeWidth="1" />
          <rect x="31" y="67.4" width="18" height="2.2" rx="1" fill="#E2E8F0" />
        </g>
      )}

      {/* 3. BRONZE LEAGUE — WINNER: Sunburst Crown & Scroll-Handle Bronze Chalice */}
      {tier === 'BRONZE' && (
        <g>
          <polygon points="40,10 43,17 37,17" fill="#FDBA74" />
          <polygon points="32,12 36,17 31,18" fill="#FB923C" />
          <polygon points="48,12 49,18 44,17" fill="#FB923C" />
          <path
            d="M25 22 C14 20, 14 33, 21 35 C17 39, 21 46, 29 44"
            fill="none"
            stroke={`url(#bronzeCupGrad-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M55 22 C66 20, 66 33, 59 35 C63 39, 59 46, 51 44"
            fill="none"
            stroke={`url(#bronzeCupGrad-${uid})`}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M24 19 H56 C55 37, 49 48, 40 51 C31 48, 25 37, 24 19 Z"
            fill={`url(#bronzeCupGrad-${uid})`}
            stroke="#FED7AA"
            strokeWidth="0.9"
          />
          <path
            d="M35.5 26 H44.5 V32.5 C44.5 36.2 42 38.4 40 39.5 C38 38.4 35.5 36.2 35.5 32.5 Z"
            fill="#431407"
            stroke="#FDBA74"
            strokeWidth="1"
          />
          <circle cx="40" cy="32" r="2.2" fill="#FED7AA" />
          <rect x="36.5" y="50" width="7" height="10" rx="2" fill={`url(#bronzeCupGrad-${uid})`} />
          <ellipse cx="40" cy="60" rx="9" ry="2.2" fill="#EA580C" />
          <rect x="23" y="62.5" width="34" height="9" rx="1.8" fill="#2A1205" stroke="#FB923C" strokeWidth="1" />
          <rect x="31" y="65.8" width="18" height="2.4" rx="1" fill="#FDBA74" />
        </g>
      )}
    </svg>
  );
};
