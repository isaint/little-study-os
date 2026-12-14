/* LittleStudy OS Offline Service Worker */
var CACHE_SHELL = 'littlestudy-shell-v10';
var CACHE_MEDIA = 'littlestudy-media-v1';

var SHELL_ASSETS = [
  './',
  './styles.css',
  './app.js',
  './modules/safety.js',
  './modules/offline.js',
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

var OFFLINE_API_PATHS = {
  '/api/activities': true,
  '/api/packs': true,
  '/api/family/settings': true
};

function serveCachedWithRange(req, cachedRes) {
  var rangeHeader = req.headers && req.headers.get('range');
  if (!rangeHeader || !cachedRes || cachedRes.status !== 200) {
    return Promise.resolve(cachedRes);
  }
  return cachedRes.arrayBuffer().then(function (buf) {
    var size = buf.byteLength;
    var m = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
    if (!m) return new Response(buf, { status: 200, headers: cachedRes.headers });
    var start = m[1] ? parseInt(m[1], 10) : 0;
    var end = m[2] ? Math.min(parseInt(m[2], 10), size - 1) : (size - 1);
    if (isNaN(start) || isNaN(end) || start > end || start >= size) {
      return new Response('', {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + size }
      });
    }
    var chunk = buf.slice(start, end + 1);
    var headers = new Headers(cachedRes.headers);
    headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
    headers.set('Content-Length', String(chunk.byteLength));
    headers.set('Accept-Ranges', 'bytes');
    return new Response(chunk, { status: 206, statusText: 'Partial Content', headers: headers });
  }).catch(function () {
    return cachedRes;
  });
}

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

  // Read-only kid learning catalog APIs: network-first with offline cache fallback for Airplane Mode
  if (OFFLINE_API_PATHS[url.pathname]) {
    event.respondWith(
      fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE_MEDIA).then(function (cache) {
            cache.put(req.url, copy);
          });
        }
        return res;
      }).catch(function () {
        return caches.open(CACHE_MEDIA).then(function (cache) {
          return cache.match(req.url);
        });
      })
    );
    return;
  }

  // Never cache other API, auth, dashboard, print, report, or health routes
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
        return cache.match(req.url).then(function (hit) {
          var networkUpdate = fetch(req).then(function (res) {
            if (res && res.status === 200) {
              cache.put(req.url, res.clone());
            }
            return res;
          }).catch(function () { return hit; });
          if (hit) {
            event.waitUntil(networkUpdate);
            return serveCachedWithRange(req, hit);
          }
          return networkUpdate;
        });
      })
    );
    return;
  }

  // Immutable media assets: cache-first with Safari Range 206 support
  if (url.pathname.indexOf('/media/') !== -1) {
    event.respondWith(
      caches.open(CACHE_MEDIA).then(function (cache) {
        return cache.match(req.url).then(function (hit) {
          if (hit) return serveCachedWithRange(req, hit);
          return fetch(req).then(function (res) {
            if (res && res.status === 200) {
              cache.put(req.url, res.clone());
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
