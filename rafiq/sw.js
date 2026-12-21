/* Rafiq Refrigeration Centre — Bill + Quotation editor offline cache
   - Pehli dafa online khulne par dono pages (index.html + quotation.html)
     aur Google Fonts install ke waqt hi cache ho jate hain, taake ek hi
     dafa khulne ke baad internet ke baghair bhi dono editor khul jayein,
     bill/quotation bane, save aur print ho.
   - Page (navigation): network-first — online hone par hamesha fresh
     version, offline hone par cached version.
   - Fonts: cache-first. */
var CACHE = "rrc-bill-editor-v13";
var PAGES = ["index.html", "quotation.html"];

function precachePages(cache) {
  return Promise.all(
    PAGES.map(function (p) {
      var url = new URL(p, self.registration.scope).href;
      return fetch(url, { cache: "reload" })
        .then(function (res) {
          if (res && res.ok) return cache.put(url, res);
        })
        .catch(function () { /* page baad mein navigation par cache ho jayega */ });
    })
  );
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(function (cache) {
        return precachePages(cache);
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches.delete(k); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  var isFontHost = false; /* fonts page ke andar embedded hain */
  var sameOrigin = url.origin === self.location.origin;

  if (req.mode === "navigate" || (sameOrigin && req.destination !== "font")) {
    /* network-first for the pages themselves */
    e.respondWith(
      fetch(req)
        .then(function (res) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
          return res;
        })
        .catch(function () {
          return caches.match(req, { ignoreSearch: true }).then(function (hit) {
            if (hit) return hit;
            /* quotation offline miss ho to quotation hi do, warna bill */
            var fallback = /quotation\.html$/.test(url.pathname)
              ? "quotation.html"
              : "index.html";
            return caches.match(
              new URL(fallback, self.registration.scope).href,
              { ignoreSearch: true }
            );
          });
        })
    );
  } else if (isFontHost || sameOrigin) {
    /* cache-first for fonts */
    e.respondWith(
      caches.match(req).then(function (hit) {
        return (
          hit ||
          fetch(req).then(function (res) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
            return res;
          })
        );
      })
    );
  }
});
