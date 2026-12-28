// Uso senza rete: prima prova la rete, poi la copia salvata. Aggiorna VERSIONE se cambi l'elenco dei file.
const VERSIONE = 'sfv4-10';
const BASE = ['./', './index.html', './manifest.json', './css/tema.css', './css/layout.css', './css/stampa.css', './js/tema.js', './js/app.js', './js/util.js', './js/stato.js', './js/cripto.js', './js/db.js', './js/contenuti.js', './js/sblocco.js', './js/menu.js', './js/ricerca.js', './js/manuale.js', './js/coppie.js', './js/lightbox.js', './js/registro.js', './js/backup.js', './js/github-sync.js', './js/dati.js', './data/indice.json', './data/checklist.json', './img/icona.svg', './img/font/inter-latin.woff2'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(BASE.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('sfv4-') && x !== VERSIONE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSIONE), salvata = await c.match(r, { ignoreSearch: true });
    const rete = fetch(r).then(x => { if (x.ok && x.status === 200) e.waitUntil(c.put(r, x.clone())); else if (x.status === 404) e.waitUntil(c.delete(r)); return x; });
    if (!salvata) return rete;
    // In garage il segnale è debole: dopo 4 secondi usa la copia salvata.
    return Promise.race([rete, new Promise(ok => setTimeout(() => ok(salvata), 4000))]).catch(() => salvata);
  })());
});
