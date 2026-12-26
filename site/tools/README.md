# Tools

Every tool lives in exactly one folder, `site/tools/<slug>/`. The folder name is the URL
(`https://tools.timodenk.com/<slug>`). Adding a tool means adding a folder; the build discovers it.

| File | Required | Purpose |
| --- | --- | --- |
| `tool.json` | yes | Metadata: `title`, `description`, `category` (see `CATEGORIES` in `site/registry.js`), `keywords`, optional `info` (trusted HTML for "About this tool"), `readMore` (URL), `seeAlso` (slugs), `vendor` (libraries, see `VENDOR` in `site/registry.js`). |
| `tool.html` | yes | The tool's markup. It is inserted into the page inside `<section class="tool" id="tool">`, below the title and description. |
| `main.js` | yes | ES module loaded at the end of the page. Wires the UI to the logic. |
| `logic.js` | recommended | Pure functions without DOM access, importable from Node for tests. |
| `logic.test.js` | recommended | Unit tests (`node:test`), run with `npm test`. |
| `tool.spec.js` | recommended | Browser tests (Playwright), run with `npm run e2e`. |
| `style.css` | optional | Tool-specific styles, linked automatically when present. |
| anything else | optional | Extra modules, workers, images, audio. Served at `/tools/<slug>/…`. |

`tool.json`, `tool.html`, `*.test.js` and `*.spec.js` are not copied to the output.

## Conventions

- **Imports are relative** (`../../assets/js/ui.js`) so the same module works in the browser and in Node.
- **Shared code** lives in `site/assets/js/`:
  - `ui.js`: `$`, `$$`, `el()`, `onInput()`, `setNotice()`, `debounce()`, `copyButton()`, `wireCopyButtons()`, `store` (localStorage), `createHistory()` (the converters' history table), `escapeHtml()`.
  - `interpolation-core.js` / `interpolation-ui.js`: everything the interpolation tools share.
  A tool page's "Source code" section links the tool folder and every shared module it imports.
- **Never build HTML from user input.** Use `textContent` / `el()`, or `escapeHtml()`.
- **React to `input`, not `keyup`**, so pasting, autofill, mobile keyboards and number spinners work. `onInput()` does that.
- **Everything runs in the browser.** No servers, no third-party requests, no cookies. Settings and history may persist in `localStorage` (via `store`).
- **Styling** uses the classes in `site/assets/css/site.css`; check there before adding CSS:
  - layout: `.row` (flex, wraps), `.stack`, `.grid-2`, `.grow`, `.mt`, `.mb`, `.center`
  - forms: `.field` (label + control), `.input-group` with `.addon` children, `.check` (checkbox label), `.hint`
  - buttons: `.btn`, `.btn.primary`, `.btn.ghost`, `.btn.small`, `.btn.large`, `.btn-group`, `aria-pressed="true"` for toggles
  - output: `.result` (big answer), `.output-box` (pre-wrapped text, add `.mono`), `.stat-grid` > `.stat` > `.stat-value` + `.stat-label`, `.table` (inside `.table-wrap`), `.swatch`, `.notice` (`.warn`, `.error`, `.success`), `.math-output`, `.graph`
  - Colors come from CSS variables (`--brand`, `--text`, `--muted`, `--border`, `--surface`, `--surface-2`, ...) so dark mode works automatically.
- **Accessibility**: every control has a label (visible, or `aria-label`), live results get `aria-live="polite"`, and keyboard use works.
- **Mobile**: nothing may overflow horizontally at 412px width (checked by `tests/e2e/site.spec.js`).

## Commands

```sh
npm run serve          # build into dist/ and serve on http://localhost:8080
npm test               # unit tests (site/**/*.test.js)
npm run e2e            # build and run all browser tests
DIST_DIR=dist-x PORT=4800 PW_OUTPUT=test-results-x npx playwright test site/tools/<slug>   # test one tool against a separate build
```
