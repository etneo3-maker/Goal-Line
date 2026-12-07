export type TeamLevel = 1 | 2 | 3 | 4 | 5;

export interface Team {
  rank: number;
  code: string;
  name: string;
  level: TeamLevel;
  confederation: 'UEFA' | 'CONMEBOL' | 'CONCACAF' | 'CAF' | 'AFC' | 'OFC';
}

export interface LevelInfo {
  level: TeamLevel;
  title: string;
  seriesName: string;
  seriesMultiplier: number;
  rankRange: string;
  defensiveLimit: number;
  goalThreshold: number;
  goalLineLabel: string;
  description: string;
}

export const LEVEL_CONFIG: Record<TeamLevel, LevelInfo> = {
  1: {
    level: 1,
    title: 'Livello 1',
    seriesName: 'Serie A',
    seriesMultiplier: 9,
    rankRange: 'Ranking Mondiale 1–20',
    defensiveLimit: 18,
    goalThreshold: 19,
    goalLineLabel: '18–19',
    description: 'Campo allungato fino alla casella 18; linea del goal tra 18 e 19.',
  },
  2: {
    level: 2,
    title: 'Livello 2',
    seriesName: 'Serie B',
    seriesMultiplier: 6,
    rankRange: 'Ranking Mondiale 21–40',
    defensiveLimit: 17,
    goalThreshold: 18,
    goalLineLabel: '17–18',
    description: 'Campo allungato fino alla casella 17; linea del goal tra 17 e 18.',
  },
  3: {
    level: 3,
    title: 'Livello 3',
    seriesName: 'Serie C',
    seriesMultiplier: 3,
    rankRange: 'Ranking Mondiale 41–60',
    defensiveLimit: 16,
    goalThreshold: 17,
    goalLineLabel: '16–17',
    description: 'Campo allungato fino alla casella 16; linea del goal tra 16 e 17.',
  },
  4: {
    level: 4,
    title: 'Livello 4',
    seriesName: 'Serie D',
    seriesMultiplier: 2,
    rankRange: 'Ranking Mondiale 61–80',
    defensiveLimit: 15,
    goalThreshold: 16,
    goalLineLabel: '15–16',
    description: 'Campo allungato fino alla casella 15; linea del goal tra 15 e 16.',
  },
  5: {
    level: 5,
    title: 'Livello 5',
    seriesName: 'Serie Inferiori',
    seriesMultiplier: 1,
    rankRange: 'Ranking Mondiale 81–100',
    defensiveLimit: 14,
    goalThreshold: 15,
    goalLineLabel: '14–15',
    description: 'Campo base fino alla casella 14; linea del goal tra 14 e 15.',
  },
};

export function formatSeriesMultiplier(
  multiplier: number,
  variant: 'short' | 'full' = 'short'
): string {
  if (multiplier === 1) {
    return variant === 'full' ? 'Senza bonus' : 'senza bonus';
  }
  const formatted = Number.isInteger(multiplier)
    ? String(multiplier)
    : multiplier.toString().replace('.', ',');
  return `×${formatted}`;
}

