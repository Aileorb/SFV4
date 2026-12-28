// Vista delle procedure e indice del manuale.
import { esc, $, $$, icona, uniti, unisci } from './util.js';
import { indice, voci, voce, capitolo, immagine } from './contenuti.js';
import { badge } from './coppie.js';
import { conSblocco } from './sblocco.js';
import { apriVisore } from './lightbox.js';

const TIPI = { A: ['Attenzione', 'pericolo'], I: ['Importante', 'cautela'], N: ['Nota', 'nota'], S: ['Smaltimento', 'cautela'] };
const PRODOTTI = {
  'LOCK 1': 'frenafiletti debole, Loctite 222', 'LOCK 2': 'frenafiletti medio, Loctite 243 (o THREE BOND TB1324)', 'LOCK 3': 'frenafiletti forte, Loctite 270', 'LOCK 5': 'adesivo permanente, Loctite 648', 'LOCK 7': 'adesivo istantaneo per gomma e plastica, Loctite 480', 'LOCK 12': 'adesivo istantaneo in gel, Loctite 454',
  'GREASE A': 'SHELL Alvania R3', 'GREASE B': 'al bisolfuro di molibdeno, SHELL Retinax HDX2 o Gadius S2 V220 AD 2', 'GREASE C': 'SHELL Retinax LX2', 'GREASE D': 'protettivo, SHELL Retinax HD2', 'GREASE G': 'PANKL PLB07', 'GREASE H': 'KLÜBER STABURAGS NBU 30 PTM', 'GREASE I': 'grasso al rame, CUPRUM 320', 'GREASE L': 'FLUOROCARBON GEL 880', 'GREASE M': 'ROCOL Dry Moly Paste',
  'Olio motore': 'SHELL Advance 4T Ultra', 'Lubrificante secco': 'polimerizza a contatto con l\'aria, Molykote D321R o M55 Plus', 'Alcol denaturato': 'per bagnare la gomma prima del montaggio', 'SEAL A': 'sigillante, THREE BOND 1207B',
  'Loctite 2701': 'frenafiletti forte', 'KLUBERPLUS S 06/100': 'emulsione lubrificante protettiva per gomma', 'Olio di ricino': 'lubrificante per elementi meccanici', 'Frenafiletti preapplicato': 'già presente sulla vite di ricambio'
};

// Numeri di riferimento delle figure e rimandi alle altre sezioni ("Titolo").
function formatta(testo) {
  return unisci(esc(testo)
    .replace(/&quot;(.+?)&quot;/g, (t, n) => { const v = voci.find(x => esc(x.titolo) === n) || voci.find(x => esc(x.titolo).startsWith(`${n}:`)); return v && location.hash !== `#/m/${v.id}` ? `<a href="#/m/${v.id}">${n}</a>` : `"${n}"`; })
    .replace(/\((\d{1,2}|[A-Z])\)([.,;:)]*)/g, (t, n, dopo) => `${dopo ? '<span class="insieme">' : ''}<span class="rif">${n}</span>${dopo ? `${dopo}</span>` : ''}`));
}

