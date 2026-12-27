// Menu ad albero, barra in basso e pulsanti della barra superiore.
import { esc, $, icona, ICONE } from './util.js';
import { indice, voce } from './contenuti.js';

const PRINCIPALI = [['#/manuale', 'Manuale', 'Manuale', 'manuale'], ['#/coppie', 'Coppie di serraggio', 'Coppie', 'coppie'], ['#/interventi', 'Interventi e tagliandi', 'Interventi', 'interventi'], ['#/dati', 'Dati e backup', 'Dati', 'dati']];
let aperti = new Set();

export function creaMenu() {
  $('#menu').innerHTML = `<div class="principali">${PRINCIPALI.map(([h, t, , i]) => `<a href="${h}" data-p="${i}">${icona(ICONE[i])}${t}</a>`).join('')}</div>${indice.capitoli.filter(c => c.sezioni.length).map(c => `<div><button data-cap="${c.id}" aria-expanded="false" aria-controls="cap-${c.id}" class="${c.file ? '' : 'vuoto'}">${icona('M9 5l7 7-7 7', 16)}<span>${esc(c.titolo)}</span></button><div id="cap-${c.id}" hidden>${c.sezioni.map(([id, t, p]) => `<a class="foglia" href="#/m/${id}" data-sez="${id}"><span>${esc(t)}</span><span>${p}</span></a>`).join('')}</div></div>`).join('')}`;
  $('#schede').innerHTML = PRINCIPALI.map(([h, , t, i]) => `<a href="${h}" data-p="${i}">${icona(ICONE[i], 24)}${t}</a>`).join('');
  $('#menu').addEventListener('click', e => {
    const b = e.target.closest('[data-cap]');
    if (b) { const id = b.dataset.cap; if (aperti.has(id)) aperti.delete(id); else aperti.add(id); allinea(); }
    if (e.target.closest('a')) apriMenu(false);
  });
  $('#apri-menu').addEventListener('click', () => apriMenu(!$('#menu').classList.contains('aperto')));
  $('#velo').addEventListener('click', () => apriMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#menu').classList.contains('aperto') && !$('#visore')) { apriMenu(false); $('#apri-menu').focus(); } });
}
const allinea = () => { for (const b of document.querySelectorAll('[data-cap]')) { const a = aperti.has(b.dataset.cap); b.setAttribute('aria-expanded', a); b.nextElementSibling.hidden = !a; } };
function apriMenu(si) { $('#menu').classList.toggle('aperto', si); $('#apri-menu').setAttribute('aria-expanded', si); if (si) $('#menu [aria-current=page]:not([data-p])')?.scrollIntoView({ block: 'center' }); }

export function segnala(principale, sezione) {
  for (const a of document.querySelectorAll('[data-p],[data-sez]')) { const q = a.dataset.p ? a.dataset.p === principale : a.dataset.sez === sezione; if (q) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const c = sezione && voce(sezione)?.capitolo.id;
  if (c && !aperti.has(c)) { aperti = new Set([c]); }
  allinea(); apriMenu(false);
  if (c) $(`[data-sez="${sezione}"]`)?.scrollIntoView({ block: 'nearest' });
}
