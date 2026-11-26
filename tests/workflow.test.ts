import { describe, expect, it } from 'vitest';
import {
  MODE_SAMPLES,
  SAMPLE_AI_REPLY_FOR_RESTORE,
} from '../src/data/samples';
import {
  cleanText,
  cleanUrlsInText,
  parseMessyTable,
  restoreScrubbedText,
  scrubPii,
} from '../src/lib';

describe('end-to-end studio sample workflows', () => {
  it('cleans the PDF sample with line wraps, hyphenations, ligatures, hidden chars, and trackers', () => {
    const res = cleanText(MODE_SAMPLES.pdf);
    expect(res.output).toContain('implementation and evaluation');
    expect(res.output).toContain('findings, workflow, and efficient');
    expect(res.output).toContain('https://archive.example.org/papers/2026?id=482');
    expect(res.output).not.toContain('utm_source');
    expect(res.output).not.toContain('fbclid');
    expect(res.stats.lineWrapsJoined).toBeGreaterThan(0);
    expect(res.stats.hyphenationsRejoined).toBe(3);
    expect(res.stats.hiddenCharsRemoved).toBeGreaterThanOrEqual(3);
    expect(res.stats.ligaturesNormalized).toBeGreaterThanOrEqual(5);
  });

  it('scrubs the PII sample and restores the sample AI reply back to exact local values', () => {
    const scrubbed = scrubPii(MODE_SAMPLES.pii);
    expect(scrubbed.stats.uniqueEntities).toBeGreaterThanOrEqual(10);
    expect(scrubbed.output).toContain('[EMAIL_1]');
    expect(scrubbed.output).toContain('[CNIC_1]');
    expect(scrubbed.output).toContain('[IBAN_1]');
    expect(scrubbed.output).toContain('[CARD_1]');
    expect(scrubbed.output).toContain('[TOKEN_1]');

    const restored = restoreScrubbedText(
      SAMPLE_AI_REPLY_FOR_RESTORE,
      scrubbed.vault,
    );
    expect(restored.unresolvedPlaceholders).toEqual([]);
    expect(restored.restoredCount).toBe(8);
    expect(restored.output).toContain('sana.mir@example.pk');
    expect(restored.output).toContain('35202-5550193-1');
    expect(restored.output).toContain('PK11 TEST 0000 0012 3456 7890');
    expect(restored.output).toContain('4000 0000 0000 0002');
    expect(restored.output).toContain('192.0.2.44');
    expect(restored.output).toContain('+92 300-5550192');
  });

  it('strips trackers across all 5 links in the URL sample while keeping valid query params and hashes', () => {
    const res = cleanUrlsInText(MODE_SAMPLES.url);
    expect(res.stats.urlsFound).toBe(5);
    expect(res.stats.urlsModified).toBe(5);
    expect(res.stats.paramsRemoved).toBeGreaterThanOrEqual(12);
    expect(res.output).toContain(
      'https://journal.example.edu/article/42?page=3&sort=recent',
    );
    expect(res.output).toContain('https://video.example.org/watch?v=9xKm2PqL');
    expect(res.output).toContain(
      'https://docs.example.io/en/reference#section-4',
    );
    expect(res.output).toContain(
      'https://en.wikipedia.org/wiki/Markdown_(markup)',
    );
  });

  it('parses the space-aligned PDF table sample with blank cell preservation and OWASP formula protection', () => {
    const res = parseMessyTable(MODE_SAMPLES.table);
    expect(res.stats.detectedDelimiter).toBe('spaces');
    expect(res.stats.rowCount).toBe(4);
    expect(res.stats.columnCount).toBe(4);
    expect(res.stats.formulaCellsNeutralized).toBe(3);
    expect(res.rows[1][1]).toBe('');
    expect(res.csv).toContain('"\'=SUM(C2:C5)"');
    expect(res.csv).toContain('"\'+cmd|demo"');
    expect(res.csv).toContain('"\'-2+3"');
  });
});
