// Katorz — jouer sans réseau (D-HORS-LIGNE). Copié tel quel à la racine du site à chaque publication.
// La page est un seul fichier : on garde la page, le manifeste et les icônes. Le réseau d'abord (toujours la
// dernière version publiée quand il répond), la copie gardée seulement s'il ne répond pas ; chaque réponse
// réussie remplace la copie gardée.
const CACHE = 'katorz-1';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES).catch(() => c.add('./'))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => caches.open(CACHE)).then(c => c.keys().then(rs => Promise.all(rs.filter(r => r.url.includes('?')).map(r => c.delete(r))))) // (les copies en trop d'avant le 24 déc.)
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    // (24 déc. : la copie est rangée sous l'adresse sans « ?… » ni « #… », sinon chaque lien garde 1 Mo de plus)
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r.url.split(/[?#]/)[0], copy)); }
    // (le site répond, mais par une erreur : la copie gardée vaut mieux qu'une page d'erreur)
    if (res && res.status >= 400 && r.mode === 'navigate') return caches.match('./').then(m => m || res);
    return res;
  }).catch(() => caches.match(r.url.split(/[?#]/)[0]).then(m => m || (r.mode === 'navigate' ? caches.match('./') : undefined))
    .then(m => m || new Response('', { status: 504 }))));
});
