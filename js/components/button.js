// Button module: preview markup, examples and usage code.
// Every example function returns the exact HTML that is rendered and also shown as source.
// All labels are demo content; nothing here saves, sends or buys anything.
import { toast, copyText } from "../ui.js";

const VARIANTS = ["primary", "secondary", "outline", "ghost", "danger", "link"];
const VARIANT_LABEL = { primary: "Primary", secondary: "Secondary", outline: "Outline", ghost: "Ghost", danger: "Delete", link: "Link" };
const SIZE_LABEL = { sm: "Small", md: "Medium", lg: "Large" };

/*
 * Self-contained SVG icons: no sprite and no icon library needed. Outline icons keep their own stroke attributes,
 * and the solid icon sets fill="currentColor". Both follow the button's text color.
 */
const outlineSvg = (path) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"\n  stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">\n  ${path}\n</svg>`;
const solidSvg = (path) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">\n  ${path}\n</svg>`;
const INLINE_ICONS = {
  plus: outlineSvg('<path d="M12 5v14M5 12h14"/>'),
  close: outlineSvg('<path d="M6 6l12 12M18 6L6 18"/>'),
  play: solidSvg('<path d="M8 5v14l11-7z"/>'),
};

const svg = (id, cls = "") => `<svg${cls ? ` class="${cls}"` : ""} aria-hidden="true"><use href="#i-${id}"/></svg>`;

/**
 * One button as HTML. Only attributes that differ from the CSS defaults are written,
 * so the code people copy stays short.
 */
function button(o = {}) {
  const {
    variant = "primary",
    size = "md",
    radius = "md",
    icon = "none",
    iconId = "download",
    iconClass = "",
    iconSvg = "",
    block = false,
    loading = false,
    disabled = false,
    pressed,
    label = "Button",
    extra = [],
  } = o;
  const attrs = ['type="button"', 'class="ui-btn"', `data-variant="${variant}"`];
  if (size !== "md") attrs.push(`data-size="${size}"`);
  if (radius !== "md") attrs.push(`data-radius="${radius}"`);
  if (icon !== "none") attrs.push(`data-icon="${icon}"`);
  if (block) attrs.push('data-block="true"');
  if (pressed !== undefined) attrs.push(`aria-pressed="${pressed}"`);
  if (loading) attrs.push('aria-busy="true"', 'aria-disabled="true"');
  if (disabled) attrs.push("disabled");
  if (icon === "only") attrs.push(`aria-label="${label}"`);
  attrs.push(...extra);

  if (iconSvg) {
    // Inline SVG is long, so lay the button out over several lines.
    const indent = (t) => t.split("\n").map((l) => `  ${l}`).join("\n");
    const lines = icon === "only" ? [indent(iconSvg)] : icon === "end" ? [`  ${label}`, indent(iconSvg)] : [indent(iconSvg), `  ${label}`];
    const open = `<button ${attrs.join(" ")}>`;
    const head = open.length <= 84 ? open : `<button ${attrs.slice(0, 2).join(" ")}\n  ${attrs.slice(2).join(" ")}>`;
    return `${head}\n${lines.join("\n")}\n</button>`;
  }
  const ic = svg(iconId, iconClass);
  const inner = icon === "only" ? ic : icon === "start" ? ic + label : icon === "end" ? label + ic : label;
  const oneLine = `<button ${attrs.join(" ")}>${inner}</button>`;
  if (oneLine.length <= 84) return oneLine;
  // Long tags: type and class on the first line, the other attributes together on the next.
  return `<button ${attrs.slice(0, 2).join(" ")}\n  ${attrs.slice(2).join(" ")}>${inner}</button>`;
}

const buttonFromProps = (p, extra = {}) =>
  button({
    variant: p.variant,
    size: p.size,
    radius: p.radius,
    icon: p.icon,
    block: p.block,
    loading: p.loading,
    disabled: p.disabled,
    label: p.loading ? "Downloading…" : "Download",
    ...extra,
  });

/* ---------- Live Preview ---------- */
const section = (title, html) =>
  `<section class="spec-block"><h3 class="spec-block__title">${title}</h3><div class="btn-row">${html}</div></section>`;

