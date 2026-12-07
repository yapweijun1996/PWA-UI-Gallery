# PWA UI Gallery

A browsable gallery of UI components for Web, PWA and AI-assisted development. Each component ships as plain
files that people can preview and copy, and that AI coding agents can read as structured data.

**Live site:** https://yapweijun1996.github.io/PWA-UI-Gallery/

## Status

This is an early draft. Be careful with the numbers on screen.

| Component | Page | HTML + CSS | React adapter | Accessibility | License |
|---|---|---|---|---|---|
| Card | `#/components/data-display/card` | runs in the gallery | NOT_RUN | NOT_RUN | PENDING |
| Button | `#/components/basic/button` | runs in the gallery | NOT_RUN | NOT_RUN | PENDING |
| Accent Color Picker | `#/components/form/accent-picker` | runs in the gallery | NOT_RUN | NOT_RUN | PENDING |
| Inline Labeled Select | `#/components/form/inline-labeled-select` | runs in the gallery | NOT_RUN | NOT_RUN | PENDING |

- The top bar and sidebar list only what exists: the published components, the categories and tags those
  components use, and the pages that work. `registry/index.json` still records the planned categories (the
  `planned` counts) as a roadmap, but the gallery does not show them.
- `NOT_RUN` means no test has been run, not that a test failed. The React adapters are not rendered anywhere yet.
- `PENDING` license means redistribution is denied until a license decision is made. No license has been chosen
  for this repository yet.
- There is **no MCP server**. The "AI Agent (MCP)" pages describe read-only tools that do not exist; today an agent
  reads the static registry files over HTTP.

## Themes

Light, dark or system, from the sun/moon menu in the top bar. The default follows the operating system, and the
choice is saved in this browser. The brand color (teal, emerald, blue, amber) is in the Theme panel of a
component page. All colors come from `css/tokens.css`. Text and background pairs on every page were scanned for
4.5:1 contrast in all 8 theme and brand combinations; that is a color check, not a full accessibility audit.

## Run it locally

No build step and no dependencies. The page loads JSON and ES modules, so it must be served over HTTP
(opening `index.html` from the file system will not work):

```
python -m http.server 8000
```

Then open http://localhost:8000.

## How it is organised

```
index.html, css/, js/          the gallery app (vanilla HTML, CSS and ES modules)
js/components/<id>.js          gallery-only code for one component: preview markup, examples, usage code
registry/index.json            index of categories, tags and published components
registry/<id>/<id>.json        full spec of one component: props, variants, examples, a11y, license, requirements
registry/<id>/<id>.css         the component's CSS (the real asset)
registry/<id>/react/<id>.tsx   React adapter (maps props to the CSS data attributes)
sw.js, manifest.webmanifest    offline support and installability
```

The registry JSON files are the single source of truth for component data. The gallery reads the same files an
agent would. Components are styled with `data-*` attributes (for example `data-variant="outline"`) and CSS custom
properties, so the CSS works without JavaScript or a framework.

### For AI agents

Start at `registry/index.json`, follow a component's `href` to its spec, then read the files listed in
`source_files`. Check `license.decision` and `lifecycle` before reusing anything: `PENDING` and `DRAFT` mean do not
redistribute yet. Nothing in the registry executes component code.

## Add a component

1. Create `registry/<id>/<id>.css`, `registry/<id>/<id>.json` and, if you have one, `registry/<id>/react/<id>.tsx`.
   If the component needs JavaScript, put it in `registry/<id>/<id>.js` as an ES module that does nothing at import
   time. In the JSON, give every prop a `default`; the gallery reads defaults from there.
2. Add an entry to `components` in `registry/index.json` (same `id`, `category`, `href`). The sidebar categories,
   their counts and the tag list are built from the published components, so nothing else needs editing.
   `category` must match an id in `categories`, which also supplies the label and icon.
3. Create `js/components/<id>.js` with a default export that has:
   `id`, `previewClass`, `previewHTML(props)`, `variantHTML(props, variant)`, `examples` (one function per example
   id in the JSON), `files(framework, props)`, `notes` (with `variantsLead`, `responsive` and `a11y` text), and
   optionally `demo`, `onPreviewClick(event)`, `exampleLayout` and `hydrate(root, props)`. The gallery calls
   `hydrate` after it puts the preview, variants or examples on the page, so a component whose markup needs
   JavaScript can start itself there. `js/components/card.js` and `button.js` are working examples; `accent-picker.js`
   shows `hydrate`.
4. Add `<link rel="stylesheet" href="registry/<id>/<id>.css">` to `index.html`.
5. Add the new files to the `SHELL` list in `sw.js` and bump `VERSION`, so offline use and updates keep working.

Example functions return the exact HTML that is both rendered and shown as source. Keep it that way, so the code on
screen is the code that runs.

## Checks and deployment

Every push to `main` runs `.github/workflows/pages.yml`: it checks the JavaScript and JSON, then publishes the site
files to GitHub Pages. The same check locally:

```
for f in js/*.js js/components/*.js registry/*/*.js sw.js; do node --input-type=module --check < "$f" || exit 1; done
```

Do not use `node --check file.js` here: it does not report syntax errors in ES module files.

## PWA notes

- The service worker precaches the app shell and then fetches network-first, so the site works offline after one
  visit. A new version waits until the user chooses **Reload**; it never takes over silently.
- Icons: `assets/icon.svg` is the source. `assets/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` and
  `apple-touch-icon.png` were rendered from the SVG files (`icon.svg`, `icon-maskable.svg`) with headless Chrome.
  Re-render them if the SVG changes.
- All paths are relative, because the site is served from the `/PWA-UI-Gallery/` sub-path.
- Top bar sections live in `TOP_NAV` in `js/views.js`. Add an entry only together with its route in `js/app.js`.
