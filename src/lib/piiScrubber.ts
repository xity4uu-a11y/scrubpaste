import type {
  PiiCategory,
  PiiRestoreResult,
  PiiScrubberOptions,
  PiiScrubResult,
  PiiVault,
  VaultEntry,
} from './types';

export const ALL_PII_CATEGORIES: readonly PiiCategory[] = [
  'EMAIL',
  'PHONE',
  'CNIC',
  'SSN',
  'IBAN',
  'CARD',
  'IPV4',
  'TOKEN',
] as const;

export const DEFAULT_PII_SCRUBBER_OPTIONS: PiiScrubberOptions = {
  categories: {
    EMAIL: true,
    PHONE: true,
    CNIC: true,
    SSN: true,
    IBAN: true,
    CARD: true,
    IPV4: true,
    TOKEN: true,
  },
  strictIbanChecksum: true,
  strictLuhnCheck: true,
  minTokenEntropy: 3.2,
};

const IBAN_LENGTHS: Readonly<Record<string, number>> = {
  AE: 23,
  AT: 20,
  BE: 16,
  BH: 22,
  CH: 21,
  CZ: 24,
  DE: 22,
  DK: 18,
  EG: 29,
  ES: 24,
  FI: 18,
  FR: 27,
  GB: 22,
  GR: 27,
  HU: 28,
  IE: 22,
  IT: 27,
  JO: 30,
  KW: 30,
  LU: 20,
  NL: 18,
  NO: 15,
  PK: 24,
  PL: 28,
  PT: 25,
  QA: 29,
  RO: 24,
  SA: 24,
  SE: 24,
  TR: 26,
};

interface CandidateSpan {
  start: number;
  end: number;
  category: PiiCategory;
  value: string;
  priority: number;
}

export function createEmptyVault(): PiiVault {
  return {
    entries: [],
    byOriginal: {},
    byPlaceholder: {},
    counters: {
      EMAIL: 0,
      PHONE: 0,
      CNIC: 0,
      SSN: 0,
      IBAN: 0,
      CARD: 0,
      IPV4: 0,
      TOKEN: 0,
    },
  };
}

function cloneVault(vault: PiiVault): PiiVault {
  const entries = vault.entries.map((entry) => ({ ...entry }));
  const byPlaceholder: Record<string, VaultEntry> = {};
  for (const entry of entries) {
    byPlaceholder[entry.placeholder] = entry;
  }
  return {
    entries,
    byOriginal: { ...vault.byOriginal },
    byPlaceholder,
    counters: { ...vault.counters },
  };
}

export function calculateShannonEntropy(value: string): number {
  if (!value.length) return 0;
  const freq = new Map<string, number>();
  for (const ch of value) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let entropy = 0;
  const len = value.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

export function isValidLuhn(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function isValidIban(raw: string, strictChecksum = true): boolean {
  const compact = raw.replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(compact)) {
    return false;
  }
  const country = compact.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country];
  if (expectedLength !== undefined && compact.length !== expectedLength) {
    return false;
  }
  if (!strictChecksum) {
    return true;
  }

  const rearranged = `${compact.slice(4)}${compact.slice(0, 4)}`;
  let remainder = 0;
  for (let i = 0; i < rearranged.length; i += 1) {
    const code = rearranged.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      remainder = (remainder * 10 + (code - 48)) % 97;
    } else if (code >= 65 && code <= 90) {
      const expanded = code - 55; // A=10 .. Z=35
      remainder = (remainder * 100 + expanded) % 97;
    } else {
      return false;
    }
  }
  return remainder === 1;
}

function isValidSsn(area: string, group: string, serial: string): boolean {
  if (area === '000' || area === '666') return false;
  if (Number(area) >= 900) return false;
  if (group === '00' || serial === '0000') return false;
  return true;
}

function isValidIpv4(octets: string[]): boolean {
  if (octets.length !== 4) return false;
  for (const octet of octets) {
    if (octet.length > 1 && octet.startsWith('0')) return false;
    const num = Number(octet);
    if (!Number.isInteger(num) || num < 0 || num > 255) return false;
  }
  return true;
}

