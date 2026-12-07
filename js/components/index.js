// Each published component has one module here: js/components/<id>.js. It holds the gallery-only
// pieces (preview markup, examples, usage code). The registry JSON stays the source of truth for data.
const ID = /^[a-z0-9-]+$/;

export async function loadModule(id) {
  if (!ID.test(id)) return null;
  try {
    return (await import(`./${id}.js`)).default;
  } catch {
    return null;
  }
}
