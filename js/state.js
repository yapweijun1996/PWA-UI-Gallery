// Small persisted UI state (local only, nothing leaves the browser).
const KEY = "uig.state";

const defaults = {
  propsBy: {}, // component id -> chosen prop values
  starredIds: [], // component ids marked as favorite
  framework: "react",
  device: "desktop",
  demoTab: "modal",
  file: 0,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    const s = { ...defaults, ...saved };
    s.propsBy = { ...(saved.propsBy || {}) };
    s.starredIds = Array.isArray(saved.starredIds) ? [...saved.starredIds] : [];
    // Older versions stored one global props object and one starred flag. Those were Card's.
    if (saved.props && !saved.propsBy) s.propsBy.card = saved.props;
    if (saved.starred === true && !saved.starredIds) s.starredIds.push("card");
    delete s.props;
    delete s.starred;
    return s;
  } catch {
    return { ...defaults, propsBy: {}, starredIds: [] };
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

/** Default value of every prop, read from the component's registry JSON (single source of truth). */
export const defaultProps = (comp) => Object.fromEntries(comp.props.map((d) => [d.name, d.default]));

const valid = (def, v) => (def.type === "boolean" ? typeof v === "boolean" : def.values.includes(v));

/** Current prop values for one component. Unknown or stale saved values fall back to the default. */
export function getProps(comp) {
  const saved = state.propsBy[comp.id] || {};
  const props = {};
  for (const def of comp.props) props[def.name] = def.name in saved && valid(def, saved[def.name]) ? saved[def.name] : def.default;
  state.propsBy[comp.id] = props;
  return props;
}

/** Reset in place, so code that already holds the props object sees the defaults. */
export function resetProps(comp) {
  const props = state.propsBy[comp.id] || (state.propsBy[comp.id] = {});
  Object.assign(props, defaultProps(comp));
  save();
  return props;
}

export const isStarred = (id) => state.starredIds.includes(id);

export function toggleStar(id) {
  const i = state.starredIds.indexOf(id);
  if (i >= 0) state.starredIds.splice(i, 1);
  else state.starredIds.push(id);
  save();
  return isStarred(id);
}
