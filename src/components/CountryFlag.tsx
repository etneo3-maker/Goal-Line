import React from 'react';

interface CountryFlagProps {
  code: string;
  name?: string;
  className?: string;
}

const FLAG_DEFS: Record<string, React.ReactNode> = {
  // --- LIVELLO 1 ---
  ARG: (
    <>
      <rect width="36" height="8" y="0" fill="#74ACDF" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#74ACDF" />
      <circle cx="18" cy="12" r="2.6" fill="#F6B40E" />
    </>
  ),
  ESP: (
    <>
      <rect width="36" height="6" y="0" fill="#AA151B" />
      <rect width="36" height="12" y="6" fill="#F1BF00" />
      <rect width="36" height="6" y="18" fill="#AA151B" />
      <rect x="8" y="8.5" width="4.5" height="7" rx="1" fill="#AA151B" />
    </>
  ),
  FRA: (
    <>
      <rect width="12" height="24" x="0" fill="#002395" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#ED2939" />
    </>
  ),
  ENG: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect x="15" width="6" height="24" fill="#CE1124" />
      <rect y="9" width="36" height="6" fill="#CE1124" />
    </>
  ),
  BRA: (
    <>
      <rect width="36" height="24" fill="#009739" />
      <polygon points="18,3 32,12 18,21 4,12" fill="#FEDD00" />
      <circle cx="18" cy="12" r="4.5" fill="#012169" />
      <path d="M13.8 11.4 Q18 9.8 22.2 12.8" stroke="#FFFFFF" strokeWidth="1" fill="none" />
    </>
  ),
  POR: (
    <>
      <rect width="14" height="24" x="0" fill="#006600" />
      <rect width="22" height="24" x="14" fill="#FF0000" />
      <circle cx="14" cy="12" r="4.2" fill="#FFCC00" />
      <rect x="12.2" y="9.8" width="3.6" height="4.4" rx="0.8" fill="#FFFFFF" stroke="#003399" strokeWidth="0.7" />
    </>
  ),
  NED: (
    <>
      <rect width="36" height="8" y="0" fill="#AE1C28" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#21468B" />
    </>
  ),
  BEL: (
    <>
      <rect width="12" height="24" x="0" fill="#000000" />
      <rect width="12" height="24" x="12" fill="#FAE042" />
      <rect width="12" height="24" x="24" fill="#ED2939" />
    </>
  ),
  GER: (
    <>
      <rect width="36" height="8" y="0" fill="#000000" />
      <rect width="36" height="8" y="8" fill="#DD0000" />
      <rect width="36" height="8" y="16" fill="#FFCE00" />
    </>
  ),
  CRO: (
    <>
      <rect width="36" height="8" y="0" fill="#FF0000" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#171796" />
      <rect x="14.5" y="7" width="7" height="9" rx="1" fill="#FF0000" stroke="#FFFFFF" strokeWidth="0.6" />
      <rect x="16.8" y="9" width="2.3" height="2.3" fill="#FFFFFF" />
      <rect x="16.8" y="12.5" width="2.3" height="2.3" fill="#FFFFFF" />
    </>
  ),
  ITA: (
    <>
      <rect width="12" height="24" x="0" fill="#009246" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#CE2B37" />
    </>
  ),
  MAR: (
    <>
      <rect width="36" height="24" fill="#C1272D" />
      <polygon
        points="18,6.5 19.5,11 24,11 20.3,13.6 21.7,18 18,15.3 14.3,18 15.7,13.6 12,11 16.5,11"
        fill="none"
        stroke="#006233"
        strokeWidth="1.3"
      />
    </>
  ),
  COL: (
    <>
      <rect width="36" height="12" y="0" fill="#FCD116" />
      <rect width="36" height="6" y="12" fill="#003893" />
      <rect width="36" height="6" y="18" fill="#CE1126" />
    </>
  ),
  URU: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect width="36" height="2.7" y="2.7" fill="#0038A8" />
      <rect width="36" height="2.7" y="8" fill="#0038A8" />
      <rect width="36" height="2.7" y="13.3" fill="#0038A8" />
      <rect width="36" height="2.7" y="18.6" fill="#0038A8" />
      <rect width="14" height="13.3" fill="#FFFFFF" />
      <circle cx="7" cy="6.6" r="3" fill="#FCD116" />
    </>
  ),
  USA: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect width="36" height="3.4" y="0" fill="#B22234" />
      <rect width="36" height="3.4" y="6.8" fill="#B22234" />
      <rect width="36" height="3.4" y="13.6" fill="#B22234" />
      <rect width="36" height="3.6" y="20.4" fill="#B22234" />
      <rect width="16" height="13.6" fill="#3C3B6E" />
      <circle cx="4" cy="4" r="0.9" fill="#FFFFFF" />
      <circle cx="8" cy="4" r="0.9" fill="#FFFFFF" />
      <circle cx="12" cy="4" r="0.9" fill="#FFFFFF" />
      <circle cx="6" cy="7" r="0.9" fill="#FFFFFF" />
      <circle cx="10" cy="7" r="0.9" fill="#FFFFFF" />
      <circle cx="4" cy="10" r="0.9" fill="#FFFFFF" />
      <circle cx="8" cy="10" r="0.9" fill="#FFFFFF" />
      <circle cx="12" cy="10" r="0.9" fill="#FFFFFF" />
    </>
  ),
  MEX: (
    <>
      <rect width="12" height="24" x="0" fill="#006847" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#CE1126" />
      <circle cx="18" cy="12" r="2.6" fill="#8B5E34" />
    </>
  ),
  JPN: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="6" fill="#BC002D" />
    </>
  ),
  SUI: (
    <>
      <rect width="36" height="24" fill="#D52B1E" />
      <rect x="15" y="5" width="6" height="14" fill="#FFFFFF" />
      <rect x="11" y="9" width="14" height="6" fill="#FFFFFF" />
    </>
  ),
  SEN: (
    <>
      <rect width="12" height="24" x="0" fill="#00853F" />
      <rect width="12" height="24" x="12" fill="#FDEF42" />
      <rect width="12" height="24" x="24" fill="#E31B23" />
      <polygon points="18,8 19.1,11.2 22.4,11.2 19.7,13.1 20.7,16.2 18,14.3 15.3,16.2 16.3,13.1 13.6,11.2 16.9,11.2" fill="#00853F" />
    </>
  ),
  IRN: (
    <>
      <rect width="36" height="8" y="0" fill="#239F40" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#DA0000" />
      <circle cx="18" cy="12" r="2.3" fill="#DA0000" />
    </>
  ),

  // --- LIVELLO 2 ---
  DEN: (
    <>
      <rect width="36" height="24" fill="#C60C30" />
      <rect x="10" width="4" height="24" fill="#FFFFFF" />
      <rect y="10" width="36" height="4" fill="#FFFFFF" />
    </>
  ),
  KOR: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="5" fill="#CD2E3A" />
      <path d="M13 12 A5 5 0 0 0 23 12 Z" fill="#0047A0" />
      <rect x="6" y="4.5" width="4.5" height="1.2" transform="rotate(-35 8 5)" fill="#000000" />
      <rect x="25.5" y="18" width="4.5" height="1.2" transform="rotate(-35 28 18.5)" fill="#000000" />
    </>
  ),
  AUT: (
    <>
      <rect width="36" height="8" y="0" fill="#ED2939" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#ED2939" />
    </>
  ),
  ECU: (
    <>
      <rect width="36" height="12" y="0" fill="#FFD100" />
      <rect width="36" height="6" y="12" fill="#0033A0" />
      <rect width="36" height="6" y="18" fill="#EF3340" />
      <circle cx="18" cy="12" r="2.5" fill="#7A4F2B" />
    </>
  ),
  AUS: (
    <>
      <rect width="36" height="24" fill="#012169" />
      <rect width="16" height="12" fill="#012169" />
      <path d="M0,0 L16,12 M16,0 L0,12" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M0,0 L16,12 M16,0 L0,12" stroke="#C8102E" strokeWidth="1" />
      <rect x="6.5" width="3" height="12" fill="#FFFFFF" />
      <rect y="4.5" width="16" height="3" fill="#FFFFFF" />
      <rect x="7" width="2" height="12" fill="#C8102E" />
      <rect y="5" width="16" height="2" fill="#C8102E" />
      <circle cx="27" cy="7" r="1.2" fill="#FFFFFF" />
      <circle cx="23" cy="12" r="1.1" fill="#FFFFFF" />
      <circle cx="30" cy="13" r="1.1" fill="#FFFFFF" />
      <circle cx="27" cy="18" r="1.2" fill="#FFFFFF" />
      <circle cx="8" cy="17.5" r="2" fill="#FFFFFF" />
    </>
  ),
  TUR: (
    <>
      <rect width="36" height="24" fill="#E30A17" />
      <circle cx="14.5" cy="12" r="5.2" fill="#FFFFFF" />
      <circle cx="16" cy="12" r="4.1" fill="#E30A17" />
      <polygon points="22.5,9.5 23.2,11.5 25.3,11.5 23.6,12.7 24.2,14.7 22.5,13.5 20.8,14.7 21.4,12.7 19.7,11.5 21.8,11.5" fill="#FFFFFF" />
    </>
  ),
  UKR: (
    <>
      <rect width="36" height="12" y="0" fill="#0057B7" />
      <rect width="36" height="12" y="12" fill="#FFD700" />
    </>
  ),
  CAN: (
    <>
      <rect width="9" height="24" x="0" fill="#FF0000" />
      <rect width="18" height="24" x="9" fill="#FFFFFF" />
      <rect width="9" height="24" x="27" fill="#FF0000" />
      <polygon points="18,6 19.8,10 23,9.5 20.5,12.5 22,15 18.5,14.5 18.5,18 17.5,18 17.5,14.5 14,15 15.5,12.5 13,9.5 16.2,10" fill="#FF0000" />
    </>
  ),
  NOR: (
    <>
      <rect width="36" height="24" fill="#BA0C2F" />
      <rect x="9" width="6" height="24" fill="#FFFFFF" />
      <rect y="9" width="36" height="6" fill="#FFFFFF" />
      <rect x="10.5" width="3" height="24" fill="#00205B" />
      <rect y="10.5" width="36" height="3" fill="#00205B" />
    </>
  ),
  SWE: (
    <>
      <rect width="36" height="24" fill="#006AA7" />
      <rect x="10" width="4.5" height="24" fill="#FECC02" />
      <rect y="9.8" width="36" height="4.5" fill="#FECC02" />
    </>
  ),
  WAL: (
    <>
      <rect width="36" height="12" y="0" fill="#FFFFFF" />
      <rect width="36" height="12" y="12" fill="#00AB39" />
      <path d="M12,15 Q18,7 24,14 L20,16 L14,16 Z" fill="#D30731" />
    </>
  ),
  PAN: (
    <>
      <rect width="18" height="12" x="0" y="0" fill="#FFFFFF" />
      <rect width="18" height="12" x="18" y="0" fill="#DA121A" />
      <rect width="18" height="12" x="0" y="12" fill="#072357" />
      <rect width="18" height="12" x="18" y="12" fill="#FFFFFF" />
      <circle cx="9" cy="6" r="2.2" fill="#072357" />
      <circle cx="27" cy="18" r="2.2" fill="#DA121A" />
    </>
  ),
  EGY: (
    <>
      <rect width="36" height="8" y="0" fill="#CE1126" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#000000" />
      <rect x="16.5" y="9.5" width="3" height="5" fill="#C09300" />
    </>
  ),
  ALG: (
    <>
      <rect width="18" height="24" x="0" fill="#006233" />
      <rect width="18" height="24" x="18" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="4.5" fill="#D21034" />
      <circle cx="19.5" cy="12" r="3.6" fill="#FFFFFF" />
      <circle cx="20.5" cy="12" r="1.4" fill="#D21034" />
    </>
  ),
  POL: (
    <>
      <rect width="36" height="12" y="0" fill="#FFFFFF" />
      <rect width="36" height="12" y="12" fill="#DC143C" />
    </>
  ),
  SRB: (
    <>
      <rect width="36" height="8" y="0" fill="#C6363C" />
      <rect width="36" height="8" y="8" fill="#0C4076" />
      <rect width="36" height="8" y="16" fill="#FFFFFF" />
      <rect x="9" y="7" width="4.5" height="7" rx="1" fill="#FFFFFF" stroke="#C6363C" strokeWidth="0.8" />
    </>
  ),
  SCO: (
    <>
      <rect width="36" height="24" fill="#005EB8" />
      <path d="M0,0 L36,24 M36,0 L0,24" stroke="#FFFFFF" strokeWidth="4" />
    </>
  ),
  RUS: (
    <>
      <rect width="36" height="8" y="0" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#0039A6" />
      <rect width="36" height="8" y="16" fill="#D52B1E" />
    </>
  ),
  PAR: (
    <>
      <rect width="36" height="8" y="0" fill="#D52B1E" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#0038A8" />
      <circle cx="18" cy="12" r="2.1" fill="#FEDD00" />
    </>
  ),
  HUN: (
    <>
      <rect width="36" height="8" y="0" fill="#CD2A3E" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#436F4D" />
    </>
  ),

  // --- LIVELLO 3 ---
  CIV: (
    <>
      <rect width="12" height="24" x="0" fill="#F77F00" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#009E60" />
    </>
  ),
  NGA: (
    <>
      <rect width="12" height="24" x="0" fill="#008751" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#008751" />
    </>
  ),
  GRE: (
    <>
      <rect width="36" height="24" fill="#0D5EAF" />
      <rect width="36" height="2.7" y="2.7" fill="#FFFFFF" />
      <rect width="36" height="2.7" y="8" fill="#FFFFFF" />
      <rect width="36" height="2.7" y="13.3" fill="#FFFFFF" />
      <rect width="36" height="2.7" y="18.6" fill="#FFFFFF" />
      <rect width="13.3" height="13.3" fill="#0D5EAF" />
      <rect x="5.3" width="2.7" height="13.3" fill="#FFFFFF" />
      <rect y="5.3" width="13.3" height="2.7" fill="#FFFFFF" />
    </>
  ),
  CZE: (
    <>
      <rect width="36" height="12" y="0" fill="#FFFFFF" />
      <rect width="36" height="12" y="12" fill="#D7141A" />
      <polygon points="0,0 18,12 0,24" fill="#11457E" />
    </>
  ),
  TUN: (
    <>
      <rect width="36" height="24" fill="#E70013" />
      <circle cx="18" cy="12" r="5.5" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="3.8" fill="#E70013" />
      <circle cx="19.3" cy="12" r="3" fill="#FFFFFF" />
      <circle cx="20" cy="12" r="1.2" fill="#E70013" />
    </>
  ),
  PER: (
    <>
      <rect width="12" height="24" x="0" fill="#D91023" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#D91023" />
    </>
  ),
  ROU: (
    <>
      <rect width="12" height="24" x="0" fill="#002B7F" />
      <rect width="12" height="24" x="12" fill="#FCD116" />
      <rect width="12" height="24" x="24" fill="#CE1126" />
    </>
  ),
  VEN: (
    <>
      <rect width="36" height="8" y="0" fill="#FCE300" />
      <rect width="36" height="8" y="8" fill="#00247D" />
      <rect width="36" height="8" y="16" fill="#CF142B" />
      <circle cx="15" cy="12" r="0.9" fill="#FFFFFF" />
      <circle cx="18" cy="11" r="0.9" fill="#FFFFFF" />
      <circle cx="21" cy="12" r="0.9" fill="#FFFFFF" />
    </>
  ),
  SVK: (
    <>
      <rect width="36" height="8" y="0" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#0B4EA2" />
      <rect width="36" height="8" y="16" fill="#EE1C25" />
      <rect x="8.5" y="7" width="5" height="8" rx="1.5" fill="#EE1C25" stroke="#FFFFFF" strokeWidth="0.7" />
    </>
  ),
  CMR: (
    <>
      <rect width="12" height="24" x="0" fill="#007A5E" />
      <rect width="12" height="24" x="12" fill="#CE1126" />
      <rect width="12" height="24" x="24" fill="#FCD116" />
      <polygon points="18,9 18.8,11.3 21.2,11.3 19.2,12.7 20,15 18,13.6 16,15 16.8,12.7 14.8,11.3 17.2,11.3" fill="#FCD116" />
    </>
  ),
  QAT: (
    <>
      <rect width="36" height="24" fill="#8D1B3D" />
      <polygon points="0,0 11,0 13,2 11,4 13,6 11,8 13,10 11,12 13,14 11,16 13,18 11,20 13,22 11,24 0,24" fill="#FFFFFF" />
    </>
  ),
  CRC: (
    <>
      <rect width="36" height="4" y="0" fill="#002B7F" />
      <rect width="36" height="4" y="4" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#CE1126" />
      <rect width="36" height="4" y="16" fill="#FFFFFF" />
      <rect width="36" height="4" y="20" fill="#002B7F" />
    </>
  ),
  MLI: (
    <>
      <rect width="12" height="24" x="0" fill="#14B53A" />
      <rect width="12" height="24" x="12" fill="#FCD116" />
      <rect width="12" height="24" x="24" fill="#CE1126" />
    </>
  ),
  CHI: (
    <>
      <rect width="36" height="12" y="0" fill="#FFFFFF" />
      <rect width="36" height="12" y="12" fill="#D52B1E" />
      <rect width="12" height="12" fill="#0039A6" />
      <polygon points="6,3 6.9,5.5 9.5,5.5 7.4,7 8.2,9.5 6,8 3.8,9.5 4.6,7 2.5,5.5 5.1,5.5" fill="#FFFFFF" />
    </>
  ),
  UZB: (
    <>
      <rect width="36" height="7.5" y="0" fill="#1EB53A" />
      <rect width="36" height="1" y="7.5" fill="#CE1126" />
      <rect width="36" height="7" y="8.5" fill="#FFFFFF" />
      <rect width="36" height="1" y="15.5" fill="#CE1126" />
      <rect width="36" height="7.5" y="16.5" fill="#0099B5" />
    </>
  ),
  SVN: (
    <>
      <rect width="36" height="8" y="0" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#005DA4" />
      <rect width="36" height="8" y="16" fill="#ED1C24" />
      <rect x="8" y="5" width="4" height="5.5" rx="1" fill="#005DA4" stroke="#FFFFFF" strokeWidth="0.6" />
    </>
  ),
  IRQ: (
    <>
      <rect width="36" height="8" y="0" fill="#CE1126" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#000000" />
      <rect x="13" y="11" width="10" height="2" fill="#007A3D" />
    </>
  ),
  RSA: (
    <>
      <rect width="36" height="8" y="0" fill="#E03C31" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#001489" />
      <polygon points="0,0 16,12 0,24" fill="#007749" />
      <rect x="14" y="10" width="22" height="4" fill="#007749" />
      <polygon points="0,3 11,12 0,21" fill="#000000" stroke="#FFB81C" strokeWidth="1.3" />
    </>
  ),
  KSA: (
    <>
      <rect width="36" height="24" fill="#006C35" />
      <rect x="9" y="8" width="18" height="3.5" rx="1" fill="#FFFFFF" />
      <rect x="11" y="14" width="14" height="1.5" fill="#FFFFFF" />
    </>
  ),
  COD: (
    <>
      <rect width="36" height="24" fill="#007FFF" />
      <path d="M0,20 L36,4" stroke="#F7D618" strokeWidth="7" />
      <path d="M0,20 L36,4" stroke="#CE1021" strokeWidth="4.5" />
      <polygon points="6,3 6.8,5.2 9,5.2 7.2,6.5 7.9,8.7 6,7.3 4.1,8.7 4.8,6.5 3,5.2 5.2,5.2" fill="#F7D618" />
    </>
  ),

  // --- LIVELLO 4 ---
  IRL: (
    <>
      <rect width="12" height="24" x="0" fill="#169B62" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#FF883E" />
    </>
  ),
  JOR: (
    <>
      <rect width="36" height="8" y="0" fill="#000000" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#007A3D" />
      <polygon points="0,0 16,12 0,24" fill="#CE1126" />
      <circle cx="5.5" cy="12" r="1.5" fill="#FFFFFF" />
    </>
  ),
  MKD: (
    <>
      <rect width="36" height="24" fill="#D20000" />
      <polygon points="18,12 0,0 5,0" fill="#FFE600" />
      <polygon points="18,12 31,0 36,0" fill="#FFE600" />
      <polygon points="18,12 36,24 31,24" fill="#FFE600" />
      <polygon points="18,12 5,24 0,24" fill="#FFE600" />
      <rect x="16" width="4" height="24" fill="#FFE600" />
      <rect y="10" width="36" height="4" fill="#FFE600" />
      <circle cx="18" cy="12" r="4" fill="#FFE600" stroke="#D20000" strokeWidth="1" />
    </>
  ),
  BUR: (
    <>
      <rect width="36" height="12" y="0" fill="#EF2B2D" />
      <rect width="36" height="12" y="12" fill="#009E49" />
      <polygon points="18,8.5 18.9,11 21.5,11 19.4,12.6 20.2,15 18,13.5 15.8,15 16.6,12.6 14.5,11 17.1,11" fill="#FCD116" />
    </>
  ),
  ALB: (
    <>
      <rect width="36" height="24" fill="#E41E20" />
      <circle cx="18" cy="12" r="4.2" fill="#000000" />
      <polygon points="13,10 18,8 23,10 21,15 15,15" fill="#000000" />
    </>
  ),
  UAE: (
    <>
      <rect width="9" height="24" x="0" fill="#FF0000" />
      <rect width="27" height="8" x="9" y="0" fill="#00732F" />
      <rect width="27" height="8" x="9" y="8" fill="#FFFFFF" />
      <rect width="27" height="8" x="9" y="16" fill="#000000" />
    </>
  ),
  HON: (
    <>
      <rect width="36" height="8" y="0" fill="#0073CF" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#0073CF" />
      <circle cx="18" cy="12" r="1.2" fill="#0073CF" />
      <circle cx="14" cy="10.5" r="0.9" fill="#0073CF" />
      <circle cx="22" cy="10.5" r="0.9" fill="#0073CF" />
      <circle cx="14" cy="13.5" r="0.9" fill="#0073CF" />
      <circle cx="22" cy="13.5" r="0.9" fill="#0073CF" />
    </>
  ),
  JAM: (
    <>
      <rect width="36" height="24" fill="#009B3A" />
      <polygon points="0,0 18,12 0,24" fill="#000000" />
      <polygon points="36,0 18,12 36,24" fill="#000000" />
      <path d="M0,0 L36,24 M36,0 L0,24" stroke="#FED100" strokeWidth="3.2" />
    </>
  ),
  FIN: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect x="10" width="5" height="24" fill="#003580" />
      <rect y="9.5" width="36" height="5" fill="#003580" />
    </>
  ),
  NIR: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect x="15" width="6" height="24" fill="#CE1124" />
      <rect y="9" width="36" height="6" fill="#CE1124" />
      <polygon points="18,7 22,12 18,17 14,12" fill="#FFFFFF" stroke="#CE1124" strokeWidth="0.8" />
    </>
  ),
  BIH: (
    <>
      <rect width="36" height="24" fill="#002395" />
      <polygon points="10,0 26,0 26,24" fill="#FECB00" />
      <circle cx="8" cy="4" r="1" fill="#FFFFFF" />
      <circle cx="11" cy="8" r="1" fill="#FFFFFF" />
      <circle cx="14" cy="12" r="1" fill="#FFFFFF" />
      <circle cx="17" cy="16" r="1" fill="#FFFFFF" />
      <circle cx="20" cy="20" r="1" fill="#FFFFFF" />
    </>
  ),
  CPV: (
    <>
      <rect width="36" height="12" y="0" fill="#003893" />
      <rect width="36" height="2" y="12" fill="#FFFFFF" />
      <rect width="36" height="2" y="14" fill="#CF2027" />
      <rect width="36" height="2" y="16" fill="#FFFFFF" />
      <rect width="36" height="6" y="18" fill="#003893" />
      <circle cx="13" cy="14" r="3.5" fill="none" stroke="#F7D116" strokeWidth="1.2" strokeDasharray="1.5 1.5" />
    </>
  ),
  GEO: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect x="15.5" width="5" height="24" fill="#FF0000" />
      <rect y="9.5" width="36" height="5" fill="#FF0000" />
      <rect x="6" y="3.5" width="3" height="1" fill="#FF0000" />
      <rect x="7" y="2.5" width="1" height="3" fill="#FF0000" />
      <rect x="27" y="3.5" width="3" height="1" fill="#FF0000" />
      <rect x="28" y="2.5" width="1" height="3" fill="#FF0000" />
      <rect x="6" y="19.5" width="3" height="1" fill="#FF0000" />
      <rect x="7" y="18.5" width="1" height="3" fill="#FF0000" />
      <rect x="27" y="19.5" width="3" height="1" fill="#FF0000" />
      <rect x="28" y="18.5" width="1" height="3" fill="#FF0000" />
    </>
  ),
  GHA: (
    <>
      <rect width="36" height="8" y="0" fill="#CE1126" />
      <rect width="36" height="8" y="8" fill="#FCD116" />
      <rect width="36" height="8" y="16" fill="#006B3F" />
      <polygon points="18,8.5 18.9,11 21.5,11 19.4,12.6 20.2,15 18,13.5 15.8,15 16.6,12.6 14.5,11 17.1,11" fill="#000000" />
    </>
  ),
  ISL: (
    <>
      <rect width="36" height="24" fill="#02529C" />
      <rect x="9" width="6" height="24" fill="#FFFFFF" />
      <rect y="9" width="36" height="6" fill="#FFFFFF" />
      <rect x="10.5" width="3" height="24" fill="#DC1E35" />
      <rect y="10.5" width="36" height="3" fill="#DC1E35" />
    </>
  ),
  MNE: (
    <>
      <rect width="36" height="24" fill="#C40308" stroke="#D4AF37" strokeWidth="2.5" />
      <circle cx="18" cy="12" r="4" fill="#D4AF37" />
    </>
  ),
  BOL: (
    <>
      <rect width="36" height="8" y="0" fill="#D52B1E" />
      <rect width="36" height="8" y="8" fill="#F9E300" />
      <rect width="36" height="8" y="16" fill="#007934" />
    </>
  ),
  ISR: (
    <>
      <rect width="36" height="24" fill="#FFFFFF" />
      <rect width="36" height="3.5" y="2.5" fill="#0038B8" />
      <rect width="36" height="3.5" y="18" fill="#0038B8" />
      <polygon points="18,7.5 21.8,14 14.2,14" fill="none" stroke="#0038B8" strokeWidth="1.2" />
      <polygon points="18,16.5 21.8,10 14.2,10" fill="none" stroke="#0038B8" strokeWidth="1.2" />
    </>
  ),
  OMA: (
    <>
      <rect width="9" height="24" fill="#DB161B" />
      <rect width="27" height="8" x="9" y="0" fill="#FFFFFF" />
      <rect width="27" height="8" x="9" y="8" fill="#DB161B" />
      <rect width="27" height="8" x="9" y="16" fill="#008000" />
    </>
  ),
  GAB: (
    <>
      <rect width="36" height="8" y="0" fill="#009E60" />
      <rect width="36" height="8" y="8" fill="#FCD116" />
      <rect width="36" height="8" y="16" fill="#3A75C4" />
    </>
  ),

  // --- LIVELLO 5 ---
  GUI: (
    <>
      <rect width="12" height="24" x="0" fill="#CE1126" />
      <rect width="12" height="24" x="12" fill="#FCD116" />
      <rect width="12" height="24" x="24" fill="#009460" />
    </>
  ),
  NZL: (
    <>
      <rect width="36" height="24" fill="#00247D" />
      <path d="M0,0 L16,12 M16,0 L0,12" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M0,0 L16,12 M16,0 L0,12" stroke="#CC142B" strokeWidth="1" />
      <rect x="6.5" width="3" height="12" fill="#FFFFFF" />
      <rect y="4.5" width="16" height="3" fill="#FFFFFF" />
      <rect x="7" width="2" height="12" fill="#CC142B" />
      <rect y="5" width="16" height="2" fill="#CC142B" />
      <circle cx="27" cy="6" r="1.4" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
      <circle cx="23" cy="11" r="1.3" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
      <circle cx="30" cy="11.5" r="1.3" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
      <circle cx="27" cy="18" r="1.5" fill="#CC142B" stroke="#FFFFFF" strokeWidth="0.6" />
    </>
  ),
  BHR: (
    <>
      <rect width="36" height="24" fill="#CE1126" />
      <polygon points="0,0 10,0 14,2.4 10,4.8 14,7.2 10,9.6 14,12 10,14.4 14,16.8 10,19.2 14,21.6 10,24 0,24" fill="#FFFFFF" />
    </>
  ),
  ANG: (
    <>
      <rect width="36" height="12" y="0" fill="#CC092F" />
      <rect width="36" height="12" y="12" fill="#000000" />
      <circle cx="18" cy="12" r="3.5" fill="none" stroke="#FFCB00" strokeWidth="1.5" strokeDasharray="3 1" />
    </>
  ),
  BUL: (
    <>
      <rect width="36" height="8" y="0" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#00966E" />
      <rect width="36" height="8" y="16" fill="#D62612" />
    </>
  ),
  ZAM: (
    <>
      <rect width="36" height="24" fill="#198A00" />
      <rect x="24" y="8" width="4" height="16" fill="#DE2010" />
      <rect x="28" y="8" width="4" height="16" fill="#000000" />
      <rect x="32" y="8" width="4" height="16" fill="#EF7D00" />
      <circle cx="30" cy="4.5" r="2" fill="#EF7D00" />
    </>
  ),
  UGA: (
    <>
      <rect width="36" height="4" y="0" fill="#000000" />
      <rect width="36" height="4" y="4" fill="#FCDC04" />
      <rect width="36" height="4" y="8" fill="#D90000" />
      <rect width="36" height="4" y="12" fill="#000000" />
      <rect width="36" height="4" y="16" fill="#FCDC04" />
      <rect width="36" height="4" y="20" fill="#D90000" />
      <circle cx="18" cy="12" r="3.5" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="1.5" fill="#D90000" />
    </>
  ),
  SYR: (
    <>
      <rect width="36" height="8" y="0" fill="#CE1126" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#000000" />
      <circle cx="13" cy="12" r="1.5" fill="#007A3D" />
      <circle cx="23" cy="12" r="1.5" fill="#007A3D" />
    </>
  ),
  CHN: (
    <>
      <rect width="36" height="24" fill="#DE2910" />
      <polygon points="7,4 8,7 11,7 8.5,8.8 9.4,11.5 7,9.8 4.6,11.5 5.5,8.8 3,7 6,7" fill="#FFDE00" />
      <circle cx="13" cy="4" r="0.9" fill="#FFDE00" />
      <circle cx="14.5" cy="6.5" r="0.9" fill="#FFDE00" />
      <circle cx="14.5" cy="9.5" r="0.9" fill="#FFDE00" />
      <circle cx="13" cy="12" r="0.9" fill="#FFDE00" />
    </>
  ),
  HAI: (
    <>
      <rect width="36" height="12" y="0" fill="#00209F" />
      <rect width="36" height="12" y="12" fill="#D21034" />
      <rect x="14" y="8.5" width="8" height="7" fill="#FFFFFF" />
      <circle cx="18" cy="12" r="2" fill="#016A16" />
    </>
  ),
  CUR: (
    <>
      <rect width="36" height="24" fill="#002B7F" />
      <rect width="36" height="4" y="15" fill="#F9E814" />
      <circle cx="6" cy="5.5" r="1.4" fill="#FFFFFF" />
      <circle cx="10" cy="8.5" r="1.8" fill="#FFFFFF" />
    </>
  ),
  LUX: (
    <>
      <rect width="36" height="8" y="0" fill="#ED2939" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#00A1DE" />
    </>
  ),
  EQG: (
    <>
      <rect width="36" height="8" y="0" fill="#3E9A00" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#E32118" />
      <polygon points="0,0 11,12 0,24" fill="#0073CE" />
      <circle cx="18" cy="12" r="1.8" fill="#3E9A00" />
    </>
  ),
  BEN: (
    <>
      <rect width="14" height="24" fill="#008751" />
      <rect width="22" height="12" x="14" y="0" fill="#FCD116" />
      <rect width="22" height="12" x="14" y="12" fill="#E8112D" />
    </>
  ),
  ARM: (
    <>
      <rect width="36" height="8" y="0" fill="#D90012" />
      <rect width="36" height="8" y="8" fill="#0033A0" />
      <rect width="36" height="8" y="16" fill="#F2A800" />
    </>
  ),
  BLR: (
    <>
      <rect width="36" height="16" y="0" fill="#C8313E" />
      <rect width="36" height="8" y="16" fill="#4AA657" />
      <rect width="5" height="24" fill="#FFFFFF" />
      <rect x="1.5" y="2" width="2" height="20" fill="#C8313E" strokeDasharray="2 2" />
    </>
  ),
  GUA: (
    <>
      <rect width="12" height="24" x="0" fill="#4997D0" />
      <rect width="12" height="24" x="12" fill="#FFFFFF" />
      <rect width="12" height="24" x="24" fill="#4997D0" />
      <circle cx="18" cy="12" r="2.5" fill="#6AA84F" />
    </>
  ),
  THA: (
    <>
      <rect width="36" height="4" y="0" fill="#A51931" />
      <rect width="36" height="4" y="4" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#2D2A4A" />
      <rect width="36" height="4" y="16" fill="#FFFFFF" />
      <rect width="36" height="4" y="20" fill="#A51931" />
    </>
  ),
  MOZ: (
    <>
      <rect width="36" height="7" y="0" fill="#007168" />
      <rect width="36" height="1" y="7" fill="#FFFFFF" />
      <rect width="36" height="8" y="8" fill="#000000" />
      <rect width="36" height="1" y="16" fill="#FFFFFF" />
      <rect width="36" height="7" y="17" fill="#FCE100" />
      <polygon points="0,0 15,12 0,24" fill="#D21034" />
      <circle cx="5.5" cy="12" r="2.2" fill="#FCE100" />
    </>
  ),
  TRI: (
    <>
      <rect width="36" height="24" fill="#CE1126" />
      <path d="M0,0 L30,24 L36,24 L6,0 Z" fill="#FFFFFF" />
      <path d="M1.5,0 L31.5,24 L34.5,24 L4.5,0 Z" fill="#000000" />
    </>
  ),
  KOS: (
    <>
      <rect width="36" height="24" fill="#244AA5" />
      <polygon points="18,9.5 22.5,14 19,17.5 14.5,14" fill="#D0A650" />
      <circle cx="13" cy="6.5" r="0.8" fill="#FFFFFF" />
      <circle cx="15" cy="5.5" r="0.8" fill="#FFFFFF" />
      <circle cx="17" cy="5" r="0.8" fill="#FFFFFF" />
      <circle cx="19" cy="5" r="0.8" fill="#FFFFFF" />
      <circle cx="21" cy="5.5" r="0.8" fill="#FFFFFF" />
      <circle cx="23" cy="6.5" r="0.8" fill="#FFFFFF" />
    </>
  ),
  PLE: (
    <>
      <rect width="36" height="8" y="0" fill="#000000" />
      <rect width="36" height="8" y="8" fill="#FFFFFF" />
      <rect width="36" height="8" y="16" fill="#007A3D" />
      <polygon points="0,0 15,12 0,24" fill="#CE1126" />
    </>
  ),
  VIE: (
    <>
      <rect width="36" height="24" fill="#DA251D" />
      <polygon
        points="18,6 19.6,10.8 24.6,10.8 20.5,13.7 22.1,18.5 18,15.6 13.9,18.5 15.5,13.7 11.4,10.8 16.4,10.8"
        fill="#FFFF00"
      />
    </>
  ),
  TJK: (
    <>
      <rect width="36" height="6.8" y="0" fill="#CC0000" />
      <rect width="36" height="10.4" y="6.8" fill="#FFFFFF" />
      <rect width="36" height="6.8" y="17.2" fill="#006600" />
      <rect x="14.5" y="10.5" width="7" height="3.2" rx="0.8" fill="#F8C300" />
      <circle cx="18" cy="8.8" r="0.8" fill="#F8C300" />
    </>
  ),
};

export const CountryFlag: React.FC<CountryFlagProps> = ({ code, name, className = 'w-9 h-6' }) => {
  const artwork = FLAG_DEFS[code];

  return (
    <svg
      viewBox="0 0 36 24"
      className={`rounded-[3px] shadow-sm ring-1 ring-white/15 shrink-0 ${className}`}
      role="img"
      aria-label={name ? `Bandiera ${name}` : `Bandiera ${code}`}
    >
      {artwork ?? (
        <>
          <rect width="36" height="24" fill="#334155" />
          <text
            x="18"
            y="15"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="9"
            fontWeight="700"
            fontFamily="sans-serif"
          >
            {code}
          </text>
        </>
      )}
    </svg>
  );
};
