// View renderers. Each returns/places HTML for the <main> area.
import { esc, icon, toast, copyText, download, openText, initPopover, initTablist } from "./ui.js";
import { highlight } from "./highlight.js";
import { getJSON, getText } from "./registry.js";
import { state, save, DEFAULT_PROPS } from "./state.js";
import { BRANDS, getThemePref, getBrand, setThemePref, setBrand, contrastRatio, token } from "./theme.js";
import { EXAMPLE_RENDERERS, FEATURE_KEYS, mediaCard, metricCard, pricingCard, featureCard, reactUsage, htmlUsage } from "./examples.js";

let selectMainTab = () => {};
let themeHandler = null;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* =========================================================
   Shared pieces
   ========================================================= */
export const TOP_NAV = [
  { id: "components", label: "Components", icon: "grid", href: "#/components/data-display/card" },
  { id: "pages", label: "Pages", icon: "file", href: "#/pages" },
  { id: "design-system", label: "Design System", icon: "palette", href: "#/design-system" },
  { id: "playground", label: "Playground", icon: "play", href: "#/playground" },
  { id: "mcp", label: "AI Agent (MCP)", icon: "bot", href: "#/mcp" },
  { id: "docs", label: "Docs", icon: "book", href: "#/docs" },
];

export function topNavHTML(section) {
  return TOP_NAV.map(
    (n) =>
      `<a class="topnav__link" href="${n.href}"${n.id === section ? ' aria-current="page"' : ""}>${icon(n.icon)}<span>${esc(n.label)}</span></a>`
  ).join("");
}

export function sidebarHTML(index, route, tagsExpanded) {
  const published = index.components.length;
  const catId = route.category || null;
  const allActive = route.section === "components" && !catId;
  const cats = index.categories
    .map(
      (c) => `<li><a class="side-link" href="#/components/${c.id}"${catId === c.id ? ' aria-current="page"' : ""}>
        ${icon(c.icon)}<span class="side-link__label">${esc(c.label)}</span>
        <span class="count"><span class="visually-hidden">planned: </span>${c.planned}</span></a></li>`
    )
    .join("");
  const shown = tagsExpanded ? index.tags : index.tags.slice(0, 8);
  const more = index.tags.length > 8;
  return `
    <div class="side-card">
      <span class="side-card__icon">${icon("layers")}</span>
      <div><strong>UI Components</strong><small>${index.total_planned} planned · ${published} published</small></div>
    </div>
    <nav aria-label="Component categories">
      <ul class="side-list">
        <li><a class="side-link" href="#/components"${allActive ? ' aria-current="page"' : ""}>${icon("grid")}<span class="side-link__label">All Components</span>
          <span class="count"><span class="visually-hidden">planned: </span>${index.total_planned}</span></a></li>
        ${cats}
      </ul>
    </nav>
    <h2 class="side-h">Tags</h2>
    <ul class="tag-cloud">
      ${shown.map((t) => `<li><a class="chip" href="#/tag/${encodeURIComponent(t)}"${route.tag === t ? ' aria-current="page"' : ""}>${esc(t)}</a></li>`).join("")}
      ${more ? `<li><button type="button" class="chip" data-tag-more aria-expanded="${tagsExpanded}" aria-label="${tagsExpanded ? "Show fewer tags" : "Show all tags"}">${tagsExpanded ? "less" : "…"}</button></li>` : ""}
    </ul>
    <a class="mcp-card" href="#/mcp">
      <span class="mcp-card__icon">${icon("zap")}</span>
      <span class="mcp-card__text"><strong>AI Agent (MCP)</strong><small>Search, read specs, and reuse UI components via MCP.</small></span>
      ${icon("arrow-right")}
    </a>`;
}

const chip = (status) => `<span class="status status--${status.toLowerCase().replace(/_/g, "-")}">${esc(status.replace(/_/g, " "))}</span>`;

/* =========================================================
   Simple views
   ========================================================= */
function emptyState(title, text, link) {
  return `<div class="empty">
    <span class="empty__icon">${icon("box")}</span>
    <h2>${esc(title)}</h2>
    <p>${esc(text)}</p>
    ${link ? `<a class="btn btn--outline" href="${link.href}">${esc(link.label)}</a>` : ""}
  </div>`;
}

