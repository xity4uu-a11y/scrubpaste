import type { UiStrings } from '../i18n/strings';
import { ALL_PII_CATEGORIES } from '../lib/piiScrubber';
import type { StudioOptionsState } from '../lib/pipeline';
import type { PiiCategory, StudioMode, TableDelimiter } from '../lib/types';

interface RuleControlsProps {
  mode: StudioMode;
  strings: UiStrings;
  options: StudioOptionsState;
  onUpdateOptions: (next: StudioOptionsState) => void;
  onResetRules: () => void;
}

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}

function ToggleSwitch({ checked, label, onChange }: ToggleSwitchProps) {
  return (
    <label className="rule-toggle">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
      <span className="toggle-label">{label}</span>
    </label>
  );
}

export function RuleControls({
  mode,
  strings,
  options,
  onUpdateOptions,
  onResetRules,
}: RuleControlsProps) {
  const setTextRule = (
    key: keyof StudioOptionsState['textCleaner'],
    value: boolean,
  ) => {
    onUpdateOptions({
      ...options,
      textCleaner: {
        ...options.textCleaner,
        [key]: value,
      },
    });
  };

  const setPiiCategory = (category: PiiCategory, value: boolean) => {
    onUpdateOptions({
      ...options,
      piiScrubber: {
        ...options.piiScrubber,
        categories: {
          ...options.piiScrubber.categories,
          [category]: value,
        },
      },
    });
  };

  const setUrlRule = (
    key: 'stripKnownTrackers' | 'stripUtmParams' | 'sortQueryParams' | 'preserveHash',
    value: boolean,
  ) => {
    onUpdateOptions({
      ...options,
      urlCleaner: {
        ...options.urlCleaner,
        [key]: value,
      },
    });
  };

  const setTableBool = (
    key:
      | 'hasHeader'
      | 'trimCells'
      | 'neutralizeCsvFormulas'
      | 'inferJsonTypes'
      | 'markdownAlignColumns',
    value: boolean,
  ) => {
    onUpdateOptions({
      ...options,
      tableParser: {
        ...options.tableParser,
        [key]: value,
      },
    });
  };

  return (
    <section className="rules-panel" aria-label={strings.rules.sectionTitle}>
      <div className="rules-header">
        <span className="section-kicker">{strings.rules.sectionTitle}</span>
        <button type="button" className="btn btn-text" onClick={onResetRules}>
          {strings.actions.resetRules}
        </button>
      </div>

      {mode === 'pdf' && (
        <div className="rules-grid">
          <ToggleSwitch
            checked={options.textCleaner.rejoinLineWraps}
            label={strings.rules.rejoinLineWraps}
            onChange={(v) => setTextRule('rejoinLineWraps', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.rejoinHyphenation}
            label={strings.rules.rejoinHyphenation}
            onChange={(v) => setTextRule('rejoinHyphenation', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.normalizeLigatures}
            label={strings.rules.normalizeLigatures}
            onChange={(v) => setTextRule('normalizeLigatures', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.normalizeQuotesAndDashes}
            label={strings.rules.normalizeQuotesAndDashes}
            onChange={(v) => setTextRule('normalizeQuotesAndDashes', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.stripHiddenChars}
            label={strings.rules.stripHiddenChars}
            onChange={(v) => setTextRule('stripHiddenChars', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.collapseExtraSpaces}
            label={strings.rules.collapseExtraSpaces}
            onChange={(v) => setTextRule('collapseExtraSpaces', v)}
          />
          <ToggleSwitch
            checked={options.textCleaner.stripUrlTrackers}
            label={strings.rules.stripUrlTrackers}
            onChange={(v) => setTextRule('stripUrlTrackers', v)}
          />
        </div>
      )}

      {mode === 'pii' && (
        <div className="rules-stack">
          <div className="rules-grid">
            {ALL_PII_CATEGORIES.map((category) => (
              <ToggleSwitch
                key={category}
                checked={options.piiScrubber.categories[category]}
                label={category}
                onChange={(v) => setPiiCategory(category, v)}
              />
            ))}
          </div>
          <div className="rules-divider" />
          <div className="rules-grid">
            <ToggleSwitch
              checked={options.piiScrubber.strictIbanChecksum}
              label={strings.rules.strictIbanChecksum}
              onChange={(v) =>
                onUpdateOptions({
                  ...options,
                  piiScrubber: {
                    ...options.piiScrubber,
                    strictIbanChecksum: v,
                  },
                })
              }
            />
            <ToggleSwitch
              checked={options.piiScrubber.strictLuhnCheck}
              label={strings.rules.strictLuhnCheck}
              onChange={(v) =>
                onUpdateOptions({
                  ...options,
                  piiScrubber: {
                    ...options.piiScrubber,
                    strictLuhnCheck: v,
                  },
                })
              }
            />
          </div>
        </div>
      )}

      {mode === 'url' && (
        <div className="rules-grid">
          <ToggleSwitch
            checked={options.urlCleaner.stripUtmParams}
            label={strings.rules.stripUtmParams}
            onChange={(v) => setUrlRule('stripUtmParams', v)}
          />
          <ToggleSwitch
            checked={options.urlCleaner.stripKnownTrackers}
            label={strings.rules.stripKnownTrackers}
            onChange={(v) => setUrlRule('stripKnownTrackers', v)}
          />
          <ToggleSwitch
            checked={options.urlCleaner.sortQueryParams}
            label={strings.rules.sortQueryParams}
            onChange={(v) => setUrlRule('sortQueryParams', v)}
          />
          <ToggleSwitch
            checked={options.urlCleaner.preserveHash}
            label={strings.rules.preserveHash}
            onChange={(v) => setUrlRule('preserveHash', v)}
          />
        </div>
      )}

      {mode === 'table' && (
        <div className="rules-grid">
          <label className="inline-select">
            <span className="control-label">{strings.rules.delimiter}</span>
            <select
              className="select-input"
              value={options.tableParser.delimiter}
              onChange={(e) =>
                onUpdateOptions({
                  ...options,
                  tableParser: {
                    ...options.tableParser,
                    delimiter: e.target.value as TableDelimiter,
                  },
                })
              }
            >
              <option value="auto">{strings.rules.delimiterOptions.auto}</option>
              <option value="tab">{strings.rules.delimiterOptions.tab}</option>
              <option value="pipe">{strings.rules.delimiterOptions.pipe}</option>
              <option value="comma">{strings.rules.delimiterOptions.comma}</option>
              <option value="semicolon">
                {strings.rules.delimiterOptions.semicolon}
              </option>
              <option value="spaces">
                {strings.rules.delimiterOptions.spaces}
              </option>
            </select>
          </label>

          <ToggleSwitch
            checked={options.tableParser.hasHeader}
            label={strings.rules.hasHeader}
            onChange={(v) => setTableBool('hasHeader', v)}
          />
          <ToggleSwitch
            checked={options.tableParser.trimCells}
            label={strings.rules.trimCells}
            onChange={(v) => setTableBool('trimCells', v)}
          />
          <ToggleSwitch
            checked={options.tableParser.neutralizeCsvFormulas}
            label={strings.rules.neutralizeCsvFormulas}
            onChange={(v) => setTableBool('neutralizeCsvFormulas', v)}
          />
          <ToggleSwitch
            checked={options.tableParser.markdownAlignColumns}
            label={strings.rules.markdownAlignColumns}
            onChange={(v) => setTableBool('markdownAlignColumns', v)}
          />
          <ToggleSwitch
            checked={options.tableParser.inferJsonTypes}
            label={strings.rules.inferJsonTypes}
            onChange={(v) => setTableBool('inferJsonTypes', v)}
          />
        </div>
      )}
    </section>
  );
}
