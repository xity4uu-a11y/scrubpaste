import { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header';
import { MetricsBar } from './components/MetricsBar';
import { RuleControls } from './components/RuleControls';
import { TablePreview } from './components/TablePreview';
import { VaultPanel } from './components/VaultPanel';
import { COMMUNITY_PRESETS } from './data/presets';
import { MODE_SAMPLES, SAMPLE_AI_REPLY_FOR_RESTORE } from './data/samples';
import { type Locale, UI_STRINGS } from './i18n/strings';
import {
  applyPresetToOptions,
  cleanText,
  cleanUrlsInText,
  createDefaultStudioOptions,
  createEmptyVault,
  parseMessyTable,
  restoreScrubbedText,
  scrubPii,
} from './lib';
import type {
  PiiRestoreResult,
  StudioMode,
  TableOutputFormat,
} from './lib/types';

const MODES: readonly StudioMode[] = ['pdf', 'pii', 'url', 'table'] as const;

function downloadLocalFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function App() {
  const [mode, setMode] = useState<StudioMode>('pdf');
  const [locale, setLocale] = useState<Locale>('en');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('');
  const [options, setOptions] = useState(() => createDefaultStudioOptions());

  const [inputs, setInputs] = useState<Record<StudioMode, string>>({
    pdf: MODE_SAMPLES.pdf,
    pii: '',
    url: '',
    table: '',
  });

  const [tableFormat, setTableFormat] = useState<TableOutputFormat>('markdown');
  const [vaultCleared, setVaultCleared] = useState(false);
  const [restoreInput, setRestoreInput] = useState('');
  const [restoreResult, setRestoreResult] = useState<PiiRestoreResult | null>(
    null,
  );
  const [copiedOutput, setCopiedOutput] = useState(false);

  const strings = UI_STRINGS[locale];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dir = strings.dir;
    document.documentElement.lang = locale;
  }, [locale, strings.dir]);

  const currentInput = inputs[mode];

  const textResult = useMemo(
    () => cleanText(inputs.pdf, options.textCleaner),
    [inputs.pdf, options.textCleaner],
  );

  const piiResult = useMemo(() => {
    if (vaultCleared && !inputs.pii) {
      return {
        output: '',
        vault: createEmptyVault(),
        stats: {
          totalReplacements: 0,
          uniqueEntities: 0,
          byCategory: {
            EMAIL: 0,
            PHONE: 0,
            CNIC: 0,
            SSN: 0,
            IBAN: 0,
            CARD: 0,
            IPV4: 0,
            TOKEN: 0,
          },
        },
      };
    }
    return scrubPii(inputs.pii, options.piiScrubber);
  }, [inputs.pii, options.piiScrubber, vaultCleared]);

  const urlResult = useMemo(
    () => cleanUrlsInText(inputs.url, options.urlCleaner),
    [inputs.url, options.urlCleaner],
  );

  const tableResult = useMemo(
    () => parseMessyTable(inputs.table, options.tableParser),
    [inputs.table, options.tableParser],
  );

  const activeOutput = useMemo(() => {
    switch (mode) {
      case 'pdf':
        return textResult.output;
      case 'pii':
        return piiResult.output;
      case 'url':
        return urlResult.output;
      case 'table':
        if (tableFormat === 'csv') return tableResult.csv;
        if (tableFormat === 'json') return tableResult.json;
        return tableResult.markdown;
    }
  }, [mode, textResult, piiResult, urlResult, tableResult, tableFormat]);

  const handleInputChange = (value: string) => {
    if (mode === 'pii') {
      setVaultCleared(false);
      setRestoreResult(null);
    }
    setInputs((prev) => ({
      ...prev,
      [mode]: value,
    }));
  };

  const handleLoadSample = () => {
    if (mode === 'pii') {
      setVaultCleared(false);
      setRestoreResult(null);
    }
    setInputs((prev) => ({
      ...prev,
      [mode]: MODE_SAMPLES[mode],
    }));
  };

  const handleClear = () => {
    if (mode === 'pii') {
      setVaultCleared(true);
      setRestoreResult(null);
    }
    setInputs((prev) => ({
      ...prev,
      [mode]: '',
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (!presetId) {
      setOptions(createDefaultStudioOptions());
      return;
    }
    const preset = COMMUNITY_PRESETS.find((item) => item.id === presetId);
    if (preset) {
      setMode(preset.mode);
      setOptions(applyPresetToOptions(preset));
      if (!inputs[preset.mode]) {
        setInputs((prev) => ({
          ...prev,
          [preset.mode]: MODE_SAMPLES[preset.mode],
        }));
      }
    }
  };

  const handleCopyText = (text: string) => {
    if (!text) return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
  };

  const handleCopyOutput = () => {
    if (!activeOutput) return;
    handleCopyText(activeOutput);
    setCopiedOutput(true);
    window.setTimeout(() => setCopiedOutput(false), 1600);
  };

  const handleDownloadOutput = () => {
    if (!activeOutput) return;
    if (mode === 'table') {
      const extMap: Record<TableOutputFormat, { ext: string; mime: string }> = {
        csv: { ext: 'csv', mime: 'text/csv;charset=utf-8' },
        markdown: { ext: 'md', mime: 'text/markdown;charset=utf-8' },
        json: { ext: 'json', mime: 'application/json;charset=utf-8' },
      };
      const meta = extMap[tableFormat];
      downloadLocalFile(activeOutput, `scrubpaste-table.${meta.ext}`, meta.mime);
      return;
    }
    downloadLocalFile(
      activeOutput,
      `scrubpaste-${mode}-output.txt`,
      'text/plain;charset=utf-8',
    );
  };

  const handleRunRestore = () => {
    const result = restoreScrubbedText(restoreInput, piiResult.vault);
    setRestoreResult(result);
  };

  const handleLoadSampleReply = () => {
    if (!inputs.pii.trim()) {
      setInputs((prev) => ({
        ...prev,
        pii: MODE_SAMPLES.pii,
      }));
      setVaultCleared(false);
    }
    setRestoreInput(SAMPLE_AI_REPLY_FOR_RESTORE);
    setRestoreResult(null);
  };

  const handleClearVault = () => {
    setInputs((prev) => ({ ...prev, pii: '' }));
    setVaultCleared(true);
    setRestoreInput('');
    setRestoreResult(null);
  };

  return (
    <div className="studio-shell">
      <Header
        strings={strings}
        locale={locale}
        theme={theme}
        presets={COMMUNITY_PRESETS}
        selectedPresetId={selectedPresetId}
        onSelectPreset={handleSelectPreset}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
        }
        onToggleLocale={() =>
          setLocale((prev) => (prev === 'en' ? 'ur' : 'en'))
        }
      />

      <main className="studio-main">
        <nav className="mode-tabs" role="tablist" aria-label="Studio tools">
          {MODES.map((tabMode) => {
            const isActive = mode === tabMode;
            return (
              <button
                key={tabMode}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`mode-tab ${isActive ? 'is-active' : ''}`}
                onClick={() => setMode(tabMode)}
              >
                {strings.tabs[tabMode]}
              </button>
            );
          })}
        </nav>

        <p className="mode-description">{strings.tabDescriptions[mode]}</p>

        <MetricsBar
          mode={mode}
          strings={strings}
          textStats={textResult.stats}
          piiStats={piiResult.stats}
          urlStats={urlResult.stats}
          tableStats={tableResult.stats}
        />

        <RuleControls
          mode={mode}
          strings={strings}
          options={options}
          onUpdateOptions={(next) => {
            setSelectedPresetId('');
            setOptions(next);
          }}
          onResetRules={() => {
            setSelectedPresetId('');
            setOptions(createDefaultStudioOptions());
          }}
        />

        <section className="split-workspace" aria-label="Editor workspace">
          <div className="pane-card">
            <div className="pane-header">
              <div className="pane-title-group">
                <h2 className="pane-title">{strings.panes.inputTitle}</h2>
                <span className="char-counter mono">
                  {currentInput.length} chars
                </span>
              </div>
              <div className="panel-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleLoadSample}
                >
                  {strings.actions.loadSample}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleClear}
                  disabled={!currentInput}
                >
                  {strings.actions.clear}
                </button>
              </div>
            </div>
            <textarea
              className="editor-area"
              value={currentInput}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={strings.panes.inputPlaceholders[mode]}
              spellCheck={false}
            />
          </div>

          <div className="pane-card">
            <div className="pane-header">
              <div className="pane-title-group">
                <h2 className="pane-title">{strings.panes.outputTitle}</h2>
                {mode === 'table' && (
                  <div
                    className="segmented-control"
                    role="group"
                    aria-label="Table output format"
                  >
                    <button
                      type="button"
                      className={`segment-btn ${tableFormat === 'csv' ? 'is-active' : ''}`}
                      onClick={() => setTableFormat('csv')}
                    >
                      {strings.table.csvTab}
                    </button>
                    <button
                      type="button"
                      className={`segment-btn ${tableFormat === 'markdown' ? 'is-active' : ''}`}
                      onClick={() => setTableFormat('markdown')}
                    >
                      {strings.table.markdownTab}
                    </button>
                    <button
                      type="button"
                      className={`segment-btn ${tableFormat === 'json' ? 'is-active' : ''}`}
                      onClick={() => setTableFormat('json')}
                    >
                      {strings.table.jsonTab}
                    </button>
                  </div>
                )}
              </div>

              <div className="panel-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleCopyOutput}
                  disabled={!activeOutput}
                >
                  {copiedOutput ? strings.actions.copied : strings.actions.copy}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleDownloadOutput}
                  disabled={!activeOutput}
                >
                  {strings.actions.download}
                </button>
              </div>
            </div>
            <textarea
              className="editor-area readonly-area"
              value={activeOutput}
              placeholder={strings.panes.emptyOutput}
              readOnly
              spellCheck={false}
            />
          </div>
        </section>

        {mode === 'pii' && (
          <VaultPanel
            strings={strings}
            vault={piiResult.vault}
            restoreInput={restoreInput}
            restoreResult={restoreResult}
            onChangeRestoreInput={(val) => {
              setRestoreInput(val);
              setRestoreResult(null);
            }}
            onRunRestore={handleRunRestore}
            onLoadSampleReply={handleLoadSampleReply}
            onClearVault={handleClearVault}
            onCopyText={handleCopyText}
          />
        )}

        {mode === 'url' && urlResult.records.length > 0 && (
          <section className="panel-card" aria-label="Cleaned URL details">
            <div className="panel-header">
              <h2 className="panel-title">
                {strings.metrics.urlsCleaned} ({urlResult.stats.urlsModified}/
                {urlResult.stats.urlsFound})
              </h2>
            </div>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Cleaned URL</th>
                    <th>Removed Parameters</th>
                  </tr>
                </thead>
                <tbody>
                  {urlResult.records.map((record, idx) => (
                    <tr key={`${record.original}-${idx}`}>
                      <td className="mono url-cell">{record.cleaned}</td>
                      <td>
                        {record.removedParams.length === 0 ? (
                          <span className="status-pill status-pass">Clean</span>
                        ) : (
                          <div className="chip-list">
                            {record.removedParams.map((param, pIdx) => (
                              <span
                                key={`${param}-${pIdx}`}
                                className="code-chip"
                              >
                                {param}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {mode === 'table' && (
          <TablePreview strings={strings} result={tableResult} />
        )}
      </main>

      <footer className="studio-footer">
        <p>{strings.footerNote}</p>
      </footer>
    </div>
  );
}
export default App;