export function listView(main, { index, title, lead, items }) {
  main.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol>
      <li><a href="#/components">Components</a></li>
      <li><span aria-current="page">${esc(title)}</span></li>
    </ol></nav>
    <header class="page-head">
      <h1 id="page-title" tabindex="-1">${esc(title)}</h1>
      <p>${esc(lead)}</p>
    </header>
    ${
      items.length
        ? `<ul class="component-list">${items
            .map((c) => {
              const cat = index.categories.find((x) => x.id === c.category);
              return `<li><a class="component-card" href="#/components/${c.category}/${c.id}">
                <span class="component-card__icon">${icon("layers")}</span>
                <span class="component-card__body">
                  <strong>${esc(c.name)}</strong>
                  <span>${esc(c.summary)}</span>
                  <small>${esc(cat?.label || c.category)} · ${esc(c.lifecycle)}</small>
                </span>
                ${icon("chevron-right")}
              </a></li>`;
            })
            .join("")}</ul>`
        : emptyState("Nothing published here yet", "These assets are planned (design only). Published components appear here once they are built.", {
            href: "#/components/data-display/card",
            label: "Open the Card component",
          })
    }`;
}

export function placeholderView(main, { title, text }) {
  main.innerHTML = `
    <header class="page-head"><h1 id="page-title" tabindex="-1">${esc(title)}</h1></header>
    ${emptyState("Not built yet", text, { href: "#/components/data-display/card", label: "Back to Card" })}`;
}

export function notFoundView(main, what) {
  main.innerHTML = `
    <header class="page-head"><h1 id="page-title" tabindex="-1">Not found</h1></header>
    ${emptyState(`${what} does not exist`, "The link may be old or the asset was removed. Browse the registry to find it.", { href: "#/components", label: "Browse components" })}`;
}

export function errorView(main, message, retry) {
  main.innerHTML = `
    <header class="page-head"><h1 id="page-title" tabindex="-1">Could not load</h1></header>
    <div class="empty" role="alert">
      <span class="empty__icon">${icon("alert")}</span>
      <h2>The registry did not load</h2>
      <p>${esc(message)}. If you are offline, open a page you visited before, or try again.</p>
      <button type="button" class="btn btn--primary" id="retryBtn">Retry</button>
    </div>`;
  $("#retryBtn", main).addEventListener("click", retry);
}

/* =========================================================
   AI Agent (MCP) info (used by the Agent tab and /mcp)
   ========================================================= */
function agentHTML(index, comp) {
  const base = new URL("registry/", location.href).href;
  const href = comp ? index.components.find((c) => c.id === comp.id)?.href : null;
  const files = [
    ["registry/index.json", "Index of categories, tags and published components"],
    ...(href ? [[href, "Full machine-readable spec for this component"]] : []),
    ...(comp ? comp.source_files.map((f) => [f.path, `Source (${f.media_type})`]) : []),
  ];
  return `
    <div class="notice" role="note">
      ${icon("info")}
      <p><strong>Design only.</strong> There is no MCP server yet. Everything below is plain static files that an agent can fetch over HTTP. Access is read-only and nothing here executes component code.</p>
    </div>
    <div class="agent-grid">
      <section class="panel">
        <div class="panel-head"><h2>Files an agent can read</h2></div>
        <ul class="file-list">
          ${files.map(([path, note]) => `<li><a href="${esc(path)}" target="_blank" rel="noopener"><code>${esc(path)}</code></a><span>${esc(note)}</span></li>`).join("")}
        </ul>
        <p class="muted-text">Base URL: <code>${esc(base)}</code></p>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Proposed read-only tools</h2>${chip("NOT_IMPLEMENTED")}</div>
        <ul class="file-list">
          <li><code>search_components(query, filters)</code><span>Find components by text, category, tag or framework.</span></li>
          <li><code>get_component(id, revision?)</code><span>Props, variants, accessibility notes, license decision, dependencies.</span></li>
          <li><code>get_source(id, framework)</code><span>Exact source files for one revision.</span></li>
          <li><code>get_license(id)</code><span>Machine-readable license decision. Pending means do not redistribute.</span></li>
        </ul>
      </section>
    </div>`;
}

export async function mcpView(main, index) {
  const comp = await getJSON("registry/card/card.json");
  const json = JSON.stringify(index, null, 2);
  main.innerHTML = `
    <header class="page-head">
      <h1 id="page-title" tabindex="-1">AI Agent (MCP)</h1>
      <p>A standard, agent-readable UI asset library: find, understand and reuse components without scraping screenshots.</p>
    </header>
    ${agentHTML(index, comp)}
    <section class="panel code-block">
      <div class="panel-head"><h2>registry/index.json</h2>
        <button type="button" class="icon-btn" id="copyIdx" aria-label="Copy registry index JSON">${icon("copy")}</button></div>
      <pre class="code-plain"><code>${highlight(json, "json")}</code></pre>
    </section>`;
  $("#copyIdx", main).addEventListener("click", () => copyText(json, "Registry index copied"));
}

/* =========================================================
   Component detail
   ========================================================= */
const TABS = [
  { id: "preview", label: "Preview", icon: "monitor" },
  { id: "variants", label: "Variants", icon: "sliders", count: (c) => c.variants.length },
  { id: "examples", label: "Examples", icon: "grid", count: (c) => c.examples.length },
  { id: "accessibility", label: "Accessibility", icon: "shield-check" },
  { id: "qa", label: "QA & Requirements", icon: "list-checks" },
  { id: "agent", label: "AI Agent (MCP)", icon: "bot" },
];

export function detailView(main, { index, meta, comp, tab }) {
  const cat = index.categories.find((c) => c.id === comp.category);
  const activeTab = TABS.some((t) => t.id === tab) ? tab : "preview";

  main.innerHTML = `
    <nav class="breadcrumb" aria-label="Breadcrumb"><ol>
      <li><a href="#/components">Components</a></li>
      <li><a href="#/components/${cat.id}">${esc(cat.label)}</a></li>
      <li><span aria-current="page">${esc(comp.name)}</span></li>
    </ol></nav>

    <header class="detail-head">
      <span class="detail-icon">${icon("layers")}</span>
      <div class="detail-title">
        <h1 id="page-title" tabindex="-1">${esc(comp.name)}</h1>
        <p>${esc(comp.summary)}</p>
        <ul class="tag-row">${comp.tags.map((t) => `<li><a class="tag" href="#/tag/${encodeURIComponent(t)}">#${esc(t)}</a></li>`).join("")}</ul>
      </div>
      <div class="detail-actions">
        <button type="button" class="btn btn--outline" id="starBtn" aria-pressed="${state.starred}">${icon("star", "icon--star")}<span>Favorite</span></button>
        <button type="button" class="btn btn--outline" id="shareBtn">${icon("share")}<span>Share</span></button>
        <div class="menu-wrap">
          <button type="button" class="btn btn--primary" id="useBtn" aria-haspopup="menu" aria-expanded="false" aria-controls="useMenu"><span>Use in Project</span>${icon("chevron-down")}</button>
          <div class="popover popover--menu" id="useMenu" role="menu" aria-label="Use in project" hidden>
            <button type="button" role="menuitem" data-act="copy-usage">${icon("copy")}Copy usage code</button>
            <button type="button" role="menuitem" data-act="copy-css">${icon("copy")}Copy card.css</button>
            <button type="button" role="menuitem" data-act="copy-url">${icon("code")}Copy registry JSON URL</button>
            <button type="button" role="menuitem" data-act="download-json">${icon("download")}Download card.json</button>
          </div>
        </div>
      </div>
    </header>

    <div class="tabs" role="tablist" aria-label="Component sections" id="mainTabs">
      ${TABS.map(
        (t) => `<button type="button" role="tab" id="tab-${t.id}" data-id="${t.id}" aria-controls="tabPanel"
          aria-selected="${t.id === activeTab}" tabindex="${t.id === activeTab ? 0 : -1}">${icon(t.icon)}<span>${esc(t.label)}</span>${t.count ? `<span class="count">${t.count(comp)}</span>` : ""}</button>`
      ).join("")}
    </div>
    <div id="tabPanel" role="tabpanel" aria-labelledby="tab-${activeTab}" tabindex="-1"></div>`;

  const panel = $("#tabPanel", main);
  const showTab = (id) => {
    panel.setAttribute("aria-labelledby", `tab-${id}`);
    const renderers = { preview: previewPanel, variants: variantsPanel, examples: examplesPanel, accessibility: a11yPanel, qa: qaPanel, agent: agentPanel };
    renderers[id](panel, { index, meta, comp });
    const url = new URL(location.href);
    url.hash = `#/components/${comp.category}/${comp.id}${id === "preview" ? "" : `?tab=${id}`}`;
    history.replaceState(null, "", url);
  };
  const tabs = initTablist($("#mainTabs", main), showTab);
  selectMainTab = (id) => {
    const i = tabs.tabs.findIndex((t) => t.dataset.id === id);
    if (i >= 0) tabs.select(i, { focus: true });
  };
  showTab(activeTab);

  /* header actions */
  const star = $("#starBtn", main);
  star.addEventListener("click", () => {
    state.starred = !state.starred;
    save();
    star.setAttribute("aria-pressed", String(state.starred));
    toast(state.starred ? "Saved to favorites (stored in this browser only)" : "Removed from favorites", { type: "success" });
  });
  $("#shareBtn", main).addEventListener("click", async () => {
    const url = location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `${comp.name} · PWA UI Gallery`, url });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    copyText(url, "Link copied");
  });
  initPopover($("#useBtn", main), $("#useMenu", main));
  $("#useMenu", main).addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    try {
      if (act === "copy-usage") copyText((await filesFor(comp))[0].text(), "Usage code copied");
      if (act === "copy-css") copyText(await getText("registry/card/card.css"), "card.css copied");
      if (act === "copy-url") copyText(new URL("registry/card/card.json", location.href).href, "Registry URL copied");
      if (act === "download-json") download("card.json", await getText("registry/card/card.json"), "application/json");
    } catch {
      toast("Could not read the file. Check your connection and try again.", { type: "error" });
    }
  });
}

