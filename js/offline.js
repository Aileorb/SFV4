// Capitoli cifrati salvati sul dispositivo per l'uso senza rete.
import { indice } from './contenuti.js';

const CACHE = 'sfv4-capitoli';      // stesso nome in sw.js: sopravvive agli aggiornamenti dell'app
const indirizzo = id => new URL(`./data/capitoli/${id}.enc`, document.baseURI).href;
const elenco = () => indice.capitoli.filter(c => c.file);

export async function statoOffline() {
  if (!('caches' in window)) return null;
  const c = await caches.open(CACHE), si = await Promise.all(elenco().map(x => c.match(indirizzo(x.file)).then(Boolean)));
  return { totale: si.length, salvati: si.filter(Boolean).length };
}

export async function scaricaTutto(avanza) {
  const c = await caches.open(CACHE), tutti = elenco(), mancanti = [];
  navigator.storage?.persist?.().catch(() => {});
  for (const [i, x] of tutti.entries()) {
    avanza(i + 1, tutti.length, x.titolo);
    try {
      const r = await fetch(indirizzo(x.file), { cache: 'no-cache' });
      if (!r.ok) throw new Error(r.status);
      await c.put(indirizzo(x.file), r);
    } catch (e) {
      if (e.name === 'QuotaExceededError') throw new Error('Spazio insufficiente sul dispositivo.');
      mancanti.push(x.titolo);
    }
  }
  return mancanti;
}
