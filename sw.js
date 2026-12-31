const CACHE = 'katorz-1';
const FILES = ['./', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
const PATIENCE = 1200;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(() => c.add('./'))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => caches.open(CACHE)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => /\?|\/index\.html$/.test(r.url)).map(r => c.delete(r)))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const cle = r.url.split(/[?#]/)[0].replace(/\/index\.html$/, '/'), page = r.mode === 'navigate';
  const garde = () => caches.match(cle).then(m => m || (page ? caches.match('./') : undefined));
  let range = Promise.resolve();
  const reseau = fetch(r).then(res => {
    if (res.status >= 400 && page) return caches.match('./').then(m => m || res);
    if (res.status !== 200) return res;
    return res.blob().then(corps => {
      const h = new Headers(res.headers); h.delete('content-encoding'); h.delete('content-length');
      const neuf = new Response(corps, { status: 200, headers: h }), copie = neuf.clone();
      range = caches.open(CACHE).then(c => c.put(cle, copie));
      return neuf;
    });
  });
  e.waitUntil(reseau.then(() => range).catch(() => {}));
  const lent = page ? new Promise(ok => setTimeout(ok, PATIENCE)).then(garde).then(m => m || reseau) : reseau;
  e.respondWith(Promise.race([reseau, lent]).catch(() => garde().then(m => m || new Response('', { status: 504 }))));
});
