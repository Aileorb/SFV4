// Badge, conversioni e tabella delle coppie di serraggio.
import { esc, uniti, $, contiene, parole, plurale } from './util.js';
import { capitolo } from './contenuti.js';
import { stato } from './stato.js';
import { conSblocco } from './sblocco.js';

export const UNITA = [['Nm', 1, null], ['kgf·m', 0.101972, 2], ['ft·lb', 0.737562, 1]];
const ETICHETTE = { man: 'Manuale', std: 'Standard / Da verificare', nd: 'Da verificare', dis: 'Valori discordanti', sp: 'Solo SP', pan: 'Panigale V4 / Da verificare' };

// Converte ogni numero del testo ("18, poi 55", "3–3.5 + 90°"), lasciando stare i gradi.
export function converti(testo) {
  const [, fattore, cifre] = UNITA[stato.unita];
  return String(testo).replace(/\d+(?:\.\d+)?(?!\d|\.\d|°)/g, n => (cifre === null ? n : (n * fattore).toFixed(cifre)).replace('.', ',')).replace(/-/g, '–').replace(/\//g, ' / ');
}
export const valore = c => c.nm === 'nd' ? 'n.d.' : /\d/.test(c.nm) ? `${converti(c.nm)}\u00a0${UNITA[stato.unita][0]}` : c.nm;

export function badge(c, soloSp, conFiletto = true) {
  const s = soloSp && (c.stato || 'man') === 'man' ? 'sp' : c.stato || 'man';
  const campo = c.campo ? (c.campo.startsWith('±') ? c.campo : converti(c.campo)) : '';
  const sotto = [campo, conFiletto ? c.filetto : ''].filter(Boolean).join(' · ');
  return `<div class="badge ${s}"><b>${esc(valore(c))}</b><span><i>${ETICHETTE[s]}</i>${uniti(sotto)}</span></div>`;
}

const FILTRI = { Tutte: () => true, Manuale: c => c.stato === 'man' && !c.sp, 'Da verificare': c => ['std', 'nd', 'pan'].includes(c.stato), Discordanti: c => c.stato === 'dis', 'Solo SP': c => c.sp };
const scelta = { testo: '', gruppo: 'Tutti', filtro: 'Tutte' };
export const filtraPer = testo => Object.assign(scelta, { testo, gruppo: 'Tutti', filtro: 'Tutte' });
export const testoCoppia = c => [c.vite, c.filetto, c.gruppo, c.insieme, c.nota].join(' ');

const chip = (nome, valori, attivo) => valori.map(v => `<button class="chip" data-${nome}="${esc(v)}" aria-pressed="${v === attivo}">${esc(v)}</button>`).join('');

export async function mostraCoppie(main) {
  await conSblocco(main, 'Coppie di serraggio', async () => {
    const { coppie } = (await capitolo('02-coppie')).capitolo;
    const gruppi = ['Tutti', ...new Set(coppie.map(c => c.gruppo))];
    main.innerHTML = `<div class="pagina larga">
      <h1>Coppie di serraggio</h1>
      <p class="nota-modello">Valori del manuale della <strong>SP 2022</strong>. Prima di serrare sulla tua V4 2023 confrontali con la documentazione del tuo anno modello. "Solo SP" indica parti che la V4 non monta.</p>
      <label class="campo">Filtra per vite, componente o filetto<input id="filtro-coppie" type="search" placeholder="es. pinza, M8, LOCK 2" autocomplete="off"></label>
      <div class="riga scorri" role="group" aria-label="Gruppo" id="gruppi"></div>
      <div class="riga scorri"><div class="segmenti" role="group" aria-label="Provenienza del valore" id="filtri"></div></div>
      <p class="tenue piccolo" id="conta" role="status"></p>
      <table class="coppie"><thead><tr><th scope="col">Applicazione</th><th scope="col">Filetto</th><th scope="col">Coppia</th><th scope="col">Prodotto e note</th></tr></thead><tbody></tbody></table>
      <p class="tenue piccolo">L'asterisco è quello riportato nelle tabelle del manuale, che non ne spiega il significato.</p></div>`;
    const campo = $('#filtro-coppie');
    campo.value = scelta.testo;
    const disegna = () => {
      $('#gruppi').innerHTML = chip('gruppo', gruppi, scelta.gruppo);
      $('#filtri').innerHTML = chip('filtro', Object.keys(FILTRI), scelta.filtro);
      const p = parole(scelta.testo);
      const righe = coppie.filter(c => (scelta.gruppo === 'Tutti' || c.gruppo === scelta.gruppo) && FILTRI[scelta.filtro](c) && contiene(testoCoppia(c), p));
      $('#conta').textContent = righe.length ? `${plurale(righe.length, 'coppia', 'coppie')} su ${coppie.length}` : 'Nessuna coppia trovata: togli un filtro o prova un altro termine.';
      $('.coppie').hidden = !righe.length;
      $('.coppie tbody').innerHTML = righe.map(c => `<tr><th scope="row">${esc(c.vite)}${c.asterisco ? ' *' : ''}<small>${esc(c.insieme)} · ${c.stato === 'pan' ? 'Panigale ' : ''}p. ${esc(c.pagina)}${c.quantita ? ` · q.tà ${esc(c.quantita)}` : ''}</small></th><td>${esc(c.filetto)}</td><td>${badge(c, c.sp, false)}</td><td>${uniti(c.nota)}</td></tr>`).join('');
    };
    campo.addEventListener('input', () => { scelta.testo = campo.value; disegna(); });
    main.firstElementChild.addEventListener('click', e => {
      const b = e.target.closest('[data-gruppo],[data-filtro]');
      if (!b) return;
      const nome = b.dataset.gruppo ? 'gruppo' : 'filtro', v = b.dataset[nome];
      scelta[nome] = v; disegna();
      main.querySelector(`[data-${nome}="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
    });
    disegna();
  });
}
