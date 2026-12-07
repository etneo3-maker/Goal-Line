import React from 'react';

export interface ClubLogoOption {
  id: string;
  label: string;
}

export const CLUB_LOGO_OPTIONS: ClubLogoOption[] = [
  { id: 'shield-classic', label: 'Scudo Classico' },
  { id: 'crown-star', label: 'Corona Reale' },
  { id: 'stripes-vertical', label: 'Strisce Club' },
  { id: 'diamond-crest', label: 'Diamante' },
  { id: 'eagle-wing', label: 'Ala d’Aquila' },
  { id: 'flame-torch', label: 'Fiamma' },
  { id: 'laurel-wreath', label: 'Alloro' },
  { id: 'tower-fortress', label: 'Torre' },
  { id: 'bolt-arena', label: 'Saetta' },
  { id: 'compass-north', label: 'Bussola' },
  { id: 'trident-wave', label: 'Tridente' },
  { id: 'hexagon-pro', label: 'Esagono' },
];

export const CLUB_LOGO_COLORS: { hex: string; label: string }[] = [
  { hex: '#F59E0B', label: 'Oro' },
  { hex: '#38BDF8', label: 'Azzurro' },
  { hex: '#EF4444', label: 'Rosso' },
  { hex: '#10B981', label: 'Smeraldo' },
  { hex: '#A855F7', label: 'Viola' },
  { hex: '#F97316', label: 'Arancio' },
  { hex: '#E2E8F0', label: 'Argento' },
  { hex: '#EC4899', label: 'Magenta' },
];

interface CupClubLogoProps {
  logoId: string;
  color?: string;
  className?: string;
}

export const CupClubLogo: React.FC<CupClubLogoProps> = ({
  logoId,
  color = '#F59E0B',
  className = 'w-9 h-9',
}) => {
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(color) ? color : '#F59E0B';

  const renderEmblem = () => {
    switch (logoId) {
      case 'crown-star':
        return (
          <>
            <path
              d="M9 28L12 14L19 20L24 11L29 20L36 14L39 28Z"
              fill={safeColor}
            />
            <rect x="11" y="30" width="26" height="4.5" rx="1.5" fill="#F8FAFC" />
            <circle cx="24" cy="8.5" r="2" fill="#F8FAFC" />
          </>
        );
      case 'stripes-vertical':
        return (
          <>
            <path
              d="M11 8H37V23C37 31.5 31 37.5 24 40C17 37.5 11 31.5 11 23V8Z"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.5"
            />
            <rect x="16" y="10" width="4" height="24" rx="1" fill={safeColor} />
            <rect x="22" y="10" width="4" height="27" rx="1" fill="#F8FAFC" />
            <rect x="28" y="10" width="4" height="24" rx="1" fill={safeColor} />
          </>
        );
      case 'diamond-crest':
        return (
          <>
            <polygon
              points="24,6 40,24 24,42 8,24"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.6"
            />
            <polygon points="24,13 33,24 24,35 15,24" fill={safeColor} />
            <circle cx="24" cy="24" r="3.5" fill="#0F172A" />
          </>
        );
      case 'eagle-wing':
        return (
          <>
            <path
              d="M10 14C15 14 19 16 24 21C29 16 33 14 38 14L34 23L39 25L32 30L24 38L16 30L9 25L14 23Z"
              fill={safeColor}
            />
            <polygon points="24,12 27,18 21,18" fill="#F8FAFC" />
          </>
        );
      case 'flame-torch':
        return (
          <>
            <path
              d="M24 7C29 13 33 18 33 24.5C33 30.5 29 35 24 35C19 35 15 30.5 15 24.5C15 19.5 18 15.5 21 13C20.5 16.5 22.5 18 24 19C23.5 14.5 23 11 24 7Z"
              fill={safeColor}
            />
            <rect x="20" y="36" width="8" height="4" rx="1.5" fill="#F8FAFC" />
          </>
        );
      case 'laurel-wreath':
        return (
          <>
            <path
              d="M14 33C10 28 10 19 15 14M34 33C38 28 38 19 33 14"
              fill="none"
              stroke={safeColor}
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <polygon
              points="24,13 26.8,19.2 33.5,19.8 28.4,24.2 29.9,30.8 24,27.3 18.1,30.8 19.6,24.2 14.5,19.8 21.2,19.2"
              fill="#F8FAFC"
            />
            <circle cx="24" cy="36" r="2.2" fill={safeColor} />
          </>
        );
      case 'tower-fortress':
        return (
          <>
            <path
              d="M14 12H18V16H22V12H26V16H30V12H34V21L32 24V37H16V24L14 21Z"
              fill={safeColor}
            />
            <rect x="21" y="27" width="6" height="10" rx="3" fill="#0F172A" />
          </>
        );
      case 'bolt-arena':
        return (
          <>
            <circle
              cx="24"
              cy="24"
              r="16"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.5"
            />
            <polygon points="26,10 16,25 23,25 21,38 32,22 25,22" fill={safeColor} />
          </>
        );
      case 'compass-north':
        return (
          <>
            <circle
              cx="24"
              cy="24"
              r="15.5"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.2"
            />
            <polygon points="24,9 28,24 24,22 20,24" fill={safeColor} />
            <polygon points="24,39 28,24 24,26 20,24" fill="#F8FAFC" />
          </>
        );
      case 'trident-wave':
        return (
          <>
            <path
              d="M14 13V21C14 25 18 28 24 28C30 28 34 25 34 21V13M24 10V39"
              fill="none"
              stroke={safeColor}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <polygon points="24,7 27,13 21,13" fill="#F8FAFC" />
          </>
        );
      case 'hexagon-pro':
        return (
          <>
            <polygon
              points="24,7 38,15.5 38,32.5 24,41 10,32.5 10,15.5"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.6"
            />
            <polygon
              points="24,14 32,19 32,29 24,34 16,29 16,19"
              fill={safeColor}
            />
            <circle cx="24" cy="24" r="4" fill="#0F172A" />
          </>
        );
      case 'shield-classic':
      default:
        return (
          <>
            <path
              d="M11 8H37V23C37 31.5 31 37.5 24 40C17 37.5 11 31.5 11 23V8Z"
              fill="#0F172A"
              stroke={safeColor}
              strokeWidth="2.6"
            />
            <path d="M13.5 11H24V37C18.5 34.8 13.5 29.8 13.5 22.8V11Z" fill={safeColor} />
            <circle cx="24" cy="22" r="4.5" fill="#F8FAFC" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 48 48"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="48" height="48" rx="10" fill="#0D1520" />
      {renderEmblem()}
    </svg>
  );
};
