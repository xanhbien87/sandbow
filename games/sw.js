/* Sandbow games service worker (scope /games/): makes the 16 games installable and playable offline.
   Stores only our own files in the browser cache. No data, no tracking: requests outside /games/ (e.g. /e/ counts) pass straight through. */
var V = 'sbg-0e1b08775a';
var PRE = ["/games/", "/img/sandbow-logo.png", "/games/a/g-bubbles.js", "/games/a/g-cake.js", "/games/a/g-dressup.js", "/games/a/g-lanterns.js", "/games/a/g-letters.js", "/games/a/g-match.js", "/games/a/g-memory.js", "/games/a/g-mix.js", "/games/a/g-numbers.js", "/games/a/g-party.js", "/games/a/g-peel.js", "/games/a/g-piano.js", "/games/a/g-puzzle.js", "/games/a/g-sand.js", "/games/a/g-slice.js", "/games/a/g-sort.js", "/games/a/sand-black.webp", "/games/a/sand-blue.webp", "/games/a/sand-brown.webp", "/games/a/sand-green.webp", "/games/a/sand-grey.webp", "/games/a/sand-lightblue.webp", "/games/a/sand-orange.webp", "/games/a/sand-pink.webp", "/games/a/sand-purple.webp", "/games/a/sand-red.webp", "/games/a/sand-white.webp", "/games/a/sand-yellow.webp", "/games/a/sb-class.css", "/games/a/sb-class.js", "/games/a/sb-fx.js", "/games/a/sb-game.css", "/games/a/sb-game.js", "/games/a/sb-hub.js", "/games/a/sb-leave.js", "/games/a/sb-world.js", "/games/a/w-lanterns-2.js", "/games/a/w-lanterns.js"];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(V).then(function (c) { return c.addAll(PRE.map(function (p) { return new Request(p, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('sbg-') === 0 && k !== V; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  var mine = u.pathname.indexOf('/games/') === 0 || u.pathname === '/img/sandbow-logo.png';
  if (!mine || u.pathname.indexOf('/games/embed/') === 0) return;
  if (u.pathname.indexOf('/games/a/') === 0 || u.pathname === '/img/sandbow-logo.png') {          // versioned assets: cache first
    e.respondWith(caches.open(V).then(function (ca) { return ca.match(e.request).then(function (r) {   // r31: exact address first, so ?v=new never gets an old file; any copy only when offline
      return r || fetch(e.request).then(function (n) { if (n.ok) ca.put(e.request, n.clone()); return n; }).catch(function (x) { return ca.match(e.request, { ignoreSearch: true }).then(function (o) { if (o) return o; throw x; }); });
    }); }));
  } else {                                                                                             // pages: network first, cache when offline
    /* r31: always ask the server if the page changed (the site sends max-age 4 h, so a plain fetch could show an old page after an update) */
    e.respondWith(fetch(e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request).then(function (n) { if (n.ok) { var c = n.clone(); caches.open(V).then(function (ca) { ca.put(e.request, c); }); } return n; })
      .catch(function () { return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('/games/'); }); }));
  }
});
