/* LYG-Begynder service worker – minimal og sikker.
   Strategi: NETVÆRK FØRST (brugerne får altid den nyeste version, når de har forbindelse); cachen bruges kun, når netværket svigter.
   Cacheversion: ændr VERSION ved hver levering (sker automatisk i leveringen). Gamle caches slettes ved aktivering (undtagen den lokale baneguide-cache »lyg-baneguide-…«, som appen selv fylder med baneguidens billeder).
   Cacher kun filer fra appens egen adresse. Ingen POST, ingen eksterne kald (GolfStart AI-Worker, GolfBox m.m. røres ikke), ingen video/lyd, ingen personoplysninger. */
const VERSION = 'lyg-begynder-5.12';
const MAX_BYTES = 6 * 1024 * 1024;
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){ return Promise.all(keys.filter(function(k){ return k !== VERSION && k.indexOf('lyg-baneguide-') !== 0; }).map(function(k){ return caches.delete(k); })); }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('message', function(e){ if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', function(e){
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range')) return;
  if (/\.(mp4|webm|mov|m4v|mp3|m4a|ogg)(\?|$)/i.test(url.pathname)) return;
  var frisk = req.mode === 'navigate' || /\.(html|js|json|webmanifest)$/i.test(url.pathname) || url.pathname.slice(-1) === '/';
  e.respondWith(
    fetch(req.mode === 'navigate' ? req.url : req, frisk ? { cache: 'no-cache' } : undefined).then(function(res){
      var len = parseInt(res.headers.get('content-length') || '0', 10);
      if (res && res.status === 200 && res.type === 'basic' && len < MAX_BYTES) {
        var kopi = res.clone(); caches.open(VERSION).then(function(c){ return c.put(req.mode === 'navigate' ? req.url : req, kopi); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(req.mode === 'navigate' ? req.url : req, { ignoreSearch: false }).then(function(hit){
        return hit || (req.mode === 'navigate' && /\.pdf$/i.test(url.pathname) ? Response.error() : req.mode === 'navigate' ? caches.match('./index.html').then(function(h){ return h || caches.match('./'); }) : undefined) || Response.error();
      });
    })
  );
});
