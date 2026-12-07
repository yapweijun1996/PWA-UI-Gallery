// Shared UI helpers: escaping, icons, toasts, clipboard, popovers, tablists.
export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const icon = (id, cls = "") => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;

/* ---------- toasts ---------- */
export function toast(message, { type = "info", action = null, sticky = false } = {}) {
  const box = document.getElementById("toasts");
  while (box.children.length >= 4) box.firstElementChild.remove();

  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  const iconId = type === "error" ? "alert" : type === "success" ? "check" : "info";
  el.innerHTML = `<span class="toast__icon">${icon(iconId)}</span><span class="toast__msg">${esc(message)}</span>`;

  const remove = () => el.remove();
  if (action) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toast__action";
    b.textContent = action.label;
    b.addEventListener("click", () => {
      action.onClick();
      remove();
    });
    el.append(b);
  }
  const close = document.createElement("button");
  close.type = "button";
  close.className = "icon-btn toast__close";
  close.setAttribute("aria-label", "Dismiss notification");
  close.innerHTML = icon("x");
  close.addEventListener("click", remove);
  el.append(close);

  box.append(el);
  if (!sticky) setTimeout(remove, 4500);
}

/* ---------- clipboard / download ---------- */
export async function copyText(text, label = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
    toast(label, { type: "success" });
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      if (ok) {
        toast(label, { type: "success" });
        return true;
      }
    } catch {
      /* fall through */
    }
    toast("Copy failed. Select the text and copy it manually.", { type: "error" });
    return false;
  }
}

export function download(filename, text, mime = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function openText(text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  window.open(url, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* ---------- popovers (one open at a time) ---------- */
let openPop = null;
function closePop(focusBtn = false) {
  if (!openPop) return;
  const { btn, panel } = openPop;
  panel.hidden = true;
  btn.setAttribute("aria-expanded", "false");
  if (focusBtn) btn.focus();
  openPop = null;
}
document.addEventListener("click", (e) => {
  if (openPop && !openPop.panel.contains(e.target) && !openPop.btn.contains(e.target)) closePop();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && openPop) {
    e.stopPropagation();
    closePop(true);
  }
});

export function initPopover(btn, panel) {
  if (!btn || !panel) return;
  const isMenu = panel.getAttribute("role") === "menu";
  const items = () => [...panel.querySelectorAll('[role^="menuitem"]')];

  btn.addEventListener("click", () => {
    if (openPop && openPop.btn === btn) return closePop();
    closePop();
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    openPop = { btn, panel };
    if (isMenu) (items().find((i) => i.getAttribute("aria-checked") === "true") || items()[0])?.focus();
  });
  if (isMenu) {
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" && panel.hidden) {
        e.preventDefault();
        btn.click();
      }
    });
    panel.addEventListener("keydown", (e) => {
      const list = items();
      const i = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown") (e.preventDefault(), list[(i + 1) % list.length].focus());
      if (e.key === "ArrowUp") (e.preventDefault(), list[(i - 1 + list.length) % list.length].focus());
      if (e.key === "Home") (e.preventDefault(), list[0].focus());
      if (e.key === "End") (e.preventDefault(), list[list.length - 1].focus());
      if (e.key === "Tab") closePop();
    });
    panel.addEventListener("click", (e) => {
      if (e.target.closest('[role^="menuitem"]')) closePop(true);
    });
  }
}

/* ---------- tablist with roving tabindex ---------- */
export function initTablist(list, onSelect) {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const select = (i, { focus = false, silent = false } = {}) => {
    tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(i === j));
      t.tabIndex = i === j ? 0 : -1;
    });
    if (focus) tabs[i].focus();
    if (!silent) onSelect?.(tabs[i].dataset.id, tabs[i]);
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(i));
    t.addEventListener("keydown", (e) => {
      const n = tabs.length;
      const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (next !== undefined) {
        e.preventDefault();
        select(next, { focus: true });
      }
    });
  });
  return { select, tabs };
}
