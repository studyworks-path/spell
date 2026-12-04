// Saves the app on the device so it opens without internet.
// Bump VERSION whenever any file changes so phones pick up the new copy.
const VERSION = "name-that-path-v51";
const CORE = ["./", "./index.html", "./lobby.mp3", "./happy.mp3", "./celebrate.mp4", "./celebrate2.mp4", "./celebrate3.mp4", "./celebrate4.mp4", "./station-kit.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./icon-maskable-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // The page itself: always ask GitHub for the newest copy (skipping the 10-minute browser cache), fall back to the saved copy offline.
  if (req.mode === "navigate" || url.pathname.endsWith("/index.html")) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(res => { const copy = res.clone(); caches.open(VERSION).then(c => c.put("./index.html", copy)); return res; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // The station kit: like the page, check for a newer copy first so a new kit always arrives with the new page.
  if (url.pathname.endsWith("/station-kit.js")) {
    e.respondWith(fetch(req, { cache: "no-cache" }).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put("./station-kit.js", copy)); } return res; })
      .catch(() => caches.match("./station-kit.js")));
    return;
  }
  // Everything else (music, icons, fonts): use the saved copy, fetch and save it if missing.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return res;
  })));
});
