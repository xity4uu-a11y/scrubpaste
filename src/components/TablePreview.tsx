import type { UiStrings } from '../i18n/strings';
import type { TableParseResult } from '../lib/types';

interface TablePreviewProps {
  strings: UiStrings;
  result: TableParseResult;
}

export function TablePreview({ strings, result }: TablePreviewProps) {
  if (result.headers.length === 0) {
    return (
      <section className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">{strings.table.previewTitle}</h2>
        </div>
        <p className="empty-state">{strings.table.emptyPreview}</p>
      </section>
    );
  }

  return (
    <section className="panel-card" aria-label={strings.table.previewTitle}>
      <div className="panel-header">
        <div className="brand-row">
          <h2 className="panel-title">{strings.table.previewTitle}</h2>
          <span className="code-chip">
            {result.stats.detectedDelimiter.toUpperCase()}
          </span>
          {result.stats.formulaCellsNeutralized > 0 && (
            <span className="status-pill status-warn">
              {result.stats.formulaCellsNeutralized} {strings.table.owaspProtected}
            </span>
          )}
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {result.headers.map((header, idx) => (
                <th key={`${header}-${idx}`}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, rowIdx) => (
              <tr key={`row-${rowIdx}`}>
                {row.map((cell, colIdx) => (
                  <td key={`cell-${rowIdx}-${colIdx}`} className="mono">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
