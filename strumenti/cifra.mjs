#!/usr/bin/env node
// Alternativa da terminale a strumenti/cifra.html. Serve Node 20 o successivo, nessuna dipendenza.
//   node strumenti/cifra.mjs            legge ./contenuti e scrive data/capitoli/*.enc
//   node strumenti/cifra.mjs percorso   usa un'altra cartella
import { readFile, readdir, writeFile, mkdir, stat } from 'node:fs/promises';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { derivaChiave, impacchetta, cifra, decifra, giudicaPassword } from '../js/cripto.js';

const radice = join(dirname(fileURLToPath(import.meta.url)), '..'), sorgente = process.argv[2] || join(radice, 'contenuti'), uscita = join(radice, 'data', 'capitoli');
const TIPI = { '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif' };
const esiste = p => stat(p).then(() => true, () => false);

function chiediPassword(testo) {
  if (!process.stdin.isTTY) throw new Error('Avvia lo script da un terminale: la password va digitata a mano.');
  return new Promise((ok, no) => {
    process.stdout.write(testo);
    process.stdin.setRawMode(true); process.stdin.resume(); process.stdin.setEncoding('utf8');
    let p = '';
    const fine = () => { process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.off('data', leggi); process.stdout.write('\n'); };
    const leggi = t => { for (const c of t) { if (c === '\r' || c === '\n') { fine(); ok(p); return; } if (c === '\u0003') { fine(); no(new Error('Annullato.')); return; } if (c === '\u007f' || c === '\b') p = [...p].slice(0, -1).join(''); else if (c >= ' ') p += c; } };
    process.stdin.on('data', leggi);
  });
}

try {
  const cartelle = await esiste(join(sorgente, 'capitolo.json')) ? [sorgente] : (await readdir(sorgente, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => join(sorgente, d.name));
  const capitoli = [];
  for (const c of cartelle) if (await esiste(join(c, 'capitolo.json'))) capitoli.push([c, JSON.parse(await readFile(join(c, 'capitolo.json'), 'utf8'))]);
  if (!capitoli.length) throw new Error(`Nessun capitolo.json in ${sorgente}`);
  const p = await chiediPassword('Password: '), problema = giudicaPassword(p);
  if (problema) throw new Error(problema);
  if (p !== await chiediPassword('Ripeti la password: ')) throw new Error('Le due password non coincidono.');
  const indice = JSON.parse(await readFile(join(radice, 'data', 'indice.json'), 'utf8')), chiave = await derivaChiave(p, indice.sale);
  await mkdir(uscita, { recursive: true });
  const nuovi = new Set(capitoli.map(([, c]) => c.id + '.enc'));
  for (const f of (await readdir(uscita)).filter(x => x.endsWith('.enc') && !nuovi.has(x))) {
    await decifra(chiave, new Uint8Array(await readFile(join(uscita, f)))).catch(() => { throw new Error(`${f} usa un'altra password. Usa quella, oppure cifra di nuovo tutti i capitoli insieme.`); });
  }
  for (const [cartella, capitolo] of capitoli) {
    const immagini = [], dir = join(cartella, 'img');
    if (await esiste(dir)) for (const n of (await readdir(dir)).sort()) { const tipo = TIPI[extname(n).toLowerCase()]; if (tipo) immagini.push({ nome: n, tipo, dati: new Uint8Array(await readFile(join(dir, n))) }); }
    const dati = await cifra(chiave, impacchetta(capitolo, immagini));
    await writeFile(join(uscita, capitolo.id + '.enc'), dati);
    console.log(`data/capitoli/${capitolo.id}.enc  ${(dati.length / 1e6).toFixed(1)} MB, ${immagini.length} figure`);
  }
} catch (e) { console.error('Errore: ' + e.message); process.exitCode = 1; }
