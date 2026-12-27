// Copia facoltativa del backup in un repository GitHub PRIVATO. Spenta finché non la attivi.
// Il token resta in IndexedDB su questo dispositivo: non finisce nel backup né nel codice.
import { leggi, scrivi, dimentica } from './db.js';

const FILE = 'backup/interventi.json', API = 'https://api.github.com/repos/';
export const configurazione = () => leggi('github', null);
export const disattiva = () => dimentica('github');

async function chiama(c, percorso, opzioni = {}, tipo = 'application/vnd.github+json') {
  let r;
  try { r = await fetch(API + c.repo + percorso, { ...opzioni, cache: 'no-store', headers: { Accept: tipo, Authorization: `Bearer ${c.token}`, 'X-GitHub-Api-Version': '2022-11-28' } }); }
  catch { throw new Error('GitHub non risponde: controlla la connessione.'); }
  if (r.status === 401) throw new Error('Token non valido o scaduto.');
  if (r.status === 403) throw new Error('Il token non ha il permesso "Contents: Read and write" su questo repository.');
  return r;
}
async function verifica(c) {
  const r = await chiama(c, '');
  if (r.status === 404) throw new Error('Repository non trovato: controlla il nome e che il token possa accedervi.');
  if (!r.ok) throw new Error(`GitHub ha risposto con errore ${r.status}.`);
  if ((await r.json()).private !== true) throw new Error('Il repository è pubblico: chiunque vedrebbe i tuoi interventi. Usane uno privato.');
}
export async function attiva(repo, token) {
  const c = { repo: repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/(\.git)?\/?$/, ''), token: token.trim() };
  if (!/^[\w.-]+\/[\w.-]+$/.test(c.repo)) throw new Error('Scrivi il repository come utente/nome.');
  if (!c.token) throw new Error('Inserisci il token di accesso.');
  await verifica(c);
  await scrivi('github', c);
}
const base64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(b); });

export async function invia(blob) {
  const c = await configurazione();
  if (blob.size > 70e6) throw new Error('Il backup supera 70 MB, troppo per GitHub: usa "Esporta backup".');
  await verifica(c); // ricontrolla ogni volta che sia ancora privato
  const a = await chiama(c, `/contents/${FILE}`, {}, 'application/vnd.github.object+json');
  const corpo = { message: `Backup libretto ${new Date().toISOString().slice(0, 16)}`, content: await base64(blob) };
  if (a.ok) corpo.sha = (await a.json()).sha; else if (a.status !== 404) throw new Error(`GitHub ha risposto con errore ${a.status}.`);
  const r = await chiama(c, `/contents/${FILE}`, { method: 'PUT', body: JSON.stringify(corpo) });
  if (r.status === 409 || r.status === 422) throw new Error('Il file su GitHub è cambiato nel frattempo: riprova.');
  if (!r.ok) throw new Error(`Invio non riuscito (errore ${r.status}).`);
}
export async function scaricaCopia() {
  const c = await configurazione();
  const r = await chiama(c, `/contents/${FILE}`, {}, 'application/vnd.github.raw+json');
  if (r.status === 404) throw new Error('Nel repository non c\'è ancora una copia.');
  if (!r.ok) throw new Error(`Download non riuscito (errore ${r.status}).`);
  return r.text();
}
