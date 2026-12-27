// Indice del manuale (in chiaro) e capitoli cifrati (data/capitoli/*.enc).
import { derivaChiave, decifra, spacchetta } from './cripto.js';
import { leggi, scrivi, dimentica } from './db.js';

export let indice = { capitoli: [], sale: '' };
export let voci = [];               // tutte le sezioni, nell'ordine del manuale
let chiave = null;
const capitoli = new Map();         // id -> { stato, capitolo, file }
const indirizzi = new Map();        // nome immagine -> blob:

export class Bloccato extends Error {}
export class Assente extends Error {}

export async function caricaIndice() {
  const r = await fetch('./data/indice.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('Non riesco a leggere data/indice.json.');
  indice = await r.json();
  voci = indice.capitoli.flatMap(c => c.sezioni.map(([id, titolo, pagina]) => ({ id, titolo, pagina, capitolo: c })));
  try { chiave = await leggi('chiave', null); } catch { chiave = null; }
}

export const voce = id => voci.find(v => v.id === id);
export const sbloccato = () => !!chiave;

async function scaricaCapitolo(id) {
  let r;
  try { r = await fetch(`./data/capitoli/${id}.enc`, { cache: 'no-cache' }); }
  catch { throw new Error('Sei senza rete e questo capitolo non è ancora sul dispositivo.'); }
  if (r.status === 404) throw new Assente(id);
  if (!r.ok) throw new Error(`Il capitolo non si scarica (errore ${r.status}).`);
  return new Uint8Array(await r.arrayBuffer());
}

export function capitolo(id) {
  if (!chiave) return Promise.reject(new Bloccato());
  if (!capitoli.has(id)) {
    const p = scaricaCapitolo(id)
      .then(dati => decifra(chiave, dati).catch(e => { throw e.name === 'OperationError' ? new Error('Questo capitolo è cifrato con una password diversa. Cifralo di nuovo con la password degli altri.') : e; }))
      .then(spacchetta);
    capitoli.set(id, p);
    p.catch(() => capitoli.delete(id));
  }
  return capitoli.get(id);
}

export const capitoliConFile = () => indice.capitoli.filter(c => c.file);

// Prova la password sul primo capitolo disponibile. Restituisce true se è giusta.
export async function sblocca(password) {
  let dati = null;
  for (const c of capitoliConFile()) {
    try { dati = await scaricaCapitolo(c.file); break; } catch (e) { if (!(e instanceof Assente)) throw e; }
  }
  if (!dati) throw new Assente();
  const k = await derivaChiave(password, indice.sale);
  try { await decifra(k, dati); } catch (e) { if (e.name === 'OperationError') return false; throw e; }
  chiave = k;
  capitoli.clear();
  await scrivi('chiave', k);        // CryptoKey non esportabile: la password non viene salvata
  return true;
}

export async function blocca() {
  chiave = null; capitoli.clear();
  for (const u of indirizzi.values()) URL.revokeObjectURL(u);
  indirizzi.clear();
  await dimentica('chiave');
}

// Le figure cifrate hanno la precedenza; in mancanza si cerca un file normale in ./img/.
export function immagine(nome, file) {
  const f = file?.get(nome);
  if (!f) return `./img/${encodeURIComponent(nome)}`;
  if (!indirizzi.has(nome)) indirizzi.set(nome, URL.createObjectURL(new Blob([f.dati], { type: f.tipo })));
  return indirizzi.get(nome);
}
