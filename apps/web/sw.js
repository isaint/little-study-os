/* LittleStudy OS Offline Service Worker */
var CACHE_SHELL = 'littlestudy-shell-v9';
var CACHE_MEDIA = 'littlestudy-media-v1';

var SHELL_ASSETS = [
  './',
  './styles.css',
  './app.js',
  './modules/safety.js',
  './modules/home.js',
  './modules/rooms.js',
  './modules/garden.js',
  './modules/phonics.js',
  './modules/tracing.js',
  './modules/radio.js',
  './modules/voice_dialogic.js',
  './modules/math.js',
  './modules/explore.js',
  './modules/art.js',
  './manifest.webmanifest',
  './icon.svg',
  './data/catalog.json'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_SHELL).then(function (cache) {
      return Promise.all(
        SHELL_ASSETS.map(function (u) {
          return cache.add(new Request(u, { credentials: 'same-origin' })).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (k) {
          if (k !== CACHE_SHELL && k !== CACHE_MEDIA) {
            return caches.delete(k);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache API, auth, dashboard, print, report, or health routes
  if (
    url.pathname.indexOf('/api/') === 0 ||
    url.pathname === '/login' ||
    url.pathname === '/dashboard' ||
    url.pathname === '/print' ||
    url.pathname === '/report' ||
    url.pathname === '/healthz'
  ) {
    return;
  }

  // Story JSON and mutable pack/studio assets: stale-while-revalidate (instant offline + fresh edits)
  if (
    url.pathname.indexOf('/data/stories/') !== -1 ||
    url.pathname.indexOf('/packs/') === 0
  ) {
    event.respondWith(
      caches.open(CACHE_MEDIA).then(function (cache) {
        return cache.match(req).then(function (hit) {
          var networkUpdate = fetch(req).then(function (res) {
            if (res && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          }).catch(function () { return hit; });
          if (hit) {
            event.waitUntil(networkUpdate);
            return hit;
          }
          return networkUpdate;
        });
      })
    );
    return;
  }

  // Immutable media assets: cache-first, populate cache on fetch
  if (url.pathname.indexOf('/media/') !== -1) {
    event.respondWith(
      caches.open(CACHE_MEDIA).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && res.status === 200) {
              cache.put(req, res.clone());
            }
            return res;
          });
        });
      })
    );
    return;
  }

  // App shell: network-first with cache fallback so auth redirects & updates arrive immediately
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE_SHELL).then(function (cache) {
          cache.put(req, copy);
        });
      }
      return res;
    }).catch(function () {
      return caches.match(req);
    })
  );
});
