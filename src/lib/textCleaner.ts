import type {
  HiddenCharBreakdown,
  TextCleanerOptions,
  TextCleanResult,
} from './types';
import { cleanUrlsInText } from './urlCleaner';

export const DEFAULT_TEXT_CLEANER_OPTIONS: TextCleanerOptions = {
  rejoinLineWraps: true,
  rejoinHyphenation: true,
  normalizeLigatures: true,
  normalizeQuotesAndDashes: true,
  stripHiddenChars: true,
  collapseExtraSpaces: true,
  stripUrlTrackers: true,
};

const HIDDEN_CHAR_MAP: ReadonlyArray<{
  char: string;
  codePoint: string;
  label: string;
}> = [
  { char: '\u200B', codePoint: 'U+200B', label: 'Zero-Width Space' },
  { char: '\u200D', codePoint: 'U+200D', label: 'Zero-Width Joiner' },
  { char: '\uFEFF', codePoint: 'U+FEFF', label: 'Byte Order Mark' },
  { char: '\u00AD', codePoint: 'U+00AD', label: 'Soft Hyphen' },
  { char: '\u2060', codePoint: 'U+2060', label: 'Word Joiner' },
  { char: '\u180E', codePoint: 'U+180E', label: 'Mongolian Vowel Separator' },
];

const NON_BREAKING_SPACES_REGEX = /[\u00A0\u2002\u2003\u2007\u2009\u202F]/g;

const LIGATURE_TABLE: ReadonlyArray<[string, string]> = [
  ['\uFB00', 'ff'],
  ['\uFB01', 'fi'],
  ['\uFB02', 'fl'],
  ['\uFB03', 'ffi'],
  ['\uFB04', 'ffl'],
  ['\uFB05', 'ft'],
  ['\uFB06', 'st'],
];

const BULLET_START_REGEX =
  /^(?:[-*\u2022\u25CF\u25E6\u25AA\u25AB\u25B8\u25BA\u2013\u2014]\s+|(?:\(?\d{1,3}[.)]|[a-zA-Z][.)])\s+)/;
const MARKDOWN_HEADING_REGEX = /^#{1,6}\s+/;
const SECTION_HEADING_REGEX =
  /^(?:(?:Section|Chapter|Part|Appendix)\s+[0-9IVX]+|\d+(?:\.\d+)+\.?\s+[A-Z])/i;
const CALLOUT_PREFIX_REGEX =
  /^(?:Note|Warning|Tip|Example|Figure|Fig\.|Table|Eq\.?)\s*\d*[:.]/i;

function isAllCapsHeading(line: string): boolean {
  if (line.length < 3 || line.length > 72) return false;
  if (/[,;]$/.test(line)) return false;
  const letters = line.replace(/[^A-Za-z]/g, '');
  if (letters.length < 3) return false;
  return letters === letters.toUpperCase();
}

