// Small persisted UI state (local only, nothing leaves the browser).
const KEY = "uig.state";

export const DEFAULT_PROPS = { variant: "default", size: "md", elevated: true, bordered: false, radius: "lg" };

const defaults = {
  props: { ...DEFAULT_PROPS },
  framework: "react",
  device: "desktop",
  starred: false,
  demoTab: "modal",
  file: 0,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { ...defaults, ...saved, props: { ...DEFAULT_PROPS, ...(saved.props || {}) } };
  } catch {
    return { ...defaults, props: { ...DEFAULT_PROPS } };
  }
}

export const state = load();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}
