import type {
  TableDelimiter,
  TableParserOptions,
  TableParseResult,
} from './types';

export const DEFAULT_TABLE_PARSER_OPTIONS: TableParserOptions = {
  delimiter: 'auto',
  hasHeader: true,
  trimCells: true,
  neutralizeCsvFormulas: true,
  inferJsonTypes: true,
  markdownAlignColumns: true,
};

const OWASP_FORMULA_TRIGGER = /^[\t\r]|^[\t\r ]*[=+\-@]/;
const MARKDOWN_SEPARATOR_REGEX = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/;
const ASCII_BORDER_REGEX = /^\s*\+(?:[-=]+\+)+\s*$/;

function parseDelimitedText(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"' && cell.length === 0) {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

function parsePipeLines(lines: string[]): string[][] {
  const rows: string[][] = [];
  for (const line of lines) {
    if (MARKDOWN_SEPARATOR_REGEX.test(line) || ASCII_BORDER_REGEX.test(line)) {
      continue;
    }
    let trimmed = line.trim();
    if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
    if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) {
      trimmed = trimmed.slice(0, -1);
    }

    const cells: string[] = [];
    let current = '';
    for (let i = 0; i < trimmed.length; i += 1) {
      if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
        current += '|';
        i += 1;
      } else if (trimmed[i] === '|') {
        cells.push(current);
        current = '';
      } else {
        current += trimmed[i];
      }
    }
    cells.push(current);
    rows.push(cells);
  }
  return rows;
}

function tryFixedWidthGutterParse(lines: string[]): string[][] | null {
  if (lines.length < 2) return null;

  const maxLen = Math.max(...lines.map((l) => l.length));
  if (maxLen < 6) return null;

  const padded = lines.map((l) => l.padEnd(maxLen, ' '));
  const isSpaceCol: boolean[] = new Array<boolean>(maxLen).fill(false);

  for (let col = 0; col < maxLen; col += 1) {
    let spaceCount = 0;
    for (const row of padded) {
      if (row[col] === ' ' || row[col] === '\t') {
        spaceCount += 1;
      }
    }
    isSpaceCol[col] = spaceCount === padded.length;
  }

  // Find contiguous vertical space gutters of width >= 2 (ignoring leading/trailing margin)
  const gutters: Array<{ start: number; end: number }> = [];
  let idx = 0;
  while (idx < maxLen) {
    if (!isSpaceCol[idx]) {
      idx += 1;
      continue;
    }
    const start = idx;
    while (idx < maxLen && isSpaceCol[idx]) {
      idx += 1;
    }
    const end = idx;
    const width = end - start;
    if (width >= 2 && start > 0 && end < maxLen) {
      gutters.push({ start, end });
    }
  }

  if (gutters.length === 0) return null;

  const boundaries: Array<[number, number]> = [];
  let prev = 0;
  for (const gutter of gutters) {
    boundaries.push([prev, gutter.start]);
    prev = gutter.end;
  }
  boundaries.push([prev, maxLen]);

  return padded.map((row) =>
    boundaries.map(([start, end]) => row.slice(start, end)),
  );
}

function parseSpaceAlignedLines(lines: string[]): string[][] {
  const fixedWidth = tryFixedWidthGutterParse(lines);
  if (fixedWidth && fixedWidth[0].length >= 2) {
    return fixedWidth;
  }
  return lines.map((line) => line.trim().split(/ {2,}|\t+/));
}

function scoreDelimitedConsistency(rows: string[][]): number {
  const nonEmpty = rows.filter((r) => r.some((c) => c.trim().length > 0));
  if (nonEmpty.length === 0) return 0;

  const counts = nonEmpty.map((r) => r.length);
  const maxCols = Math.max(...counts);
  if (maxCols < 2) return 0;

  const freq = new Map<number, number>();
  for (const c of counts) {
    freq.set(c, (freq.get(c) ?? 0) + 1);
  }
  let bestFreq = 0;
  let modeCols = 1;
  for (const [cols, count] of freq.entries()) {
    if (cols >= 2 && count > bestFreq) {
      bestFreq = count;
      modeCols = cols;
    }
  }
  if (modeCols < 2) return 0;

  const consistencyRatio = bestFreq / nonEmpty.length;
  return consistencyRatio * 100 + Math.min(modeCols, 10);
}

