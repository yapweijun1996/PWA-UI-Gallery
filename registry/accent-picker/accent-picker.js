/*
 * Accent Color Picker (UI asset, draft 0.1.0). Framework-free ES module. Pair it with accent-picker.css.
 *
 * Markup:   <div data-accent-picker data-variant="grid" data-value="#0d9488"></div>
 * Start:    import { initAccentPickers } from "./accent-picker.js"; initAccentPickers(document);
 * Events:   "accent-change" (the draft color moved) and "accent-apply" (Apply was pressed). Both bubble from the
 *           host element and carry the same detail, see AccentDetail below.
 *
 * The picker never changes your page by itself. On apply, call applyAccent(element, event.detail.tokens)
 * to set --primary, --on-primary and --accent (plus helpers) on any element or on :root.
 *
 * Nothing runs at import time, so the color functions also work in Node.
 */

/**
 * @typedef {{ primary: string, onPrimary: string, accent: string, hoverShade: string }} AccentTokens
 * @typedef {{ hex: string, name: string, tokens: AccentTokens, contrast: { onPrimary: number, accent: number },
 *             adjusted: boolean, theme: "light" | "dark" }} AccentDetail
 * @typedef {{ variant?: "grid" | "palette" | "advanced", value?: string, defaultValue?: string, popover?: boolean,
 *             contrast?: boolean, title?: string, theme?: "light" | "dark", surfaces?: string[], saved?: string[],
 *             onChange?: (d: AccentDetail) => void, onApply?: (d: AccentDetail) => void }} AccentPickerOptions
 */

