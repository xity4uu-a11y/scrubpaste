import { useState } from 'react';
import type { UiStrings } from '../i18n/strings';
import type { PiiRestoreResult, PiiVault } from '../lib/types';

interface VaultPanelProps {
  strings: UiStrings;
  vault: PiiVault;
  restoreInput: string;
  restoreResult: PiiRestoreResult | null;
  onChangeRestoreInput: (value: string) => void;
  onRunRestore: () => void;
  onLoadSampleReply: () => void;
  onClearVault: () => void;
  onCopyText: (value: string) => void;
}

function maskOriginal(value: string): string {
  if (value.length <= 4) {
    return '*'.repeat(value.length);
  }
  const head = value.slice(0, 2);
  const tail = value.slice(-2);
  const middleLen = Math.min(10, Math.max(3, value.length - 4));
  return `${head}${'*'.repeat(middleLen)}${tail}`;
}

export function VaultPanel({
  strings,
  vault,
  restoreInput,
  restoreResult,
  onChangeRestoreInput,
  onRunRestore,
  onLoadSampleReply,
  onClearVault,
  onCopyText,
}: VaultPanelProps) {
  const [revealValues, setRevealValues] = useState(false);
  const [copiedRestored, setCopiedRestored] = useState(false);

  const handleCopyRestored = () => {
    if (!restoreResult?.output) return;
    onCopyText(restoreResult.output);
    setCopiedRestored(true);
    window.setTimeout(() => setCopiedRestored(false), 1600);
  };

  return (
    <section className="vault-section" aria-label={strings.vault.title}>
      <div className="vault-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">{strings.vault.title}</h2>
              <p className="panel-subtitle">{strings.vault.subtitle}</p>
            </div>
            <div className="panel-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRevealValues((prev) => !prev)}
                disabled={vault.entries.length === 0}
              >
                {revealValues
                  ? strings.actions.maskValues
                  : strings.actions.revealValues}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClearVault}
                disabled={vault.entries.length === 0}
              >
                {strings.actions.clearVault}
              </button>
            </div>
          </div>

          {vault.entries.length === 0 ? (
            <p className="empty-state">{strings.vault.empty}</p>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>{strings.vault.placeholderCol}</th>
                    <th>{strings.vault.categoryCol}</th>
                    <th>{strings.vault.originalCol}</th>
                    <th>{strings.vault.hitsCol}</th>
                  </tr>
                </thead>
                <tbody>
                  {vault.entries.map((entry) => (
                    <tr key={entry.placeholder}>
                      <td className="mono">{entry.placeholder}</td>
                      <td>
                        <span className="code-chip">{entry.category}</span>
                      </td>
                      <td className="mono">
                        {revealValues
                          ? entry.original
                          : maskOriginal(entry.original)}
                      </td>
                      <td className="mono">{entry.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h2 className="panel-title">{strings.vault.restoreTitle}</h2>
              <p className="panel-subtitle">{strings.vault.restoreSubtitle}</p>
            </div>
            <div className="panel-actions">
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onLoadSampleReply}
              >
                {strings.actions.loadSampleReply}
              </button>
            </div>
          </div>

          <textarea
            className="editor-area compact-area"
            value={restoreInput}
            onChange={(e) => onChangeRestoreInput(e.target.value)}
            placeholder={strings.vault.restoreInputPlaceholder}
            spellCheck={false}
          />

          <div className="restore-action-bar">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onRunRestore}
              disabled={!restoreInput.trim() || vault.entries.length === 0}
            >
              {strings.actions.restoreOriginal}
            </button>

            {restoreResult && (
              <span className="status-pill status-pass">
                {restoreResult.restoredCount} {strings.vault.restoredBadge}
              </span>
            )}
          </div>

          {restoreResult && (
            <div className="restore-output-wrap">
              <div className="restore-output-header">
                <span className="section-kicker">
                  {strings.vault.restoreOutputLabel}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleCopyRestored}
                >
                  {copiedRestored ? strings.actions.copied : strings.actions.copy}
                </button>
              </div>
              <textarea
                className="editor-area compact-area readonly-area"
                value={restoreResult.output}
                readOnly
                spellCheck={false}
              />
              {restoreResult.unresolvedPlaceholders.length > 0 && (
                <p className="unresolved-warning">
                  {strings.vault.unresolvedNote}{' '}
                  <span className="mono">
                    {restoreResult.unresolvedPlaceholders.join(', ')}
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
