// App shell: router, sidebar, command palette, mobile drawer, service worker.
import { applyTheme } from "./theme.js";
import { toast, initPopover, esc, icon } from "./ui.js";
import { loadIndex, loadComponent } from "./registry.js";
import { loadModule } from "./components/index.js";
import {
  topNavHTML,
  sidebarHTML,
  listView,
  placeholderView,
  notFoundView,
  errorView,
  detailView,
  mcpView,
  TOP_NAV,
} from "./views.js";

const $ = (sel) => document.querySelector(sel);
const main = $("#main");

let index = null;
let tagsExpanded = false;
let firstRender = true;

applyTheme();

/* =========================================================
   Router
   ========================================================= */
function parseRoute() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path, q] = raw.split("?");
  const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
  return { parts, query: Object.fromEntries(new URLSearchParams(q || "")) };
}

const PLACEHOLDERS = {
  pages: ["Pages", "Full page and site templates (landing pages, dashboards, storefronts) are planned but not built yet."],
  "design-system": ["Design System", "A browsable view of tokens, type and spacing is planned. For now, colors are listed in the Theme tab of each component."],
  playground: ["Playground", "A standalone playground is not built. Use the Props panel on a component page to try settings live."],
  docs: ["Docs", "Documentation pages are not published here yet."],
};

