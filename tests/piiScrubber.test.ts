import { describe, expect, it } from 'vitest';
import {
  isValidIban,
  isValidLuhn,
  restoreScrubbedText,
  scrubPii,
} from '../src/lib/piiScrubber';

function makeSyntheticBearerToken(): string {
  return ['tok', 'demo', '8X3kP9mR2vQ5nW7tL4jF6cB1yH'].join('_');
}

function makeSyntheticJwt(): string {
  const seg1 = ['eyJ', 'hbGciOiJIUzI1NiJ9'].join('');
  const seg2 = ['eyJ', 'zdWIiOiJ0ZXN0XzAxIn0'].join('');
  const seg3 = ['SflKxwRJ', 'SMMeKKF2QT4fwpMeJf36POk6yJV'].join('');
  return [seg1, seg2, seg3].join('.');
}

function makeSyntheticDollarSecret(): string {
  return ['auth', 'key', 'Q9m$1$2xK7vP4wR8nT2bL6cF'].join('_');
}

describe('piiScrubber (Reversible Local PII & Secret Scrubber)', () => {
  it('validates Luhn payment cards and ISO 7064 Mod-97 IBANs accurately', () => {
    expect(isValidLuhn('4000000000000002')).toBe(true);
    expect(isValidLuhn('5100000000000008')).toBe(true);
    expect(isValidLuhn('4000000000000003')).toBe(false);

    expect(isValidIban('PK11TEST0000001234567890')).toBe(true);
    expect(isValidIban('PK11 TEST 0000 0012 3456 7890')).toBe(true);
    expect(isValidIban('GB55DEMO60161331926819')).toBe(true);
    expect(isValidIban('DE89370400440532013000')).toBe(true);
    expect(isValidIban('PK99TEST0000001234567890')).toBe(false);
  });

  it('scrubs all 8 entity categories with deterministic deduplication and exact round-trip restore', () => {
    const bearer = makeSyntheticBearerToken();
    const jwt = makeSyntheticJwt();
    const prompt = [
      'Contact: sana.mir@example.pk (backup: sana.mir@example.pk)',
      'PK Mobile: +92 300-5550192 and local 0321-5550148',
      'US Phone: +1 (415) 555-0184',
      'CNIC: 35202-5550193-1',
      'SSN: 123-45-6789',
      'IBAN: PK11 TEST 0000 0012 3456 7890',
      'Card: 4000 0000 0000 0002',
      'Server IP: 192.0.2.44',
      `Authorization: Bearer ${bearer}`,
      `Session: ${jwt}`,
    ].join('\n');

    const scrubbed = scrubPii(prompt);

    expect(scrubbed.output).not.toContain('sana.mir@example.pk');
    expect(scrubbed.output).not.toContain('+92 300-5550192');
    expect(scrubbed.output).not.toContain('0321-5550148');
    expect(scrubbed.output).not.toContain('+1 (415) 555-0184');
    expect(scrubbed.output).not.toContain('35202-5550193-1');
    expect(scrubbed.output).not.toContain('123-45-6789');
    expect(scrubbed.output).not.toContain('PK11 TEST 0000 0012 3456 7890');
    expect(scrubbed.output).not.toContain('4000 0000 0000 0002');
    expect(scrubbed.output).not.toContain('192.0.2.44');
    expect(scrubbed.output).not.toContain(bearer);
    expect(scrubbed.output).not.toContain(jwt);

    // Repeated email shares the same deterministic placeholder
    expect(scrubbed.output).toContain(
      'Contact: [EMAIL_1] (backup: [EMAIL_1])',
    );
    expect(scrubbed.vault.byPlaceholder['[EMAIL_1]']?.count).toBe(2);

    // Bearer prefix preserved for AI prompt readability
    expect(scrubbed.output).toContain('Authorization: Bearer [TOKEN_1]');
    expect(scrubbed.stats.byCategory.EMAIL).toBe(2);
    expect(scrubbed.stats.byCategory.PHONE).toBe(3);
    expect(scrubbed.stats.byCategory.CNIC).toBe(1);
    expect(scrubbed.stats.byCategory.SSN).toBe(1);
    expect(scrubbed.stats.byCategory.IBAN).toBe(1);
    expect(scrubbed.stats.byCategory.CARD).toBe(1);
    expect(scrubbed.stats.byCategory.IPV4).toBe(1);
    expect(scrubbed.stats.byCategory.TOKEN).toBe(2);

    // Exact round-trip restore
    const restored = restoreScrubbedText(scrubbed.output, scrubbed.vault);
    expect(restored.output).toBe(prompt);
    expect(restored.restoredCount).toBe(scrubbed.stats.totalReplacements);
    expect(restored.unresolvedPlaceholders).toEqual([]);
  });

  it('rejects invalid SSNs, invalid Luhn numbers, invalid IBANs, and version numbers', () => {
    const benign = [
      'Release v1.0.2.3 shipped on 2026-04-12.',
      'Invalid SSNs: 000-12-3456, 666-12-3456, 901-12-3456.',
      'Non-Luhn number: 4000 0000 0000 0003.',
      'Bad checksum IBAN: PK99TEST0000001234567890.',
      'Out-of-range IP: 300.12.0.1.',
    ].join('\n');

    const result = scrubPii(benign);
    expect(result.output).toBe(benign);
    expect(result.stats.totalReplacements).toBe(0);
  });

  it('restores AI replies safely including values containing $ characters and flags unknown placeholders', () => {
    const secretVal = makeSyntheticDollarSecret();
    const first = scrubPii(`api_key=${secretVal} for ops@example.org`);
    expect(first.output).toBe('api_key=[TOKEN_1] for [EMAIL_1]');

    const aiReply =
      'Rotate [TOKEN_1] and notify [EMAIL_1], plus check [PHONE_9].';
    const restored = restoreScrubbedText(aiReply, first.vault);

    expect(restored.output).toBe(
      `Rotate ${secretVal} and notify ops@example.org, plus check [PHONE_9].`,
    );
    expect(restored.restoredCount).toBe(2);
    expect(restored.unresolvedPlaceholders).toEqual(['[PHONE_9]']);
  });

  it('supports incremental multi-turn vaults and selective category toggles', () => {
    const turn1 = scrubPii('Primary: alice@example.com on 198.51.100.10', {
      categories: { IPV4: false },
    });
    expect(turn1.output).toBe('Primary: [EMAIL_1] on 198.51.100.10');

    const turn2 = scrubPii(
      'Follow-up for alice@example.com and bob@example.com',
      { categories: { IPV4: false } },
      turn1.vault,
    );
    expect(turn2.output).toBe('Follow-up for [EMAIL_1] and [EMAIL_2]');
    expect(turn2.vault.entries).toHaveLength(2);
  });
});
