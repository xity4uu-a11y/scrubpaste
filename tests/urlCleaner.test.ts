import { describe, expect, it } from 'vitest';
import { cleanSingleUrl, cleanUrlsInText } from '../src/lib/urlCleaner';

describe('urlCleaner (URL Tracking Parameter Stripper)', () => {
  it('strips UTM tags and known ad/social click IDs while keeping meaningful query params', () => {
    const raw =
      'https://shop.example.com/item?id=901&color=slate&utm_source=email&utm_medium=promo&fbclid=IwAR123&gclid=EAIa99&mc_cid=77aa&igsh=abc&si=xyz&ref=nav&yclid=441';
    const record = cleanSingleUrl(raw);

    expect(record.cleaned).toBe(
      'https://shop.example.com/item?id=901&color=slate',
    );
    expect(record.removedParams).toHaveLength(9);
  });

  it('preserves trailing prose punctuation and balanced Wikipedia parentheses', () => {
    const text =
      'See (https://en.wikipedia.org/wiki/Markdown_(markup)?utm_source=share&ref=home), and https://news.example.org/post?gclid=12345.';
    const result = cleanUrlsInText(text);

    expect(result.output).toBe(
      'See (https://en.wikipedia.org/wiki/Markdown_(markup)), and https://news.example.org/post.',
    );
    expect(result.stats.urlsFound).toBe(2);
    expect(result.stats.urlsModified).toBe(2);
    expect(result.stats.paramsRemoved).toBe(3);
  });

  it('supports sorting query params, stripping custom params, and hash toggles', () => {
    const raw =
      'https://docs.example.io/api?z=9&a=1&partner_id=42&utm_campaign=launch#auth';

    const keptHash = cleanSingleUrl(raw, {
      sortQueryParams: true,
      preserveHash: true,
      customStripParams: ['partner_id'],
    });
    expect(keptHash.cleaned).toBe('https://docs.example.io/api?a=1&z=9#auth');
    expect(keptHash.removedParams).toEqual(['partner_id', 'utm_campaign']);

    const droppedHash = cleanSingleUrl(raw, {
      sortQueryParams: true,
      preserveHash: false,
      customStripParams: ['partner_id'],
    });
    expect(droppedHash.cleaned).toBe('https://docs.example.io/api?a=1&z=9');
  });

  it('leaves clean URLs unmodified without phantom trailing slashes', () => {
    const record = cleanSingleUrl('https://example.org?utm_source=digest');
    expect(record.cleaned).toBe('https://example.org');
    expect(record.removedParams).toEqual(['utm_source']);
  });
});
