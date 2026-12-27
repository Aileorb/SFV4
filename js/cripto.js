// Cifratura dei capitoli. Usato dall'app, da strumenti/cifra.html e da strumenti/cifra.mjs.
//
// Formato di un file .enc:
//   "SFV4" (4 byte) | versione (1 byte) | IV (12 byte) | dati cifrati AES-GCM a 256 bit
// Dati in chiaro:
//   lunghezza del JSON (4 byte, big endian) | JSON | immagini una dopo l'altra
// Il JSON contiene { capitolo, immagini: { nome: [inizio, lunghezza, tipo] } }.
//
// La chiave nasce dalla password con PBKDF2-SHA256. Il sale è in data/indice.json ed è
// uguale per tutti i capitoli, così basta inserire la password una volta per dispositivo.

export const ITERAZIONI = 600000;
export const LUNGHEZZA_MINIMA = 14;
const FIRMA = [0x53, 0x46, 0x56, 0x34];
const VERSIONE = 1;

const daHex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));

export async function derivaChiave(password, saleHex) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: daHex(saleHex), iterations: ITERAZIONI },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// immagini: [{ nome, tipo, dati: Uint8Array }]
export function impacchetta(capitolo, immagini) {
  const mappa = {};
  let pos = 0;
  for (const i of immagini) { mappa[i.nome] = [pos, i.dati.length, i.tipo]; pos += i.dati.length; }
  const json = new TextEncoder().encode(JSON.stringify({ capitolo, immagini: mappa }));
  const tutto = new Uint8Array(4 + json.length + pos);
  new DataView(tutto.buffer).setUint32(0, json.length);
  tutto.set(json, 4);
  let q = 4 + json.length;
  for (const i of immagini) { tutto.set(i.dati, q); q += i.dati.length; }
  return tutto;
}

export function spacchetta(dati) {
  const n = new DataView(dati.buffer, dati.byteOffset, dati.byteLength).getUint32(0);
  const { capitolo, immagini } = JSON.parse(new TextDecoder().decode(dati.subarray(4, 4 + n)));
  const inizio = 4 + n, file = new Map();
  for (const [nome, [p, l, tipo]] of Object.entries(immagini)) file.set(nome, { tipo, dati: dati.subarray(inizio + p, inizio + p + l) });
  return { capitolo, file };
}

export async function cifra(chiave, dati) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, chiave, dati));
  const out = new Uint8Array(17 + c.length);
  out.set(FIRMA, 0); out[4] = VERSIONE; out.set(iv, 5); out.set(c, 17);
  return out;
}

export async function decifra(chiave, dati) {
  if (dati.length < 34 || FIRMA.some((b, i) => dati[i] !== b)) throw new Error('Il file non è un capitolo cifrato.');
  if (dati[4] !== VERSIONE) throw new Error('Il capitolo usa un formato più recente: aggiorna l\'app.');
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: dati.subarray(5, 17) }, chiave, dati.subarray(17)));
}

export function giudicaPassword(p) {
  if (p.length < LUNGHEZZA_MINIMA) return `Usa almeno ${LUNGHEZZA_MINIMA} caratteri: vanno bene quattro o più parole a caso.`;
  if (new Set(p.toLowerCase()).size < 7) return 'Troppi caratteri ripetuti: scegli parole diverse.';
  if (/ducati|streetfighter|panigale|password|officina|12345/i.test(p)) return 'Evita parole prevedibili come il nome della moto.';
  return '';
}
