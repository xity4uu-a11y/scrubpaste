import type { UiStrings } from '../i18n/strings';
import type {
  PiiScrubStats,
  StudioMode,
  TableParseStats,
  TextCleanStats,
  UrlCleanStats,
} from '../lib/types';

interface MetricItem {
  label: string;
  value: string;
  tone?: 'neutral' | 'pass' | 'warn';
}

interface MetricsBarProps {
  mode: StudioMode;
  strings: UiStrings;
  textStats: TextCleanStats;
  piiStats: PiiScrubStats;
  urlStats: UrlCleanStats;
  tableStats: TableParseStats;
}

export function MetricsBar({
  mode,
  strings,
  textStats,
  piiStats,
  urlStats,
  tableStats,
}: MetricsBarProps) {
  const items: MetricItem[] = [];

  if (mode === 'pdf') {
    const delta = textStats.originalLength - textStats.cleanedLength;
    items.push(
      {
        label: strings.metrics.charsCleaned,
        value: delta >= 0 ? `-${delta}` : `+${Math.abs(delta)}`,
        tone: delta > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.lineWrapsJoined,
        value: String(textStats.lineWrapsJoined),
        tone: textStats.lineWrapsJoined > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.hyphenationsFixed,
        value: String(textStats.hyphenationsRejoined),
        tone: textStats.hyphenationsRejoined > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.hiddenCharsStripped,
        value: String(textStats.hiddenCharsRemoved),
        tone: textStats.hiddenCharsRemoved > 0 ? 'warn' : 'neutral',
      },
      {
        label: strings.metrics.ligaturesFixed,
        value: String(textStats.ligaturesNormalized),
        tone: textStats.ligaturesNormalized > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.trackersStripped,
        value: String(textStats.trackersRemoved),
        tone: textStats.trackersRemoved > 0 ? 'warn' : 'neutral',
      },
    );
  } else if (mode === 'pii') {
    items.push(
      {
        label: strings.metrics.piiMasked,
        value: String(piiStats.totalReplacements),
        tone: piiStats.totalReplacements > 0 ? 'warn' : 'neutral',
      },
      {
        label: strings.metrics.uniqueVaultKeys,
        value: String(piiStats.uniqueEntities),
        tone: piiStats.uniqueEntities > 0 ? 'pass' : 'neutral',
      },
    );
    for (const [category, count] of Object.entries(piiStats.byCategory)) {
      if (count > 0) {
        items.push({
          label: category,
          value: String(count),
          tone: 'neutral',
        });
      }
    }
  } else if (mode === 'url') {
    items.push(
      {
        label: strings.metrics.urlsCleaned,
        value: `${urlStats.urlsModified} / ${urlStats.urlsFound}`,
        tone: urlStats.urlsModified > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.trackersStripped,
        value: String(urlStats.paramsRemoved),
        tone: urlStats.paramsRemoved > 0 ? 'warn' : 'neutral',
      },
    );
  } else if (mode === 'table') {
    items.push(
      {
        label: strings.metrics.detectedFormat,
        value: tableStats.detectedDelimiter.toUpperCase(),
        tone: 'neutral',
      },
      {
        label: strings.metrics.tableSize,
        value: `${tableStats.rowCount} x ${tableStats.columnCount}`,
        tone: tableStats.rowCount > 0 ? 'pass' : 'neutral',
      },
      {
        label: strings.metrics.formulasNeutralized,
        value: String(tableStats.formulaCellsNeutralized),
        tone: tableStats.formulaCellsNeutralized > 0 ? 'warn' : 'neutral',
      },
    );
  }

  return (
    <section className="metrics-bar" aria-label="Live processing metrics">
      <div className="metrics-grid">
        {items.map((item) => (
          <div key={item.label} className="metric-cell">
            <span className="metric-label">{item.label}</span>
            <span className={`metric-value tone-${item.tone ?? 'neutral'}`}>
              {item.value}
            </span>
          </div>
        ))}
      </div>

      {mode === 'pdf' && textStats.hiddenCharDetails.length > 0 && (
        <div className="hidden-breakdown">
          {textStats.hiddenCharDetails.map((detail) => (
            <span key={detail.codePoint} className="code-chip">
              {detail.codePoint} ({detail.label}): {detail.count}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
