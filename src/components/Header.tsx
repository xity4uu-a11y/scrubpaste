import type { Locale, UiStrings } from '../i18n/strings';
import type { PluginPreset } from '../lib/types';

interface HeaderProps {
  strings: UiStrings;
  locale: Locale;
  theme: 'light' | 'dark';
  presets: PluginPreset[];
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onToggleTheme: () => void;
  onToggleLocale: () => void;
}

export function Header({
  strings,
  locale,
  theme,
  presets,
  selectedPresetId,
  onSelectPreset,
  onToggleTheme,
  onToggleLocale,
}: HeaderProps) {
  return (
    <header className="studio-header">
      <div className="header-brand">
        <div className="brand-row">
          <span className="brand-mark" aria-hidden="true">
            sp
          </span>
          <h1 className="brand-title">scrubpaste</h1>
          <span className="status-pill status-pass">{strings.localBadge}</span>
        </div>
        <p className="brand-subtitle">{strings.brandTagline}</p>
      </div>

      <div className="header-controls">
        {presets.length > 0 && (
          <label className="preset-picker">
            <span className="control-label">{strings.presetLabel}</span>
            <select
              className="select-input"
              value={selectedPresetId}
              onChange={(e) => onSelectPreset(e.target.value)}
              aria-label={strings.presetLabel}
            >
              <option value="">{strings.presetNone}</option>
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.name}
                </option>
              ))}
            </select>
          </label>
        )}

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleLocale}
          aria-label={locale === 'en' ? 'Switch to Urdu' : 'Switch to English'}
        >
          {strings.langToggle}
        </button>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleTheme}
          aria-label={
            theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'
          }
        >
          {theme === 'light' ? strings.themeDark : strings.themeLight}
        </button>
      </div>
    </header>
  );
}
