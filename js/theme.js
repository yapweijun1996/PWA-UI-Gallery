// Theme (light / dark / system) and brand. Tokens live in css/tokens.css.
const root = document.documentElement;
const media = matchMedia("(prefers-color-scheme: light)");

export const THEMES = [
  { id: "light", label: "Light", icon: "sun" },
  { id: "dark", label: "Dark", icon: "moon" },
  { id: "system", label: "System", icon: "monitor" },
];

export const BRANDS = [
  { id: "teal", label: "Teal" },
  { id: "emerald", label: "Emerald" },
  { id: "blue", label: "Blue" },
  { id: "amber", label: "Amber" },
];

const read = (key, fallback) => {
  try {
    return localStorage.getItem(key) || fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
};

export const getThemePref = () => read("uig.theme", "system");
export const getBrand = () => read("uig.brand", "teal");

export function applyTheme() {
  const pref = getThemePref();
  const resolved = pref === "system" ? (media.matches ? "light" : "dark") : pref;
  root.dataset.theme = resolved;
  root.dataset.brand = getBrand();
  const bg = getComputedStyle(root).getPropertyValue("--bg").trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bg);
  document.dispatchEvent(new CustomEvent("themechange"));
}

export function setThemePref(pref) {
  write("uig.theme", pref);
  applyTheme();
}

export function setBrand(id) {
  write("uig.brand", id);
  applyTheme();
}

media.addEventListener("change", () => {
  if (getThemePref() === "system") applyTheme();
});

/* ---- contrast helpers (WCAG 2.x relative luminance) ---- */
const lum = (hex) => {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrastRatio(a, b) {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export const token = (name) => getComputedStyle(root).getPropertyValue(name).trim();
