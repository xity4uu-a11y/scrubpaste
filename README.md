![scrubpaste banner](./assets/banner.svg)

# scrubpaste

**100% browser-local workspace for fixing broken PDF copy-paste formatting, reversibly scrubbing PII before pasting into AI chats, stripping tracking parameters from links, and turning messy copied tables into clean CSV, Markdown, or JSON.**

Every single operation runs strictly in your browser memory (`0 bytes uploaded`). There is no backend, no analytics script, and `index.html` ships with a strict Content Security Policy (`connect-src 'none'`) that blocks outbound requests at the browser level.

---

## Why I Built This

If you read research papers, draft technical notes, or use LLM assistants daily, you probably repeat the same four frustrating clipboard chores dozens of times a week:

1. **Broken PDF excerpts:** Copying two paragraphs from a two-column PDF leaves hard line breaks mid-sentence, split words like `implemen-\ntation`, Unicode ligatures (`ﬁ`, `ﬂ`, `ﬀ`, `ﬃ`), smart quotes, and invisible zero-width junk (`U+200B`, `U+FEFF`, `U+00AD`) that quietly break searches and diff tools.
2. **Private data in AI prompts:** Before pasting an email thread, invoice, bank ticket, or debug log into an AI chat, you have to manually find and replace email addresses, phone numbers (`+92 3xx...`, `03xx-...`, `+1 ...`), Pakistani CNICs, US SSNs, IBANs, card numbers, IPs, and bearer tokens -- and then manually put the real values back into the AI's reply.
3. **Bloated tracking URLs:** Sharing a paper, doc link, or post drags along `utm_*`, `fbclid`, `gclid`, `igsh`, `si`, `mc_cid`, `ref`, and `yclid` query strings.
4. **Messy copied tables:** Highlighting a table inside a PDF, spreadsheet, or Markdown file rarely pastes cleanly into GitHub Markdown, RFC 4180 CSV, or JSON -- and raw CSV exports can carry spreadsheet formula injection (`=`, `+`, `-`, `@`).

`scrubpaste` puts all four deterministic engines into one fast, offline split-pane studio with toggleable rules, live metrics, and an English / Urdu (`اردو`) interface toggle.

![scrubpaste studio interface](./assets/demo-studio.svg)

---

## Core Capabilities

### 1. PDF & Web Copy-Paste Repair (`src/lib/textCleaner.ts`)
- Rejoins mid-sentence line wraps while preserving real paragraph breaks, ALL-CAPS / numbered / Markdown headings, callouts, and bullet lists (including wrapped bullet continuations).
- Rejoins hyphenated line-end word breaks across ASCII `-`, Unicode hyphen `U+2010`, and non-breaking hyphen `U+2011` (`implemen-\ntation` -> `implementation`).
- Normalizes PDF ligatures (`ﬁ` -> `fi`, `ﬂ` -> `fl`, `ﬀ` -> `ff`, `ﬃ` -> `ffi`, `ﬄ` -> `ffl`, `ﬅ` -> `ft`, `ﬆ` -> `st`), smart quotes, typographic dashes, ellipses, and non-breaking spaces.
- Strips invisible copy-paste junk (`U+200B`, `U+200D`, `U+FEFF`, `U+00AD`, `U+2060`, `U+180E`) and reports an exact per-codepoint removal count.
- Optionally strips URL tracking parameters embedded inside the cleaned prose.

### 2. Reversible Local PII & Secret Scrubber (`src/lib/piiScrubber.ts`)
- Single-pass priority-resolved span scanner replacing sensitive entities with deterministic placeholders:
  - `[EMAIL_1]` -- Email addresses
  - `[PHONE_1]` -- International, North American, and Pakistani/South-Asian phone numbers (`+92 3xx...`, `03xx-xxxxxxx`, `+91...`, `+1 (xxx)...`)
  - `[CNIC_1]` -- Pakistani CNIC (`XXXXX-XXXXXXX-X`)
  - `[SSN_1]` -- US SSN (`XXX-XX-XXXX`) with SSA area/group/serial validation
  - `[IBAN_1]` -- International IBANs (`PK`, `GB`, `DE`, `FR`, `AE`, `SA`, etc.) verified with ISO 7064 Mod-97-10 checksum
  - `[CARD_1]` -- Payment card numbers strictly verified with the Luhn checksum
  - `[IPV4_1]` -- Valid IPv4 addresses (excluding software version strings like `v1.0.2.3`)
  - `[TOKEN_1]` -- High-entropy `Bearer` tokens, named key-value secrets (`api_key=...`), compact JWT shapes, and opaque tokens evaluated via Shannon entropy
- **Deterministic deduplication:** Repeated entities reuse the same placeholder (`[EMAIL_1]`) so an AI assistant keeps full structural context.
- **1-Click Local Restore (`restoreScrubbedText`):** Paste the AI's reply containing `[EMAIL_1]`, `[CNIC_1]`, or `[IBAN_1]` into the **Restore AI Response Locally** panel and swap every original value back from browser RAM in one click.