function previewHTML(p) {
  const base = { size: p.size, radius: p.radius };
  const variants = VARIANTS.map((v) => button({ ...base, variant: v, label: VARIANT_LABEL[v] })).join("\n");
  const sizes = ["sm", "md", "lg"].map((s) => button({ variant: p.variant, radius: p.radius, size: s, label: SIZE_LABEL[s] })).join("\n");
  const icons = [
    button({ ...base, variant: p.variant, icon: "start", iconId: "download", label: "Download" }),
    button({ ...base, variant: p.variant, icon: "end", iconId: "arrow-right", label: "Next" }),
    button({ ...base, variant: p.variant, icon: "only", iconId: "share", label: "Share" }),
  ].join("\n");
  const states = [
    button({ ...base, variant: p.variant, label: "Default" }),
    button({ ...base, variant: p.variant, label: "Disabled", disabled: true }),
    button({ ...base, variant: p.variant, label: "Loading…", loading: true }),
    button({ ...base, variant: "outline", icon: "start", iconId: "star", iconClass: "ui-btn__fill", pressed: false, label: "Favorite" }),
  ].join("\n");
  const block = button({ ...base, variant: p.variant, block: true, label: "Continue" });
  return [section("Variants", variants), section("Sizes", sizes), section("Icons", icons), section("States", states), section("Full width", block)].join("\n");
}

/* ---------- Examples ---------- */
const examples = {
  "icon-button": (p) =>
    [
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "only", iconId: "share", label: "Share" }),
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "only", iconId: "copy", label: "Copy link" }),
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "only", iconId: "download", label: "Download" }),
    ].join("\n"),

  "svg-button": (p) =>
    [
      button({ variant: "primary", size: p.size, radius: p.radius, icon: "start", iconSvg: INLINE_ICONS.plus, label: "Add item" }),
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "start", iconSvg: INLINE_ICONS.play, label: "Play" }),
      button({ variant: "ghost", size: p.size, radius: p.radius, icon: "only", iconSvg: INLINE_ICONS.close, label: "Close" }),
    ].join("\n"),

  "loading-button": (p) =>
    [
      button({ variant: "primary", size: p.size, radius: p.radius, label: "Save changes", extra: ['data-demo="loading"'] }),
      button({ variant: "primary", size: p.size, radius: p.radius, label: "Saving…", loading: true }),
    ].join("\n"),

  "toggle-button": (p) =>
    [
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "start", iconId: "star", iconClass: "ui-btn__fill", pressed: false, label: "Favorite" }),
      button({ variant: "outline", size: p.size, radius: p.radius, icon: "start", iconId: "star", iconClass: "ui-btn__fill", pressed: true, label: "Favorite" }),
    ].join("\n"),

  "button-group": (p) => {
    const b = (label, pressed) => `  ${button({ variant: "outline", size: p.size, radius: p.radius, pressed, label })}`;
    return `<div class="ui-btn-group" role="group" aria-label="Time range">\n${b("Day", true)}\n${b("Week", false)}\n${b("Month", false)}\n</div>`;
  },

  "copy-button": (p) =>
    button({ variant: "secondary", size: p.size, radius: p.radius, icon: "start", iconId: "copy", label: "Copy path", extra: ['data-copy-text="registry/button/button.css"'] }),

  "link-button": (p) => {
    const attrs = ['class="ui-btn"', 'data-variant="outline"', 'data-icon="end"'];
    if (p.size !== "md") attrs.push(`data-size="${p.size}"`);
    if (p.radius !== "md") attrs.push(`data-radius="${p.radius}"`);
    attrs.push('href="registry/button/button.json"', 'target="_blank"', 'rel="noopener"');
    return `<a ${attrs.slice(0, 2).join(" ")}\n  ${attrs.slice(2).join(" ")}>View spec${svg("external")}</a>`;
  },
};

/* ---------- Usage code (Code panel) ---------- */
function reactUsage(p) {
  const attrs = [];
  if (p.variant !== "primary") attrs.push(`variant="${p.variant}"`);
  if (p.size !== "md") attrs.push(`size="${p.size}"`);
  if (p.radius !== "md") attrs.push(`radius="${p.radius}"`);
  if (p.icon !== "none") attrs.push(`icon="${p.icon}"`);
  if (p.icon === "only") attrs.push('aria-label="Download"');
  if (p.loading) attrs.push("loading");
  if (p.disabled) attrs.push("disabled");
  if (p.block) attrs.push("block");
  const label = p.loading ? "Downloading…" : "Download";
  const icon = '<svg aria-hidden="true">{/* your icon */}</svg>';
  const children = p.icon === "only" ? icon : p.icon === "start" ? `${icon}\n      ${label}` : p.icon === "end" ? `${label}\n      ${icon}` : label;
  const tag = attrs.length ? `<Button ${attrs.join(" ")}>` : "<Button>";
  return `import { Button } from "@/components/ui/button";

export function ButtonDemo() {
  return (
    ${tag}
      ${children}
    </Button>
  );
}
`;
}

