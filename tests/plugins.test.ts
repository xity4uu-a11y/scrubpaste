import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyPresetToOptions, runPresetOutput } from '../src/lib/pipeline';
import type { PluginPreset } from '../src/lib/types';

const PLUGINS_DIR = resolve(process.cwd(), 'plugins');
const EXPECTED_PLUGINS = [
  'academic-pdf-cleanup.json',
  'ai-chat-privacy-shield.json',
  'clean-markdown-tables.json',
  'link-tracker-stripper.json',
  'south-asia-id-masker.json',
];

function loadAllPresets(): PluginPreset[] {
  const files = readdirSync(PLUGINS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();
  return files.map(
    (file) => JSON.parse(readFileSync(join(PLUGINS_DIR, file), 'utf8')) as PluginPreset,
  );
}

describe('community preset plugins (5/5 schema + execution)', () => {
  it('contains all 5 expected validated JSON presets with zero emojis', () => {
    const files = readdirSync(PLUGINS_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort();
    expect(files).toEqual(EXPECTED_PLUGINS);

    const emojiRegex = /\p{Extended_Pictographic}/u;
    for (const file of files) {
      const raw = readFileSync(join(PLUGINS_DIR, file), 'utf8');
      expect(emojiRegex.test(raw)).toBe(false);
      const preset = JSON.parse(raw) as PluginPreset;
      expect(`${preset.id}.json`).toBe(file);
      expect(preset.version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(['pdf', 'pii', 'url', 'table']).toContain(preset.mode);
      expect(preset.tags.length).toBeGreaterThan(0);
      expect(Object.keys(preset.rules).length).toBeGreaterThan(0);
    }
  });

  it('executes every preset cleanly through applyPresetToOptions and runPresetOutput', () => {
    const presets = loadAllPresets();
    expect(presets).toHaveLength(5);

    const byId = new Map(presets.map((p) => [p.id, p]));

    const pdfPreset = byId.get('academic-pdf-cleanup')!;
    expect(
      runPresetOutput('implemen-\ntation \uFB01ndings\u200B', pdfPreset),
    ).toBe('implementation findings');

    const shieldPreset = byId.get('ai-chat-privacy-shield')!;
    const shieldOut = runPresetOutput(
      'Email test@example.org IP 192.0.2.10',
      shieldPreset,
    );
    expect(shieldOut).toBe('Email [EMAIL_1] IP [IPV4_1]');

    const southAsiaPreset = byId.get('south-asia-id-masker')!;
    const southAsiaOpts = applyPresetToOptions(southAsiaPreset);
    expect(southAsiaOpts.piiScrubber.categories.CNIC).toBe(true);
    expect(southAsiaOpts.piiScrubber.categories.IPV4).toBe(false);
    expect(
      runPresetOutput(
        'CNIC 35202-5550193-1 phone 0300-5550192 ip 192.0.2.10',
        southAsiaPreset,
      ),
    ).toBe('CNIC [CNIC_1] phone [PHONE_1] ip 192.0.2.10');

    const tablePreset = byId.get('clean-markdown-tables')!;
    expect(runPresetOutput('ColA\tColB\n1\t2', tablePreset)).toContain(
      '| ColA | ColB |',
    );

    const urlPreset = byId.get('link-tracker-stripper')!;
    expect(
      runPresetOutput(
        'https://example.org/docs?b=2&a=1&utm_source=x&affiliate_id=99',
        urlPreset,
      ),
    ).toBe('https://example.org/docs?a=1&b=2');
  });
});
