// Registro interventi: elenco, modulo, libretto stampabile.
import { esc, $, $$, oggi, dataIt, migliaia, nuovoId, contiene, parole, plurale, icona, ICONE, avviso, chiedi } from './util.js';
import { stato } from './stato.js';
import * as db from './db.js';
import { apriVisore } from './lightbox.js';

let config = { voci: { Altro: [] }, scadenze: [] };
export async function caricaChecklist() { config = await (await fetch('./data/checklist.json', { cache: 'no-cache' })).json(); }
const tipi = () => Object.keys(config.voci);

const filtro = { testo: '', tipo: 'Tutti', ordine: 'recenti' };
let aperto = null, bozza = null, indirizzi = [];
const url = b => { const u = URL.createObjectURL(b); indirizzi.push(u); return u; };
export function liberaFoto() { indirizzi.forEach(u => URL.revokeObjectURL(u)); indirizzi = []; }

const misura = i => i.valore === null || i.valore === undefined ? '' : `${migliaia(i.valore)} ${i.unita}`;
const ordina = (l, o) => [...l].sort((a, b) => (a.data === b.data ? (a.valore ?? 0) - (b.valore ?? 0) : a.data < b.data ? -1 : 1) * (o === 'recenti' ? -1 : 1));

function mesiDopo(d, m) {
  const [a, b, g] = d.split('-').map(Number), x = new Date(a, b - 1 + m, 1);
  x.setDate(Math.min(g, new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate()));
  return x;
}
function scadenze(tutti) {
  const km = tutti.filter(i => i.unita === 'km' && Number.isFinite(i.valore)), attuali = km.length ? Math.max(...km.map(i => i.valore)) : null;
  return config.scadenze.map(s => {
    const u = ordina(tutti.filter(i => i.fatte.includes(s.voce)), 'recenti')[0], pezzi = [];
    let grande = 'Da registrare', scaduta = false;
    if (u) {
      const q = u.unita === 'km' && Number.isFinite(u.valore) ? u.valore + s.ogniKm : null, d = s.ogniMesi ? mesiDopo(u.data, s.ogniMesi) : null;
      if (d) { grande = d.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }); scaduta = d < new Date(); if (q) pezzi.push(`oppure a ${migliaia(q)} km`); }
      else if (q) grande = `${migliaia(q)} km`;
      if (q && attuali !== null) { const r = q - attuali; if (r <= 0) scaduta = true; else pezzi.push(`mancano ${migliaia(r)} km`); }
    } else if (!s.ogniMesi) { grande = `${migliaia(s.ogniKm)} km`; if (attuali !== null && attuali < s.ogniKm) pezzi.push(`mancano ${migliaia(s.ogniKm - attuali)} km`); else if (attuali !== null) scaduta = true; }
    else pezzi.push(`Segna "${s.voce}" in un tagliando`);
    if (scaduta) pezzi.unshift('Scaduto');
    return `<div class="scheda scadenza"><span class="tenue">${esc(s.nome)}</span><b>${esc(grande[0].toUpperCase() + grande.slice(1))}</b><span>${esc(pezzi.join(', '))}</span></div>`;
  }).join('');
}

const chip = (nome, v, attivo, tipo = 'button') => v.map(x => `<button type="${tipo}" class="chip" data-${nome}="${esc(x)}" aria-pressed="${x === attivo}">${esc(x)}</button>`).join('');
const cercabile = i => [i.titolo, i.tipo, i.note, i.fatte.join(' '), dataIt(i.data), i.valore].join(' ');

