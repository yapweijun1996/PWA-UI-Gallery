// Accent Color Picker module: preview markup, examples and usage code.
// The picker itself is built by registry/accent-picker/accent-picker.js. Colors and labels here are demo content.
// Applying a color only recolors the "Sample UI" box below the picker, never the gallery itself.
import { toast } from "../ui.js";
import { initAccentPickers, applyAccent, deriveAccentTokens, nameOf, pageTheme } from "../../registry/accent-picker/accent-picker.js";

const VARIANT_LABEL = { grid: "Compact grid", palette: "Horizontal palette", advanced: "Advanced picker" };
const DEFAULT_HEX = "#0d9488";

// The color the sample box currently shows. It lives for the page session, so changing a prop keeps your choice.
let applied = DEFAULT_HEX;

/**
 * The mount point as HTML. This is exactly what the page renders and what the code panel shows;
 * accent-picker.js turns it into the picker. Only attributes that differ from the defaults are written.
 */
function mount({ variant = "grid", popover = false, contrast = true, value, defaultValue, explicitVariant = false } = {}) {
  const attrs = ["data-accent-picker"];
  if (variant !== "grid" || explicitVariant) attrs.push(`data-variant="${variant}"`);
  if (value && (value !== DEFAULT_HEX || defaultValue)) attrs.push(`data-value="${value}"`);
  if (defaultValue) attrs.push(`data-default="${defaultValue}"`);
  if (popover) attrs.push('data-popover="true"');
  if (!contrast) attrs.push('data-contrast="false"');
  const oneLine = `<div ${attrs.join(" ")}></div>`;
  return oneLine.length <= 84 ? oneLine : `<div\n  ${attrs.join("\n  ")}\n></div>`;
}

/* ---------- Sample UI: the only thing the picked color recolors ---------- */
const sampleHTML = () => `<div class="ap-sample" data-ap-sample>
  <p class="ap-sample__title">Sample UI <span class="ap-sample__hint">Only this box uses the applied color.</span></p>
  <div class="btn-row">
    <button type="button" class="ui-btn" data-variant="primary">Save changes</button>
    <button type="button" class="ui-btn" data-variant="outline">Cancel</button>
  </div>
  <div class="ap-sample__row">
    <span class="ap-sample__item" aria-current="true">Overview</span>
    <span class="ap-sample__item">Reports</span>
    <span class="ap-sample__link">View details</span>
  </div>
  <p class="ap-sample__readout" data-ap-readout></p>
</div>`;

function paint(sample) {
  const t = deriveAccentTokens(applied, { theme: pageTheme() });
  applyAccent(sample, t);
  sample.querySelector("[data-ap-readout]").textContent = `Applied: ${nameOf(applied)} ${applied.toUpperCase()}. Button text ${t.ratios.onPrimary}:1, accent text ${t.ratios.accent}:1.`;
}