/* =========================================================
   Code files (Code panel)
   ========================================================= */
async function filesFor(comp) {
  const p = state.props;
  if (state.framework === "html") {
    return [
      { name: "index.html", lang: "html", label: "HTML", text: () => htmlUsage(p) },
      { name: "card.css", lang: "css", label: "CSS", src: "registry/card/card.css" },
      { name: "registry.json", lang: "json", label: "JSON", src: "registry/card/card.json" },
    ];
  }
  return [
    { name: "card.tsx", lang: "tsx", label: "TSX", text: () => reactUsage(p) },
    { name: "ui/card.tsx", lang: "tsx", label: "TSX", src: "registry/card/react/card.tsx" },
    { name: "card.css", lang: "css", label: "CSS", src: "registry/card/card.css" },
    { name: "registry.json", lang: "json", label: "JSON", src: "registry/card/card.json" },
  ];
}

/* =========================================================
   Preview tab
   ========================================================= */
const DEVICES = {
  desktop: { label: "Desktop", icon: "monitor", w: 1280, h: 800 },
  tablet: { label: "Tablet", icon: "tablet", w: 768, h: 1024 },
  mobile: { label: "Mobile", icon: "phone", w: 320, h: 640 },
};

const PROP_UI = [
  { name: "variant", type: "select" },
  { name: "size", type: "select" },
  { name: "elevated", type: "switch" },
  { name: "bordered", type: "switch" },
  { name: "radius", type: "select" },
];