export async function mostraRegistro(main) {
  const tutti = await db.interventi();
  main.innerHTML = `<div class="pagina"><div class="riga divisa"><h1>Interventi e tagliandi</h1><a class="btn rosso" href="#/interventi/nuovo">Nuovo intervento</a></div>
    <div class="due">${scadenze(tutti)}</div>
    ${tutti.length ? `<label class="nascosto-visivo" for="cerca-int">Cerca negli interventi</label><input id="cerca-int" type="search" placeholder="Cerca negli interventi" autocomplete="off">
    <div class="riga scorri" id="tipi" role="group" aria-label="Tipo di servizio"></div>
    <div class="riga"><button class="chip" id="ordine"></button><a class="chip" href="#/interventi/stampa">Libretto stampabile</a></div>
    <p class="tenue piccolo" id="conta" role="status"></p><div class="intestazione" id="elenco"></div>`
    : '<div class="scheda"><h2>Nessun intervento registrato</h2><p>Il primo può essere l\'ultimo tagliando fatto: da lì calcolo le prossime scadenze.</p></div>'}</div>`;
  if (!tutti.length) return;
  const cerca = $('#cerca-int'); cerca.value = filtro.testo;
  const disegna = async () => {
    $('#tipi').innerHTML = chip('tipo', ['Tutti', ...tipi()], filtro.tipo);
    $('#ordine').textContent = filtro.ordine === 'recenti' ? 'Prima i più recenti' : 'Prima i più vecchi';
    const l = ordina(tutti.filter(i => (filtro.tipo === 'Tutti' || i.tipo === filtro.tipo) && contiene(cercabile(i), parole(filtro.testo))), filtro.ordine);
    $('#conta').textContent = l.length ? plurale(l.length, 'intervento', 'interventi') : 'Nessun intervento con questi filtri.';
    liberaFoto();
    const foto = aperto && l.some(i => i.id === aperto) ? await db.fotoDi(aperto) : [];
    const viste = foto.map(f => ({ src: url(f.blob), titolo: l.find(i => i.id === aperto).titolo }));
    if (!$('#elenco')) return;
    $('#elenco').innerHTML = l.map(i => `<article class="scheda"><button class="testata" data-apri="${esc(i.id)}" aria-expanded="${i.id === aperto}"><strong>${esc(i.titolo)}</strong><span>${esc(misura(i))}</span><span class="riepilogo">${dataIt(i.data)} · ${esc(i.tipo)} · ${plurale(i.fatte.length, 'voce', 'voci')}</span></button>
      ${i.id === aperto ? `${i.fatte.length ? `<ul class="fatte">${i.fatte.map(x => `<li>${icona(ICONE.spunta)}${esc(x)}</li>`).join('')}</ul>` : ''}${i.note ? `<p class="testo-libero">${esc(i.note)}</p>` : ''}
        ${viste.length ? `<div class="riga">${viste.map((f, n) => `<button class="figura" data-foto="${n}" aria-label="Apri la foto ${n + 1}"><img src="${f.src}" alt=""></button>`).join('')}</div>` : ''}
        <div class="riga"><a class="btn" href="#/interventi/${encodeURIComponent(i.id)}">Modifica</a><button class="btn" data-elimina="${esc(i.id)}">Elimina</button></div>` : ''}</article>`).join('');
    $('#elenco').onclick = async e => {
      const a = e.target.closest('[data-apri]'), f = e.target.closest('[data-foto]'), x = e.target.closest('[data-elimina]');
      if (a) { aperto = aperto === a.dataset.apri ? null : a.dataset.apri; await disegna(); $(`[data-apri="${CSS.escape(a.dataset.apri)}"]`)?.focus({ preventScroll: true }); }
      if (f) apriVisore(viste, +f.dataset.foto);
      if (x) {
        const i = tutti.find(t => t.id === x.dataset.elimina);
        if (await chiedi('Eliminare l\'intervento?', `"${i.titolo}" del ${dataIt(i.data)} e le sue foto verranno cancellati da questo dispositivo. Non si può annullare.`, [['si', 'Elimina', 'rosso']]) === 'si') { await db.eliminaIntervento(i.id); aperto = null; avviso('Intervento eliminato.'); mostraRegistro(main); }
      }
    };
  };
  cerca.addEventListener('input', () => { filtro.testo = cerca.value; disegna(); });
  $('#tipi').addEventListener('click', e => { const b = e.target.closest('[data-tipo]'); if (b) { filtro.tipo = b.dataset.tipo; disegna(); } });
  $('#ordine').addEventListener('click', () => { filtro.ordine = filtro.ordine === 'recenti' ? 'vecchi' : 'recenti'; disegna(); });
  await disegna();
}

// Riduce le foto a 2000 px di lato, così archivio e backup restano leggeri.
async function preparaFoto(file) {
  let blob = file;
  try {
    const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 2000 / Math.max(b.width, b.height));
    if (k < 1 || file.size > 1500000 || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
      const c = document.createElement('canvas');
      c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
      c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.85)) || file;
    }
    b.close();
  } catch { return null; }
  return { id: nuovoId(), nome: file.name, blob };
}

const titoloPredefinito = t => t === 'Tagliando' ? 'Tagliando olio e filtri' : t === 'Altro' ? '' : t;

