import React, { useId } from 'react';
import { CupLeagueTier } from '../utils/championship';

export function toRomanNumeral(num: number): string {
  const safe = Math.max(1, Math.floor(num));
  const numerals: [number, string][] = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = safe;
  let result = '';
  for (const [value, symbol] of numerals) {
    while (rem >= value) {
      result += symbol;
      rem -= value;
    }
  }
  return result;
}

interface CupParticipationCrestProps {
  tier: CupLeagueTier;
  participationNumber: number;
  className?: string;
}

const CREST_TIER_LABEL: Record<CupLeagueTier, string> = {
  CHAMPIONS: 'Golden League',
  SILVER: 'Silver League',
  BRONZE: 'Bronze League',
};

export const CupParticipationCrest: React.FC<CupParticipationCrestProps> = ({
  tier,
  participationNumber,
  className = 'w-14 h-16',
}) => {
  const uid = useId().replace(/:/g, '');
  const roman = toRomanNumeral(participationNumber);
  const title = `Stemma Partecipazione ${roman} · ${CREST_TIER_LABEL[tier]}`;
  const fontSize = roman.length >= 6 ? 7.4 : roman.length >= 4 ? 8.6 : 10.2;

  const palette =
    tier === 'CHAMPIONS'
      ? {
          bgStart: '#13223F',
          bgEnd: '#09101E',
          rimLight: '#FEF08A',
          rimMid: '#F59E0B',
          rimDark: '#92400E',
          shieldTop: '#1E3A8A',
          shieldBot: '#0B1633',
          bannerFill: '#0B1528',
          bannerStroke: '#FBBF24',
          romanFill: '#FEF08A',
          accent: '#FBBF24',
        }
      : tier === 'SILVER'
      ? {
          bgStart: '#1B2738',
          bgEnd: '#0B111B',
          rimLight: '#FFFFFF',
          rimMid: '#CBD5E1',
          rimDark: '#475569',
          shieldTop: '#334155',
          shieldBot: '#0F172A',
          bannerFill: '#111827',
          bannerStroke: '#E2E8F0',
          romanFill: '#F8FAFC',
          accent: '#93C5FD',
        }
      : {
          bgStart: '#28150C',
          bgEnd: '#100804',
          rimLight: '#FED7AA',
          rimMid: '#EA580C',
          rimDark: '#7C2D12',
          shieldTop: '#7C2D12',
          shieldBot: '#2A1205',
          bannerFill: '#1D0C04',
          bannerStroke: '#FB923C',
          romanFill: '#FED7AA',
          accent: '#FDBA74',
        };

  return (
    <svg
      viewBox="0 0 80 90"
      className={`shrink-0 ${className}`}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.bgStart} />
          <stop offset="100%" stopColor={palette.bgEnd} />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={palette.rimLight} />
          <stop offset="50%" stopColor={palette.rimMid} />
          <stop offset="100%" stopColor={palette.rimDark} />
        </linearGradient>
        <linearGradient id={`body-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.shieldTop} />
          <stop offset="100%" stopColor={palette.shieldBot} />
        </linearGradient>
      </defs>

      <rect width="80" height="90" rx="14" fill={`url(#bg-${uid})`} />
      <rect
        x="1.5"
        y="1.5"
        width="77"
        height="87"
        rx="12.5"
        fill="none"
        stroke={palette.rimMid}
        strokeOpacity="0.35"
        strokeWidth="1.2"
      />

      {/* GOLD HERALDIC CREST: Golden-rimmed Royal Shield + Laurel Wreath + Star */}
      {tier === 'CHAMPIONS' && (
        <g>
          {/* Golden laurel hints behind shield */}
          <path
            d="M17 50 C10 41, 10 25, 19 16"
            fill="none"
            stroke="#FBBF24"
            strokeOpacity="0.7"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="3.2 2.4"
          />
          <path
            d="M63 50 C70 41, 70 25, 61 16"
            fill="none"
            stroke="#FBBF24"
            strokeOpacity="0.7"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray="3.2 2.4"
          />
          {/* Top crown chevron */}
          <polygon points="32,12 36,8 40,11.5 44,8 48,12 45,15 35,15" fill={`url(#rim-${uid})`} />
          {/* Classic royal heater shield */}
          <path
            d="M21 15 H59 V38 C59 51 49.5 60.5 40 64.5 C30.5 60.5 21 51 21 38 Z"
            fill={`url(#body-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.8"
          />
          {/* Inner royal vertical sash & star */}
          <path d="M36 16.5 H44 V61.5 L40 63.2 L36 61.5 Z" fill="#1D4ED8" fillOpacity="0.65" />
          <path
            d="M24.5 18.5 H55.5 V37.5 C55.5 48 47.8 56.2 40 59.8 C32.2 56.2 24.5 48 24.5 37.5 Z"
            fill="none"
            stroke="#FEF08A"
            strokeOpacity="0.38"
            strokeWidth="0.9"
          />
          <polygon
            points="40,25 42.6,31.2 49.2,31.9 44.2,36.4 45.6,43 40,39.5 34.4,43 35.8,36.4 30.8,31.9 37.4,31.2"
            fill={`url(#rim-${uid})`}
            stroke="#FEF9C3"
            strokeWidth="0.7"
          />
        </g>
      )}

      {/* SILVER HERALDIC CREST: Faceted Knight Escutcheon + Metallic Chevron + Diamond */}
      {tier === 'SILVER' && (
        <g>
          {/* Faceted kite-heater shield */}
          <path
            d="M20 14 L40 10 L60 14 L57 42 C55.5 52.5 48 60 40 64.5 C32 60 24.5 52.5 23 42 Z"
            fill={`url(#body-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.6"
          />
          {/* Diagonal silver bend */}
          <path
            d="M23.5 25 L57 40 L56 46.5 L24 31.5 Z"
            fill="#94A3B8"
            fillOpacity="0.45"
          />
          {/* Center diamond crest */}
          <polygon
            points="40,23 49.5,35.5 40,48 30.5,35.5"
            fill="#0F172A"
            stroke={`url(#rim-${uid})`}
            strokeWidth="1.6"
          />
          <polygon points="40,28 45,35.5 40,43 35,35.5" fill="#E2E8F0" />
        </g>
      )}

      {/* BRONZE HERALDIC CREST: Corinthian Rounded Shield + Sunburst Emblem */}
      {tier === 'BRONZE' && (
        <g>
          {/* Corinthian rounded escutcheon */}
          <path
            d="M22 14 C31 11 49 11 58 14 V37 C58 50 49 59.5 40 64.5 C31 59.5 22 50 22 37 Z"
            fill={`url(#body-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.6"
          />
          {/* Twin vertical bronze stripes */}
          <rect x="30" y="15" width="3.5" height="39" rx="1" fill="#EA580C" fillOpacity="0.55" />
          <rect x="46.5" y="15" width="3.5" height="39" rx="1" fill="#EA580C" fillOpacity="0.55" />
          {/* Inner copper medallion */}
          <circle
            cx="40"
            cy="35"
            r="10"
            fill="#431407"
            stroke={`url(#rim-${uid})`}
            strokeWidth="1.6"
          />
          <polygon
            points="40,28 42.2,32.6 47,35 42.2,37.4 40,42 37.8,37.4 33,35 37.8,32.6"
            fill="#FED7AA"
          />
        </g>
      )}

      {/* BOTTOM HERALDIC SCROLL / PLATE WITH ROMAN NUMERAL PARTICIPATION */}
      <g>
        <path
          d="M14 67.5 H66 L62.5 74.5 L66 81.5 H14 L17.5 74.5 Z"
          fill={palette.bannerFill}
          stroke={palette.bannerStroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <text
          x="40"
          y="75.3"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={palette.romanFill}
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize={fontSize}
          letterSpacing="1.1"
        >
          {roman}
        </text>
      </g>
    </svg>
  );
};