function isInsideExistingPlaceholder(
  input: string,
  start: number,
  end: number,
): boolean {
  const before = input.slice(Math.max(0, start - 20), start);
  const after = input.slice(end, Math.min(input.length, end + 12));
  return /\[(?:EMAIL|PHONE|CNIC|SSN|IBAN|CARD|IPV4|TOKEN)_\d*$/.test(before) &&
    /^_?\d*\]/.test(after);
}

function findUrlRanges(input: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  const regex = /https?:\/\/[^\s<>"'`]+/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    ranges.push([match.index, match.index + match[0].length]);
  }
  return ranges;
}

function overlapsRange(
  start: number,
  end: number,
  ranges: ReadonlyArray<[number, number]>,
): boolean {
  for (const [rStart, rEnd] of ranges) {
    if (start < rEnd && end > rStart) {
      return true;
    }
  }
  return false;
}

function collectCandidates(
  input: string,
  options: PiiScrubberOptions,
): CandidateSpan[] {
  const spans: CandidateSpan[] = [];
  const urlRanges = findUrlRanges(input);

  const pushSpan = (
    start: number,
    end: number,
    category: PiiCategory,
    priority: number,
  ) => {
    if (end <= start) return;
    if (isInsideExistingPlaceholder(input, start, end)) return;
    spans.push({
      start,
      end,
      category,
      value: input.slice(start, end),
      priority,
    });
  };

  // 1. Email addresses
  if (options.categories.EMAIL) {
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}\b/g;
    let m: RegExpExecArray | null;
    while ((m = emailRegex.exec(input)) !== null) {
      if (!m[0].includes('..')) {
        pushSpan(m.index, m.index + m[0].length, 'EMAIL', 100);
      }
    }
  }

  // 2. IBAN account numbers
  if (options.categories.IBAN) {
    const ibanRegex =
      /\b[A-Z]{2}\d{2}(?:[ \t-]?[A-Z0-9]{4}){2,7}(?:[ \t-]?[A-Z0-9]{1,4})?\b/g;
    let m: RegExpExecArray | null;
    while ((m = ibanRegex.exec(input)) !== null) {
      if (isValidIban(m[0], options.strictIbanChecksum)) {
        pushSpan(m.index, m.index + m[0].length, 'IBAN', 96);
      }
    }
  }

  // 3. Pakistani CNIC (XXXXX-XXXXXXX-X)
  if (options.categories.CNIC) {
    const cnicRegex = /\b\d{5}-\d{7}-\d\b/g;
    let m: RegExpExecArray | null;
    while ((m = cnicRegex.exec(input)) !== null) {
      pushSpan(m.index, m.index + m[0].length, 'CNIC', 94);
    }
  }

  // 4. US SSN (XXX-XX-XXXX)
  if (options.categories.SSN) {
    const ssnRegex = /\b(\d{3})-(\d{2})-(\d{4})\b/g;
    let m: RegExpExecArray | null;
    while ((m = ssnRegex.exec(input)) !== null) {
      if (isValidSsn(m[1], m[2], m[3])) {
        pushSpan(m.index, m.index + m[0].length, 'SSN', 92);
      }
    }
  }

  // 5. Payment cards (Luhn-verified)
  if (options.categories.CARD) {
    const cardRegex =
      /(?<!\+)\b(?:\d{4}(?:[ -]\d{4}){3}|\d{4}[ -]\d{6}[ -]\d{5}|\d{13,19})\b/g;
    let m: RegExpExecArray | null;
    while ((m = cardRegex.exec(input)) !== null) {
      const digits = m[0].replace(/[\s-]/g, '');
      const validPrefix = /^[3456]/.test(digits);
      if (!validPrefix) continue;
      if (!options.strictLuhnCheck || isValidLuhn(digits)) {
        pushSpan(m.index, m.index + m[0].length, 'CARD', 90);
      }
    }
  }

  // 6. Bearer tokens, secret assignments, JWT-shaped tokens, and high-entropy tokens
  if (options.categories.TOKEN) {
    // 6a. Bearer <token>
    const bearerRegex = /\bBearer[ \t]+([A-Za-z0-9._~+/=-]{16,})\b/gi;
    let m: RegExpExecArray | null;
    while ((m = bearerRegex.exec(input)) !== null) {
      const tokenVal = m[1];
      if (calculateShannonEntropy(tokenVal) >= options.minTokenEntropy) {
        const valStart = m.index + m[0].lastIndexOf(tokenVal);
        pushSpan(valStart, valStart + tokenVal.length, 'TOKEN', 88);
      }
    }

    // 6b. Named secret / API key assignments
    const kvSecretRegex =
      /\b(?:api[_-]?key|access[_-]?token|auth[_-]?token|refresh[_-]?token|secret[_-]?key|client[_-]?secret|private[_-]?token|session[_-]?token)\s*[:=]\s*["']?([A-Za-z0-9._~+/=$!@#%^&*-]{16,})["']?/gi;
    while ((m = kvSecretRegex.exec(input)) !== null) {
      const tokenVal = m[1];
      if (calculateShannonEntropy(tokenVal) >= options.minTokenEntropy) {
        const valStart = m.index + m[0].lastIndexOf(tokenVal);
        pushSpan(valStart, valStart + tokenVal.length, 'TOKEN', 88);
      }
    }

    // 6c. Compact 3-segment base64url JWT shape
    const jwtRegex =
      /\b(eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,})\b/g;
    while ((m = jwtRegex.exec(input)) !== null) {
      pushSpan(m.index, m.index + m[0].length, 'TOKEN', 89);
    }

    // 6d. Generic structured prefixed tokens (e.g. xx_live_..., app_tok_...)
    const prefixedTokenRegex =
      /\b([a-z]{2,6}_(?:live|test|prod|dev|demo|pat|sec|tok|key)_[A-Za-z0-9_-]{14,})\b/g;
    while ((m = prefixedTokenRegex.exec(input)) !== null) {
      const tokenVal = m[1];
      if (calculateShannonEntropy(tokenVal) >= options.minTokenEntropy) {
        pushSpan(m.index, m.index + tokenVal.length, 'TOKEN', 87);
      }
    }

    // 6e. Standalone high-entropy opaque tokens outside URLs
    const opaqueRegex = /\b([A-Za-z0-9_-]{32,})\b/g;
    while ((m = opaqueRegex.exec(input)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (overlapsRange(start, end, urlRanges)) continue;
      const tokenVal = m[1];
      const hasUpper = /[A-Z]/.test(tokenVal);
      const hasLower = /[a-z]/.test(tokenVal);
      const hasDigit = /\d/.test(tokenVal);
      const isUuid =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
          tokenVal,
        );
      if (
        !isUuid &&
        hasUpper &&
        hasLower &&
        hasDigit &&
        calculateShannonEntropy(tokenVal) >=
          Math.max(4.0, options.minTokenEntropy + 0.6)
      ) {
        pushSpan(start, end, 'TOKEN', 84);
      }
    }
  }

  // 7. Phone numbers (International + Pakistani/South-Asian + North American/EU)
  if (options.categories.PHONE) {
    const phonePatterns: RegExp[] = [
      // Pakistani international mobile & landline (+92 / 0092)
      /(?<![A-Za-z0-9])(?:\+|00)92[\s.-]?(?:3\d{2}|21|42|51|61|91|41)[\s.-]?\d{7,8}(?![A-Za-z0-9])/g,
      // Pakistani local mobile (03XX-XXXXXXX or 03XXXXXXXXX)
      /(?<![A-Za-z0-9])03\d{2}[\s.-]?\d{7}(?![A-Za-z0-9])/g,
      // Indian international mobile (+91 / 0091)
      /(?<![A-Za-z0-9])(?:\+|00)91[\s.-]?[6-9]\d{4}[\s.-]?\d{5}(?![A-Za-z0-9])/g,
      // General international phone numbers (+CC ...)
      /(?<![A-Za-z0-9])(?:\+|00)[1-9]\d{0,2}[\s.-]?(?:\(\d{1,4}\)|\d{1,4})(?:[\s.-]?\d{2,4}){2,3}(?![A-Za-z0-9])/g,
      // North American parenthesized format: (555) 234-5678
      /(?<![A-Za-z0-9])\(\d{3}\)[\s.-]?\d{3}[\s.-]?\d{4}(?![A-Za-z0-9])/g,
      // North American dashed/dotted format: 555-234-5678
      /(?<![A-Za-z0-9])[2-9]\d{2}[-.]\d{3}[-.]\d{4}(?![A-Za-z0-9])/g,
    ];

    for (const regex of phonePatterns) {
      let m: RegExpExecArray | null;
      while ((m = regex.exec(input)) !== null) {
        const start = m.index;
        const end = start + m[0].length;
        if (overlapsRange(start, end, urlRanges)) continue;
        const digits = m[0].replace(/\D/g, '');
        if (digits.length >= 10 && digits.length <= 15) {
          pushSpan(start, end, 'PHONE', 82);
        }
      }
    }
  }

  // 8. IPv4 addresses
  if (options.categories.IPV4) {
    const ipv4Regex =
      /(?<![\d.vV])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])/g;
    let m: RegExpExecArray | null;
    while ((m = ipv4Regex.exec(input)) !== null) {
      if (isValidIpv4([m[1], m[2], m[3], m[4]])) {
        pushSpan(m.index, m.index + m[0].length, 'IPV4', 72);
      }
    }
  }

  return spans;
}