function previewGridHTML() {
  const p = state.props;
  return [mediaCard(p), metricCard(p), pricingCard(p), ...FEATURE_KEYS.map((k) => featureCard(p, k))].join("\n");
}

function demoStageHTML(tab) {
  if (tab === "toast") {
    return `<div class="stage-center">
      <p class="stage-note">Toasts appear at the bottom of the screen and are announced to screen readers.</p>
      <div class="btn-row">
        <button type="button" class="btn btn--outline btn--sm" data-toast="success">Success toast</button>
        <button type="button" class="btn btn--outline btn--sm" data-toast="info">Info toast</button>
        <button type="button" class="btn btn--outline btn--sm" data-toast="error">Error toast</button>
      </div>
    </div>`;
  }
  if (tab === "dialog") {
    return `<div class="stage-center">
      <p class="stage-note">A native <code>&lt;dialog&gt;</code>: focus is trapped, Esc closes it, and focus returns to the button.</p>
      <button type="button" class="btn btn--primary btn--sm" id="openNativeDialog">Open dialog</button>
    </div>`;
  }
  return `<div class="stage-blur" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="specimen" role="group" aria-label="Confirm Action dialog (specimen)">
      <div class="dialog__head">
        <span class="dialog__icon">${icon("alert")}</span>
        <h4>Confirm Action</h4>
        <button type="button" class="icon-btn" aria-label="Close specimen" data-specimen="Closed">${icon("x")}</button>
      </div>
      <p>Are you sure you want to proceed? This action cannot be undone.</p>
      <div class="dialog__actions">
        <button type="button" class="btn btn--outline btn--sm" data-specimen="Cancelled">Cancel</button>
        <button type="button" class="btn btn--primary btn--sm" data-specimen="Confirmed (demo only)">Confirm</button>
      </div>
    </div>`;
}

function propsRowsHTML(comp) {
  return comp.props
    .map((def) => {
      const v = state.props[def.name];
      const id = `p-${def.name}`;
      const ctl =
        def.type === "boolean"
          ? `<button type="button" role="switch" class="switch" id="${id}" aria-checked="${v}"><span class="switch__thumb"></span></button>`
          : `<select id="${id}" data-prop="${def.name}">${def.values.map((o) => `<option value="${o}"${o === v ? " selected" : ""}>${o}</option>`).join("")}</select>`;
      return `<div class="prop-row"><label class="prop-name" for="${id}">${def.name}</label><div class="prop-ctl">${ctl}</div><p class="prop-desc">${esc(def.description)}</p></div>`;
    })
    .join("");
}

function tokenRows() {
  const pairs = [
    ["--text on --surface", token("--text"), token("--surface")],
    ["--muted on --surface", token("--muted"), token("--surface")],
    ["--accent on --surface", token("--accent"), token("--surface")],
    ["--on-primary on --primary", token("--on-primary"), token("--primary")],
  ];
  return pairs
    .map(([label, fg, bg]) => {
      let ratio = "n/a";
      let ok = false;
      try {
        const r = contrastRatio(fg, bg);
        ratio = `${r.toFixed(2)}:1`;
        ok = r >= 4.5;
      } catch {
        /* non-hex token */
      }
      return `<tr><th scope="row"><code>${label}</code></th><td><span class="swatch" style="background:${esc(fg)}"></span><span class="swatch" style="background:${esc(bg)}"></span>${esc(fg)} / ${esc(bg)}</td><td>${ratio} ${ok ? "· AA pass" : "· below AA"}</td></tr>`;
    })
    .join("");
}

