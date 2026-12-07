// "Interactive Demo" block used by the Card page: gallery controls plus modal, toast and dialog demos.
// It does not depend on the component's props, so it is not re-rendered when props change.
import { icon, toast, initTablist } from "../ui.js";
import { state, save } from "../state.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function openDemoDialog() {
  const dlg = document.getElementById("demoDialog");
  dlg.returnValue = "";
  dlg.showModal();
}

function stageHTML(tab) {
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

export const overlayDemo = {
  reactsToProps: false,

  html() {
    return `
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
      <div class="demo-stage" id="demoStage" role="tabpanel" aria-labelledby="dtab-${state.demoTab}">${stageHTML(state.demoTab)}</div>`;
  },

  wire(root) {
    $$("[data-demo-btn]", root).forEach((b) => b.addEventListener("click", () => toast(`${b.dataset.demoBtn} button clicked`)));
    const sw = $("#demoSwitch", root);
    sw.addEventListener("click", () => sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true")));

    const stage = $("#demoStage", root);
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
    initTablist($("#demoTabs", root), (id) => {
      state.demoTab = id;
      save();
      stage.setAttribute("aria-labelledby", `dtab-${id}`);
      stage.innerHTML = stageHTML(id);
      bindStage();
    });
  },
};
