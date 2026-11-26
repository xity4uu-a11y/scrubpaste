import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const pluginsDir = resolve(__dirname, '..', 'plugins');

const VALID_MODES = new Set(['pdf', 'pii', 'url', 'table']);
const VALID_RULE_SECTIONS = new Set([
  'textCleaner',
  'urlCleaner',
  'piiScrubber',
  'tableParser',
]);
const VALID_TEXT_KEYS = new Set([
  'rejoinLineWraps',
  'rejoinHyphenation',
  'normalizeLigatures',
  'normalizeQuotesAndDashes',
  'stripHiddenChars',
  'collapseExtraSpaces',
  'stripUrlTrackers',
]);
const VALID_URL_KEYS = new Set([
  'stripKnownTrackers',
  'stripUtmParams',
  'sortQueryParams',
  'preserveHash',
  'customStripParams',
]);
const VALID_PII_KEYS = new Set([
  'categories',
  'strictIbanChecksum',
  'strictLuhnCheck',
  'minTokenEntropy',
]);
const VALID_PII_CATEGORIES = new Set([
  'EMAIL',
  'PHONE',
  'CNIC',
  'SSN',
  'IBAN',
  'CARD',
  'IPV4',
  'TOKEN',
]);
const VALID_TABLE_KEYS = new Set([
  'delimiter',
  'hasHeader',
  'trimCells',
  'neutralizeCsvFormulas',
  'inferJsonTypes',
  'markdownAlignColumns',
]);
const VALID_DELIMITERS = new Set([
  'auto',
  'tab',
  'pipe',
  'comma',
  'semicolon',
  'spaces',
]);

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;
const SEMVER_REGEX = /^\d+\.\d+\.\d+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function validatePlugin(filePath) {
  const errors = [];
  const fileName = basename(filePath);
  const raw = readFileSync(filePath, 'utf8');

  if (EMOJI_REGEX.test(raw)) {
    errors.push('Contains prohibited emoji character');
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch (err) {
    return {
      fileName,
      id: null,
      errors: [`Invalid JSON: ${err.message}`],
    };
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { fileName, id: null, errors: ['Root value must be a JSON object'] };
  }

  if (typeof data.id !== 'string' || !SLUG_REGEX.test(data.id)) {
    errors.push('id must be a lowercase kebab-case string');
  } else if (`${data.id}.json` !== fileName) {
    errors.push(`id "${data.id}" must match filename "${fileName}"`);
  }

  if (typeof data.name !== 'string' || data.name.trim().length < 3) {
    errors.push('name must be a non-empty string (>= 3 chars)');
  }

  if (typeof data.version !== 'string' || !SEMVER_REGEX.test(data.version)) {
    errors.push('version must follow semver (x.y.z)');
  }

  if (
    typeof data.description !== 'string' ||
    data.description.trim().length < 12
  ) {
    errors.push('description must be a non-empty string (>= 12 chars)');
  }

  if (typeof data.author !== 'string' || data.author.trim().length < 2) {
    errors.push('author must be a non-empty string');
  }

  if (!VALID_MODES.has(data.mode)) {
    errors.push(`mode must be one of: ${Array.from(VALID_MODES).join(', ')}`);
  }

  if (
    !Array.isArray(data.tags) ||
    data.tags.length === 0 ||
    !data.tags.every((t) => typeof t === 'string' && t.trim().length > 0)
  ) {
    errors.push('tags must be a non-empty array of strings');
  }

  if (!data.rules || typeof data.rules !== 'object' || Array.isArray(data.rules)) {
    errors.push('rules must be an object');
  } else {
    const ruleSections = Object.keys(data.rules);
    if (ruleSections.length === 0) {
      errors.push('rules must specify at least one rule section');
    }
    for (const section of ruleSections) {
      if (!VALID_RULE_SECTIONS.has(section)) {
        errors.push(`Unknown rule section: "${section}"`);
        continue;
      }
      const cfg = data.rules[section];
      if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) {
        errors.push(`rules.${section} must be an object`);
        continue;
      }

      if (section === 'textCleaner') {
        for (const [k, v] of Object.entries(cfg)) {
          if (!VALID_TEXT_KEYS.has(k)) {
            errors.push(`Unknown textCleaner option: "${k}"`);
          } else if (typeof v !== 'boolean') {
            errors.push(`textCleaner.${k} must be boolean`);
          }
        }
      } else if (section === 'urlCleaner') {
        for (const [k, v] of Object.entries(cfg)) {
          if (!VALID_URL_KEYS.has(k)) {
            errors.push(`Unknown urlCleaner option: "${k}"`);
          } else if (k === 'customStripParams') {
            if (!Array.isArray(v) || !v.every((item) => typeof item === 'string')) {
              errors.push('urlCleaner.customStripParams must be string[]');
            }
          } else if (typeof v !== 'boolean') {
            errors.push(`urlCleaner.${k} must be boolean`);
          }
        }
      } else if (section === 'piiScrubber') {
        for (const [k, v] of Object.entries(cfg)) {
          if (!VALID_PII_KEYS.has(k)) {
            errors.push(`Unknown piiScrubber option: "${k}"`);
          } else if (k === 'categories') {
            if (!v || typeof v !== 'object' || Array.isArray(v)) {
              errors.push('piiScrubber.categories must be an object');
            } else {
              for (const [cat, enabled] of Object.entries(v)) {
                if (!VALID_PII_CATEGORIES.has(cat)) {
                  errors.push(`Unknown PII category: "${cat}"`);
                } else if (typeof enabled !== 'boolean') {
                  errors.push(`piiScrubber.categories.${cat} must be boolean`);
                }
              }
            }
          } else if (k === 'minTokenEntropy') {
            if (typeof v !== 'number' || v < 0 || v > 8) {
              errors.push('piiScrubber.minTokenEntropy must be a number in [0, 8]');
            }
          } else if (typeof v !== 'boolean') {
            errors.push(`piiScrubber.${k} must be boolean`);
          }
        }
      } else if (section === 'tableParser') {
        for (const [k, v] of Object.entries(cfg)) {
          if (!VALID_TABLE_KEYS.has(k)) {
            errors.push(`Unknown tableParser option: "${k}"`);
          } else if (k === 'delimiter') {
            if (!VALID_DELIMITERS.has(v)) {
              errors.push(`Invalid tableParser.delimiter: "${v}"`);
            }
          } else if (typeof v !== 'boolean') {
            errors.push(`tableParser.${k} must be boolean`);
          }
        }
      }
    }
  }

  return { fileName, id: data.id ?? null, errors };
}

function main() {
  const files = readdirSync(pluginsDir)
    .filter((f) => f.endsWith('.json'))
    .sort();

  if (files.length === 0) {
    console.error('FAIL: No plugin JSON files found in plugins/');
    process.exit(1);
  }

  const seenIds = new Set();
  let passed = 0;

  for (const file of files) {
    const result = validatePlugin(join(pluginsDir, file));
    if (result.id) {
      if (seenIds.has(result.id)) {
        result.errors.push(`Duplicate plugin id: "${result.id}"`);
      }
      seenIds.add(result.id);
    }

    if (result.errors.length === 0) {
      passed += 1;
      console.log(`PASS  ${result.fileName}`);
    } else {
      console.error(`FAIL  ${result.fileName}`);
      for (const err of result.errors) {
        console.error(`      - ${err}`);
      }
    }
  }

  console.log(`\nPlugin validation summary: ${passed}/${files.length} PASS`);
  if (passed !== files.length) {
    process.exit(1);
  }
}

main();
