// Backup in un unico file JSON, foto comprese.
import { oggi } from './util.js';
import * as db from './db.js';

const FORMATO = 'sfv4-backup';
const inBase64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
const daBase64 = (t, tipo) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: tipo }); };

export async function creaBackup() {
  const [interventi, foto] = await Promise.all([db.interventi(), db.tutteLeFoto()]), f = [];
  for (const x of foto) f.push({ id: x.id, intervento: x.intervento, nome: x.nome || '', tipo: x.blob.type, dati: await inBase64(x.blob) });
  return { blob: new Blob([JSON.stringify({ formato: FORMATO, versione: 1, creato: new Date().toISOString(), interventi, foto: f })], { type: 'application/json' }), nome: `sfv4-backup-${oggi()}.json`, interventi: interventi.length, foto: f.length };
}

const testo = (v, max = 20000) => typeof v === 'string' ? v.slice(0, max) : '';
// Legge e controlla un backup. Non scrive nulla: serve per mostrare l'anteprima.
export function leggiBackup(t) {
  let j;
  try { j = JSON.parse(t); } catch { throw new Error('Il file non è un JSON valido.'); }
  if (j?.formato !== FORMATO || !Array.isArray(j.interventi)) throw new Error('Questo file non è un backup del libretto.');
  if (j.versione !== 1) throw new Error('Il backup viene da una versione più recente dell\'app.');
  const interventi = j.interventi.filter(i => i && testo(i.id) && /^\d{4}-\d{2}-\d{2}$/.test(i.data)).map(i => ({
    id: testo(i.id, 100), data: i.data, valore: Number.isFinite(i.valore) ? i.valore : null, unita: i.unita === 'h' ? 'h' : 'km', tipo: testo(i.tipo, 60) || 'Altro', titolo: testo(i.titolo, 300) || 'Intervento',
    fatte: Array.isArray(i.fatte) ? i.fatte.map(x => testo(x, 300)).filter(Boolean) : [], note: testo(i.note), creato: testo(i.creato, 40), modificato: testo(i.modificato, 40) }));
  const noti = new Set(interventi.map(i => i.id));
  const foto = (Array.isArray(j.foto) ? j.foto : []).filter(f => f && testo(f.id) && noti.has(f.intervento) && /^image\/(jpeg|png|webp|gif)$/.test(f.tipo) && typeof f.dati === 'string').map(f => ({ id: testo(f.id, 100), intervento: f.intervento, nome: testo(f.nome, 200), blob: daBase64(f.dati, f.tipo) }));
  return { interventi, foto, creato: testo(j.creato, 40), scartati: j.interventi.length - interventi.length };
}
export const applicaBackup = (b, sostituisci) => db.importa(b.interventi, b.foto, sostituisci);