async function render() {
  const { parts, query } = parseRoute();

  if (!parts.length) {
    history.replaceState(null, "", "#/components/data-display/card");
    return render();
  }

  try {
    index = index || (await loadIndex());
  } catch (err) {
    errorView(main, err.message, () => {
      index = null;
      render();
    });
    return;
  }

  const section = parts[0];
  const route = { section, category: null, tag: null };
  let title = "PWA UI Gallery";

  if (section === "components") {
    const cat = parts[1] ? index.categories.find((c) => c.id === parts[1]) : null;
    route.category = cat?.id || null;

    if (parts.length === 1) {
      title = "All Components";
      listView(main, {
        index,
        title,
        lead: `${index.total_planned} assets are planned (design only). ${index.components.length} published.`,
        items: index.components,
      });
    } else if (!cat) {
      title = "Category";
      notFoundView(main, "This category");
    } else if (parts.length === 2) {
      title = cat.label;
      const items = index.components.filter((c) => c.category === cat.id);
      listView(main, { index, title, lead: `${cat.planned} planned · ${items.length} published`, items });
    } else {
      const found = await loadComponent(index, parts[2]).catch(() => undefined);
      if (found === undefined) {
        errorView(main, "The component file could not be read", render);
      } else if (!found || found.meta.category !== cat.id) {
        title = "Not found";
        notFoundView(main, "This component");
      } else {
        const mod = await loadModule(found.meta.id);
        if (mod) {
          title = found.comp.name;
          detailView(main, { index, meta: found.meta, comp: found.comp, mod, tab: query.tab });
        } else {
          errorView(main, "The preview code for this component could not be loaded", render);
        }
      }
    }
  } else if (section === "tag" && parts[1]) {
    route.tag = parts[1];
    title = `#${parts[1]}`;
    const items = index.components.filter((c) => c.tags.includes(parts[1]));
    listView(main, { index, title, lead: `${items.length} published component${items.length === 1 ? "" : "s"} with this tag`, items });
  } else if (section === "mcp") {
    title = "AI Agent (MCP)";
    await mcpView(main, index);
  } else if (PLACEHOLDERS[section]) {
    title = PLACEHOLDERS[section][0];
    placeholderView(main, { title, text: PLACEHOLDERS[section][1] });
  } else {
    title = "Not found";
    notFoundView(main, "This page");
  }

  document.title = `${title} · PWA UI Gallery`;
  const navSection = section === "tag" ? "components" : section;
  $("#topnav").innerHTML = topNavHTML(navSection);
  $("#drawerNav").innerHTML = topNavHTML(navSection);
  renderSidebars(route);
  lastRoute = route;

  if (!firstRender) {
    (document.getElementById("page-title") || main).focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  firstRender = false;
}

let lastRoute = { section: "components", category: null, tag: null };

function renderSidebars(route) {
  const html = sidebarHTML(index, route, tagsExpanded);
  $("#sidebar").innerHTML = html;
  $("#drawerSidebar").innerHTML = html;
}

document.addEventListener("click", (e) => {
  const more = e.target.closest("[data-tag-more]");
  if (more) {
    tagsExpanded = !tagsExpanded;
    const inDrawer = !!more.closest("#navDrawer");
    renderSidebars(lastRoute);
    (inDrawer ? $("#drawerSidebar") : $("#sidebar")).querySelector("[data-tag-more]")?.focus();
  }
  if (e.target.closest("#navDrawer a")) $("#navDrawer").close();
});

window.addEventListener("hashchange", render);

/* =========================================================
   Header: popovers, drawer, command palette
   ========================================================= */
initPopover($("#bellBtn"), $("#bellPanel"));
initPopover($("#avatarBtn"), $("#avatarPanel"));

const drawer = $("#navDrawer");
$("#menuBtn").addEventListener("click", () => drawer.showModal());
$("#drawerClose").addEventListener("click", () => drawer.close());
drawer.addEventListener("click", (e) => {
  if (e.target === drawer) drawer.close();
});
matchMedia("(min-width: 60rem)").addEventListener("change", (e) => {
  if (e.matches && drawer.open) drawer.close();
});

/* ---- command palette ---- */
const palette = $("#palette");
const pInput = $("#paletteInput");
const pList = $("#paletteList");
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
$("#searchKbd").textContent = isMac ? "⌘K" : "Ctrl K";

let results = [];
let active = 0;

function searchItems() {
  const items = [];
  index.components.forEach((c) =>
    items.push({ type: "Component", icon: "layers", label: c.name, sub: c.summary, href: `#/components/${c.category}/${c.id}`, hay: [c.name, c.summary, c.category, ...c.tags].join(" ").toLowerCase() })
  );
  index.categories.forEach((c) =>
    items.push({ type: "Category", icon: c.icon, label: c.label, sub: `${c.planned} planned`, href: `#/components/${c.id}`, hay: `${c.label} ${c.id}`.toLowerCase() })
  );
  index.tags.forEach((t) => items.push({ type: "Tag", icon: "list", label: `#${t}`, sub: "Tag", href: `#/tag/${encodeURIComponent(t)}`, hay: t.toLowerCase() }));
  TOP_NAV.filter((n) => n.id !== "components").forEach((n) =>
    items.push({ type: "Section", icon: n.icon, label: n.label, sub: "Section", href: n.href, hay: n.label.toLowerCase() })
  );
  return items;
}

function renderResults() {
  const terms = pInput.value.toLowerCase().split(/\s+/).filter(Boolean);
  results = searchItems()
    .filter((it) => terms.every((t) => it.hay.includes(t)))
    .sort((a, b) => Number(b.label.toLowerCase().startsWith(terms[0] || "")) - Number(a.label.toLowerCase().startsWith(terms[0] || "")))
    .slice(0, 40);
  active = 0;
  pList.innerHTML = results.length
    ? results
        .map(
          (r, i) => `<li role="option" id="pr-${i}" data-i="${i}" aria-selected="${i === active}">
            ${icon(r.icon)}<span class="palette__label"><strong>${esc(r.label)}</strong><small>${esc(r.sub)}</small></span><span class="palette__type">${r.type}</span></li>`
        )
        .join("")
    : `<li class="palette__empty" role="presentation">No results for “${esc(pInput.value)}”.</li>`;
  syncActive();
}

function syncActive() {
  [...pList.querySelectorAll('[role="option"]')].forEach((el, i) => el.setAttribute("aria-selected", String(i === active)));
  if (results.length) {
    pInput.setAttribute("aria-activedescendant", `pr-${active}`);
    pList.querySelector(`#pr-${active}`)?.scrollIntoView({ block: "nearest" });
  } else {
    pInput.removeAttribute("aria-activedescendant");
  }
}

function go(i) {
  const r = results[i];
  if (!r) return;
  palette.close();
  location.hash = r.href;
}

function openPalette() {
  if (!index || palette.open) return;
  if (drawer.open) drawer.close();
  pInput.value = "";
  palette.showModal();
  renderResults();
  pInput.focus();
}

$("#searchBtn").addEventListener("click", openPalette);
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    openPalette();
  }
});
pInput.addEventListener("input", renderResults);
pInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown" && results.length) (e.preventDefault(), (active = (active + 1) % results.length), syncActive());
  if (e.key === "ArrowUp" && results.length) (e.preventDefault(), (active = (active - 1 + results.length) % results.length), syncActive());
  if (e.key === "Enter") (e.preventDefault(), go(active));
});
pList.addEventListener("click", (e) => {
  const li = e.target.closest("[data-i]");
  if (li) go(Number(li.dataset.i));
});
palette.addEventListener("click", (e) => {
  if (e.target === palette) palette.close();
});

/* ---- native demo dialog result ---- */
$("#demoDialog").addEventListener("close", (e) => {
  if (e.target.returnValue === "confirm") toast("Confirmed (demo only, nothing changed)", { type: "success" });
  else if (e.target.returnValue === "cancel") toast("Cancelled");
});

/* =========================================================
   Service worker (offline shell + explicit update)
   ========================================================= */
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  let reloading = false;
  navigator.serviceWorker.register("sw.js").then((reg) => {
    reg.addEventListener("updatefound", () => {
      const worker = reg.installing;
      worker?.addEventListener("statechange", () => {
        if (worker.state === "installed" && navigator.serviceWorker.controller) {
          toast("A new version is ready.", {
            sticky: true,
            action: {
              label: "Reload",
              onClick: () => {
                reloading = true;
                worker.postMessage("SKIP_WAITING");
              },
            },
          });
        }
      });
    });
  }).catch(() => {
    /* app still works without a service worker */
  });
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (reloading) location.reload();
  });
}

render();
