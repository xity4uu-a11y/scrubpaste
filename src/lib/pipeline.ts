import { DEFAULT_PII_SCRUBBER_OPTIONS, scrubPii } from './piiScrubber';
import {
  DEFAULT_TABLE_PARSER_OPTIONS,
  parseMessyTable,
} from './tableParser';
import { cleanText, DEFAULT_TEXT_CLEANER_OPTIONS } from './textCleaner';
import type {
  PiiScrubberOptions,
  PluginPreset,
  TableParserOptions,
  TextCleanerOptions,
  UrlCleanerOptions,
} from './types';
import { cleanUrlsInText, DEFAULT_URL_CLEANER_OPTIONS } from './urlCleaner';

export interface StudioOptionsState {
  textCleaner: TextCleanerOptions;
  urlCleaner: UrlCleanerOptions;
  piiScrubber: PiiScrubberOptions;
  tableParser: TableParserOptions;
}

export function createDefaultStudioOptions(): StudioOptionsState {
  return {
    textCleaner: { ...DEFAULT_TEXT_CLEANER_OPTIONS },
    urlCleaner: {
      ...DEFAULT_URL_CLEANER_OPTIONS,
      customStripParams: [...DEFAULT_URL_CLEANER_OPTIONS.customStripParams],
    },
    piiScrubber: {
      ...DEFAULT_PII_SCRUBBER_OPTIONS,
      categories: { ...DEFAULT_PII_SCRUBBER_OPTIONS.categories },
    },
    tableParser: { ...DEFAULT_TABLE_PARSER_OPTIONS },
  };
}

export function applyPresetToOptions(
  preset: PluginPreset,
  base: StudioOptionsState = createDefaultStudioOptions(),
): StudioOptionsState {
  return {
    textCleaner: {
      ...base.textCleaner,
      ...(preset.rules.textCleaner ?? {}),
    },
    urlCleaner: {
      ...base.urlCleaner,
      ...(preset.rules.urlCleaner ?? {}),
      customStripParams: preset.rules.urlCleaner?.customStripParams
        ? [...preset.rules.urlCleaner.customStripParams]
        : [...base.urlCleaner.customStripParams],
    },
    piiScrubber: {
      ...base.piiScrubber,
      ...(preset.rules.piiScrubber ?? {}),
      categories: {
        ...base.piiScrubber.categories,
        ...(preset.rules.piiScrubber?.categories ?? {}),
      },
    },
    tableParser: {
      ...base.tableParser,
      ...(preset.rules.tableParser ?? {}),
    },
  };
}

export function runPresetOutput(input: string, preset: PluginPreset): string {
  const options = applyPresetToOptions(preset);
  switch (preset.mode) {
    case 'pdf':
      return cleanText(input, options.textCleaner).output;
    case 'pii':
      return scrubPii(input, options.piiScrubber).output;
    case 'url':
      return cleanUrlsInText(input, options.urlCleaner).output;
    case 'table':
      return parseMessyTable(input, options.tableParser).markdown;
  }
}
