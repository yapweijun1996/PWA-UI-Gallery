// Service worker: precache the app shell, network-first for everything else.
// A new version waits until the user chooses to reload (no forced activation).
const VERSION = "0.6.0";
const CACHE = `uig-shell-${VERSION}`;
const SHELL = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "assets/icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/apple-touch-icon.png",
  "css/tokens.css",
  "css/styles.css",
  "js/app.js",
  "js/theme.js",
  "js/ui.js",
  "js/highlight.js",
  "js/registry.js",
  "js/state.js",
  "js/components/index.js",
  "js/components/overlay-demo.js",
  "js/components/card.js",
  "js/components/button.js",
  "js/components/accent-picker.js",
  "js/components/inline-labeled-select.js",
  "js/views.js",
  "registry/index.json",
  "registry/card/card.json",
  "registry/card/card.css",
  "registry/card/react/card.tsx",
  "registry/button/button.json",
  "registry/button/button.css",
  "registry/button/react/button.tsx",
  "registry/accent-picker/accent-picker.json",
  "registry/accent-picker/accent-picker.css",
  "registry/accent-picker/accent-picker.js",
  "registry/accent-picker/react/accent-picker.tsx",
  "registry/inline-labeled-select/inline-labeled-select.json",
  "registry/inline-labeled-select/inline-labeled-select.css",
  "registry/inline-labeled-select/inline-labeled-select.js",
  "registry/inline-labeled-select/react/inline-labeled-select.tsx",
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