const avviso = ([k, t]) => { const [nome, c] = TIPI[k] || TIPI.N; return `<div class="avviso"><svg class="${c}" width="28" height="28" viewBox="0 0 30 30" aria-hidden="true">${c === 'nota' ? '<circle cx="15" cy="15" r="13"/><path d="M15 13v9M15 7.5v2.6"/>' : '<path class="t" d="M15 2l14 25H1z"/><path d="M15 11v8M15 22v2.6"/>'}</svg><div><strong>${nome}</strong>${formatta(t)}</div></div>`; };
const tabella = r => `<div class="tab-scorri"><table class="dati${r[0].length > 3 ? ' fitta' : ''}"><thead><tr>${r[0].map(c => `<th scope="col">${formatta(c)}</th>`).join('')}</tr></thead><tbody>${r.slice(1).map(x => `<tr>${x.map(c => `<td>${formatta(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// Se una tabella non sta nello schermo riduce un poco il carattere; sotto 11,5 px si scorre di lato.
function adatta(main) {
  for (const t of main.querySelectorAll('.tab-scorri')) {
    const d = t.firstElementChild; d.style.fontSize = '';
    for (let c = parseFloat(getComputedStyle(d).fontSize); t.scrollWidth > t.clientWidth && c > 11.5;) d.style.fontSize = `${c -= 0.5}px`;
  }
}
addEventListener('resize', () => adatta(document));

function passo(p, n, sp, figura) {
  const c = p.coppia;
  return `<li class="passo"><span class="numero" aria-hidden="true">${n}</span><div class="contenuto">
    <p class="testo">${formatta(p.testo)}</p>
    ${p.elenco ? `<ul>${p.elenco.map(x => `<li>${formatta(x)}</li>`).join('')}</ul>` : ''}
    ${p.tabella ? tabella(p.tabella) : ''}
    ${p.prodotto ? `<div class="prodotto"><strong>${esc(p.prodotto)}</strong> ${esc(PRODOTTI[p.prodotto] || '')}${p.prodottoNota ? `<br>${uniti(p.prodottoNota)}` : ''}</div>` : ''}
    ${c ? `${badge(c, sp)}<p class="fonte">${uniti(c.fonte)}</p>` : ''}
    ${(p.avvisi || []).map(avviso).join('')}
  </div>${p.figure ? `<div class="figure">${p.figure.map(figura).join('')}</div>` : ''}</li>`;
}

export const htmlFigura = (f, i) => `<button class="figura" data-figura="${i}" aria-label="Apri ${esc(f.titolo)}"><img src="${esc(f.src)}" alt="" loading="lazy" data-ripiego="${esc(f.nota || 'File atteso: ' + f.atteso)}">${f.etichetta ? `<em>${esc(f.etichetta)}</em>` : ''}</button>`;

const vicine = id => {
  const i = voci.findIndex(v => v.id === id), a = voci[(i - 1 + voci.length) % voci.length], b = voci[(i + 1) % voci.length];
  return `<nav class="vicine" aria-label="Sezioni vicine"><a href="#/m/${a.id}" rel="prev">${icona('M15 5l-7 7 7 7', 26)}<span><small>Sezione precedente</small>${esc(a.titolo)}</span></a><a href="#/m/${b.id}" rel="next"><span><small>Sezione successiva</small>${esc(b.titolo)}</span>${icona('M9 5l7 7-7 7', 26)}</a></nav>`;
};
const registra = (tipo, titolo) => `<a class="btn rosso" href="#/interventi/nuovo?tipo=${encodeURIComponent(tipo)}&titolo=${encodeURIComponent(titolo)}">Registra intervento</a>`;

export async function mostraSezione(main, id) {
  const v = voce(id);
  if (!v) { mostraIndice(main); return; }
  if (!v.capitolo.file) {
    main.innerHTML = `<article class="pagina"><header class="intestazione"><p class="tenue piccolo">${esc(v.capitolo.titolo)} · manuale p. ${v.pagina}</p><h1>${esc(v.titolo)}</h1><div class="riga">${registra('Altro', v.titolo)}</div></header>
      <div class="scheda"><h2>Capitolo in arrivo</h2><p>Il capitolo "${esc(v.capitolo.titolo)}" (pp. ${esc(v.capitolo.pagine)}) non è ancora stato inserito. Nel manuale PDF questa sezione inizia a pagina ${v.pagina}. Le sue coppie sono già nella <a href="#/coppie">tabella generale</a>.</p></div>${vicine(id)}</article>`;
    return;
  }
  await conSblocco(main, v.titolo, async () => {
    const { capitolo: cap, file } = await capitolo(v.capitolo.file);
    const s = cap.sezioni.find(x => x.id === id);
    if (!s) throw new Error('Questa sezione è nell\'indice ma non nel capitolo cifrato: ricarica il file aggiornato.');
    const figure = [], aggiungi = f => { figure.push({ src: immagine(f.file, file), titolo: `${s.titolo}, figura p. ${f.pagina}`, etichetta: `p. ${f.pagina}`, atteso: `./img/${f.file}`, nota: f.nota }); return figure.length - 1; };
    const sp = !!s.modello?.sp, pan = !!s.modello?.pan;
    main.innerHTML = `<article class="pagina" data-pagina="${esc(cap.id)}">
      <header class="intestazione"><p class="tenue piccolo">${esc(cap.titolo)} · ${esc(cap.manuale || 'manuale')} pp. ${uniti(s.pagine)}</p><h1>${esc(s.titolo)}</h1>
        ${s.fatti.length ? `<div class="riga">${s.fatti.map(f => `<span class="fatto">${uniti(f)}</span>`).join('')}</div>` : ''}
        <div class="riga">${registra(s.tipo, s.titolo)}</div>
        ${s.gruppi.length > 1 ? `<div class="riga scorri" role="group" aria-label="Indice della sezione"><span class="tenue">Vai a</span>${s.gruppi.map((g, i) => `<button class="chip" data-vai="${i}">${esc(g.titolo)}</button>`).join('')}</div>` : ''}
      </header>
      ${indice.perV4?.[id] ? `<p class="nota-modello pan"><strong>Per la tua V4:</strong> ${indice.perV4[id].map(voce).filter(Boolean).map(x => `<a href="#/m/${x.id}">${esc(x.titolo)}</a>`).join(', ')}.</p>` : ''}
      <p class="nota-modello ${sp ? 'sp' : pan ? 'pan' : ''}"><strong>${sp ? 'Solo SP.' : pan ? 'Dalla Panigale V4 2018.' : 'Manuale della SP 2022.'}</strong> ${uniti(s.modello?.testo || 'Prima di usare questi valori sulla tua V4 2023, confrontali con la documentazione del tuo anno modello.')}</p>
      ${s.avvisi.length ? `<div class="avvisi">${s.avvisi.map(avviso).join('')}</div>` : ''}
      ${s.gruppi.map((g, i) => `<section class="intestazione" data-gruppo="${i}"><h2>${uniti(g.titolo)}</h2><ol class="gruppo">${g.passi.map((p, n) => passo(p, n + 1, sp, f => { const k = aggiungi(f); return htmlFigura(figure[k], k); })).join('')}</ol></section>`).join('')}
      ${s.tavola ? (() => { const k = aggiungi(s.tavola); return `<button class="tavola" data-figura="${k}" aria-label="Apri lo schema elettrico a schermo intero"><img src="${esc(figure[k].src)}" alt="Schema elettrico" data-ripiego="File atteso: ${esc(figure[k].atteso)}"></button><div class="riga"><button class="btn pieno" data-figura="${k}">Apri e ingrandisci</button></div>`; })() : ''}
      ${s.legenda ? `<section class="intestazione"><h2>Legenda</h2><input id="filtro-legenda" type="search" placeholder="Cerca un componente o un numero" aria-label="Cerca nella legenda"><ul class="legenda">${s.legenda.map(([n, t]) => `<li><span class="rif">${esc(n)}</span>${esc(t)}</li>`).join('')}</ul></section>` : ''}
      ${s.colori ? `<section class="intestazione"><h2>Colori dei fili</h2><ul class="legenda">${s.colori.map(([n, t]) => `<li><span class="rif">${esc(n)}</span>${esc(t)}</li>`).join('')}</ul></section>` : ''}
      ${vicine(id)}</article>`;
    adatta(main); document.fonts?.ready.then(() => adatta(main));
    main.firstElementChild.addEventListener('click', e => {
      const f = e.target.closest('[data-figura]'), g = e.target.closest('[data-vai]');
      if (f) apriVisore(figure, +f.dataset.figura);
      if (g) $(`section[data-gruppo="${g.dataset.vai}"]`, main).scrollIntoView({ block: 'start' });
    });
    $('#filtro-legenda')?.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      for (const li of $$('.legenda', main)[0].children) { const n = li.firstChild.textContent; li.hidden = !!q && (/^\d+$/.test(q) ? n !== q : !li.textContent.toLowerCase().includes(q)); }
    });
  });
}

export function mostraIndice(main) {
  main.innerHTML = `<div class="pagina larga"><header class="intestazione"><h1>Manuale officina</h1><p class="tenue">${esc(indice.moto)}. Contenuti tratti dal manuale ${esc(indice.manuale)}.</p></header>
    <div class="sezioni">${indice.capitoli.map(c => `<section class="scheda"><h2>${esc(c.titolo)}</h2>${c.sezioni.length ? c.sezioni.map(([id, t, p]) => `<a href="#/m/${id}"><span>${esc(t)}</span><span>${c.file ? p : 'in arrivo'}</span></a>`).join('') : `<a href="#/coppie"><span>Tabella completa</span><span>53</span></a>`}</section>`).join('')}</div></div>`;
}