### 3. URL Tracker Cleaner (`src/lib/urlCleaner.ts`)
- Strips `utm_*` campaign tags plus 70+ ad, social, and newsletter click parameters (`fbclid`, `gclid`, `dclid`, `gbraid`, `wbraid`, `mc_cid`, `mc_eid`, `igsh`, `si`, `ref`, `yclid`, `msclkid`, `ttclid`, etc.).
- Keeps legitimate query parameters (`?v=`, `?page=`, `?id=`, `?q=`), respects balanced parentheses inside Wikipedia URLs, and handles trailing prose punctuation cleanly.
- Supports custom parameter strip lists, canonical query sorting, and optional `#hash` fragment retention.

### 4. Messy Table -> CSV / Markdown / JSON (`src/lib/tableParser.ts`)
- Auto-detects tab-separated (Excel/Google Sheets), pipe-separated (Markdown/ASCII), comma-separated (RFC 4180), semicolon-separated, and multi-space-aligned PDF tables.
- Uses a vertical whitespace-gutter detector for fixed-width PDF tables so empty middle cells stay in their proper columns instead of shifting left.
- Exports:
  - **RFC 4180 CSV** with **OWASP CSV formula injection neutralization** enabled by default (safely prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` cells with a single quote).
  - **Aligned GitHub-Flavored Markdown** with padded column widths and escaped internal pipes (`\|`).
  - **Formatted JSON** array of objects with duplicate-safe keys and smart type inference (numbers and booleans converted while leading-zero identifiers like phone codes stay strings).

---

## Community Preset Plugins (`plugins/`)

`scrubpaste` bundles 5 validated JSON presets directly into the Studio preset picker:

| Preset File | Mode | Purpose |
| --- | --- | --- |
| `plugins/academic-pdf-cleanup.json` | `pdf` | Rejoins two-column PDF wraps, hyphenations, ligatures, hidden chars, and citation trackers. |
| `plugins/ai-chat-privacy-shield.json` | `pii` | Full 8-category reversible masking shield with strict Mod-97 IBAN and Luhn card validation. |
| `plugins/south-asia-id-masker.json` | `pii` | Focused CNIC, `+92`/`03xx` phone, PK IBAN, card, email, and token masking for South Asian records. |
| `plugins/clean-markdown-tables.json` | `table` | Auto-detects messy tables and exports aligned GFM Markdown + OWASP-safe CSV. |
| `plugins/link-tracker-stripper.json` | `url` | Strips UTM, social, click IDs, and custom affiliate tags while sorting clean parameters. |

Validate all presets at any time:

```bash
npm run validate-plugins
```

---

## Architecture

```text
scrubpaste/
├── assets/                    # Monochrome architectural SVG visuals
├── ci/ci.yml                  # CI pipeline definition
├── plugins/                   # 5 validated community preset JSON files
├── scripts/
│   └── validate-plugins.mjs   # Strict JSON preset schema & zero-emoji validator
├── src/
│   ├── components/            # Header, MetricsBar, RuleControls, VaultPanel, TablePreview
│   ├── data/                  # 1-click samples & Vite JSON preset loader
│   ├── i18n/                  # English & Urdu (RTL) UI string tables
│   ├── lib/
│   │   ├── textCleaner.ts     # PDF line-wrap, hyphenation, ligature & hidden-char engine
│   │   ├── piiScrubber.ts     # Span-based PII/secret scanner & reversible RAM vault
│   │   ├── urlCleaner.ts      # Tracking parameter stripper
│   │   ├── tableParser.ts     # Multi-format table parser + OWASP CSV/MD/JSON exporters
│   │   ├── pipeline.ts        # Preset application & orchestration
│   │   └── types.ts           # Shared TypeScript interfaces
│   ├── App.tsx                # Split-pane Studio workspace
│   └── styles.css             # Minimalist Light/Dark monochrome design system
├── tests/                     # Vitest unit, schema & end-to-end workflow suite
├── Dockerfile                 # Multi-stage Node 24 -> Nginx static image
└── vite.config.ts             # Static build config with relative base ('./')
```

---

## Getting Started

### Local Development

```bash
npm install
npm run dev
```

### Verification & Production Build

```bash
npm run validate-plugins
npm run typecheck
npm test
npm run build
```

The production build outputs static files in `dist/` using relative `./assets/` paths so it can be served from any static host, local directory, or internal mirror.

### Docker (Self-Hosted Offline Static Bundle)

```bash
docker build -t scrubpaste:1.0.0 .
docker run --rm -p 8080:80 scrubpaste:1.0.0
```

---

## Security & Privacy Model

- **Zero network exfiltration:** Enforced via `<meta http-equiv="Content-Security-Policy" content="... connect-src 'none'; form-action 'none';">`.
- **Zero persistent secret storage:** The reversible PII vault exists strictly in transient React memory and disappears on tab reload or clicking **Clear Vault**.
- **Zero unsafe DOM sinks:** No `dangerouslySetInnerHTML`, no `innerHTML`, and no dynamic `eval`.
- **OWASP CSV neutralization:** Spreadsheet formula payloads (`=`, `+`, `-`, `@`, tab, CR) are neutralized on export by default.

---

## License

MIT -- see [LICENSE](./LICENSE).
