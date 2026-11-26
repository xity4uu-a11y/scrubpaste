export type StudioMode = 'pdf' | 'pii' | 'url' | 'table';

export interface TextCleanerOptions {
  rejoinLineWraps: boolean;
  rejoinHyphenation: boolean;
  normalizeLigatures: boolean;
  normalizeQuotesAndDashes: boolean;
  stripHiddenChars: boolean;
  collapseExtraSpaces: boolean;
  stripUrlTrackers: boolean;
}

export interface HiddenCharBreakdown {
  codePoint: string;
  label: string;
  count: number;
}

export interface TextCleanStats {
  originalLength: number;
  cleanedLength: number;
  lineWrapsJoined: number;
  hyphenationsRejoined: number;
  ligaturesNormalized: number;
  quotesNormalized: number;
  nonBreakingSpacesNormalized: number;
  hiddenCharsRemoved: number;
  hiddenCharDetails: HiddenCharBreakdown[];
  urlsCleaned: number;
  trackersRemoved: number;
}

export interface TextCleanResult {
  output: string;
  stats: TextCleanStats;
}

export interface UrlCleanerOptions {
  stripKnownTrackers: boolean;
  stripUtmParams: boolean;
  sortQueryParams: boolean;
  preserveHash: boolean;
  customStripParams: string[];
}

export interface CleanedUrlRecord {
  original: string;
  cleaned: string;
  removedParams: string[];
}

export interface UrlCleanStats {
  urlsFound: number;
  urlsModified: number;
  paramsRemoved: number;
}

export interface UrlCleanResult {
  output: string;
  records: CleanedUrlRecord[];
  stats: UrlCleanStats;
}

export type PiiCategory =
  | 'EMAIL'
  | 'PHONE'
  | 'CNIC'
  | 'SSN'
  | 'IBAN'
  | 'CARD'
  | 'IPV4'
  | 'TOKEN';

export interface PiiScrubberOptions {
  categories: Record<PiiCategory, boolean>;
  strictIbanChecksum: boolean;
  strictLuhnCheck: boolean;
  minTokenEntropy: number;
}

export interface VaultEntry {
  placeholder: string;
  original: string;
  category: PiiCategory;
  count: number;
}

export interface PiiVault {
  entries: VaultEntry[];
  byOriginal: Record<string, string>;
  byPlaceholder: Record<string, VaultEntry>;
  counters: Record<PiiCategory, number>;
}

export interface PiiScrubStats {
  totalReplacements: number;
  uniqueEntities: number;
  byCategory: Record<PiiCategory, number>;
}

export interface PiiScrubResult {
  output: string;
  vault: PiiVault;
  stats: PiiScrubStats;
}

export interface PiiRestoreResult {
  output: string;
  restoredCount: number;
  unresolvedPlaceholders: string[];
}

export type TableDelimiter =
  | 'auto'
  | 'tab'
  | 'pipe'
  | 'comma'
  | 'semicolon'
  | 'spaces';

export type TableOutputFormat = 'csv' | 'markdown' | 'json';

export interface TableParserOptions {
  delimiter: TableDelimiter;
  hasHeader: boolean;
  trimCells: boolean;
  neutralizeCsvFormulas: boolean;
  inferJsonTypes: boolean;
  markdownAlignColumns: boolean;
}

export interface TableParseStats {
  detectedDelimiter: Exclude<TableDelimiter, 'auto'>;
  rowCount: number;
  columnCount: number;
  formulaCellsNeutralized: number;
  emptyRowsSkipped: number;
}

export interface TableParseResult {
  headers: string[];
  rows: string[][];
  csv: string;
  markdown: string;
  json: string;
  stats: TableParseStats;
}

export interface PluginPreset {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  mode: StudioMode;
  tags: string[];
  rules: {
    textCleaner?: Partial<TextCleanerOptions>;
    urlCleaner?: Partial<UrlCleanerOptions>;
    piiScrubber?: Partial<Omit<PiiScrubberOptions, 'categories'>> & {
      categories?: Partial<Record<PiiCategory, boolean>>;
    };
    tableParser?: Partial<TableParserOptions>;
  };
}
