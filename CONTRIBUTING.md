# Contributing to scrubpaste

Thank you for helping improve `scrubpaste`. Because every feature runs strictly in browser memory on sensitive user text, contributions must uphold strict security, privacy, and testing standards.

## Development Setup

Requirements: Node.js 24+ and npm 11+.

```bash
npm install
npm run dev
```

Before opening a pull request, verify all four quality gates pass locally:

```bash
npm run validate-plugins
npm run typecheck
npm test
npm run build
```

## Security & Privacy Non-Negotiables

- **Zero network transmission:** Do not add analytics, telemetry, external font CDNs, or outbound API calls. The app ships with `connect-src 'none'` in `index.html`.
- **Safe DOM rendering:** Never use `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`.
- **Synthetic fixtures only:** Never commit real personal data, real IBANs/card numbers, or real API key prefixes in tests or samples. Construct high-entropy token fixtures dynamically in tests.

## Adding a Community Preset Plugin

Presets live in `plugins/<slug>.json` and are bundled automatically into the Studio UI via Vite JSON imports.

Each preset must follow this schema:

```json
{
  "id": "my-preset-slug",
  "name": "Human Readable Preset Name",
  "version": "1.0.0",
  "description": "Concise explanation of what this preset cleans or protects.",
  "author": "your-github-handle",
  "mode": "pdf | pii | url | table",
  "tags": ["tag-one", "tag-two"],
  "rules": {
    "textCleaner": {},
    "urlCleaner": {},
    "piiScrubber": {},
    "tableParser": {}
  }
}
```

Run `npm run validate-plugins` and `npm test` to confirm schema compliance and execution coverage.

## Style Conventions

- Keep the UI crisp, monochrome, and accessible in both Light and Dark themes (as well as RTL Urdu mode).
- Do not include emojis in source files, UI labels, SVG assets, presets, or documentation.
- Write Conventional Commits (`feat(core): ...`, `fix(pii): ...`, `test(table): ...`).