function previewPanel(panel, { comp }) {
  const brandOpts = BRANDS.map((b) => `<option value="${b.id}"${b.id === getBrand() ? " selected" : ""}>${esc(b.label)}</option>`).join("");
  const themePref = getThemePref();
  const dev = DEVICES[state.device] || DEVICES.desktop;

  panel.innerHTML = `
  <div class="preview-layout">
    <div class="col-main">
      <section class="panel live" aria-labelledby="live-h">
        <div class="panel-head"><h2 id="live-h"><span class="live-dot" aria-hidden="true"></span>Live Preview</h2></div>
        <div class="device-wrap">
          <div class="device-frame" id="deviceFrame" data-device="${state.device}">
            <div class="preview-grid" id="previewGrid">${previewGridHTML()}</div>

            <section class="demo" aria-labelledby="demo-h">
              <h3 id="demo-h">Interactive Demo</h3>
              <div class="btn-row">
                <button type="button" class="btn btn--primary" data-demo-btn="Primary">Primary</button>
                <button type="button" class="btn btn--outline" data-demo-btn="Secondary">Secondary</button>
                <button type="button" class="btn btn--ghost" data-demo-btn="Ghost">Ghost</button>
                <button type="button" class="btn btn--danger" data-demo-btn="Destructive">Destructive</button>
              </div>
              <div class="field-row">
                <label class="search-field"><span class="visually-hidden">Search components</span>${icon("search")}<input type="search" placeholder="Search components..."></label>
                <select aria-label="Demo option"><option>Option A</option><option>Option B</option><option>Option C</option></select>
                <button type="button" role="switch" class="switch" id="demoSwitch" aria-checked="true" aria-label="Demo toggle"><span class="switch__thumb"></span></button>
              </div>
              <div class="seg-tabs" role="tablist" aria-label="Overlay demos" id="demoTabs">
                ${[["modal", "Open Modal"], ["toast", "Show Toast"], ["dialog", "Show Dialog"]]
                  .map(([id, l]) => `<button type="button" role="tab" data-id="${id}" id="dtab-${id}" aria-controls="demoStage" aria-selected="${state.demoTab === id}" tabindex="${state.demoTab === id ? 0 : -1}">${l}</button>`)
                  .join("")}
              </div>
              <div class="demo-stage" id="demoStage" role="tabpanel" aria-labelledby="dtab-${state.demoTab}">${demoStageHTML(state.demoTab)}</div>
            </section>
          </div>
        </div>
      </section>
    </div>

    <div class="col-side">
      <section class="panel code-panel" aria-labelledby="code-h">
        <div class="panel-head">
          <h2 id="code-h">${icon("code")}Code</h2>
          <select id="fwSelect" aria-label="Framework">
            <option value="react"${state.framework === "react" ? " selected" : ""}>React</option>
            <option value="html"${state.framework === "html" ? " selected" : ""}>HTML + CSS</option>
          </select>
          <span class="spacer"></span>
          <button type="button" class="icon-btn" id="copyCode" aria-label="Copy file">${icon("copy")}</button>
          <button type="button" class="icon-btn" id="openCode" aria-label="Open file in new tab">${icon("external")}</button>
        </div>
        <div class="file-tabs" role="tablist" aria-label="Files" id="fileTabs"></div>
        <div class="code-scroll" id="codeBody" role="tabpanel" tabindex="0" aria-label="Source code"></div>
        <p class="code-note" id="codeNote"></p>
      </section>

      <section class="panel props-panel" aria-label="Component controls">
        <div class="seg-tabs seg-tabs--wide" role="tablist" aria-label="Controls" id="propTabs">
          ${[["props", "sliders", "Props"], ["theme", "palette", "Theme"], ["responsive", "monitor", "Responsive"], ["a11y", "shield-check", "A11y"]]
            .map(([id, ic, l], i) => `<button type="button" role="tab" data-id="${id}" id="ptab-${id}" aria-controls="propsBody" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${icon(ic)}<span>${l}</span></button>`)
            .join("")}
        </div>
        <div id="propsBody" role="tabpanel" aria-labelledby="ptab-props"></div>
      </section>

      <section class="panel resp-panel" aria-labelledby="resp-h">
        <div class="panel-head">
          <h2 id="resp-h">Responsive Preview</h2>
          <div class="seg-radio" role="radiogroup" aria-label="Preview width" id="deviceGroup">
            ${Object.entries(DEVICES)
              .map(([id, d]) => `<label title="${d.label}"><input type="radio" name="device" value="${id}"${state.device === id ? " checked" : ""}><span>${icon(d.icon)}<span class="visually-hidden">${d.label}</span></span></label>`)
              .join("")}
          </div>
          <output class="size-out" id="sizeOut" for="deviceGroup">${dev.w} × ${dev.h}</output>
        </div>
      </section>

      <section class="panel theme-panel" aria-labelledby="theme-h">
        <div class="panel-head"><h2 id="theme-h">Theme</h2></div>
        <div class="seg-radio seg-radio--big" role="radiogroup" aria-label="Color theme" id="themeGroup">
          ${[["light", "sun", "Light"], ["dark", "moon", "Dark"], ["system", "monitor", "System"]]
            .map(([id, ic, l]) => `<label><input type="radio" name="theme" value="${id}"${themePref === id ? " checked" : ""}><span>${icon(ic)}${l}</span></label>`)
            .join("")}
        </div>
        <div class="brand-row">
          <span class="swatches" aria-hidden="true"><i style="background:var(--primary)"></i><i style="background:var(--success)"></i><i style="background:var(--info)"></i><i style="background:var(--text)"></i></span>
          <label class="visually-hidden" for="brandSelect">Brand color</label>
          <select id="brandSelect">${brandOpts}</select>
        </div>
      </section>
    </div>
  </div>`;

  wirePreview(panel, comp);
}

