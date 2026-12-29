/* Rafiq app offline-first: ek dafa cache ho jaye to slow ya baghair net ke bhi foran khule.
   Cache pehle, net peeche background mein update karta hai — net ka asar nahi parta.
   App download page aur APK kabhi cache nahi hote. */
var CACHE = "rafiq-app-v42";
var ASSETS = ["./", "index.html", "home.html", "bill.html", "quotation.html", "kharcha.html", "manifest.webmanifest", "assets.css", "assets.js"];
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
  if (/app[^/]*\.html$/.test(url.pathname) || /\.(b64|apk)$/.test(url.pathname)) return;
  /* Cache-first: cache mein hai to foran wahi, net ka intezaar nahi.
     Background mein net se naya version cache mein aa jata hai agli dafa ke liye. */
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(e.request, { cache: "no-cache" }).then(function (r) {
      if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
      return r;
    }).catch(function () { return hit; });
    return hit || net;
  }));
});