export function detectTableDelimiter(
  input: string,
): Exclude<TableDelimiter, 'auto'> {
  const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length === 0) return 'comma';

  const tabLines = lines.filter((l) => l.includes('\t')).length;
  if (tabLines / lines.length >= 0.5) {
    const tabRows = parseDelimitedText(normalized, '\t');
    if (scoreDelimitedConsistency(tabRows) > 0) {
      return 'tab';
    }
  }

  const pipeLines = lines.filter(
    (l) => l.includes('|') || ASCII_BORDER_REGEX.test(l),
  ).length;
  if (pipeLines / lines.length >= 0.6) {
    const pipeRows = parsePipeLines(lines);
    if (scoreDelimitedConsistency(pipeRows) > 0) {
      return 'pipe';
    }
  }

  const commaScore = scoreDelimitedConsistency(
    parseDelimitedText(normalized, ','),
  );
  const semiScore = scoreDelimitedConsistency(
    parseDelimitedText(normalized, ';'),
  );
  const spaceRows = parseSpaceAlignedLines(lines);
  const spaceScore = scoreDelimitedConsistency(spaceRows);

  const candidates: Array<{
    type: Exclude<TableDelimiter, 'auto'>;
    score: number;
  }> = [
    { type: 'comma', score: commaScore },
    { type: 'semicolon', score: semiScore },
    { type: 'spaces', score: spaceScore },
  ];

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].score > 0 ? candidates[0].type : 'spaces';
}

function escapeCsvCell(
  rawValue: string,
  neutralizeFormulas: boolean,
): { value: string; neutralized: boolean } {
  let value = rawValue;
  let neutralized = false;

  if (neutralizeFormulas && OWASP_FORMULA_TRIGGER.test(value)) {
    value = `'${value}`;
    neutralized = true;
  }

  const needsQuotes =
    value.includes(',') ||
    value.includes('"') ||
    value.includes('\n') ||
    value.includes('\r') ||
    neutralized;

  if (needsQuotes) {
    return {
      value: `"${value.replace(/"/g, '""')}"`,
      neutralized,
    };
  }

  return { value, neutralized };
}

function formatCsv(
  grid: string[][],
  neutralizeFormulas: boolean,
): { csv: string; formulaCellsNeutralized: number } {
  let formulaCellsNeutralized = 0;
  const lines = grid.map((row) =>
    row
      .map((cell) => {
        const result = escapeCsvCell(cell, neutralizeFormulas);
        if (result.neutralized) {
          formulaCellsNeutralized += 1;
        }
        return result.value;
      })
      .join(','),
  );
  return {
    csv: lines.join('\n'),
    formulaCellsNeutralized,
  };
}

function sanitizeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
}

function formatMarkdown(
  headers: string[],
  rows: string[][],
  alignColumns: boolean,
): string {
  if (headers.length === 0) return '';

  const safeHeaders = headers.map(sanitizeMarkdownCell);
  const safeRows = rows.map((row) => row.map(sanitizeMarkdownCell));

  const widths = safeHeaders.map((header, colIdx) => {
    if (!alignColumns) return 3;
    let maxW = Math.max(3, header.length);
    for (const row of safeRows) {
      const len = (row[colIdx] ?? '').length;
      if (len > maxW) maxW = len;
    }
    return maxW;
  });

  const formatRow = (cells: string[]): string => {
    const formatted = cells.map((cell, colIdx) =>
      alignColumns ? cell.padEnd(widths[colIdx], ' ') : cell,
    );
    return `| ${formatted.join(' | ')} |`;
  };

  const separator = `| ${widths.map((w) => '-'.repeat(w)).join(' | ')} |`;
  return [formatRow(safeHeaders), separator, ...safeRows.map(formatRow)].join(
    '\n',
  );
}

function inferJsonValue(raw: string): string | number | boolean | null {
  const trimmed = raw.trim();
  if (trimmed === '') return '';
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;

  // Preserve leading-zero numeric identifiers (e.g. phone numbers, zip codes) as strings
  if (/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(trimmed)) {
    const num = Number(trimmed);
    if (Number.isFinite(num)) {
      return num;
    }
  }
  return raw;
}