/** Re-derive the sample's tokens when the page theme flips, because accent text differs between light and dark. */
function followTheme(sample) {
  const watcher = new MutationObserver(() => (sample.isConnected ? paint(sample) : watcher.disconnect()));
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

/* ---------- Live Preview ---------- */
function previewHTML(p) {
  return `<section class="spec-block"><h3 class="spec-block__title">${VARIANT_LABEL[p.variant]}</h3>
<div class="ap-stage" data-popover="${p.popover}">${mount({ variant: p.variant, popover: p.popover, contrast: p.contrast, value: applied })}</div></section>
<section class="spec-block"><h3 class="spec-block__title">Scoped preview</h3>${sampleHTML()}</section>`;
}

/** Called after any of this module's HTML is put on the page. Mounts the pickers and wires Apply. */
function hydrate(root) {
  const sample = root.querySelector("[data-ap-sample]");
  if (sample) {
    paint(sample);
    followTheme(sample);
  }
  initAccentPickers(root, {
    onApply(d) {
      applied = d.hex;
      if (sample?.isConnected) paint(sample);
      else toast(`${d.name} ${d.hex.toUpperCase()} applied (demo only, this page's colors did not change)`, { type: "success" });
    },
  });
}

/* ---------- Examples ---------- */
const examples = {
  "compact-grid": (p) => mount({ variant: "grid", explicitVariant: true, contrast: p.contrast, value: "#2563eb", defaultValue: DEFAULT_HEX }),
  "horizontal-palette": (p) => mount({ variant: "palette", contrast: p.contrast, value: "#7c3aed", defaultValue: DEFAULT_HEX }),
  advanced: (p) => mount({ variant: "advanced", contrast: p.contrast, value: "#db2777", defaultValue: DEFAULT_HEX }),
  popover: (p) => mount({ variant: "grid", explicitVariant: true, popover: true, contrast: p.contrast, value: "#16a34a", defaultValue: DEFAULT_HEX }),
};

/* ---------- Usage code (Code panel) ---------- */
function htmlUsage(p) {
  return `<link rel="stylesheet" href="accent-picker.css">

${mount({ variant: p.variant, popover: p.popover, contrast: p.contrast })}

<script type="module">
  import { initAccentPickers, applyAccent } from "./accent-picker.js";

  initAccentPickers(document);

  // Apply was pressed. Recolor one element, or document.documentElement for the whole page.
  document.addEventListener("accent-apply", (e) => {
    applyAccent(document.documentElement, e.detail.tokens);
  });
</script>
`;
}

function reactUsage(p) {
  const attrs = [];
  if (p.variant !== "grid") attrs.push(`variant="${p.variant}"`);
  if (p.popover) attrs.push("popover");
  if (!p.contrast) attrs.push("contrast={false}");
  attrs.push("onApply={(d) => applyAccent(document.documentElement, d.tokens)}");
  return `import { AccentPicker } from "./react/accent-picker";
import { applyAccent } from "./accent-picker.js";

export function ThemeAccent() {
  return (
    <AccentPicker
      ${attrs.join("\n      ")}
    />
  );
}
`;
}

const CSS = { name: "accent-picker.css", lang: "css", label: "CSS", src: "registry/accent-picker/accent-picker.css" };
const JS = { name: "accent-picker.js", lang: "tsx", label: "JS", src: "registry/accent-picker/accent-picker.js" };
const JSON_FILE = { name: "registry.json", lang: "json", label: "JSON", src: "registry/accent-picker/accent-picker.json" };

export default {
  id: "accent-picker",
  previewClass: "preview-stack",
  previewHTML,
  variantHTML: (p, v) => `<div class="variant__stage">${mount({ variant: v, contrast: p.contrast, value: applied })}</div>`,
  hydrate,
  examples,
  files(framework, p) {
    if (framework === "html") return [{ name: "index.html", lang: "html", label: "HTML", text: () => htmlUsage(p) }, CSS, JS, JSON_FILE];
    return [
      { name: "accent-picker.tsx", lang: "tsx", label: "TSX", text: () => reactUsage(p) },
      { name: "react/accent-picker.tsx", lang: "tsx", label: "TSX", src: "registry/accent-picker/react/accent-picker.tsx" },
      CSS,
      JS,
      JSON_FILE,
    ];
  },
  onPreviewClick(e) {
    const b = e.target.closest(".ap-sample .ui-btn");
    if (b) toast(`"${b.textContent.trim()}" clicked (demo)`);
  },
  notes: {
    variantsLead: "Each one is the same picker with a different <code>data-variant</code>. Apply recolors nothing here; it only reports the color.",
    responsive: "The panel is at most 26rem wide and shrinks to its container. Swatches drop from six to four per row, and the advanced picker stacks its color area above the fields, when the panel is narrow.",
    a11y: "Swatches are a radio group with arrow-key movement, the color area is a keyboard slider, and every color can also be typed as HEX, RGB or HSL. Selection is shown by a check mark and a ring, not by color alone.",
    htmlCode: "HTML + CSS + one small JS file is what this page renders. Icons are inline SVG, so no sprite is needed.",
  },
};