function wirePreview(panel, comp) {
  const grid = $("#previewGrid", panel);

  /* preview card buttons -> toast (no real actions in demo cards) */
  grid.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    toast(b.textContent.trim() === "Upgrade" ? "Demo only. There is no checkout in this gallery." : `"${b.textContent.trim()}" clicked (demo)`);
  });

  /* ---- interactive demo ---- */
  $$("[data-demo-btn]", panel).forEach((b) => b.addEventListener("click", () => toast(`${b.dataset.demoBtn} button clicked`)));
  const sw = (el) => el.addEventListener("click", () => el.setAttribute("aria-checked", String(el.getAttribute("aria-checked") !== "true")));
  sw($("#demoSwitch", panel));

  const stage = $("#demoStage", panel);
  const bindStage = () => {
    $$("[data-toast]", stage).forEach((b) =>
      b.addEventListener("click", () => {
        const t = b.dataset.toast;
        toast(t === "success" ? "Saved successfully" : t === "error" ? "Something went wrong. Try again." : "Heads up: this is an info message", { type: t });
      })
    );
    $$("[data-specimen]", stage).forEach((b) => b.addEventListener("click", () => toast(b.dataset.specimen)));
    $("#openNativeDialog", stage)?.addEventListener("click", () => openDemoDialog());
  };
  bindStage();
  initTablist($("#demoTabs", panel), (id) => {
    state.demoTab = id;
    save();
    stage.setAttribute("aria-labelledby", `dtab-${id}`);
    stage.innerHTML = demoStageHTML(id);
    bindStage();
  });

  /* ---- code panel ---- */
  const body = $("#codeBody", panel);
  const note = $("#codeNote", panel);
  const fileTabs = $("#fileTabs", panel);
  let files = [];
  let currentText = "";
  let fileTabApi = null;

  const showFile = async (i) => {
    state.file = i;
    save();
    const f = files[i];
    body.setAttribute("aria-label", `Source code: ${f.name}`);
    body.innerHTML = `<p class="code-loading">Loading ${esc(f.name)}…</p>`;
    try {
      currentText = f.text ? f.text() : await getText(f.src);
    } catch {
      currentText = "";
      body.innerHTML = `<div class="code-error" role="alert"><p>Could not load ${esc(f.name)}.</p><button type="button" class="btn btn--outline btn--sm" id="retryFile">Retry</button></div>`;
      $("#retryFile", body).addEventListener("click", () => showFile(i));
      return;
    }
    const lines = currentText.replace(/\n$/, "").split("\n");
    body.innerHTML = `<div class="code-grid"><div class="gutter" aria-hidden="true">${lines.map((_, n) => n + 1).join("\n")}</div><pre><code>${highlight(currentText.replace(/\n$/, ""), f.lang)}</code></pre></div>`;
  };

  const buildFiles = async (keepIndex = true) => {
    files = await filesFor(comp);
    if (!keepIndex || state.file >= files.length) state.file = 0;
    fileTabs.innerHTML = files
      .map((f, i) => `<button type="button" role="tab" data-id="${i}" id="ftab-${i}" aria-controls="codeBody" aria-selected="${i === state.file}" tabindex="${i === state.file ? 0 : -1}"><span class="ext">${f.label}</span>${esc(f.name)}</button>`)
      .join("");
    fileTabApi = initTablist(fileTabs, (id) => {
      body.setAttribute("aria-labelledby", `ftab-${id}`);
      showFile(Number(id));
    });
    note.textContent = state.framework === "react" ? "React adapter status: NOT_RUN (no React toolchain here yet). HTML + CSS runs in this gallery." : "HTML + CSS is what this page renders. Icons use the gallery sprite.";
    body.setAttribute("aria-labelledby", `ftab-${state.file}`);
    await showFile(state.file);
  };
  buildFiles();

  const refreshUsage = () => {
    // Re-render only when the visible file is generated from props.
    if (files[state.file]?.text) showFile(state.file);
  };

  $("#fwSelect", panel).addEventListener("change", (e) => {
    state.framework = e.target.value;
    state.file = 0;
    save();
    buildFiles(false);
  });
  $("#copyCode", panel).addEventListener("click", () => currentText && copyText(currentText, `${files[state.file].name} copied`));
  $("#openCode", panel).addEventListener("click", () => currentText && openText(currentText));

  /* ---- props / theme / responsive / a11y tabs ---- */
  const propsBody = $("#propsBody", panel);
  let propsTab = "props";
  const renderPropsBody = () => {
    propsBody.setAttribute("aria-labelledby", `ptab-${propsTab}`);
    if (propsTab === "props") {
      propsBody.innerHTML = `<div class="prop-table">${propsRowsHTML(comp)}</div><button type="button" class="btn btn--ghost btn--sm" id="resetProps">Reset to defaults</button>`;
      $$("select[data-prop]", propsBody).forEach((s) => s.addEventListener("change", () => setProp(s.dataset.prop, s.value)));
      $$(".switch", propsBody).forEach((s) =>
        s.addEventListener("click", () => {
          const on = s.getAttribute("aria-checked") !== "true";
          s.setAttribute("aria-checked", String(on));
          setProp(s.id.replace("p-", ""), on);
        })
      );
      $("#resetProps", propsBody).addEventListener("click", () => {
        state.props = { ...DEFAULT_PROPS };
        save();
        renderPropsBody();
        applyProps();
      });
    } else if (propsTab === "theme") {
      propsBody.innerHTML = `<div class="table-scroll"><table class="data-table"><caption class="visually-hidden">Token contrast checks</caption><thead><tr><th scope="col">Pair</th><th scope="col">Values</th><th scope="col">Contrast</th></tr></thead><tbody>${tokenRows()}</tbody></table></div>
        <p class="muted-text">Text needs 4.5:1 (WCAG AA). Change the theme or brand below to re-check.</p>`;
    } else if (propsTab === "responsive") {
      propsBody.innerHTML = `<p class="muted-text">Baseline widths for checks: <strong>320</strong>, <strong>768</strong> and <strong>1440</strong> CSS px, with no sideways scrolling. The preview above uses container queries, so cards reflow to the width you pick in <em>Responsive Preview</em>.</p>
        <p class="muted-text">Status: ${chip("NOT_RUN")} (manual overflow check not recorded yet).</p>`;
    } else {
      propsBody.innerHTML = `<p class="muted-text">Accessibility status: ${chip(comp.accessibility.status)}. Cards are generic containers; interactive children keep native keyboard behavior.</p>
        <button type="button" class="btn btn--outline btn--sm" id="goA11y">Open Accessibility tab</button>`;
      $("#goA11y", propsBody).addEventListener("click", () => selectMainTab("accessibility"));
    }
  };
  initTablist($("#propTabs", panel), (id) => {
    propsTab = id;
    renderPropsBody();
  });
  renderPropsBody();
  if (themeHandler) document.removeEventListener("themechange", themeHandler);
  themeHandler = () => {
    if (propsTab === "theme" && propsBody.isConnected) renderPropsBody();
  };
  document.addEventListener("themechange", themeHandler);

  const applyProps = () => {
    grid.innerHTML = previewGridHTML();
    refreshUsage();
  };
  const setProp = (name, value) => {
    state.props[name] = value;
    save();
    applyProps();
  };

  /* ---- responsive preview ---- */
  $$('input[name="device"]', panel).forEach((r) =>
    r.addEventListener("change", () => {
      state.device = r.value;
      save();
      const d = DEVICES[r.value];
      $("#deviceFrame", panel).dataset.device = r.value;
      $("#sizeOut", panel).textContent = `${d.w} × ${d.h}`;
    })
  );

  /* ---- theme ---- */
  $$('input[name="theme"]', panel).forEach((r) => r.addEventListener("change", () => setThemePref(r.value)));
  $("#brandSelect", panel).addEventListener("change", (e) => setBrand(e.target.value));
}

