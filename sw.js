// Service worker: precache the app shell, network-first for everything else.
// A new version waits until the user chooses to reload (no forced activation).
const VERSION = "0.1.0";
const CACHE = `uig-shell-${VERSION}`;
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/icon.svg",
  "css/tokens.css",
  "css/styles.css",
  "js/app.js",
  "js/theme.js",
  "js/ui.js",
  "js/highlight.js",
  "js/registry.js",
  "js/state.js",
  "js/examples.js",
  "js/views.js",
  "registry/index.json",
  "registry/card/card.json",
  "registry/card/card.css",
  "registry/card/react/card.tsx",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("uig-shell-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()))
      )
  );
});