export async function mostraModulo(main, id, parametri) {
  if (!bozza || bozza.id !== id || parametri?.has('tipo')) {
    if (id) {
      const i = (await db.interventi()).find(x => x.id === id);
      if (!i) { location.replace('#/interventi'); return; }
      bozza = { ...i, valore: i.valore ?? '', extra: i.fatte.filter(x => !(config.voci[i.tipo] || []).includes(x)), fatte: [...i.fatte], foto: await db.fotoDi(id) };
    } else {
      const t = tipi().includes(parametri?.get('tipo')) ? parametri.get('tipo') : 'Tagliando';
      bozza = { id: null, data: oggi(), valore: '', unita: stato.contatore, tipo: t, titolo: parametri?.get('titolo') || titoloPredefinito(t), fatte: [], extra: [], note: '', foto: [] };
    }
  }
  const b = bozza;
  main.innerHTML = `<form class="pagina stretta" id="modulo" novalidate><h1>${id ? 'Modifica intervento' : 'Nuovo intervento'}</h1>
    <div class="due"><label class="campo">Data<input name="data" type="date" required value="${esc(b.data)}"></label>
    <label class="campo">${b.unita === 'km' ? 'Chilometri' : 'Ore motore'}<input name="valore" inputmode="numeric" autocomplete="off" placeholder="${b.unita === 'km' ? 'es. 12400' : 'es. 85'}" value="${esc(b.valore)}"></label></div>
    <fieldset><legend>Tipo di servizio</legend><div class="riga" id="tipo"></div></fieldset>
    <label class="campo">Titolo<input name="titolo" autocomplete="off" value="${esc(b.titolo)}"></label>
    <fieldset><legend>Cosa hai fatto</legend><div class="scheda"><div id="voci"></div><div class="riga nuova"><input id="extra" aria-label="Voce personalizzata" placeholder="Voce personalizzata" autocomplete="off"><button type="button" class="btn" id="aggiungi">+ Aggiungi</button></div></div></fieldset>
    <label class="campo">Note<textarea name="note" rows="5" placeholder="Olio usato, codici ricambi, coppie applicate, anomalie">${esc(b.note)}</textarea></label>
    <div class="campo"><span>Foto</span><div class="riga" id="foto"></div><div class="riga"><label class="btn">Scatta una foto<input class="nascosto-visivo" type="file" accept="image/*" capture="environment" data-file></label><label class="btn">Scegli dal dispositivo<input class="nascosto-visivo" type="file" accept="image/*" multiple data-file></label></div></div>
    <p class="nota-modello" role="alert" hidden></p>
    <div class="riga"><button class="btn rosso grande salva">Salva intervento</button><button type="button" class="btn grande" id="annulla">Annulla</button></div></form>`;
  const f = $('#modulo'), errore = $('[role=alert]', f);

  const disegnaTipo = () => { $('#tipo').innerHTML = chip('tipo', tipi(), b.tipo); };
  const disegnaVoci = () => {
    const l = [...(config.voci[b.tipo] || []), ...b.extra.filter(x => !(config.voci[b.tipo] || []).includes(x))];
    $('#voci').innerHTML = l.map((x, n) => `<label class="spunta"><input type="checkbox" data-voce="${esc(x)}" ${b.fatte.includes(x) ? 'checked' : ''}><span>${esc(x)}</span></label>`).join('') || '<p class="tenue">Aggiungi qui sotto le voci che ti servono.</p>';
  };
  const disegnaFoto = () => {
    liberaFoto();
    const viste = b.foto.map(x => ({ src: url(x.blob), titolo: b.titolo || 'Foto intervento' }));
    $('#foto').hidden = !viste.length;
    $('#foto').innerHTML = viste.map((x, n) => `<div class="foto"><button type="button" class="figura" data-foto="${n}" aria-label="Apri la foto ${n + 1}"><img src="${x.src}" alt=""></button><button type="button" class="togli" data-togli="${n}" aria-label="Togli la foto ${n + 1}"><span>×</span></button></div>`).join('');
    $('#foto').onclick = e => { const v = e.target.closest('[data-foto]'), t = e.target.closest('[data-togli]'); if (v) apriVisore(viste, +v.dataset.foto); if (t) { b.foto.splice(+t.dataset.togli, 1); disegnaFoto(); } };
  };
  const aggiungi = () => { const c = $('#extra'), t = c.value.trim(); if (!t) return; if (!b.extra.includes(t)) b.extra.push(t); if (!b.fatte.includes(t)) b.fatte.push(t); c.value = ''; disegnaVoci(); c.focus(); };

  f.addEventListener('input', e => { if (e.target.name) b[e.target.name] = e.target.value; });
  f.addEventListener('change', async e => {
    if (e.target.dataset.voce) { const v = e.target.dataset.voce; b.fatte = e.target.checked ? [...b.fatte, v] : b.fatte.filter(x => x !== v); }
    if ('file' in e.target.dataset) {
      const lista = [...e.target.files]; e.target.value = '';
      const pronte = await Promise.all(lista.map(preparaFoto)), no = pronte.filter(x => !x).length;
      b.foto.push(...pronte.filter(Boolean)); if ($('#foto')) disegnaFoto();
      if (no) avviso(`${plurale(no, 'foto non leggibile', 'foto non leggibili')}: prova con JPEG o PNG.`);
    }
  });
  $('#tipo').addEventListener('click', e => {
    const t = e.target.closest('[data-tipo]')?.dataset.tipo;
    if (!t || t === b.tipo) return;
    if (!b.titolo || b.titolo === titoloPredefinito(b.tipo)) { b.titolo = titoloPredefinito(t); f.titolo.value = b.titolo; }
    b.fatte = b.fatte.filter(x => b.extra.includes(x)); b.tipo = t;
    disegnaTipo(); disegnaVoci(); $(`[data-tipo="${CSS.escape(t)}"]`, f).focus();
  });
  $('#aggiungi').addEventListener('click', aggiungi);
  $('#extra').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } });
  $('#annulla').addEventListener('click', () => { bozza = null; location.hash = '#/interventi'; });
  f.addEventListener('submit', async e => {
    e.preventDefault();
    aggiungi();
    const n = String(b.valore).replace(/[.\s]/g, '').replace(',', '.');
    const sbaglio = !/^\d{4}-\d{2}-\d{2}$/.test(b.data) ? 'Inserisci la data.' : n && !/^\d+(\.\d+)?$/.test(n) ? `Scrivi ${b.unita === 'km' ? 'i chilometri' : 'le ore'} solo con numeri.` : '';
    if (sbaglio) { errore.textContent = sbaglio; errore.hidden = false; errore.scrollIntoView({ block: 'nearest' }); return; }
    const ora = new Date().toISOString(), i = { id: b.id || nuovoId(), data: b.data, valore: n === '' ? null : +n, unita: b.unita, tipo: b.tipo, titolo: b.titolo.trim() || b.tipo, fatte: b.fatte, note: b.note.trim(), creato: b.creato || ora, modificato: ora };
    $('.salva').disabled = true;
    try {
      await db.salvaIntervento(i, b.foto);
      navigator.storage?.persist?.().catch(() => {});
      bozza = null; aperto = i.id; filtro.testo = ''; filtro.tipo = 'Tutti';
      avviso('Intervento salvato su questo dispositivo.'); location.hash = '#/interventi';
    } catch (x) {
      errore.textContent = x.name === 'QuotaExceededError' ? 'Spazio esaurito sul dispositivo: togli qualche foto o libera memoria.' : 'Non sono riuscito a salvare: ' + x.message;
      errore.hidden = false; $('.salva').disabled = false;
    }
  });
  disegnaTipo(); disegnaVoci(); disegnaFoto();
}

