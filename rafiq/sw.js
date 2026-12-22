/* Rafiq app offline: pehli online visit par sab cache, phir net band ho tab bhi khule.
   App download page aur APK kabhi cache nahi hote, warna purani app download hoti rehti hai. */
var CACHE = "rafiq-app-v22";
var ASSETS = ["./", "index.html", "home.html", "bill.html", "quotation.html", "kharcha.html", "manifest.webmanifest",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ASSETS.map(function (a) {
      var url = new URL(a, self.registration.scope).href;
      return fetch(url, { cache: "reload" }).then(function (r) {
        if (r && r.ok) return c.put(url, r);
      }).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (/app[^/]*\.html$/.test(url.pathname) || /\.(b64|apk)$/.test(url.pathname)) return; // hamesha network, cache nahi
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
      return r;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
