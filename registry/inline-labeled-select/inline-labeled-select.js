/*
 * Inline Labeled Select (UI asset, draft 0.1.0). Framework-free ES module. Pair it with inline-labeled-select.css.
 *
 * Write a normal <select>, add data-inline-select and data-label, and call initInlineSelects():
 *
 *   <select data-inline-select data-label="Mode" name="mode">
 *     <option value="teach" selected>Teach</option>
 *     <option value="practice">Practice</option>
 *   </select>
 *
 * The label, a divider, the selected value and a chevron share one clickable container. The original <select> stays
 * in the page (visually hidden) and is kept in sync, so forms, `name`, `required` and the native "input" and "change"
 * events keep working. The menu is a popover in the top layer, so no parent can clip it.
 *
 * Nothing runs at import time.
 */

/**
 * @typedef {{ label?: string, variant?: "outline" | "filled", size?: "sm" | "md", width?: "stable" | "auto" | "fill",
 *             onChange?: (value: string, detail: { index: number, text: string }) => void }} InlineSelectOptions
 */

const VARIANTS = ["outline", "filled"];
const SIZES = ["sm", "md"];
const WIDTHS = ["stable", "auto", "fill"];
const TYPEAHEAD_MS = 600;
const MAX_MENU_PX = 288;

const instances = new WeakMap();
let uid = 0;

const ICONS = {
  chevron: '<path d="m6 9 6 6 6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
};
const icon = (name, cls) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pick = (value, list, fallback) => (list.includes(value) ? value : fallback);

/**
 * Turn one <select> into an inline labeled select. Calling it twice on the same element returns the first instance.
 * A multiple select is not supported and throws.
 * @param {HTMLSelectElement} select
 * @param {InlineSelectOptions} [options]
 */
