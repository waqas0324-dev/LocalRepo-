/* Bill Editor offline cache (Rafiq Refrigeration Center)
   - Page (navigation): network-first — online hone par hamesha fresh version,
     offline hone par cached version chal jata hai.
   - Fonts (CDN + Google Fonts): cache-first — ek dafa download, phir offline bhi. */
var CACHE = "rrc-bill-editor-v8";

self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var isFontHost = url.hostname === "cdn.jsdelivr.net" || url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com";
  var sameOrigin = url.origin === self.location.origin;

  if (req.mode === "navigate" || (sameOrigin && !isFontHost && req.destination !== "font")) {
    /* network-first for the page itself and same-origin assets */
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match("index.html", { ignoreSearch: true });
        });
      })
    );
  } else if (isFontHost || sameOrigin) {
    /* cache-first for fonts */
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return res;
        });
      })
    );
  }
});