function deduplicateHeaders(rawHeaders: string[]): string[] {
  const seen = new Map<string, number>();
  return rawHeaders.map((header, idx) => {
    const base = header.trim() || `column_${idx + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}_${count + 1}`;
  });
}

function formatJson(
  headers: string[],
  rows: string[][],
  inferTypes: boolean,
): string {
  const keys = deduplicateHeaders(headers);
  const objects = rows.map((row) => {
    const obj: Record<string, string | number | boolean | null> = {};
    for (let i = 0; i < keys.length; i += 1) {
      const val = row[i] ?? '';
      obj[keys[i]] = inferTypes ? inferJsonValue(val) : val;
    }
    return obj;
  });
  return JSON.stringify(objects, null, 2);
}

export function parseMessyTable(
  input: string,
  partialOptions: Partial<TableParserOptions> = {},
): TableParseResult {
  const options: TableParserOptions = {
    ...DEFAULT_TABLE_PARSER_OPTIONS,
    ...partialOptions,
  };

  const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = normalized.split('\n');
  const nonEmptyLines = rawLines.filter((line) => line.trim().length > 0);
  const emptyRowsSkipped = rawLines.length - nonEmptyLines.length;

  const detectedDelimiter: Exclude<TableDelimiter, 'auto'> =
    options.delimiter === 'auto'
      ? detectTableDelimiter(normalized)
      : options.delimiter;

  if (nonEmptyLines.length === 0) {
    return {
      headers: [],
      rows: [],
      csv: '',
      markdown: '',
      json: '[]',
      stats: {
        detectedDelimiter,
        rowCount: 0,
        columnCount: 0,
        formulaCellsNeutralized: 0,
        emptyRowsSkipped,
      },
    };
  }

  let parsedRows: string[][];
  switch (detectedDelimiter) {
    case 'tab':
      parsedRows = parseDelimitedText(normalized, '\t');
      break;
    case 'comma':
      parsedRows = parseDelimitedText(normalized, ',');
      break;
    case 'semicolon':
      parsedRows = parseDelimitedText(normalized, ';');
      break;
    case 'pipe':
      parsedRows = parsePipeLines(nonEmptyLines);
      break;
    case 'spaces':
      parsedRows = parseSpaceAlignedLines(nonEmptyLines);
      break;
  }

  // Filter empty rows and trim cells if enabled
  const cleanedRows = parsedRows
    .map((row) => (options.trimCells ? row.map((cell) => cell.trim()) : row))
    .filter((row) => row.some((cell) => cell.trim().length > 0));

  if (cleanedRows.length === 0) {
    return {
      headers: [],
      rows: [],
      csv: '',
      markdown: '',
      json: '[]',
      stats: {
        detectedDelimiter,
        rowCount: 0,
        columnCount: 0,
        formulaCellsNeutralized: 0,
        emptyRowsSkipped,
      },
    };
  }

  const columnCount = Math.max(...cleanedRows.map((row) => row.length));
  const paddedRows = cleanedRows.map((row) => {
    if (row.length === columnCount) return row;
    return [...row, ...new Array<string>(columnCount - row.length).fill('')];
  });

  const headers = options.hasHeader
    ? paddedRows[0].map((h, i) => h || `column_${i + 1}`)
    : Array.from({ length: columnCount }, (_, i) => `column_${i + 1}`);

  const dataRows = options.hasHeader ? paddedRows.slice(1) : paddedRows;
  const csvGrid = options.hasHeader ? [headers, ...dataRows] : dataRows;

  const { csv, formulaCellsNeutralized } = formatCsv(
    csvGrid,
    options.neutralizeCsvFormulas,
  );
  const markdown = formatMarkdown(
    headers,
    dataRows,
    options.markdownAlignColumns,
  );
  const json = formatJson(headers, dataRows, options.inferJsonTypes);

  return {
    headers,
    rows: dataRows,
    csv,
    markdown,
    json,
    stats: {
      detectedDelimiter,
      rowCount: dataRows.length,
      columnCount,
      formulaCellsNeutralized,
      emptyRowsSkipped,
    },
  };
}
