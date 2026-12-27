// Schermate mostrate quando un capitolo è bloccato o non è ancora nel repository.
import { esc, $, icona, ICONE } from './util.js';
import { Assente, Bloccato, sblocca } from './contenuti.js';

const INTRO = 'Testi, figure e coppie del manuale sono cifrati. La password serve una volta sola su questo dispositivo e non viene salvata: resta solo la chiave.';

export function moduloSblocco(contenitore, titolo, dopo) {
  contenitore.innerHTML = `<div class="pagina stretta"><h1>${esc(titolo)}</h1><form class="scheda" id="sblocco">
    <h2>${icona(ICONE.lucchetto, 24)} Sblocca il manuale</h2><p>${INTRO}</p>
    <input type="text" name="username" value="SFV4" autocomplete="username" hidden>
    <label class="campo">Password<input type="password" name="password" autocomplete="current-password" required></label>
    <p class="nota-modello" role="alert" hidden></p>
    <button class="btn rosso grande">Sblocca</button></form></div>`;
  const f = $('#sblocco'), b = $('button', f), e = $('[role=alert]', f);
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    b.disabled = true; b.textContent = 'Verifico la password…'; e.hidden = true;
    try {
      if (await sblocca(f.password.value)) { dopo(); return; }
      e.textContent = 'Password errata. Controlla maiuscole e spazi, poi riprova.';
    } catch (x) {
      if (x instanceof Assente) { mancante(contenitore, titolo); return; }
      e.textContent = x.message;
    }
    e.hidden = false; b.disabled = false; b.textContent = 'Sblocca'; f.password.select();
  });
}

export function mancante(contenitore, titolo) {
  contenitore.innerHTML = `<div class="pagina stretta"><h1>${esc(titolo)}</h1><div class="scheda">
    <h2>Capitolo cifrato non ancora caricato</h2>
    <p>L'app è pronta, ma nel repository manca il file cifrato di questo capitolo. Si prepara dal computer in tre passaggi.</p>
    <ol class="elenco-num"><li>Apri lo strumento di cifratura e scegli la cartella dei contenuti.</li><li>Scegli la password e scarica i file <code>.enc</code>.</li><li>Caricali su GitHub in <code>data/capitoli/</code> e, dopo un paio di minuti, ricarica questa pagina.</li></ol>
    <a class="btn rosso" href="./strumenti/cifra.html">Apri lo strumento di cifratura</a></div></div>`;
}

// Esegue fn e, se serve, mostra la schermata giusta al posto del contenuto.
export async function conSblocco(contenitore, titolo, fn) {
  try { await fn(); } catch (e) {
    if (e instanceof Bloccato) moduloSblocco(contenitore, titolo, () => conSblocco(contenitore, titolo, fn));
    else if (e instanceof Assente) mancante(contenitore, titolo);
    else {
      console.error(e);
      contenitore.innerHTML = `<div class="pagina stretta"><h1>${esc(titolo)}</h1><div class="scheda"><p role="alert">${esc(e.message)}</p><button class="btn">Riprova</button></div></div>`;
      $('button', contenitore).addEventListener('click', () => conSblocco(contenitore, titolo, fn));
    }
  }
}