const htmlUsage = (p) => `<link rel="stylesheet" href="button.css">

${buttonFromProps(p)}
`;

/* ---------- Click behavior for demo previews ---------- */
function fakeSave(b) {
  const before = b.innerHTML;
  b.setAttribute("aria-busy", "true");
  b.setAttribute("aria-disabled", "true");
  b.textContent = "Saving…";
  setTimeout(() => {
    b.removeAttribute("aria-busy");
    b.removeAttribute("aria-disabled");
    b.innerHTML = before;
    toast("Saved (demo only, nothing was stored)", { type: "success" });
  }, 1500);
}

async function copyDemo(b) {
  const before = b.innerHTML;
  if (await copyText(b.dataset.copyText, "Path copied")) {
    b.innerHTML = `${svg("check")}Copied`;
    setTimeout(() => (b.innerHTML = before), 1200);
  }
}

function onPreviewClick(e) {
  const b = e.target.closest("button");
  if (!b) return;
  // A loading button keeps focus, so the click still fires. Ignore it, as real code should.
  if (b.getAttribute("aria-disabled") === "true") return;

  const group = b.closest(".ui-btn-group");
  if (group) {
    group.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    return;
  }
  if (b.hasAttribute("aria-pressed")) {
    b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    return;
  }
  if (b.dataset.demo === "loading") return fakeSave(b);
  if (b.dataset.copyText) return copyDemo(b);
  const label = b.textContent.trim() || b.getAttribute("aria-label");
  toast(`"${label}" clicked (demo)`);
}

/* ---------- Interactive Demo: one button that follows the Props panel ---------- */
const demo = {
  reactsToProps: true,

  html(p) {
    return `<div class="stage-center">
      <div class="demo-slot">${buttonFromProps(p)}</div>
      <output class="demo-out" id="btnOut">Not clicked yet.</output>
      <p class="stage-note">This button follows the <strong>Props</strong> panel. Try <em>loading</em>, <em>disabled</em> and <em>icon</em>.</p>
    </div>`;
  },

  wire(root, p) {
    const out = root.querySelector("#btnOut");
    const b = root.querySelector(".ui-btn");
    if (p.loading) out.textContent = "Loading: clicks are ignored.";
    if (p.disabled) out.textContent = "Disabled: it cannot be clicked or focused.";
    let n = 0;
    b.addEventListener("click", () => {
      if (b.getAttribute("aria-disabled") === "true") return;
      n += 1;
      out.textContent = `Clicked ${n} time${n === 1 ? "" : "s"}.`;
    });
  },
};

export default {
  id: "button",
  previewClass: "preview-stack",
  exampleLayout: "row",
  previewHTML,
  variantHTML: (p, v) => `<div class="variant__stage">${button({ variant: v, size: p.size, radius: p.radius, label: VARIANT_LABEL[v] })}</div>`,
  examples,
  files(framework, p) {
    if (framework === "html") {
      return [
        { name: "index.html", lang: "html", label: "HTML", text: () => htmlUsage(p) },
        { name: "button.css", lang: "css", label: "CSS", src: "registry/button/button.css" },
        { name: "registry.json", lang: "json", label: "JSON", src: "registry/button/button.json" },
      ];
    }
    return [
      { name: "button.tsx", lang: "tsx", label: "TSX", text: () => reactUsage(p) },
      { name: "ui/button.tsx", lang: "tsx", label: "TSX", src: "registry/button/react/button.tsx" },
      { name: "button.css", lang: "css", label: "CSS", src: "registry/button/button.css" },
      { name: "registry.json", lang: "json", label: "JSON", src: "registry/button/button.json" },
    ];
  },
  demo,
  onPreviewClick,
  notes: {
    variantsLead: "Each one only changes <code>data-variant</code>; size and radius follow your Props settings.",
    responsive: "Button labels never wrap. A row of buttons wraps onto the next line when the width runs out, and a full-width button fills its container.",
    a11y: "Buttons are native <code>&lt;button&gt;</code> elements, so Tab, Enter and Space work without extra code. Icon-only buttons need an <code>aria-label</code>, and decorative SVG icons should be <code>aria-hidden</code>.",
  },
};