export async function mostraLibretto(main) {
  const l = ordina(await db.interventi(), 'recenti'), foto = await db.tutteLeFoto();
  liberaFoto();
  main.innerHTML = `<div class="pagina stretta libretto"><div class="riga no-stampa"><button class="btn rosso" id="stampa">Stampa o salva in PDF</button><a class="btn" href="#/interventi">Torna agli interventi</a><label class="spunta"><input type="checkbox" id="con-foto" checked>Includi le foto</label></div>
    <header><h1>Libretto interventi</h1><p>Ducati Streetfighter V4 2023 · ${plurale(l.length, 'intervento', 'interventi')} al ${dataIt(oggi())}</p></header>
    ${l.map(i => `<article><h2>${esc(i.titolo)}</h2><p><strong>${dataIt(i.data)}${misura(i) ? ' · ' + esc(misura(i)) : ''}</strong> · ${esc(i.tipo)}</p>${i.fatte.length ? `<p>${esc(i.fatte.join('; '))}</p>` : ''}${i.note ? `<p class="testo-libero">${esc(i.note)}</p>` : ''}<div class="miniature">${foto.filter(f => f.intervento === i.id).map(f => `<img src="${url(f.blob)}" alt="">`).join('')}</div></article>`).join('') || '<p>Non ci sono ancora interventi.</p>'}</div>`;
  $('#stampa').addEventListener('click', () => print());
  $('#con-foto').addEventListener('change', e => $$('.miniature').forEach(m => { m.hidden = !e.target.checked; }));
}