export function openDemoDialog() {
  const dlg = document.getElementById("demoDialog");
  dlg.returnValue = "";
  dlg.showModal();
}

/* =========================================================
   Variants tab
   ========================================================= */
function variantsPanel(panel, { comp }) {
  const p = state.props;
  panel.innerHTML = `
    <h2 class="visually-hidden">Variants</h2>
    <p class="lead">${comp.variants.length} variants. Each one only changes <code>data-variant</code>; size, elevation, border and radius follow your Props settings.</p>
    <ul class="variant-grid">
      ${comp.variants
        .map(
          (v) => `<li class="variant">
            <article class="ui-card" data-variant="${v}" data-size="${p.size}" data-elevated="${p.elevated}" data-bordered="${p.bordered}" data-radius="${p.radius}">
              <div class="ui-card__header"><h3 class="ui-card__title">${v[0].toUpperCase() + v.slice(1)}</h3>
              <p class="ui-card__description">Card with <code>variant="${v}"</code>.</p></div>
            </article>
            <div class="variant__bar"><code>data-variant="${v}"</code>
              <button type="button" class="btn btn--ghost btn--sm" data-use="${v}">Use in preview</button></div>
          </li>`
        )
        .join("")}
    </ul>`;
  $$("[data-use]", panel).forEach((b) =>
    b.addEventListener("click", () => {
      state.props.variant = b.dataset.use;
      save();
      selectMainTab("preview");
      toast(`Variant set to ${b.dataset.use}`, { type: "success" });
    })
  );
}

/* =========================================================
   Examples tab
   ========================================================= */
