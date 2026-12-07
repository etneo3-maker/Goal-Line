const BLOCKED_PUBLIC_TERMS: readonly string[] = [
  // Italian profanity / slurs / offensive terms
  'cazzo',
  'cazzi',
  'minchia',
  'stronzo',
  'stronza',
  'stronz',
  'vaffanculo',
  'fanculo',
  'merda',
  'troia',
  'troie',
  'puttana',
  'puttane',
  'zoccola',
  'coglione',
  'coglioni',
  'bastardo',
  'bastarda',
  'porcodio',
  'porcamadonna',
  'diocane',
  'dioporco',
  'madonnaputtana',
  'frocio',
  'ricchione',
  'negro',
  'negri',
  'nazista',
  'hitler',
  // English profanity / slurs
  'fuck',
  'fucker',
  'fucking',
  'shit',
  'bitch',
  'asshole',
  'cunt',
  'nigger',
  'nigga',
  'faggot',
  'whore',
  'slut',
  'porn',
  'xxx',
];

function stripControlAndBrackets(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForModeration(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's');
}

export function containsBlockedPublicLanguage(raw: string): boolean {
  const normalized = normalizeForModeration(raw);
  const compact = normalized.replace(/[^a-z]/g, '');
  const tokens = normalized.split(/[^a-z]+/).filter(Boolean);

  for (const term of BLOCKED_PUBLIC_TERMS) {
    if (term.length >= 5 && compact.includes(term)) {
      return true;
    }
    if (tokens.some((tok) => tok === term || (term.length >= 4 && tok.startsWith(term)))) {
      return true;
    }
  }
  return false;
}

export function containsDisallowedMarkupOrLink(raw: string): boolean {
  if (/[<>]/.test(raw)) return true;
  if (/(https?:\/\/|www\.)/i.test(raw)) return true;
  if (/\b[a-z0-9-]+\.(com|net|org|it|eu|io|app|xyz|info)\b/i.test(raw)) return true;
  return false;
}

export function validateCleanPublicText(
  raw: string,
  fieldLabel: string,
  minLen: number,
  maxLen: number
): {
  valid: boolean;
  cleaned: string;
  error?: string;
} {
  const cleaned = stripControlAndBrackets(raw).slice(0, maxLen);

  if (cleaned.length < minLen) {
    return {
      valid: false,
      cleaned,
      error: `${fieldLabel} deve contenere almeno ${minLen} caratteri.`,
    };
  }

  if (containsDisallowedMarkupOrLink(raw)) {
    return {
      valid: false,
      cleaned,
      error: `${fieldLabel} non può contenere link web o simboli < >. Rimuovili e riprova.`,
    };
  }

  if (containsBlockedPublicLanguage(cleaned)) {
    return {
      valid: false,
      cleaned,
      error: `${fieldLabel} contiene termini non consentiti nelle competizioni pubbliche.`,
    };
  }

  return { valid: true, cleaned };
}
