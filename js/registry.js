// Loads the static, machine-readable registry. The same files are what an AI agent would read.
const cache = new Map();

async function fetchChecked(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) throw new Error(`${path} returned ${res.status}`);
  return res;
}

export async function getJSON(path) {
  const key = `json:${path}`;
  if (cache.has(key)) return cache.get(key);
  const data = await (await fetchChecked(path)).json();
  cache.set(key, data);
  return data;
}

export async function getText(path) {
  const key = `text:${path}`;
  if (cache.has(key)) return cache.get(key);
  const text = await (await fetchChecked(path)).text();
  cache.set(key, text);
  return text;
}

export const loadIndex = () => getJSON("registry/index.json");

export async function loadComponent(index, id) {
  const meta = index.components.find((c) => c.id === id);
  if (!meta) return null;
  return { meta, comp: await getJSON(meta.href) };
}