function resolveNonOverlappingSpans(
  candidates: CandidateSpan[],
): CandidateSpan[] {
  const sorted = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: CandidateSpan[] = [];
  for (const candidate of sorted) {
    const overlaps = accepted.some(
      (existing) =>
        candidate.start < existing.end && candidate.end > existing.start,
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

export function scrubPii(
  input: string,
  partialOptions: Partial<Omit<PiiScrubberOptions, 'categories'>> & {
    categories?: Partial<Record<PiiCategory, boolean>>;
  } = {},
  existingVault?: PiiVault,
): PiiScrubResult {
  const options: PiiScrubberOptions = {
    ...DEFAULT_PII_SCRUBBER_OPTIONS,
    ...partialOptions,
    categories: {
      ...DEFAULT_PII_SCRUBBER_OPTIONS.categories,
      ...(partialOptions.categories ?? {}),
    },
  };

  const vault = existingVault ? cloneVault(existingVault) : createEmptyVault();

  const byCategory: Record<PiiCategory, number> = {
    EMAIL: 0,
    PHONE: 0,
    CNIC: 0,
    SSN: 0,
    IBAN: 0,
    CARD: 0,
    IPV4: 0,
    TOKEN: 0,
  };

  if (!input) {
    return {
      output: '',
      vault,
      stats: {
        totalReplacements: 0,
        uniqueEntities: vault.entries.length,
        byCategory,
      },
    };
  }

  const candidates = collectCandidates(input, options);
  const selected = resolveNonOverlappingSpans(candidates);

  let cursor = 0;
  const chunks: string[] = [];
  let totalReplacements = 0;

  for (const span of selected) {
    if (span.start > cursor) {
      chunks.push(input.slice(cursor, span.start));
    }

    const original = span.value;
    let placeholder = vault.byOriginal[original];

    if (!placeholder) {
      vault.counters[span.category] += 1;
      placeholder = `[${span.category}_${vault.counters[span.category]}]`;
      const entry: VaultEntry = {
        placeholder,
        original,
        category: span.category,
        count: 1,
      };
      vault.entries.push(entry);
      vault.byOriginal[original] = placeholder;
      vault.byPlaceholder[placeholder] = entry;
    } else {
      const entry = vault.byPlaceholder[placeholder];
      if (entry) {
        entry.count += 1;
      }
    }

    chunks.push(placeholder);
    byCategory[span.category] += 1;
    totalReplacements += 1;
    cursor = span.end;
  }

  if (cursor < input.length) {
    chunks.push(input.slice(cursor));
  }

  return {
    output: chunks.join(''),
    vault,
    stats: {
      totalReplacements,
      uniqueEntities: vault.entries.length,
      byCategory,
    },
  };
}

const PLACEHOLDER_REGEX =
  /\[(EMAIL|PHONE|CNIC|SSN|IBAN|CARD|IPV4|TOKEN)_(\d+)\]/g;

export function restoreScrubbedText(
  input: string,
  vault: PiiVault,
): PiiRestoreResult {
  if (!input) {
    return {
      output: '',
      restoredCount: 0,
      unresolvedPlaceholders: [],
    };
  }

  let restoredCount = 0;
  const unresolvedSet = new Set<string>();

  const output = input.replace(PLACEHOLDER_REGEX, (match) => {
    const entry = vault.byPlaceholder[match];
    if (entry) {
      restoredCount += 1;
      return entry.original;
    }
    unresolvedSet.add(match);
    return match;
  });

  return {
    output,
    restoredCount,
    unresolvedPlaceholders: Array.from(unresolvedSet),
  };
}
