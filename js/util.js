const MAPPA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => MAPPA[c]);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const migliaia = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const dataIt = d => (d || '').split('-').reverse().join('/');
export const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const nuovoId = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
export const normale = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/×/g, 'x').replace(/’/g, "'");
export const contiene = (testo, parole) => { const t = normale(testo); return parole.every(p => t.includes(p)); };
// "LOCK 2" o "GREASE B" restano un termine unico.
export const parole = q => normale(q).replace(/\b(lock|grease|seal)\s+(\w{1,2})\b/g, '$1_$2').split(/\s+/).filter(Boolean).map(p => p.replace('_', ' '));
export const plurale = (n, uno, molti) => `${n} ${n === 1 ? uno : molti}`;

export const icona = (d, n = 22) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const ICONE = {
  manuale: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  coppie: 'M12 3a9 9 0 1 0 9 9M12 12l6-6M18 3v3h3',
  interventi: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4',
  dati: 'M4 6c0-4 16-4 16 0v12c0 4-16 4-16 0zM4 6c0 4 16 4 16 0M4 12c0 4 16 4 16 0',
  lucchetto: 'M6 11h12v10H6zM8 11V8a4 4 0 0 1 8 0v3',
  spunta: 'M5 13l5 5 9-11'
};

export function scarica(blob, nome) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nome;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

let timerAvviso;
export function avviso(testo) {
  const n = $('#avviso');
  n.textContent = testo; n.classList.add('visibile');
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(() => n.classList.remove('visibile'), 5000);
}

// Finestra di conferma. Restituisce il valore del pulsante scelto, '' se si annulla.
export function chiedi(titolo, testo, pulsanti) {
  const d = $('#finestra');
  d.innerHTML = `<form method="dialog"><h2>${esc(titolo)}</h2><p>${esc(testo)}</p><div class="riga">${pulsanti.map(([v, t, c]) => `<button class="btn ${c || ''}" value="${esc(v)}">${esc(t)}</button>`).join('')}<button class="btn" value="">Annulla</button></div></form>`;
  d.returnValue = '';
  d.showModal();
  return new Promise(ok => d.addEventListener('close', () => ok(d.returnValue), { once: true }));
}
