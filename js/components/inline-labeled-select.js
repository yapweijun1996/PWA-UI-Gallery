// Inline Labeled Select module: preview markup, examples and usage code.
// The control itself is built by registry/inline-labeled-select/inline-labeled-select.js from a plain <select>.
// Every example function returns the exact HTML that is rendered and also shown as source. Labels are demo content.
import { toast } from "../ui.js";
import { initInlineSelects } from "../../registry/inline-labeled-select/inline-labeled-select.js";

const MODES = [["teach", "Teach"], ["practice", "Practice"], ["analyze", "Analyze"]];
const MODES_SOON = [["teach", "Teach"], ["practice", "Practice"], ["analyze", "Analyze (soon)"]];
const LEVELS = [["auto", "Auto"], ["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]];
const VARIANT_LABEL = { outline: "Outline", filled: "Filled" };
const STATES = [
  ["Default", "Resting", undefined],
  ["Hover", "Pointer over the control", "hover"],
  ["Focus", "Keyboard focus", "focus"],
  ["Expanded", "Menu open", "expanded"],
  ["Disabled", "Not available", "disabled"],
];

// The toolbar choices live for the page session, so changing a prop keeps what you picked.
const chosen = { mode: "teach", level: "auto" };

/** One <select> as HTML. Only attributes that differ from the defaults are written, so the copied code stays short. */
function selectHTML({ label, name, options, value, variant = "outline", size = "md", width = "stable", disabled = false, disabledOptions = [], previewState }) {
  const attrs = ["data-inline-select", `data-label="${label}"`];
  if (variant !== "outline") attrs.push(`data-variant="${variant}"`);
  if (size !== "md") attrs.push(`data-size="${size}"`);
  if (width !== "stable") attrs.push(`data-width="${width}"`);
  if (previewState) attrs.push(`data-preview-state="${previewState}"`);
  if (name) attrs.push(`name="${name}"`);
  if (disabled) attrs.push("disabled");
  const open = `<select ${attrs.join(" ")}>`;
  const head = open.length <= 84 ? open : `<select ${attrs.slice(0, 2).join(" ")}\n  ${attrs.slice(2).join(" ")}>`;
  const rows = options.map(([v, t]) => `  <option value="${v}"${v === value ? " selected" : ""}${disabledOptions.includes(v) ? " disabled" : ""}>${t}</option>`);
  return `${head}\n${rows.join("\n")}\n</select>`;
}

const summary = (bar) =>
  [...bar.querySelectorAll("select[data-inline-select]")].map((s) => `${s.dataset.label}: ${s.selectedOptions[0]?.textContent.trim() ?? ""}`).join(" · ");
const textOf = (options, value) => options.find(([v]) => v === value)?.[1] ?? "";

/* ---------- Live Preview ---------- */
function previewHTML(p) {
  const look = { variant: p.variant, size: p.size, width: p.width };
  const toolbar = [
    selectHTML({ label: "Mode", name: "mode", options: MODES, value: chosen.mode, disabled: p.disabled, ...look }),
    selectHTML({ label: "Level", name: "level", options: LEVELS, value: chosen.level, disabled: p.disabled, ...look }),
    `<button type="button" class="ui-btn" data-variant="primary" data-size="sm" data-ils-run>Run</button>`,
  ].join("\n");
  const states = STATES.map(
    ([name, hint, state]) => `<div class="ils-state">
  <div class="ils-state__name"><strong>${name}</strong><span>${hint}</span></div>
  <div>${selectHTML({ label: "Mode", options: MODES, value: "teach", variant: p.variant, size: p.size, disabled: state === "disabled", previewState: state === "disabled" ? undefined : state })}</div>
</div>`
  ).join("\n");
  return `<section class="spec-block"><h3 class="spec-block__title">Toolbar</h3>
<div class="ils-toolbar" data-ils-toolbar>${toolbar}</div>
<output class="ils-out" data-ils-out>Mode: ${textOf(MODES, chosen.mode)} · Level: ${textOf(LEVELS, chosen.level)}</output></section>
<section class="spec-block"><h3 class="spec-block__title">States</h3><div class="ils-states">${states}</div></section>`;
}

/** Called after any of this module's HTML is put on the page: upgrade the selects, once wire the change summary. */
const wired = new WeakSet();
function hydrate(root) {
  initInlineSelects(root);
  if (wired.has(root)) return;
  wired.add(root);
  root.addEventListener("change", (e) => {
    const bar = e.target.closest?.("[data-ils-toolbar]");
    if (!bar) return;
    if (e.target.name in chosen) chosen[e.target.name] = e.target.value;
    const out = root.querySelector("[data-ils-out]");
    if (out) out.textContent = summary(bar);
  });
}

/* ---------- Examples ---------- */
const examples = {
  basic: () => selectHTML({ label: "Mode", name: "mode", options: MODES, value: "teach" }),

  "filled-toolbar": () =>
    [
      selectHTML({ label: "Mode", options: MODES, value: "practice", variant: "filled", size: "sm" }),
      selectHTML({ label: "Level", options: LEVELS, value: "auto", variant: "filled", size: "sm" }),
    ].join("\n"),

  "full-width": () => selectHTML({ label: "Level", options: LEVELS, value: "intermediate", width: "fill" }),

  disabled: () =>
    [
      selectHTML({ label: "Mode", options: MODES_SOON, value: "teach", disabledOptions: ["analyze"] }),
      selectHTML({ label: "Level", options: LEVELS, value: "auto", disabled: true }),
    ].join("\n"),
};

/* ---------- Usage code (Code panel) ---------- */
const htmlUsage = (p) => `<link rel="stylesheet" href="inline-labeled-select.css">

${selectHTML({ label: "Mode", name: "mode", options: MODES, value: "teach", variant: p.variant, size: p.size, width: p.width, disabled: p.disabled })}

<script type="module">
  import { initInlineSelects } from "./inline-labeled-select.js";

  initInlineSelects(document);

  // The original <select> still fires input and change, so existing form code keeps working.
  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-inline-select]")) {
      // e.target.name and e.target.value hold the choice
    }
  });
</script>
`;

function reactUsage(p) {
  const attrs = ['label="Mode"', "options={MODES}", "value={mode}", "onChange={setMode}"];
  if (p.variant !== "outline") attrs.push(`variant="${p.variant}"`);
  if (p.size !== "md") attrs.push(`size="${p.size}"`);
  if (p.width !== "stable") attrs.push(`width="${p.width}"`);
  if (p.disabled) attrs.push("disabled");
  return `import { useState } from "react";
import { InlineLabeledSelect } from "./react/inline-labeled-select";

const MODES = [
  { value: "teach", label: "Teach" },
  { value: "practice", label: "Practice" },
  { value: "analyze", label: "Analyze" },
];

export function ModePicker() {
  const [mode, setMode] = useState("teach");
  return (
    <InlineLabeledSelect
      ${attrs.join("\n      ")}
    />
  );
}
`;
}

const CSS = { name: "inline-labeled-select.css", lang: "css", label: "CSS", src: "registry/inline-labeled-select/inline-labeled-select.css" };
const JS = { name: "inline-labeled-select.js", lang: "tsx", label: "JS", src: "registry/inline-labeled-select/inline-labeled-select.js" };
const JSON_FILE = { name: "registry.json", lang: "json", label: "JSON", src: "registry/inline-labeled-select/inline-labeled-select.json" };

export default {
  id: "inline-labeled-select",
  previewClass: "preview-stack",
  exampleLayout: "row",
  previewHTML,
  variantHTML: (p, v) =>
    `<div class="variant__stage">${selectHTML({ label: "Mode", options: MODES, value: "teach", variant: v, size: p.size, width: p.width, disabled: p.disabled })}</div>`,
  hydrate,
  examples,
  files(framework, p) {
    if (framework === "html") return [{ name: "index.html", lang: "html", label: "HTML", text: () => htmlUsage(p) }, CSS, JS, JSON_FILE];
    return [
      { name: "inline-labeled-select.tsx", lang: "tsx", label: "TSX", text: () => reactUsage(p) },
      { name: "react/inline-labeled-select.tsx", lang: "tsx", label: "TSX", src: "registry/inline-labeled-select/react/inline-labeled-select.tsx" },
      CSS,
      JS,
      JSON_FILE,
    ];
  },
  onPreviewClick(e) {
    const run = e.target.closest("[data-ils-run]");
    if (!run) return;
    const bar = run.closest("[data-ils-toolbar]");
    toast(`Run with ${summary(bar)} (demo only, nothing was started)`);
  },
  notes: {
    variantsLead: `Each one only changes <code>data-variant</code> (${Object.values(VARIANT_LABEL).join(" or ").toLowerCase()}); size, width and disabled follow your Props settings.`,
    responsive: "The label never wraps and a long value is cut with an ellipsis. A toolbar of selects wraps onto the next line, and a full-width select follows its container. The menu stays inside the screen and opens above the control when there is no room below.",
    a11y: "The container is one native <code>&lt;button&gt;</code> with the combobox role, named by its label; the menu is a listbox. Arrow keys, Home, End, Enter, Space, Escape and type-ahead work, and focus stays on the control while the menu is open.",
    htmlCode: "HTML + CSS + one small JS file is what this page renders. Icons are inline SVG. The original select stays in the page, so forms keep working.",
  },
};
