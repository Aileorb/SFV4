// Ricerca istantanea in titoli, procedure e coppie.
import { esc, $, normale, parole, plurale } from './util.js';
import { voci, capitoliConFile, capitolo, sbloccato } from './contenuti.js';
import { testoCoppia, valore, filtraPer } from './coppie.js';

let testi = null, coppie = [];
async function prepara() {
  if (testi || !sbloccato()) return;
  const t = new Map(), k = [];
  for (const c of capitoliConFile()) {
    try {
      const { capitolo: cap } = await capitolo(c.file);
      for (const s of cap.sezioni || []) {
        const righe = s.gruppi.flatMap(g => g.passi.flatMap(p => [p.testo, p.prodotto, p.coppia?.filetto, ...(p.elenco || []), ...(p.tabella || []).map(r => r.join(' '))])).concat(s.fatti, s.avvisi.map(a => a[1]), (s.legenda || []).map(l => l.join(' '))).filter(Boolean);
        t.set(s.id, righe.map(r => [r, normale(r)]));
      }
      if (cap.coppie) k.push(...cap.coppie.map(x => [x, normale(testoCoppia(x))]));
    } catch { /* capitolo assente: la ricerca resta sui titoli */ }
  }
  testi = t; coppie = k;
}
export const azzeraRicerca = () => { testi = null; coppie = []; };

function cerca(q) {
  const p = parole(q), sezioni = [];
  for (const v of voci) {
    const titolo = normale(`${v.titolo} ${v.capitolo.titolo}`);
    if (p.every(x => titolo.includes(x))) { sezioni.push([0, v, `${v.capitolo.titolo}, p. ${v.pagina}`]); continue; }
    const righe = testi?.get(v.id);
    if (!righe) continue;
    const riga = righe.find(r => p.every(x => r[1].includes(x)));
    if (riga) sezioni.push([1, v, riga[0]]);
    else if (p.length > 1) { const tutto = titolo + ' ' + righe.map(r => r[1]).join(' '); if (p.every(x => tutto.includes(x))) sezioni.push([2, v, `${v.capitolo.titolo}, p. ${v.pagina}`]); }
  }
  sezioni.sort((a, b) => a[0] - b[0]);
  return { sezioni, viti: coppie.filter(c => p.every(x => c[1].includes(x))).map(c => c[0]) };
}

export function avviaRicerca() {
  const campo = $('#ricerca'), box = $('#risultati');
  const chiudi = () => { box.hidden = true; };
  const mostra = async () => {
    if (!parole(campo.value).length) { chiudi(); return; }
    await prepara();
    const q = campo.value;
    if (!parole(q).length) { chiudi(); return; }
    const { sezioni, viti } = cerca(q);
    const taglia = t => t.length > 110 ? t.slice(0, 107) + '…' : t;
    box.innerHTML = `<p role="status">${sezioni.length + viti.length ? `${plurale(sezioni.length, 'sezione', 'sezioni')}, ${plurale(viti.length, 'coppia', 'coppie')}` : 'Nessun risultato: prova con un altro termine.'}${sbloccato() ? '' : ' Sblocca il manuale per cercare anche nei testi e nelle coppie.'}</p>
      ${sezioni.slice(0, 8).map(([, v, d]) => `<a href="#/m/${v.id}"><span>${esc(v.titolo)}<small>${esc(taglia(d))}</small></span></a>`).join('')}
      ${viti.slice(0, 8).map(c => `<a href="#/coppie" data-vite="${esc(c.vite)}"><span>${esc(c.vite)}<small>Coppia, ${esc([c.filetto, c.gruppo].filter(Boolean).join(', '))}</small></span><b>${esc(valore(c))}</b></a>`).join('')}
      ${viti.length > 8 ? `<a href="#/coppie" data-vite="${esc(q)}"><span>Vedi tutte le ${viti.length} coppie</span></a>` : ''}`;
    box.hidden = false;
  };
  campo.addEventListener('input', mostra);
  campo.addEventListener('focus', mostra);
  campo.addEventListener('keydown', e => { if (e.key === 'Escape') { chiudi(); campo.blur(); } if (e.key === 'ArrowDown' || e.key === 'Enter') { const a = $('a', box); if (a && !box.hidden) { e.preventDefault(); if (e.key === 'Enter') a.click(); else a.focus(); } } });
  box.addEventListener('keydown', e => {
    const l = [...box.querySelectorAll('a')], i = l.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); l[Math.min(i + 1, l.length - 1)]?.focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? l[i - 1] : campo).focus(); }
    if (e.key === 'Escape') { campo.focus(); chiudi(); }
  });
  box.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.dataset.vite) { filtraPer(a.dataset.vite); if (location.hash === '#/coppie') dispatchEvent(new HashChangeEvent('hashchange')); }
    campo.value = ''; campo.blur(); chiudi();
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.cerca')) chiudi(); });
}
