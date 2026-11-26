import { describe, expect, it } from 'vitest';
import { cleanText } from '../src/lib/textCleaner';

describe('cleanText (PDF & Web Copy-Paste Repair Engine)', () => {
  it('rejoins broken mid-sentence PDF line wraps while preserving paragraphs, headings, and lists', () => {
    const raw = [
      'INTRODUCTION',
      'Researchers frequently copy excerpts from multi-column PDFs and',
      'discover broken line breaks in the middle of ordinary sentences',
      'that disrupt quoting and note taking.',
      '',
      '1. Key Observations',
      '- Bullet item one wraps cleanly onto',
      '  the second line without breaking the list.',
      '- Bullet item two stays separate.',
    ].join('\n');

    const result = cleanText(raw);

    expect(result.output).toContain('INTRODUCTION\nResearchers frequently copy excerpts from multi-column PDFs and discover broken line breaks in the middle of ordinary sentences that disrupt quoting and note taking.');
    expect(result.output).toContain('1. Key Observations\n- Bullet item one wraps cleanly onto the second line without breaking the list.\n- Bullet item two stays separate.');
    expect(result.stats.lineWrapsJoined).toBe(3);
  });

  it('rejoins hyphenated line-end word breaks across ASCII and Unicode hyphens', () => {
    const raw = [
      'This implemen-',
      'tation improves evalua\u2010',
      'tion accuracy for multi\u2011',
      'column extracts.',
    ].join('\n');

    const result = cleanText(raw);
    expect(result.output).toBe(
      'This implementation improves evaluation accuracy for multicolumn extracts.',
    );
    expect(result.stats.hyphenationsRejoined).toBe(3);
  });

  it('normalizes PDF ligatures, smart quotes, dashes, and non-breaking spaces', () => {
    const raw =
      '“E\uFB03cient\u00A0work\uFB02ow” \u2014 key \uFB01ndings & o\uFB00line\u2026';

    const result = cleanText(raw, { rejoinLineWraps: false });
    expect(result.output).toBe('"Efficient workflow" -- key findings & offline...');
    expect(result.stats.ligaturesNormalized).toBe(4);
    expect(result.stats.nonBreakingSpacesNormalized).toBe(1);
    expect(result.stats.quotesNormalized).toBeGreaterThanOrEqual(4);
  });

  it('strips invisible zero-width characters and soft hyphens with exact reporting', () => {
    const raw = 'alpha\u200Bbeta\u200Dgamma\uFEFFdelta\u00ADepsilon\u200B';
    const result = cleanText(raw, { rejoinLineWraps: false });

    expect(result.output).toBe('alphabetagammadeltaepsilon');
    expect(result.stats.hiddenCharsRemoved).toBe(5);
    expect(result.stats.hiddenCharDetails).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ codePoint: 'U+200B', count: 2 }),
        expect.objectContaining({ codePoint: 'U+200D', count: 1 }),
        expect.objectContaining({ codePoint: 'U+FEFF', count: 1 }),
        expect.objectContaining({ codePoint: 'U+00AD', count: 1 }),
      ]),
    );
  });

  it('strips tracking parameters from embedded URLs when enabled', () => {
    const raw =
      'Read more at https://docs.example.org/guide?page=2&utm_source=pdf&fbclid=abc123.';
    const cleaned = cleanText(raw, { stripUrlTrackers: true });
    expect(cleaned.output).toBe(
      'Read more at https://docs.example.org/guide?page=2.',
    );
    expect(cleaned.stats.urlsCleaned).toBe(1);
    expect(cleaned.stats.trackersRemoved).toBe(2);

    const untouched = cleanText(raw, { stripUrlTrackers: false });
    expect(untouched.output).toContain('utm_source=pdf');
    expect(untouched.stats.trackersRemoved).toBe(0);
  });

  it('handles empty input gracefully', () => {
    const result = cleanText('');
    expect(result.output).toBe('');
    expect(result.stats.hiddenCharsRemoved).toBe(0);
    expect(result.stats.lineWrapsJoined).toBe(0);
  });
});
