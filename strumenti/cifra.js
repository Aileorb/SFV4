// Pagina di cifratura: legge la cartella dei contenuti e scarica un file .enc per capitolo.
import { derivaChiave, impacchetta, cifra, decifra, giudicaPassword } from '../js/cripto.js';
import { $, esc, scarica, plurale } from '../js/util.js';

const TIPI = { webp: 'image/webp', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif' };
const est = n => n.split('.').pop().toLowerCase();
const f = $('#cifra'), esito = $('#esito'), b = $('#vai');
let capitoli = [], indice = null;

const mostra = t => { esito.textContent = t; esito.hidden = !t; if (t) esito.scrollIntoView({ block: 'nearest' }); };
// Nomi delle figure citate nel capitolo, per segnalare quelle mancanti.
function citate(c) {
  const n = new Set();
  for (const s of c.sezioni || []) { if (s.tavola) n.add(s.tavola.file); for (const g of s.gruppi) for (const p of g.passi) for (const x of p.figure || []) if (!x.nota) n.add(x.file); }
  return n;
}

// Se il sito è su <utente>.github.io/<repo>/, il collegamento di caricamento si adatta da solo.
const m = location.hostname.match(/^([\w-]+)\.github\.io$/), repo = location.pathname.split('/')[1];
if (m && repo) $('#carica').href = `https://github.com/${m[1]}/${repo}/upload/main/data/capitoli`;

$('#cartella').addEventListener('change', async e => {
  mostra(''); capitoli = [];
  const file = [...e.target.files], righe = [];
  for (const j of file.filter(x => x.name === 'capitolo.json')) {
    const base = j.webkitRelativePath.slice(0, -'capitolo.json'.length);
    try {
      const capitolo = JSON.parse(await j.text());
      if (!/^[\w-]+$/.test(capitolo.id || '')) throw new Error('manca un "id" valido');
      const immagini = file.filter(x => x.webkitRelativePath.startsWith(base + 'img/') && TIPI[est(x.name)]), nomi = new Set(immagini.map(x => x.name));
      const mancano = [...citate(capitolo)].filter(x => !nomi.has(x));
      capitoli.push({ capitolo, immagini });
      righe.push(`<li>✓ <span><strong>${esc(capitolo.titolo)}</strong>: ${capitolo.coppie ? plurale(capitolo.coppie.length, 'coppia', 'coppie') : plurale(capitolo.sezioni.length, 'sezione', 'sezioni')}, ${plurale(immagini.length, 'figura', 'figure')}${mancano.length ? `. Mancano: ${esc(mancano.join(', '))}` : ''}</span></li>`);
    } catch (x) { righe.push(`<li>✗ <span>${esc(j.webkitRelativePath)}: ${esc(x.message)}</span></li>`); }
  }
  $('#trovati').innerHTML = righe.join('') || '<li>In questa cartella non c\'è nessun file capitolo.json.</li>';
});
$('#vedi').addEventListener('change', e => { f.p1.type = f.p2.type = e.target.checked ? 'text' : 'password'; });

f.addEventListener('submit', async e => {
  e.preventDefault(); mostra('');
  const p = f.p1.value, problema = !capitoli.length ? 'Prima scegli la cartella dei contenuti.' : giudicaPassword(p) || (p !== f.p2.value ? 'Le due password non coincidono.' : '');
  if (problema) { mostra(problema); return; }
  b.disabled = true; b.textContent = 'Cifro…';
  try {
    indice ??= await (await fetch('../data/indice.json', { cache: 'no-cache' })).json();
    const chiave = await derivaChiave(p, indice.sale), scelti = new Set(capitoli.map(c => c.capitolo.id));
    // I capitoli già pubblicati devono aprirsi con la stessa password.
    for (const c of indice.capitoli.filter(x => x.file && !scelti.has(x.file))) {
      const r = await fetch(`../data/capitoli/${c.file}.enc`, { cache: 'no-cache' });
      if (!r.ok) continue;
      try { await decifra(chiave, new Uint8Array(await r.arrayBuffer())); }
      catch { throw new Error(`Il capitolo "${c.titolo}" già pubblicato usa un'altra password. Usa quella, oppure cifra di nuovo tutti i capitoli insieme.`); }
    }
    for (const c of capitoli) {
      const immagini = [];
      for (const x of c.immagini) immagini.push({ nome: x.name, tipo: TIPI[est(x.name)], dati: new Uint8Array(await x.arrayBuffer()) });
      const dati = await cifra(chiave, impacchetta(c.capitolo, immagini));
      scarica(new Blob([dati], { type: 'application/octet-stream' }), `${c.capitolo.id}.enc`);
      await new Promise(ok => setTimeout(ok, 400)); // alcuni browser bloccano i download ravvicinati
    }
    mostra(`Fatto: ${plurale(capitoli.length, 'file scaricato', 'file scaricati')}. Se il browser chiede di consentire più download, accetta. Controlla i nomi: se in fondo c'è un numero, per esempio 02-coppie (1).enc, toglilo prima di caricare.`);
    $('#poi').hidden = false; $('#poi').scrollIntoView({ block: 'nearest' });
  } catch (x) { mostra(x.message); }
  b.disabled = false; b.textContent = 'Cifra e scarica i file';
});