export const PRESETS = Object.freeze([
  { name: "Teal", hex: "#0d9488" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Cyan", hex: "#0891b2" },
  { name: "Green", hex: "#16a34a" },
  { name: "Red", hex: "#dc2626" },
  { name: "Orange", hex: "#ea580c" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Indigo", hex: "#4f46e5" },
  { name: "Pink", hex: "#db2777" },
  { name: "Yellow", hex: "#eab308" },
  { name: "Gray", hex: "#6b7280" },
  { name: "Slate", hex: "#475569" },
]);

/* =========================================================
   Color math
   ========================================================= */
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const hex2 = (n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, "0");

/** "#0D9488", "0d9488" or "#0d9" to "#0d9488". Returns null when it is not a 3 or 6 digit hex color. */
export function parseHex(input) {
  const m = String(input ?? "").trim().replace(/^#/, "").toLowerCase();
  if (/^[0-9a-f]{3}$/.test(m)) return `#${[...m].map((c) => c + c).join("")}`;
  if (/^[0-9a-f]{6}$/.test(m)) return `#${m}`;
  return null;
}

export function hexToRgb(hex) {
  const h = parseHex(hex);
  if (!h) throw new RangeError(`Not a hex color: ${hex}`);
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export const rgbToHex = (rgb) => `#${rgb.map(hex2).join("")}`;

function hueOf(r, g, b, max, d) {
  if (!d) return 0;
  const h = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return h < 0 ? h + 360 : h;
}

function fromChroma(h, c, m) {
  const hh = ((h % 360) + 360) % 360;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(hh / 60) % 6];
  return [r + m, g + m, b + m].map((t) => Math.round(t * 255));
}

/** [r, g, b] 0-255 to [h 0-360, s 0-100, v 0-100]. */
export function rgbToHsv([r, g, b]) {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  return [hueOf(r, g, b, max, d), max ? (d / max) * 100 : 0, max * 100];
}

export function hsvToRgb([h, s, v]) {
  const sat = clamp(s, 0, 100) / 100;
  const val = clamp(v, 0, 100) / 100;
  const c = val * sat;
  return fromChroma(h, c, val - c);
}

/** [r, g, b] 0-255 to [h 0-360, s 0-100, l 0-100]. */
export function rgbToHsl([r, g, b]) {
  [r, g, b] = [r / 255, g / 255, b / 255];
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  return [hueOf(r, g, b, max, d), d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l * 100];
}

export function hslToRgb([h, s, l]) {
  const sat = clamp(s, 0, 100) / 100;
  const lig = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * lig - 1)) * sat;
  return fromChroma(h, c, lig - c / 2);
}

const lin = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance. */
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio between two hex colors, 1 to 21. */
export function contrast(a, b) {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `top` drawn over `bottom` at `alpha` (0 to 1), as a hex color. */
export function mix(top, alpha, bottom) {
  const t = hexToRgb(top);
  const b = hexToRgb(bottom);
  return rgbToHex(t.map((v, i) => v * alpha + b[i] * (1 - alpha)));
}

/** Preset name for an exact match, otherwise "Custom". */
export const nameOf = (hex) => PRESETS.find((p) => p.hex === parseHex(hex))?.name ?? "Custom";

const floor2 = (n) => Math.floor(n * 100) / 100;

/** Dark brand text or white, whichever reads better on `hex` (used for the check mark on a swatch). */
export const readableOn = (hex) => (contrast("#ffffff", hex) >= contrast("#04110f", hex) ? "#ffffff" : "#04110f");

/* =========================================================
   Accent tokens
   ========================================================= */
// Page backgrounds from the gallery's css/tokens.css (bg, surface, surface-2, surface-3). Pass your own with `surfaces`.
const SURFACES = {
  light: ["#ffffff", "#f2f6f6", "#f6f9f9", "#ecf2f2"],
  dark: ["#071012", "#0d1a1d", "#112326", "#16292d"],
};
const DARK_TEXT = "#04110f";
const AA = 4.5;
const TARGET = 4.8; // a little above AA, so rounding never drops a pair under 4.5

/**
 * Turn a picked color into the three tokens a theme needs.
 *  primary    the color itself, used as a fill
 *  onPrimary  text on that fill: dark brand text, white, or black, whichever reaches 4.5:1
 *  accent     the same hue as text on the page. It must read on plain surfaces and on its own 14% tint
 *             (active links, pills), so its lightness is moved until it does: darker on light surfaces, lighter on
 *             dark ones (judged from the surface colors themselves), and the other way if that direction runs out.
 *             If no lightness works for the given surfaces, the best one found is returned and ratios.accent says so.
 * Throws RangeError for a value that is not a hex color.
 *
 * @returns {AccentTokens & { ratios: { onPrimary: number, accent: number }, adjusted: boolean, theme: string }}
 */
export function deriveAccentTokens(input, { theme = "light", surfaces } = {}) {
  const primary = parseHex(input);
  if (!primary) throw new RangeError(`Not a hex color: ${input}`);
  const dark = theme === "dark";

  const [best, bestRatio] = [DARK_TEXT, "#ffffff"].map((c) => [c, contrast(c, primary)]).sort((a, b) => b[1] - a[1])[0];
  const onPrimary = bestRatio >= AA ? best : "#000000";
  const onRatio = onPrimary === best ? bestRatio : contrast("#000000", primary);

  const bgs = surfaces ?? SURFACES[dark ? "dark" : "light"];
  const worst = (c) => Math.min(...bgs.flatMap((s) => [contrast(c, s), contrast(c, mix(primary, 0.14, s))]));
  const lighterFirst = bgs.reduce((sum, b) => sum + luminance(b), 0) / bgs.length < 0.18;
  const [h, s, l] = rgbToHsl(hexToRgb(primary));
  let found = { hex: primary, ratio: worst(primary) };
  search: if (found.ratio < TARGET) {
    for (const dir of lighterFirst ? [1, -1] : [-1, 1]) {
      for (let step = 1; step <= 100; step += 1) {
        const lightness = clamp(l + dir * step, 0, 100);
        const hex = rgbToHex(hslToRgb([h, s, lightness]));
        const ratio = worst(hex);
        if (ratio > found.ratio) found = { hex, ratio };
        if (ratio >= TARGET) break search;
        if (lightness === 0 || lightness === 100) break;
      }
    }
  }
  const accent = found.hex;

  return {
    primary,
    onPrimary,
    accent,
    hoverShade: onPrimary === "#ffffff" ? "#000000" : "#ffffff", // hover moves away from the text color
    ratios: { onPrimary: floor2(onRatio), accent: floor2(worst(accent)) },
    adjusted: accent !== primary,
    theme: dark ? "dark" : "light",
  };
}

/** The CSS custom properties for these tokens, as [name, value] pairs. */
export const accentDeclarations = (t) => [
  ["--primary", t.primary],
  ["--on-primary", t.onPrimary],
  ["--accent", t.accent],
  ["--hover-shade", t.hoverShade],
  ["--focus", t.accent],
  ["--primary-tint", "color-mix(in srgb, var(--primary) 14%, transparent)"],
  ["--primary-line", "color-mix(in srgb, var(--primary) 55%, transparent)"],
  ["--primary-hover", "color-mix(in srgb, var(--primary), var(--hover-shade) 14%)"],
];

/** Set the tokens on one element (or document.documentElement for the whole page). */
export function applyAccent(el, tokens) {
  for (const [name, value] of accentDeclarations(tokens)) el.style.setProperty(name, value);
}

/** The tokens as a CSS rule you can paste into a stylesheet. */
export const accentCss = (tokens, selector = ":root") =>
  `${selector} {\n${accentDeclarations(tokens).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`;

/** "dark" or "light" for the page: data-theme on <html> when it says so, otherwise the operating system setting. */
export function pageTheme() {
  const t = document.documentElement.dataset.theme;
  if (t === "dark" || t === "light") return t;
  return globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/* =========================================================
   Component
   ========================================================= */
const VARIANTS = ["grid", "palette", "advanced"];
const MAX_SAVED = 6;
let uid = 0;

const ICONS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  palette:
    '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
};
const icon = (name) =>
  `<svg class="ui-accent__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const swatch = (hex, name, mini) =>
  `<button type="button" class="ui-accent__swatch${mini ? " ui-accent__swatch--mini" : ""}" role="radio" aria-checked="false" tabindex="-1" data-hex="${hex}" aria-label="${esc(name)} ${hex.toUpperCase()}" style="--sw:${hex};--sw-fg:${readableOn(hex)}">${icon("check")}</button>`;

const presetsRow = (saved) => [...PRESETS.map((p) => swatch(p.hex, p.name, true)), ...saved.map((hex) => swatch(hex, "Saved color", true))].join("");

function normalize(opt) {
  const surfaces = (opt.surfaces ?? []).map(parseHex).filter(Boolean);
  return {
    variant: VARIANTS.includes(opt.variant) ? opt.variant : "grid",
    value: parseHex(opt.value) ?? PRESETS[0].hex,
    defaultValue: parseHex(opt.defaultValue) ?? PRESETS[0].hex,
    popover: opt.popover === true,
    contrast: opt.contrast !== false,
    title: opt.title || "Theme accent",
    theme: opt.theme === "dark" || opt.theme === "light" ? opt.theme : null,
    surfaces: surfaces.length ? surfaces : undefined,
    saved: (opt.saved ?? []).map(parseHex).filter(Boolean).slice(0, MAX_SAVED),
    onChange: opt.onChange,
    onApply: opt.onApply,
  };
}

/**
 * Build one picker inside `host`.
 * @param {HTMLElement} host
 * @param {AccentPickerOptions} [options]
 */
export function mountAccentPicker(host, options = {}) {
  const o = normalize(options);
  const id = `ui-accent-${(uid += 1)}`;
  const theme = () => o.theme ?? pageTheme();
  const derive = () => deriveAccentTokens(state.draft, { theme: theme(), surfaces: o.surfaces });
  const state = { draft: o.value, applied: o.value, hsv: rgbToHsv(hexToRgb(o.value)), tab: "hex", saved: [...o.saved], open: !o.popover };

  host.classList.add("ui-accent");
  host.dataset.variant = o.variant;
  host.dataset.popover = String(o.popover);
  host.setAttribute("data-accent-mounted", "");

  /* ---- markup ---- */
  const trigger = o.popover
    ? `<button type="button" class="ui-accent__trigger" aria-haspopup="dialog" aria-expanded="false" aria-controls="${id}-panel" data-role="trigger">
        ${o.variant === "palette" ? '<span class="ui-accent__trigger-dot" aria-hidden="true"></span>' : icon("palette")}${icon("chevron")}</button>`
    : "";

  const advanced = `
    <div class="ui-accent__adv">
      <div class="ui-accent__area">
        <div class="ui-accent__sv" role="slider" tabindex="0" aria-roledescription="2D slider" aria-label="Saturation and brightness"
          aria-valuemin="0" aria-valuemax="100" data-role="sv"><span class="ui-accent__sv-thumb"></span></div>
        <input class="ui-accent__hue" type="range" min="0" max="360" step="1" aria-label="Hue" data-role="hue">
      </div>
      <div class="ui-accent__fields">
        <div class="ui-accent__tabs" role="tablist" aria-label="Color format">
          ${["hex", "rgb", "hsl"].map((t) => `<button type="button" role="tab" id="${id}-tab-${t}" data-tab="${t}" aria-controls="${id}-fields-${t}" aria-selected="false" tabindex="-1">${t.toUpperCase()}</button>`).join("")}
        </div>
        <div role="tabpanel" id="${id}-fields-hex" aria-labelledby="${id}-tab-hex" data-panel="hex">
          <div class="ui-accent__hexrow">
            <label class="ui-accent__sr" for="${id}-hex">Hex color</label>
            <span class="ui-accent__hash" aria-hidden="true">#</span>
            <input class="ui-accent__input" id="${id}-hex" type="text" maxlength="7" autocomplete="off" spellcheck="false" data-field="hex">
            <button type="button" class="ui-accent__iconbtn" data-act="copy" aria-label="Copy hex color">${icon("copy")}</button>
          </div>
        </div>
        <div role="tabpanel" id="${id}-fields-rgb" aria-labelledby="${id}-tab-rgb" data-panel="rgb" hidden>
          <div class="ui-accent__nums">
            ${[["r", "Red", 255], ["g", "Green", 255], ["b", "Blue", 255]].map(([k, n, max]) => `<label class="ui-accent__num"><span>${k.toUpperCase()}</span><input class="ui-accent__input" type="number" min="0" max="${max}" step="1" inputmode="numeric" aria-label="${n}, 0 to ${max}" data-field="${k}"></label>`).join("")}
          </div>
        </div>
        <div role="tabpanel" id="${id}-fields-hsl" aria-labelledby="${id}-tab-hsl" data-panel="hsl" hidden>
          <div class="ui-accent__nums">
            ${[["h", "Hue", 360], ["s", "Saturation", 100], ["l", "Lightness", 100]].map(([k, n, max]) => `<label class="ui-accent__num"><span>${k.toUpperCase()}</span><input class="ui-accent__input" type="number" min="0" max="${max}" step="1" inputmode="numeric" aria-label="${n}, 0 to ${max}" data-field="${k}"></label>`).join("")}
          </div>
        </div>
      </div>
    </div>
    <div class="ui-accent__presets">
      <p class="ui-accent__sub" id="${id}-presets">Presets</p>
      <div class="ui-accent__swatches ui-accent__swatches--mini" role="radiogroup" aria-labelledby="${id}-presets" data-role="presets">${presetsRow(state.saved)}</div>
      <button type="button" class="ui-accent__add" data-act="save" aria-label="Save current color to presets">${icon("plus")}</button>
    </div>`;

  const swatches = `<div class="ui-accent__swatches" role="radiogroup" aria-label="Accent color">${PRESETS.map((p) => swatch(p.hex, p.name, false)).join("")}</div>`;

  host.innerHTML = `${trigger}
    <div class="ui-accent__panel" id="${id}-panel" role="${o.popover ? "dialog" : "group"}" aria-labelledby="${id}-title"${o.popover ? " hidden" : ""}>
      <div class="ui-accent__head">
        <h3 class="ui-accent__title" id="${id}-title">${esc(o.title)}</h3>
        ${o.popover ? `<button type="button" class="ui-accent__iconbtn" data-act="close" aria-label="Close">${icon("close")}</button>` : ""}
      </div>
      ${o.variant === "advanced" ? advanced : swatches}
      <div class="ui-accent__foot">
        <div class="ui-accent__current"><span class="ui-accent__dot" aria-hidden="true"></span><span>Current color: <strong data-role="name"></strong> <code data-role="hex"></code></span></div>
        <div class="ui-accent__actions">
          <button type="button" class="ui-accent__btn" data-act="reset">${icon("reset")}Reset</button>
          <button type="button" class="ui-accent__btn ui-accent__btn--primary" data-act="apply">${icon("check")}Apply</button>
        </div>
      </div>
      ${o.contrast ? '<p class="ui-accent__contrast" data-role="contrast"></p>' : ""}
      <p class="ui-accent__status" role="status" aria-live="polite" data-role="status"></p>
    </div>`;

  const $ = (sel) => host.querySelector(sel);
  const $$ = (sel) => [...host.querySelectorAll(sel)];
  const panel = $(".ui-accent__panel");
  const triggerEl = $('[data-role="trigger"]');
  const statusEl = $('[data-role="status"]');
  const contrastEl = $('[data-role="contrast"]');
  const sv = $('[data-role="sv"]');
  const hue = $('[data-role="hue"]');
  const fields = Object.fromEntries($$("[data-field]").map((el) => [el.dataset.field, el]));

  /* ---- helpers ---- */
  const detail = () => {
    const t = derive();
    const { ratios, adjusted, theme: th, ...tokens } = t;
    return { hex: state.draft, name: nameOf(state.draft), tokens, contrast: ratios, adjusted, theme: th };
  };
  const emit = (type) => {
    const d = detail();
    host.dispatchEvent(new CustomEvent(type, { bubbles: true, detail: d }));
    (type === "accent-apply" ? o.onApply : o.onChange)?.(d);
    return d;
  };
  let statusTimer;
  const say = (msg) => {
    statusEl.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => (statusEl.textContent = ""), 5000);
  };
  const label = (hex) => `${nameOf(hex)} ${hex.toUpperCase()}`;

  /* ---- render from state ---- */
  function syncFields(skip) {
    if (!sv) return;
    const rgb = hexToRgb(state.draft);
    const hsl = rgbToHsl(rgb).map(Math.round);
    if (skip !== "hex") fields.hex.value = state.draft.slice(1).toUpperCase();
    if (skip !== "rgb") ["r", "g", "b"].forEach((k, i) => (fields[k].value = rgb[i]));
    if (skip !== "hsl") ["h", "s", "l"].forEach((k, i) => (fields[k].value = hsl[i]));
  }

  function updateContrast() {
    if (!contrastEl) return;
    const t = derive();
    const ok = t.ratios.onPrimary >= AA && t.ratios.accent >= AA;
    contrastEl.dataset.ok = String(ok);
    contrastEl.textContent = `${ok ? "Meets AA" : "Below AA"}: button text ${t.ratios.onPrimary}:1, accent text ${t.ratios.accent}:1 (needs 4.5:1).${
      t.adjusted ? ` Accent text is ${theme() === "dark" ? "lightened" : "darkened"} to stay readable.` : ""
    }`;
  }

  function update(skip) {
    const hex = state.draft;
    host.style.setProperty("--ap-draft", hex);
    host.style.setProperty("--ap-applied", state.applied);
    host.style.setProperty("--ap-hue", String(Math.round(state.hsv[0])));
    for (const group of $$('[role="radiogroup"]')) {
      const radios = [...group.querySelectorAll('[role="radio"]')];
      const on = radios.findIndex((r) => r.dataset.hex === hex);
      radios.forEach((r, i) => {
        r.setAttribute("aria-checked", String(i === on));
        r.tabIndex = i === (on >= 0 ? on : 0) ? 0 : -1;
      });
    }
    $('[data-role="name"]').textContent = nameOf(hex);
    $('[data-role="hex"]').textContent = hex.toUpperCase();
    if (triggerEl) triggerEl.setAttribute("aria-label", `${o.title}: ${label(state.applied)}`);
    if (sv) {
      const [, s, v] = state.hsv;
      sv.style.setProperty("--ap-s", `${s}%`);
      sv.style.setProperty("--ap-v", `${100 - v}%`);
      sv.setAttribute("aria-valuenow", String(Math.round(s)));
      sv.setAttribute("aria-valuetext", `Saturation ${Math.round(s)}%, brightness ${Math.round(v)}%`);
      hue.value = String(Math.round(state.hsv[0]));
      syncFields(skip);
    }
    updateContrast();
  }

  /** Set the draft color. `fromHsv` keeps the exact hue, saturation and brightness the pointer chose. */
  function setDraft(hex, { fromHsv = false, skip } = {}) {
    const h = parseHex(hex);
    if (!h) return false;
    state.draft = h;
    if (!fromHsv) {
      const next = rgbToHsv(hexToRgb(h));
      if (next[1] === 0 || next[2] === 0) next[0] = state.hsv[0]; // gray and black have no hue: keep the one shown
      if (next[2] === 0) next[1] = state.hsv[1];
      state.hsv = next;
    }
    update(skip);
    emit("accent-change");
    return true;
  }
  const setHsv = (hsv, skip) => {
    state.hsv = hsv;
    setDraft(rgbToHex(hsvToRgb(hsv)), { fromHsv: true, skip });
  };

  /* ---- popover ---- */
  function onOutside(e) {
    if (!host.isConnected) return document.removeEventListener("pointerdown", onOutside, true);
    if (!host.contains(e.target)) setOpen(false, false);
  }
  /** Keep the open panel inside the viewport: start at the trigger's left edge, but slide left or right if it would not fit. */
  function place() {
    if (!host.isConnected) return window.removeEventListener("resize", place); // the picker was removed while open
    if (!state.open) return;
    panel.style.left = "";
    const gap = 8;
    const hostLeft = host.getBoundingClientRect().left;
    const room = document.documentElement.clientWidth - panel.getBoundingClientRect().width - gap;
    panel.style.left = `${Math.min(Math.max(hostLeft, gap), Math.max(gap, room)) - hostLeft}px`;
  }
  function setOpen(open, restoreFocus = true) {
    if (!o.popover || state.open === open) return;
    state.open = open;
    panel.hidden = !open;
    triggerEl.setAttribute("aria-expanded", String(open));
    if (open) {
      place();
      window.addEventListener("resize", place);
      document.addEventListener("pointerdown", onOutside, true);
      panel.querySelector('[role="radio"][tabindex="0"], .ui-accent__sv')?.focus();
    } else {
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onOutside, true);
      if (restoreFocus) triggerEl.focus();
    }
  }

  /* ---- actions ---- */
  function apply() {
    state.applied = state.draft;
    update();
    emit("accent-apply");
    say(`Applied ${label(state.applied)}.`);
    setOpen(false);
  }
  function reset() {
    setDraft(o.defaultValue);
    say(`Reset to ${label(o.defaultValue)}. Press Apply to use it.`);
  }
  async function copyHex() {
    try {
      await navigator.clipboard.writeText(state.draft.toUpperCase());
      say(`Copied ${state.draft.toUpperCase()}.`);
    } catch {
      say("Could not copy. Select the hex value and copy it by hand.");
    }
  }
  function saveColor() {
    if (PRESETS.some((p) => p.hex === state.draft) || state.saved.includes(state.draft)) return say(`${state.draft.toUpperCase()} is already in the presets.`);
    if (state.saved.length >= MAX_SAVED) return say(`You can save up to ${MAX_SAVED} colors.`);
    state.saved.push(state.draft);
    $('[data-role="presets"]').innerHTML = presetsRow(state.saved);
    update();
    say(`Saved ${state.draft.toUpperCase()} to the presets.`);
  }

  /* ---- tabs (advanced) ---- */
  function selectTab(tab, focus = false) {
    state.tab = tab;
    for (const t of $$('[role="tab"]')) {
      const on = t.dataset.tab === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    }
    for (const p of $$("[data-panel]")) p.hidden = p.dataset.panel !== tab;
  }

  /* ---- events ---- */
  host.addEventListener("click", (e) => {
    const radio = e.target.closest('[role="radio"]');
    if (radio) return void setDraft(radio.dataset.hex);
    const tab = e.target.closest('[role="tab"]');
    if (tab) return selectTab(tab.dataset.tab);
    if (e.target.closest('[data-role="trigger"]')) return setOpen(!state.open);
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "apply") apply();
    else if (act === "reset") reset();
    else if (act === "close") setOpen(false);
    else if (act === "copy") copyHex();
    else if (act === "save") saveColor();
  });

  host.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && o.popover && state.open) {
      e.stopPropagation();
      return setOpen(false);
    }
    const radio = e.target.closest?.('[role="radio"]');
    if (radio) {
      const radios = [...radio.closest('[role="radiogroup"]').querySelectorAll('[role="radio"]')];
      const i = radios.indexOf(radio);
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: radios.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = radios[(to + radios.length) % radios.length];
      next.focus();
      setDraft(next.dataset.hex);
      return;
    }
    const tab = e.target.closest?.('[role="tab"]');
    if (tab) {
      const tabs = ["hex", "rgb", "hsl"];
      const i = tabs.indexOf(tab.dataset.tab);
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: 2 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      selectTab(tabs[(to + 3) % 3], true);
    }
  });

  if (sv) {
    /* saturation / brightness area */
    let dragging = false;
    const fromPointer = (e) => {
      const r = sv.getBoundingClientRect();
      const s = clamp(((e.clientX - r.left) / r.width) * 100, 0, 100);
      const v = clamp((1 - (e.clientY - r.top) / r.height) * 100, 0, 100);
      setHsv([state.hsv[0], s, v]);
    };
    sv.addEventListener("pointerdown", (e) => {
      dragging = true;
      try {
        sv.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer may already be gone; dragging still works while it stays over the area */
      }
      sv.focus();
      fromPointer(e);
    });
    sv.addEventListener("pointermove", (e) => dragging && fromPointer(e));
    const stop = () => (dragging = false);
    sv.addEventListener("pointerup", stop);
    sv.addEventListener("pointercancel", stop);
    sv.addEventListener("keydown", (e) => {
      const step = e.shiftKey ? 10 : 1;
      const [h, s, v] = state.hsv;
      const next = { ArrowLeft: [h, s - step, v], ArrowRight: [h, s + step, v], ArrowUp: [h, s, v + step], ArrowDown: [h, s, v - step] }[e.key];
      if (!next) return;
      e.preventDefault();
      setHsv([h, clamp(next[1], 0, 100), clamp(next[2], 0, 100)]);
    });

    hue.addEventListener("input", () => setHsv([Number(hue.value), state.hsv[1], state.hsv[2]]));

    /* number and text fields: apply while typing when the value is complete, tidy up on blur */
    const readRgb = () => ["r", "g", "b"].map((k) => fields[k].value);
    const readHsl = () => ["h", "s", "l"].map((k) => fields[k].value);
    const whole = (vals, max) => vals.every((v, i) => v !== "" && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= max[i]);
    const bad = (el, yes) => el.setAttribute("aria-invalid", String(yes));

    fields.hex.addEventListener("input", () => {
      const v = fields.hex.value.trim().replace(/^#/, "");
      const ok = /^[0-9a-f]{6}$/i.test(v);
      bad(fields.hex, v !== "" && !ok && v.length >= 6);
      if (ok) setDraft(`#${v}`, { skip: "hex" });
    });
    const commitHex = () => {
      const h = parseHex(fields.hex.value);
      if (h) setDraft(h);
      else say("Use 3 or 6 hex digits, such as 0D9488.");
      bad(fields.hex, false);
      syncFields();
    };
    fields.hex.addEventListener("change", commitHex);
    fields.hex.addEventListener("keydown", (e) => e.key === "Enter" && commitHex());

    for (const k of ["r", "g", "b"]) {
      fields[k].addEventListener("input", () => {
        const v = readRgb();
        if (whole(v, [255, 255, 255])) setDraft(rgbToHex(v.map(Number)), { skip: "rgb" });
      });
      fields[k].addEventListener("change", () => syncFields());
    }
    for (const k of ["h", "s", "l"]) {
      fields[k].addEventListener("input", () => {
        const v = readHsl();
        if (whole(v, [360, 100, 100])) setDraft(rgbToHex(hslToRgb(v.map(Number))), { skip: "hsl" });
      });
      fields[k].addEventListener("change", () => syncFields());
    }
    selectTab(state.tab);
  }

  /* The readout depends on the page theme, so refresh it when data-theme or the OS color scheme changes. */
  const scheme = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
  const stopWatching = () => {
    observer.disconnect();
    scheme?.removeEventListener("change", onScheme);
  };
  const onScheme = () => (host.isConnected ? updateContrast() : stopWatching());
  const observer = new MutationObserver(() => (host.isConnected ? updateContrast() : stopWatching()));
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  scheme?.addEventListener("change", onScheme);

  update();

  return {
    host,
    getValue: () => state.draft,
    getApplied: () => state.applied,
    setValue: (hex) => setDraft(hex),
    apply,
    reset,
    open: () => setOpen(true),
    close: () => setOpen(false),
    destroy() {
      stopWatching();
      window.removeEventListener("resize", place);
      document.removeEventListener("pointerdown", onOutside, true);
      clearTimeout(statusTimer);
    },
  };
}

/** Options from the data attributes on a host element. */
function fromDataset(el) {
  const d = el.dataset;
  const o = {};
  if (d.variant) o.variant = d.variant;
  if (d.value) o.value = d.value;
  if (d.default) o.defaultValue = d.default;
  if (d.popover) o.popover = d.popover === "true";
  if (d.contrast) o.contrast = d.contrast !== "false";
  if (d.title) o.title = d.title;
  return o;
}

/**
 * Mount every `[data-accent-picker]` inside `root` that is not mounted yet.
 * `defaults` are options (such as onApply) shared by all of them; data attributes win.
 */
export function initAccentPickers(root = document, defaults = {}) {
  return [...root.querySelectorAll("[data-accent-picker]:not([data-accent-mounted])")].map((el) => mountAccentPicker(el, { ...defaults, ...fromDataset(el) }));
}
