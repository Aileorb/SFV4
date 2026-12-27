// Avvio e navigazione tra le schermate (percorsi nell'hash: #/manuale, #/m/<sezione>, #/coppie…).
import { $, $$, esc } from './util.js';
import { caricaIndice, voce } from './contenuti.js';
import { creaMenu, segnala } from './menu.js';
import { avviaRicerca, azzeraRicerca } from './ricerca.js';
import { mostraIndice, mostraSezione } from './manuale.js';
import { mostraCoppie, UNITA } from './coppie.js';
import { caricaChecklist, mostraRegistro, mostraModulo, mostraLibretto, liberaFoto } from './registro.js';
import { mostraDati } from './dati.js';
import { stato, impostaUnita, cambiaTema } from './stato.js';

const main = $('#contenuto');
let precedente = '';

async function vai() {
  const [percorso, q] = location.hash.slice(1).split('?'), p = percorso.split('/').filter(Boolean).map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const stessa = precedente === percorso, alto = main.scrollTop;
  precedente = percorso;
  liberaFoto();
  const parametri = new URLSearchParams(q || '');
  let titolo = 'Manuale officina';
  try {
    if (p[0] === 'm' && voce(p[1])) { segnala('manuale', p[1]); titolo = voce(p[1]).titolo; await mostraSezione(main, p[1]); }
    else if (p[0] === 'coppie') { segnala('coppie'); titolo = 'Coppie di serraggio'; await mostraCoppie(main); }
    else if (p[0] === 'interventi') {
      segnala('interventi'); titolo = 'Interventi e tagliandi';
      if (p[1] === 'nuovo') await mostraModulo(main, null, parametri);
      else if (p[1] === 'stampa') await mostraLibretto(main);
      else if (p[1]) await mostraModulo(main, p[1]);
      else await mostraRegistro(main);
    }
    else if (p[0] === 'dati') { segnala('dati'); titolo = 'Dati e backup'; await mostraDati(main); }
    else { segnala('manuale'); mostraIndice(main); }
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="pagina stretta"><h1>Qualcosa non va</h1><div class="scheda"><p role="alert">${esc(e.message)}</p><p class="tenue">Se sei in navigazione privata, l'archivio locale può essere disattivato: apri l'app in una finestra normale.</p></div></div>`;
  }
  document.title = `${titolo} · Streetfighter V4`;
  main.scrollTop = stessa ? alto : 0;
}

function pulsantiUnita() {
  $('#unita').innerHTML = UNITA.map(([n], i) => `<button class="chip" data-u="${i}" aria-pressed="${i === stato.unita}">${n}</button>`).join('');
  $('#unita-mobile').textContent = UNITA[stato.unita][0];
}
const cambiaUnita = u => { impostaUnita(u); pulsantiUnita(); if (/^#\/(m|coppie)/.test(location.hash)) vai(); };

async function avvia() {
  try { await Promise.all([caricaIndice(), caricaChecklist()]); }
  catch (e) { main.innerHTML = `<div class="pagina stretta"><h1>L'app non si avvia</h1><div class="scheda"><p role="alert">${esc(e.message)}</p><p class="tenue">Aperta da file sul computer non funziona: serve un server web, come GitHub Pages.</p></div></div>`; return; }
  creaMenu(); pulsantiUnita(); avviaRicerca();
  $('#unita').addEventListener('click', e => { const b = e.target.closest('[data-u]'); if (b) { cambiaUnita(+b.dataset.u); $$('#unita button')[stato.unita].focus(); } });
  $('#unita-mobile').addEventListener('click', () => cambiaUnita((stato.unita + 1) % UNITA.length));
  $('#cambia-tema').addEventListener('click', cambiaTema);
  // Figure mancanti: al posto dell'immagine resta un riquadro leggibile.
  document.addEventListener('error', e => { const i = e.target; if (i.tagName === 'IMG' && i.dataset.ripiego) { const d = document.createElement('span'); d.className = 'manca'; d.innerHTML = `<strong>Immagine non disponibile</strong>${esc(i.dataset.ripiego)}`; i.replaceWith(d); } }, true);
  addEventListener('hashchange', () => { azzeraSeServe(); vai(); });
  await vai();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
}
// Dopo lo sblocco di un capitolo la ricerca va ricostruita.
const azzeraSeServe = () => azzeraRicerca();
avvia();