export function mountInlineSelect(select, options = {}) {
  if (!(select instanceof HTMLSelectElement)) throw new TypeError("mountInlineSelect needs a <select> element");
  if (select.multiple) throw new RangeError("A multiple select cannot be turned into an inline select");
  const existing = instances.get(select);
  if (existing) return existing;

  const o = {
    label: String(options.label ?? select.dataset.label ?? "").trim(),
    variant: pick(options.variant ?? select.dataset.variant, VARIANTS, "outline"),
    size: pick(options.size ?? select.dataset.size, SIZES, "md"),
    width: pick(options.width ?? select.dataset.width, WIDTHS, "stable"),
    onChange: options.onChange,
  };
  const id = `ui-iselect-${(uid += 1)}`;
  const state = { open: false, active: -1, typed: "", typedAt: 0 };
  /** @type {{ value: string, text: string, disabled: boolean }[]} */
  let items = [];

  /* ---- markup ---- */
  const root = document.createElement("span");
  root.className = "ui-iselect";
  root.dataset.variant = o.variant;
  root.dataset.size = o.size;
  root.dataset.width = o.width;
  root.dataset.open = "false";
  if (select.dataset.previewState) root.dataset.previewState = select.dataset.previewState; // documentation hook, see the CSS

  const fallbackName = o.label ? "" : select.getAttribute("aria-label") || select.labels?.[0]?.textContent?.trim() || "";
  root.innerHTML = `<button type="button" class="ui-iselect__trigger" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list"${
    o.label ? ` aria-labelledby="${id}-label"` : fallbackName ? ` aria-label="${esc(fallbackName)}"` : ""
  }>${
    o.label ? `<span class="ui-iselect__label" id="${id}-label" aria-hidden="true">${esc(o.label)}</span><span class="ui-iselect__divider" aria-hidden="true"></span>` : ""
  }<span class="ui-iselect__value"><span class="ui-iselect__current"></span><span class="ui-iselect__sizers" aria-hidden="true"></span></span>${icon("chevron", "ui-iselect__chevron")}</button>
<ul class="ui-iselect__list" id="${id}-list" role="listbox" popover="manual" hidden tabindex="-1"${
    o.label ? ` aria-labelledby="${id}-label"` : fallbackName ? ` aria-label="${esc(fallbackName)}"` : ""
  }></ul>`;

  const trigger = root.querySelector(".ui-iselect__trigger");
  const list = root.querySelector(".ui-iselect__list");
  const current = root.querySelector(".ui-iselect__current");
  const sizers = root.querySelector(".ui-iselect__sizers");

  const prev = { tabindex: select.getAttribute("tabindex"), ariaHidden: select.getAttribute("aria-hidden") };
  select.before(root);
  root.prepend(select);
  select.classList.add("ui-iselect__native");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  // A click on a <label for>, or a script, focusing the hidden <select> moves focus to the visible control instead.
  const onNativeFocus = () => trigger.focus();
  // Code that sets select.value and then dispatches "change" itself (some frameworks do) repaints the control.
  const onNativeChange = () => paint();
  select.addEventListener("focus", onNativeFocus);
  select.addEventListener("change", onNativeChange);

  /* ---- state -> DOM ---- */
  function paint() {
    const i = select.selectedIndex;
    current.textContent = i >= 0 && items[i] ? items[i].text : "";
    [...list.children].forEach((li, n) => li.setAttribute("aria-selected", String(n === i)));
    const off = select.matches(":disabled");
    trigger.disabled = off;
    root.dataset.disabled = String(off);
    if (off && state.open) close();
  }

  /** Read the <select> again: options, selection and disabled state. Called for you when the <select> changes. */
  function refresh() {
    items = [...select.options].map((opt) => ({ value: opt.value, text: opt.textContent.trim(), disabled: opt.matches(":disabled") }));
    list.innerHTML = items
      .map(
        (it, i) =>
          `<li class="ui-iselect__option" role="option" id="${id}-o${i}" data-index="${i}" aria-selected="false"${it.disabled ? ' aria-disabled="true"' : ""}><span class="ui-iselect__option-text">${esc(it.text)}</span>${icon("check", "ui-iselect__check")}</li>`
      )
      .join("");
    sizers.innerHTML = items.map((it) => `<span>${esc(it.text)}</span>`).join("");
    paint();
    if (state.open) setActive(Math.min(state.active, items.length - 1), false);
  }

  /* ---- option helpers ---- */
  const enabled = (i) => i >= 0 && i < items.length && !items[i].disabled;
  const firstEnabled = () => items.findIndex((_, i) => enabled(i));
  const lastEnabled = () => {
    for (let i = items.length - 1; i >= 0; i -= 1) if (enabled(i)) return i;
    return -1;
  };
  const step = (from, dir, count = 1) => {
    let at = from;
    for (let moved = 0; moved < count; moved += 1) {
      let next = at + dir;
      while (next >= 0 && next < items.length && !enabled(next)) next += dir;
      if (next < 0 || next >= items.length) break;
      at = next;
    }
    return at;
  };

  function setActive(i, scroll = true) {
    state.active = i;
    [...list.children].forEach((li, n) => li.toggleAttribute("data-active", n === i));
    if (i >= 0 && list.children[i]) {
      trigger.setAttribute("aria-activedescendant", `${id}-o${i}`);
      if (scroll) list.children[i].scrollIntoView({ block: "nearest" });
    } else trigger.removeAttribute("aria-activedescendant");
  }

  /* ---- menu position: below the trigger when there is room, else above; always inside the viewport ---- */
  function place() {
    const t = trigger.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const gap = 4;
    const edge = 8;
    list.style.minWidth = `${Math.round(t.width)}px`;
    list.style.maxHeight = "";
    const natural = list.scrollHeight + 2;
    const below = vh - t.bottom - gap - edge;
    const above = t.top - gap - edge;
    const down = below >= Math.min(natural, 160) || below >= above;
    list.style.maxHeight = `${Math.min(Math.max(96, down ? below : above), MAX_MENU_PX)}px`;
    const w = list.offsetWidth;
    const h = list.offsetHeight;
    list.style.left = `${Math.min(Math.max(t.left, edge), Math.max(edge, vw - w - edge))}px`;
    list.style.top = `${Math.max(edge, down ? t.bottom + gap : t.top - gap - h)}px`;
    list.dataset.placement = down ? "bottom" : "top";
  }

  function onOutside(e) {
    if (!root.isConnected) return close();
    if (!root.contains(e.target)) close();
  }
  function onViewport(e) {
    if (e.type === "scroll" && list.contains(e.target)) return;
    if (!root.isConnected) return close();
    const t = trigger.getBoundingClientRect();
    if (t.bottom < 0 || t.top > document.documentElement.clientHeight) return close();
    place();
  }

  function open() {
    if (state.open || trigger.disabled || !items.length) return;
    state.open = true;
    list.hidden = false;
    try {
      list.showPopover?.();
    } catch {
      /* without popover support the menu is a fixed-position list instead */
    }
    trigger.setAttribute("aria-expanded", "true");
    root.dataset.open = "true";
    place();
    setActive(enabled(select.selectedIndex) ? select.selectedIndex : firstEnabled());
    document.addEventListener("pointerdown", onOutside, true);
    window.addEventListener("resize", onViewport);
    window.addEventListener("scroll", onViewport, true);
  }

  function close() {
    if (!state.open) return;
    state.open = false;
    try {
      list.hidePopover?.();
    } catch {
      /* already closed */
    }
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    trigger.removeAttribute("aria-activedescendant");
    root.dataset.open = "false";
    state.active = -1;
    document.removeEventListener("pointerdown", onOutside, true);
    window.removeEventListener("resize", onViewport);
    window.removeEventListener("scroll", onViewport, true);
  }

  /** The user chose option i: update the <select>, fire its native events, close the menu. */
  function choose(i) {
    if (!enabled(i)) return;
    const changed = i !== select.selectedIndex;
    select.selectedIndex = i;
    paint();
    close();
    if (!changed) return;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
    o.onChange?.(items[i].value, { index: i, text: items[i].text });
  }

  /* ---- type-ahead: "p" goes to the next option starting with p, "pra" to one starting with pra ---- */
  function typeahead(ch) {
    const now = performance.now();
    state.typed = now - state.typedAt > TYPEAHEAD_MS ? ch : state.typed + ch;
    state.typedAt = now;
    const needle = state.typed.toLowerCase();
    const repeated = [...needle].every((c) => c === needle[0]);
    const key = repeated ? needle[0] : needle;
    const start = state.active >= 0 ? state.active : select.selectedIndex;
    const from = repeated ? start + 1 : start;
    for (let n = 0; n < items.length; n += 1) {
      const i = (((from + n) % items.length) + items.length) % items.length;
      if (enabled(i) && items[i].text.toLowerCase().startsWith(key)) return setActive(i);
    }
  }

  /* ---- events ---- */
  trigger.addEventListener("click", () => (state.open ? close() : open()));

  trigger.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const k = e.key;
    const typing = k.length === 1 && !e.altKey && (k !== " " || performance.now() - state.typedAt < TYPEAHEAD_MS);

    if (!state.open) {
      if (k === "ArrowDown" || k === "ArrowUp" || k === "Enter" || (k === " " && !typing)) {
        e.preventDefault();
        return open();
      }
      if (k === "Home" || k === "End") {
        e.preventDefault();
        open();
        return setActive(k === "Home" ? firstEnabled() : lastEnabled());
      }
      if (typing) {
        e.preventDefault();
        open();
        typeahead(k);
      }
      return;
    }

    switch (k) {
      case "ArrowDown":
        e.preventDefault();
        return setActive(step(state.active, 1));
      case "ArrowUp":
        e.preventDefault();
        return e.altKey ? choose(state.active) : setActive(step(state.active, -1));
      case "PageDown":
        e.preventDefault();
        return setActive(step(state.active, 1, 10));
      case "PageUp":
        e.preventDefault();
        return setActive(step(state.active, -1, 10));
      case "Home":
        e.preventDefault();
        return setActive(firstEnabled());
      case "End":
        e.preventDefault();
        return setActive(lastEnabled());
      case "Enter":
        e.preventDefault();
        return choose(state.active);
      case " ":
        e.preventDefault();
        return typing ? typeahead(k) : choose(state.active);
      case "Escape":
        e.preventDefault();
        e.stopPropagation(); // a surrounding dialog should not also close
        return close();
      case "Tab":
        return choose(state.active); // keeps the highlighted option, then lets focus move on
      default:
        if (typing) {
          e.preventDefault();
          typeahead(k);
        }
    }
  });
  // A button activates on the Space key-up; this picker already handled Space on key-down.
  trigger.addEventListener("keyup", (e) => e.key === " " && e.preventDefault());
  trigger.addEventListener("blur", () => close());

  // Keep focus on the trigger while the pointer is over the menu, so the menu is not closed by a blur.
  list.addEventListener("mousedown", (e) => e.preventDefault());
  // Follow the pointer only when it really moves. A menu that opens under a resting pointer (for example after a
  // keyboard open) makes the browser fire hover events on its own; those must not take the highlight from the keys.
  let lastPoint = "";
  list.addEventListener("mousemove", (e) => {
    const point = `${e.clientX},${e.clientY}`;
    if (point === lastPoint) return;
    lastPoint = point;
    const li = e.target.closest('[role="option"]');
    if (li && enabled(Number(li.dataset.index))) setActive(Number(li.dataset.index), false);
  });
  list.addEventListener("click", (e) => {
    const li = e.target.closest('[role="option"]');
    if (li) choose(Number(li.dataset.index));
  });

  /* ---- keep in sync with the <select> ---- */
  const watcher = new MutationObserver(() => (select.isConnected ? refresh() : teardown()));
  watcher.observe(select, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "selected", "label"] });
  const form = select.form;
  const onReset = () => setTimeout(refresh, 0); // the form resets the <select> after this event
  form?.addEventListener("reset", onReset);

  function teardown() {
    close();
    watcher.disconnect();
    form?.removeEventListener("reset", onReset);
    select.removeEventListener("focus", onNativeFocus);
    select.removeEventListener("change", onNativeChange);
  }

  refresh();

  const api = {
    root,
    trigger,
    getValue: () => select.value,
    /** Set the value without firing events. Returns false when no option has that value. */
    setValue(value) {
      const i = items.findIndex((it) => it.value === String(value));
      if (i < 0) return false;
      select.selectedIndex = i;
      paint();
      return true;
    },
    open,
    close,
    refresh,
    /** Remove the picker and give the <select> back as it was. */
    destroy() {
      teardown();
      select.classList.remove("ui-iselect__native");
      for (const [attr, value] of [["tabindex", prev.tabindex], ["aria-hidden", prev.ariaHidden]]) {
        if (value === null) select.removeAttribute(attr);
        else select.setAttribute(attr, value);
      }
      root.before(select);
      root.remove();
      instances.delete(select);
    },
  };
  instances.set(select, api);
  return api;
}

/**
 * Mount every select[data-inline-select] inside `root` that is not mounted yet.
 * `defaults` are options used when an element has no matching data attribute.
 */
export function initInlineSelects(root = document, defaults = {}) {
  return [...root.querySelectorAll("select[data-inline-select]")]
    .filter((el) => !instances.has(el))
    .map((el) => mountInlineSelect(el, { ...defaults, ...Object.fromEntries(["label", "variant", "size", "width"].filter((k) => el.dataset[k]).map((k) => [k, el.dataset[k]])) }));
}
