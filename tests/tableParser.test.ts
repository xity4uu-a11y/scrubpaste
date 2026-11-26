import { describe, expect, it } from 'vitest';
import {
  detectTableDelimiter,
  parseMessyTable,
} from '../src/lib/tableParser';

describe('tableParser (Messy Table -> CSV / Markdown / JSON Converter)', () => {
  it('auto-detects Excel/Sheets tab-separated pastes with quoted cells', () => {
    const tsv = [
      'Name\tCity\tRevenue\tActive',
      'Amina\t"Lahore, PK"\t1250.5\ttrue',
      'Bilal\tKarachi\t980\tfalse',
    ].join('\n');

    const result = parseMessyTable(tsv);
    expect(result.stats.detectedDelimiter).toBe('tab');
    expect(result.headers).toEqual(['Name', 'City', 'Revenue', 'Active']);
    expect(result.rows).toEqual([
      ['Amina', 'Lahore, PK', '1250.5', 'true'],
      ['Bilal', 'Karachi', '980', 'false'],
    ]);
    expect(result.csv).toContain('"Lahore, PK"');

    const parsedJson = JSON.parse(result.json) as Array<Record<string, unknown>>;
    expect(parsedJson).toEqual([
      { Name: 'Amina', City: 'Lahore, PK', Revenue: 1250.5, Active: true },
      { Name: 'Bilal', City: 'Karachi', Revenue: 980, Active: false },
    ]);
  });

  it('auto-detects and parses multi-space-aligned PDF tables while preserving empty middle cells', () => {
    const pdfTable = [
      'Student Name        Department      GPA     Code',
      'Amina Tariq         Computer Sci    3.92    0301',
      'Bilal Ahmed                         3.74    0412',
      'Hira Siddiqui       Data Systems    3.88    0509',
    ].join('\n');

    const result = parseMessyTable(pdfTable);
    expect(result.stats.detectedDelimiter).toBe('spaces');
    expect(result.rows[1]).toEqual(['Bilal Ahmed', '', '3.74', '0412']);

    // Leading-zero codes stay strings in JSON while GPA becomes a number
    const parsedJson = JSON.parse(result.json) as Array<Record<string, unknown>>;
    expect(parsedJson[0]).toEqual({
      'Student Name': 'Amina Tariq',
      Department: 'Computer Sci',
      GPA: 3.92,
      Code: '0301',
    });
  });

  it('parses Markdown/ASCII pipe tables and escapes internal pipes in GFM output', () => {
    const pipeTable = [
      '| Metric | Expression | Value |',
      '| ------ | ---------- | ----- |',
      '| Union  | A \\| B     | 42    |',
      '| Base   | C          | 10    |',
    ].join('\n');

    expect(detectTableDelimiter(pipeTable)).toBe('pipe');
    const result = parseMessyTable(pipeTable);
    expect(result.headers).toEqual(['Metric', 'Expression', 'Value']);
    expect(result.rows).toEqual([
      ['Union', 'A | B', '42'],
      ['Base', 'C', '10'],
    ]);
    expect(result.markdown).toContain('A \\| B');
    expect(result.markdown.split('\n')).toHaveLength(4);
  });

  it('applies OWASP CSV formula injection neutralization for =, +, -, @, and tab prefixes', () => {
    const dangerous = [
      'Label,Formula',
      'Sum,=SUM(A1:A5)',
      'Cmd,+cmd|/C calc',
      'Neg,-2+3',
      'At,"@SUM(1,2)"',
      'Safe,Normal text',
    ].join('\n');

    const safeCsv = parseMessyTable(dangerous, {
      neutralizeCsvFormulas: true,
    });
    expect(safeCsv.stats.formulaCellsNeutralized).toBe(4);
    expect(safeCsv.csv).toContain('"\'=SUM(A1:A5)"');
    expect(safeCsv.csv).toContain('"\'+cmd|/C calc"');
    expect(safeCsv.csv).toContain('"\'-2+3"');
    expect(safeCsv.csv).toContain('"\'@SUM(1,2)"');
    expect(safeCsv.csv).toContain('Safe,Normal text');

    const rawCsv = parseMessyTable(dangerous, {
      neutralizeCsvFormulas: false,
    });
    expect(rawCsv.stats.formulaCellsNeutralized).toBe(0);
    expect(rawCsv.csv).toContain('Sum,=SUM(A1:A5)');
  });

  it('supports semicolon-delimited CSV and headerless tables with duplicate-safe keys', () => {
    const semi = ['10;Alpha;true', '20;Beta;false'].join('\n');
    const result = parseMessyTable(semi, { hasHeader: false });
    expect(result.stats.detectedDelimiter).toBe('semicolon');
    expect(result.headers).toEqual(['column_1', 'column_2', 'column_3']);
    expect(result.stats.rowCount).toBe(2);
    expect(JSON.parse(result.json)).toEqual([
      { column_1: 10, column_2: 'Alpha', column_3: true },
      { column_1: 20, column_2: 'Beta', column_3: false },
    ]);
  });
});