function isShortTitleHeading(line: string, nextLine: string): boolean {
  if (line.length < 3 || line.length > 60) return false;
  if (/[.,;:!?]$/.test(line)) return false;
  if (BULLET_START_REGEX.test(line)) return false;
  if (!/^[A-Z0-9]/.test(line)) return false;
  if (!/^[A-Z0-9"'(]/.test(nextLine)) return false;
  const words = line.split(/\s+/);
  if (words.length > 9) return false;
  const capitalized = words.filter((w) => /^[A-Z0-9]/.test(w)).length;
  return capitalized / words.length >= 0.6;
}

function isHeadingLine(line: string, nextLine: string): boolean {
  if (MARKDOWN_HEADING_REGEX.test(line)) return true;
  if (isAllCapsHeading(line)) return true;
  if (SECTION_HEADING_REGEX.test(line) && line.length <= 84 && !/[,;]$/.test(line)) {
    return true;
  }
  return isShortTitleHeading(line, nextLine);
}

function isTableLikeLine(line: string): boolean {
  if (/^\|.*\|$/.test(line)) return true;
  const tabCount = (line.match(/\t/g) ?? []).length;
  return tabCount >= 2;
}

function rejoinParagraphBlock(lines: string[]): {
  text: string;
  joinedCount: number;
} {
  if (lines.length <= 1) {
    return { text: lines[0] ?? '', joinedCount: 0 };
  }

  const lengths = lines.map((l) => l.length).sort((a, b) => a - b);
  const p75Index = Math.min(
    lengths.length - 1,
    Math.floor(lengths.length * 0.75),
  );
  const typicalWidth = Math.max(40, lengths[p75Index] ?? 60);

  const outputLines: string[] = [];
  let buffer = lines[0];
  let joinedCount = 0;

  for (let i = 0; i < lines.length - 1; i += 1) {
    const currentRaw = lines[i];
    const nextLine = lines[i + 1];

    const keepBreak =
      isHeadingLine(currentRaw, nextLine) ||
      isHeadingLine(nextLine, lines[i + 2] ?? '') ||
      BULLET_START_REGEX.test(nextLine) ||
      CALLOUT_PREFIX_REGEX.test(nextLine) ||
      isTableLikeLine(currentRaw) ||
      isTableLikeLine(nextLine) ||
      (/[.?!:]$/.test(currentRaw) &&
        currentRaw.length < Math.min(54, typicalWidth * 0.72) &&
        /^[A-Z"'(]/.test(nextLine));

    if (keepBreak) {
      outputLines.push(buffer);
      buffer = nextLine;
    } else {
      buffer = `${buffer} ${nextLine}`;
      joinedCount += 1;
    }
  }

  outputLines.push(buffer);
  return { text: outputLines.join('\n'), joinedCount };
}

export function cleanText(
  input: string,
  partialOptions: Partial<TextCleanerOptions> = {},
): TextCleanResult {
  const options: TextCleanerOptions = {
    ...DEFAULT_TEXT_CLEANER_OPTIONS,
    ...partialOptions,
  };

  const originalLength = input.length;
  if (!input) {
    return {
      output: '',
      stats: {
        originalLength: 0,
        cleanedLength: 0,
        lineWrapsJoined: 0,
        hyphenationsRejoined: 0,
        ligaturesNormalized: 0,
        quotesNormalized: 0,
        nonBreakingSpacesNormalized: 0,
        hiddenCharsRemoved: 0,
        hiddenCharDetails: [],
        urlsCleaned: 0,
        trackersRemoved: 0,
      },
    };
  }

  // Normalize line endings and Unicode line/paragraph separators
  let text = input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u2028/g, '\n')
    .replace(/\u2029/g, '\n\n');

  let hiddenCharsRemoved = 0;
  const hiddenCharDetails: HiddenCharBreakdown[] = [];
  let nonBreakingSpacesNormalized = 0;

  if (options.stripHiddenChars) {
    for (const item of HIDDEN_CHAR_MAP) {
      let count = 0;
      let idx = text.indexOf(item.char);
      while (idx !== -1) {
        count += 1;
        idx = text.indexOf(item.char, idx + 1);
      }
      if (count > 0) {
        text = text.split(item.char).join('');
        hiddenCharsRemoved += count;
        hiddenCharDetails.push({
          codePoint: item.codePoint,
          label: item.label,
          count,
        });
      }
    }

    text = text.replace(NON_BREAKING_SPACES_REGEX, () => {
      nonBreakingSpacesNormalized += 1;
      return ' ';
    });
  }

  let ligaturesNormalized = 0;
  if (options.normalizeLigatures) {
    for (const [ligature, replacement] of LIGATURE_TABLE) {
      if (text.includes(ligature)) {
        const parts = text.split(ligature);
        ligaturesNormalized += parts.length - 1;
        text = parts.join(replacement);
      }
    }
  }

  let quotesNormalized = 0;
  if (options.normalizeQuotesAndDashes) {
    text = text.replace(/[\u2018\u2019\u201A\u201B]/g, () => {
      quotesNormalized += 1;
      return "'";
    });
    text = text.replace(/[\u201C\u201D\u201E\u201F]/g, () => {
      quotesNormalized += 1;
      return '"';
    });
    text = text.replace(/[\u2013\u2212]/g, () => {
      quotesNormalized += 1;
      return '-';
    });
    text = text.replace(/\u2014/g, () => {
      quotesNormalized += 1;
      return '--';
    });
    text = text.replace(/\u2026/g, () => {
      quotesNormalized += 1;
      return '...';
    });
  }

  let hyphenationsRejoined = 0;
  if (options.rejoinHyphenation) {
    text = text.replace(
      /([A-Za-z]{2,})[-\u2010\u2011][ \t]*\n[ \t]*([a-z][A-Za-z]*)/g,
      (_match, left: string, right: string) => {
        hyphenationsRejoined += 1;
        return `${left}${right}`;
      },
    );
  }

  let lineWrapsJoined = 0;
  if (options.rejoinLineWraps) {
    const rawLines = text.split('\n');
    const blocks: string[][] = [];
    let currentBlock: string[] = [];

    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (trimmed.length === 0) {
        if (currentBlock.length > 0) {
          blocks.push(currentBlock);
          currentBlock = [];
        }
      } else {
        currentBlock.push(trimmed);
      }
    }
    if (currentBlock.length > 0) {
      blocks.push(currentBlock);
    }

    const rejoinedBlocks = blocks.map((block) => {
      const result = rejoinParagraphBlock(block);
      lineWrapsJoined += result.joinedCount;
      return result.text;
    });

    text = rejoinedBlocks.join('\n\n');
  }

  if (options.collapseExtraSpaces) {
    text = text
      .split('\n')
      .map((line) => line.replace(/[ \t]{2,}/g, ' ').trimEnd())
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  let urlsCleaned = 0;
  let trackersRemoved = 0;
  if (options.stripUrlTrackers) {
    const urlResult = cleanUrlsInText(text);
    text = urlResult.output;
    urlsCleaned = urlResult.stats.urlsModified;
    trackersRemoved = urlResult.stats.paramsRemoved;
  }

  return {
    output: text,
    stats: {
      originalLength,
      cleanedLength: text.length,
      lineWrapsJoined,
      hyphenationsRejoined,
      ligaturesNormalized,
      quotesNormalized,
      nonBreakingSpacesNormalized,
      hiddenCharsRemoved,
      hiddenCharDetails,
      urlsCleaned,
      trackersRemoved,
    },
  };
}