function examplesPanel(panel, { comp }) {
  panel.innerHTML = `
    <p class="lead">${comp.examples.length} examples. The code beside each preview is the exact HTML being rendered. Text and numbers are demo content.</p>
    <div class="example-list">
      ${comp.examples
        .map((ex) => {
          const html = EXAMPLE_RENDERERS[ex.id](state.props);
          return `<section class="panel example" aria-labelledby="ex-${ex.id}">
            <div class="panel-head"><h2 id="ex-${ex.id}">${esc(ex.title)}</h2>
              <button type="button" class="icon-btn" data-copy="${ex.id}" aria-label="Copy ${esc(ex.title)} code">${icon("copy")}</button></div>
            <p class="muted-text">${esc(ex.description)}</p>
            <div class="example__body">
              <div class="example__preview">${html}</div>
              <div class="code-scroll" tabindex="0" role="region" aria-label="${esc(ex.title)} source"><div class="code-grid"><pre><code>${highlight(html, "html")}</code></pre></div></div>
            </div>
          </section>`;
        })
        .join("")}
    </div>`;
  $$("[data-copy]", panel).forEach((b) => b.addEventListener("click", () => copyText(EXAMPLE_RENDERERS[b.dataset.copy](state.props), "Example code copied")));
  panel.addEventListener("click", (e) => {
    const btn = e.target.closest(".example__preview button");
    if (btn) toast(btn.textContent.trim() === "Upgrade" ? "Demo only. There is no checkout in this gallery." : `"${btn.textContent.trim()}" clicked (demo)`);
  });
}

/* =========================================================
   Accessibility / QA / Agent tabs
   ========================================================= */
function a11yPanel(panel, { comp }) {
  const a = comp.accessibility;
  panel.innerHTML = `
    <div class="panel-stack">
      <section class="panel">
        <div class="panel-head"><h2>Accessibility notes</h2>${chip(a.status)}</div>
        <dl class="spec">
          <dt>Role</dt><dd>${esc(a.role)}</dd>
          <dt>Keyboard</dt><dd>${esc(a.keyboard)}</dd>
          <dt>Contrast</dt><dd>${esc(a.contrast)}</dd>
          <dt>Motion</dt><dd>${esc(a.motion)}</dd>
        </dl>
        <h3>Checks still to do</h3>
        <ul class="plain-list">${a.checks_pending.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>Token contrast (live)</h2></div>
        <div class="table-scroll" role="region" aria-label="Token contrast table" tabindex="0">
          <table class="data-table"><thead><tr><th scope="col">Pair</th><th scope="col">Values</th><th scope="col">Contrast</th></tr></thead><tbody>${tokenRows()}</tbody></table>
        </div>
        <p class="muted-text">Measured from the current theme and brand. This checks colors only, not the full component.</p>
      </section>
    </div>`;
}

function qaPanel(panel, { comp }) {
  const reqs = comp.requirements;
  panel.innerHTML = `
    <div class="panel-stack">
      <section class="panel">
        <div class="panel-head"><h2>Requirements</h2></div>
        <p class="muted-text">0 of ${reqs.length} passed. Every case is ${chip("NOT_RUN")}: this is design acceptance text, not test evidence.</p>
        <div class="table-scroll" role="region" aria-label="Requirements table" tabindex="0">
          <table class="data-table data-table--wide">
            <thead><tr><th scope="col">ID</th><th scope="col">Requirement</th><th scope="col">Acceptance</th><th scope="col">Status</th></tr></thead>
            <tbody>${reqs.map((r) => `<tr><th scope="row"><code>${esc(r.id)}</code></th><td>${esc(r.title)}</td><td>${esc(r.acceptance)}</td><td>${chip(r.status)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head"><h2>License and provenance</h2>${chip(comp.license.decision)}</div>
        <dl class="spec">
          <dt>Source</dt><dd>${esc(comp.license.source)}</dd>
          <dt>Redistribution</dt><dd>${esc(comp.license.redistribution.replace(/_/g, " ").toLowerCase())}</dd>
          <dt>Note</dt><dd>${esc(comp.license.note)}</dd>
        </dl>
        <h3>Dependencies</h3>
        <ul class="plain-list">${comp.dependencies.map((d) => `<li><code>${esc(d.id)}</code> ${chip(d.status)} <span class="muted-text">${esc(d.note)}</span></li>`).join("")}</ul>
      </section>
    </div>`;
}

async function agentPanel(panel, { index, comp }) {
  const json = JSON.stringify(comp, null, 2);
  panel.innerHTML = `
    ${agentHTML(index, comp)}
    <section class="panel code-block">
      <div class="panel-head"><h2>registry/card/card.json</h2>
        <button type="button" class="icon-btn" id="copySpec" aria-label="Copy component JSON">${icon("copy")}</button></div>
      <pre class="code-plain"><code>${highlight(json, "json")}</code></pre>
    </section>`;
  $("#copySpec", panel).addEventListener("click", () => copyText(json, "Component JSON copied"));
}