export const TEAMS: Team[] = [
  // Livello 1 (Rank 1–20)
  { rank: 1, code: 'ESP', name: 'Spagna', level: 1, confederation: 'UEFA' },
  { rank: 2, code: 'ARG', name: 'Argentina', level: 1, confederation: 'CONMEBOL' },
  { rank: 3, code: 'FRA', name: 'Francia', level: 1, confederation: 'UEFA' },
  { rank: 4, code: 'ENG', name: 'Inghilterra', level: 1, confederation: 'UEFA' },
  { rank: 5, code: 'POR', name: 'Portogallo', level: 1, confederation: 'UEFA' },
  { rank: 6, code: 'BRA', name: 'Brasile', level: 1, confederation: 'CONMEBOL' },
  { rank: 7, code: 'MAR', name: 'Marocco', level: 1, confederation: 'CAF' },
  { rank: 8, code: 'BEL', name: 'Belgio', level: 1, confederation: 'UEFA' },
  { rank: 9, code: 'NED', name: 'Paesi Bassi', level: 1, confederation: 'UEFA' },
  { rank: 10, code: 'COL', name: 'Colombia', level: 1, confederation: 'CONMEBOL' },
  { rank: 11, code: 'GER', name: 'Germania', level: 1, confederation: 'UEFA' },
  { rank: 12, code: 'SUI', name: 'Svizzera', level: 1, confederation: 'UEFA' },
  { rank: 13, code: 'MEX', name: 'Messico', level: 1, confederation: 'CONCACAF' },
  { rank: 14, code: 'ITA', name: 'Italia', level: 1, confederation: 'UEFA' },
  { rank: 15, code: 'CRO', name: 'Croazia', level: 1, confederation: 'UEFA' },
  { rank: 16, code: 'USA', name: 'Stati Uniti', level: 1, confederation: 'CONCACAF' },
  { rank: 17, code: 'JPN', name: 'Giappone', level: 1, confederation: 'AFC' },
  { rank: 18, code: 'SEN', name: 'Senegal', level: 1, confederation: 'CAF' },
  { rank: 19, code: 'NOR', name: 'Norvegia', level: 1, confederation: 'UEFA' },
  { rank: 20, code: 'URU', name: 'Uruguay', level: 1, confederation: 'CONMEBOL' },

  // Livello 2 (Rank 21–40)
  { rank: 21, code: 'DEN', name: 'Danimarca', level: 2, confederation: 'UEFA' },
  { rank: 22, code: 'AUT', name: 'Austria', level: 2, confederation: 'UEFA' },
  { rank: 23, code: 'IRN', name: 'Iran', level: 2, confederation: 'AFC' },
  { rank: 24, code: 'ECU', name: 'Ecuador', level: 2, confederation: 'CONMEBOL' },
  { rank: 25, code: 'CAN', name: 'Canada', level: 2, confederation: 'CONCACAF' },
  { rank: 26, code: 'EGY', name: 'Egitto', level: 2, confederation: 'CAF' },
  { rank: 27, code: 'AUS', name: 'Australia', level: 2, confederation: 'AFC' },
  { rank: 28, code: 'CIV', name: "Costa d'Avorio", level: 2, confederation: 'CAF' },
  { rank: 29, code: 'NGA', name: 'Nigeria', level: 2, confederation: 'CAF' },
  { rank: 30, code: 'KOR', name: 'Corea del Sud', level: 2, confederation: 'AFC' },
  { rank: 31, code: 'PAR', name: 'Paraguay', level: 2, confederation: 'CONMEBOL' },
  { rank: 32, code: 'ALG', name: 'Algeria', level: 2, confederation: 'CAF' },
  { rank: 33, code: 'TUR', name: 'Turchia', level: 2, confederation: 'UEFA' },
  { rank: 34, code: 'SWE', name: 'Svezia', level: 2, confederation: 'UEFA' },
  { rank: 35, code: 'RUS', name: 'Russia', level: 2, confederation: 'UEFA' },
  { rank: 36, code: 'UKR', name: 'Ucraina', level: 2, confederation: 'UEFA' },
  { rank: 37, code: 'HUN', name: 'Ungheria', level: 2, confederation: 'UEFA' },
  { rank: 38, code: 'POL', name: 'Polonia', level: 2, confederation: 'UEFA' },
  { rank: 39, code: 'COD', name: 'RD Congo', level: 2, confederation: 'CAF' },
  { rank: 40, code: 'GRE', name: 'Grecia', level: 2, confederation: 'UEFA' },

  // Livello 3 (Rank 41–60)
  { rank: 41, code: 'WAL', name: 'Galles', level: 3, confederation: 'UEFA' },
  { rank: 42, code: 'CMR', name: 'Camerun', level: 3, confederation: 'CAF' },
  { rank: 43, code: 'MLI', name: 'Mali', level: 3, confederation: 'CAF' },
  { rank: 44, code: 'SCO', name: 'Scozia', level: 3, confederation: 'UEFA' },
  { rank: 45, code: 'PAN', name: 'Panama', level: 3, confederation: 'CONCACAF' },
  { rank: 46, code: 'SRB', name: 'Serbia', level: 3, confederation: 'UEFA' },
  { rank: 47, code: 'SVK', name: 'Slovacchia', level: 3, confederation: 'UEFA' },
  { rank: 48, code: 'RSA', name: 'Sudafrica', level: 3, confederation: 'CAF' },
  { rank: 49, code: 'SVN', name: 'Slovenia', level: 3, confederation: 'UEFA' },
  { rank: 50, code: 'VEN', name: 'Venezuela', level: 3, confederation: 'CONMEBOL' },
  { rank: 51, code: 'CHI', name: 'Cile', level: 3, confederation: 'CONMEBOL' },
  { rank: 52, code: 'PER', name: 'Perù', level: 3, confederation: 'CONMEBOL' },
  { rank: 53, code: 'CZE', name: 'Rep. Ceca', level: 3, confederation: 'UEFA' },
  { rank: 54, code: 'KSA', name: 'Arabia Saudita', level: 3, confederation: 'AFC' },
  { rank: 55, code: 'CRC', name: 'Costa Rica', level: 3, confederation: 'CONCACAF' },
  { rank: 56, code: 'IRL', name: 'Irlanda', level: 3, confederation: 'UEFA' },
  { rank: 57, code: 'BIH', name: 'Bosnia ed Erzegovina', level: 3, confederation: 'UEFA' },
  { rank: 58, code: 'ROU', name: 'Romania', level: 3, confederation: 'UEFA' },
  { rank: 59, code: 'BUR', name: 'Burkina Faso', level: 3, confederation: 'CAF' },
  { rank: 60, code: 'UZB', name: 'Uzbekistan', level: 3, confederation: 'AFC' },

  // Livello 4 (Rank 61–80)
  { rank: 61, code: 'QAT', name: 'Qatar', level: 4, confederation: 'AFC' },
  { rank: 62, code: 'IRQ', name: 'Iraq', level: 4, confederation: 'AFC' },
  { rank: 63, code: 'NIR', name: 'Irlanda del Nord', level: 4, confederation: 'UEFA' },
  { rank: 64, code: 'TUN', name: 'Tunisia', level: 4, confederation: 'CAF' },
  { rank: 65, code: 'ALB', name: 'Albania', level: 4, confederation: 'UEFA' },
  { rank: 66, code: 'UAE', name: 'Emirati Arabi', level: 4, confederation: 'AFC' },
  { rank: 67, code: 'JAM', name: 'Giamaica', level: 4, confederation: 'CONCACAF' },
  { rank: 68, code: 'HON', name: 'Honduras', level: 4, confederation: 'CONCACAF' },
  { rank: 69, code: 'GHA', name: 'Ghana', level: 4, confederation: 'CAF' },
  { rank: 70, code: 'ISL', name: 'Islanda', level: 4, confederation: 'UEFA' },
  { rank: 71, code: 'CPV', name: 'Capo Verde', level: 4, confederation: 'CAF' },
  { rank: 72, code: 'JOR', name: 'Giordania', level: 4, confederation: 'AFC' },
  { rank: 73, code: 'MKD', name: 'Macedonia del Nord', level: 4, confederation: 'UEFA' },
  { rank: 74, code: 'GEO', name: 'Georgia', level: 4, confederation: 'UEFA' },
  { rank: 75, code: 'FIN', name: 'Finlandia', level: 4, confederation: 'UEFA' },
  { rank: 76, code: 'ISR', name: 'Israele', level: 4, confederation: 'UEFA' },
  { rank: 77, code: 'MNE', name: 'Montenegro', level: 4, confederation: 'UEFA' },
  { rank: 78, code: 'KOS', name: 'Kosovo', level: 4, confederation: 'UEFA' },
  { rank: 79, code: 'BOL', name: 'Bolivia', level: 4, confederation: 'CONMEBOL' },
  { rank: 80, code: 'GUI', name: 'Guinea', level: 4, confederation: 'CAF' },

  // Livello 5 (Rank 81–100)
  { rank: 81, code: 'CUR', name: 'Curaçao', level: 5, confederation: 'CONCACAF' },
  { rank: 82, code: 'OMA', name: 'Oman', level: 5, confederation: 'AFC' },
  { rank: 83, code: 'ANG', name: 'Angola', level: 5, confederation: 'CAF' },
  { rank: 84, code: 'NZL', name: 'Nuova Zelanda', level: 5, confederation: 'OFC' },
  { rank: 85, code: 'BEN', name: 'Benin', level: 5, confederation: 'CAF' },
  { rank: 86, code: 'HAI', name: 'Haiti', level: 5, confederation: 'CONCACAF' },
  { rank: 87, code: 'GAB', name: 'Gabon', level: 5, confederation: 'CAF' },
  { rank: 88, code: 'SYR', name: 'Siria', level: 5, confederation: 'AFC' },
  { rank: 89, code: 'UGA', name: 'Uganda', level: 5, confederation: 'CAF' },
  { rank: 90, code: 'THA', name: 'Thailandia', level: 5, confederation: 'AFC' },
  { rank: 91, code: 'ZAM', name: 'Zambia', level: 5, confederation: 'CAF' },
  { rank: 92, code: 'PLE', name: 'Palestina', level: 5, confederation: 'AFC' },
  { rank: 93, code: 'BUL', name: 'Bulgaria', level: 5, confederation: 'UEFA' },
  { rank: 94, code: 'BLR', name: 'Bielorussia', level: 5, confederation: 'UEFA' },
  { rank: 95, code: 'CHN', name: 'Cina', level: 5, confederation: 'AFC' },
  { rank: 96, code: 'BHR', name: 'Bahrein', level: 5, confederation: 'AFC' },
  { rank: 97, code: 'GUA', name: 'Guatemala', level: 5, confederation: 'CONCACAF' },
  { rank: 98, code: 'MOZ', name: 'Mozambico', level: 5, confederation: 'CAF' },
  { rank: 99, code: 'VIE', name: 'Vietnam', level: 5, confederation: 'AFC' },
  { rank: 100, code: 'TJK', name: 'Tagikistan', level: 5, confederation: 'AFC' },
];

const LEGACY_TEAMS_BY_CODE: Record<string, Team> = {
  LUX: { rank: 101, code: 'LUX', name: 'Lussemburgo', level: 5, confederation: 'UEFA' },
  EQG: { rank: 102, code: 'EQG', name: 'Guinea Equatoriale', level: 5, confederation: 'CAF' },
  ARM: { rank: 103, code: 'ARM', name: 'Armenia', level: 5, confederation: 'UEFA' },
  TRI: { rank: 104, code: 'TRI', name: 'Trinidad e Tobago', level: 5, confederation: 'CONCACAF' },
};

export function getTeamByCode(code: string): Team {
  return TEAMS.find((t) => t.code === code) ?? LEGACY_TEAMS_BY_CODE[code] ?? TEAMS[0];
}
