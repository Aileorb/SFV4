// Schermata "Dati e backup".
import { esc, $, plurale, scarica, avviso, chiedi, migliaia } from './util.js';
import { stato, impostaContatore } from './stato.js';
import { sbloccato, blocca, indice } from './contenuti.js';
import * as db from './db.js';
import { creaBackup, leggiBackup, applicaBackup } from './backup.js';
import * as gh from './github-sync.js';
import { statoOffline, scaricaTutto } from './offline.js';

const quando = d => d ? new Date(d).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' }) : 'mai';

export async function mostraDati(main) {
  const [lista, nFoto, ultimo, conf, copia] = await Promise.all([db.interventi(), db.contaFoto(), db.leggi('ultimoBackup'), gh.configurazione(), db.leggi('ultimaCopia')]);
  const spazio = await navigator.storage?.estimate?.().catch(() => null), fisso = await navigator.storage?.persisted?.().catch(() => false);
  const off = await statoOffline().catch(() => null);
  main.innerHTML = `<div class="pagina"><h1>Dati e backup</h1><div class="due">
    <section class="scheda"><h2>Archivio su questo dispositivo</h2><p class="grosso">${plurale(lista.length, 'intervento', 'interventi')}, ${nFoto} foto</p><p class="tenue">Interventi e foto restano nel browser: nel repository pubblico non finisce nulla.${spazio?.usage ? ` Spazio usato: ${migliaia(Math.max(1, Math.round(spazio.usage / 1e6)))} MB.` : ''}</p>${fisso ? '' : '<p class="tenue piccolo">Il browser può cancellare l\'archivio se resti a lungo senza aprire l\'app. Aggiungila alla schermata Home e fai un backup ogni tanto.</p>'}</section>
    <section class="scheda"><h2>Backup in un file</h2><p>Un solo file JSON con interventi e foto.</p><p class="tenue piccolo">Ultimo backup: ${esc(quando(ultimo))}</p><div class="riga"><button class="btn pieno" id="esporta">Esporta backup</button><label class="btn">Importa backup<input class="nascosto-visivo" type="file" accept=".json,application/json" id="importa"></label></div></section></div>
    <section class="scheda"><label class="riga divisa interr"><span><strong class="titolo-interr">Copia su GitHub privato</strong><span class="tenue">Facoltativa, spenta finché non la attivi</span></span><input class="interruttore" type="checkbox" id="gh" ${conf ? 'checked' : ''}></label><div id="gh-corpo"></div></section>
    <section class="scheda"><h2>Contenuti del manuale</h2><p>${sbloccato() ? 'Manuale sbloccato su questo dispositivo.' : 'Manuale bloccato: apri una sezione e inserisci la password.'} Testi, figure e coppie sono cifrati nel repository.</p><p class="tenue piccolo">Fonte: ${esc(indice.manuale)}</p><div class="riga">${sbloccato() ? '<button class="btn" id="blocca">Blocca su questo dispositivo</button>' : '<a class="btn" href="#/coppie">Sblocca</a>'}<a class="btn" href="./strumenti/cifra.html">Aggiungi o aggiorna un capitolo</a></div></section>
    ${off ? `<section class="scheda"><h2>Uso offline</h2><p id="off-stato" role="status">${off.salvati === off.totale ? 'Tutto il manuale è su questo dispositivo.' : `${off.salvati} capitoli su ${off.totale} sono su questo dispositivo.`}</p><p class="tenue">Scarica circa 50 MB: meglio con il Wi-Fi. Ripetilo dopo aver aggiornato i capitoli.${sbloccato() ? '' : ' Inserisci anche la password una volta, aprendo una sezione.'}</p><div class="riga"><button class="btn pieno" id="scarica-tutto">${off.salvati === off.totale ? 'Aggiorna i capitoli' : 'Scarica tutto'}</button></div></section>` : ''}
    <section class="scheda"><h2>Preferenze</h2><div class="riga divisa"><span>Contatore dei nuovi interventi</span><div class="segmenti" role="group" aria-label="Contatore"><button class="chip" data-cont="km" aria-pressed="${stato.contatore === 'km'}">Chilometri</button><button class="chip" data-cont="h" aria-pressed="${stato.contatore === 'h'}">Ore motore</button></div></div></section></div>`;
  const rifai = () => mostraDati(main);

  $('#esporta').addEventListener('click', async e => {
    const b = e.currentTarget; b.disabled = true;
    try { const x = await creaBackup(); scarica(x.blob, x.nome); await db.scrivi('ultimoBackup', new Date().toISOString()); avviso(`Backup pronto: ${plurale(x.interventi, 'intervento', 'interventi')}, ${x.foto} foto.`); rifai(); }
    catch (x) { avviso('Backup non riuscito: ' + x.message); b.disabled = false; }
  });
  const importa = async t => {
    const b = leggiBackup(t);
    const v = await chiedi('Importare il backup?', `Contiene ${plurale(b.interventi.length, 'intervento', 'interventi')} e ${b.foto.length} foto, creato il ${quando(b.creato)}.${b.scartati ? ` ${b.scartati} voci non leggibili verranno ignorate.` : ''} "Unisci" aggiunge ciò che manca e tiene la versione più recente. "Sostituisci" cancella prima ciò che è già su questo dispositivo (${plurale(lista.length, 'intervento', 'interventi')}).`, [['unisci', 'Unisci', 'rosso'], ['sostituisci', 'Sostituisci']]);
    if (!v) return;
    const n = await applicaBackup(b, v === 'sostituisci');
    avviso(n ? `${plurale(n, 'intervento importato', 'interventi importati')}.` : 'Era già tutto aggiornato.'); rifai();
  };
  $('#importa').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) try { await importa(await f.text()); } catch (x) { avviso(x.message); } });
  $('#scarica-tutto')?.addEventListener('click', async e => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const no = await scaricaTutto((n, t, nome) => { const p = $('#off-stato'); if (p) p.textContent = `Scarico ${n} di ${t}: ${nome}`; });
      avviso(no.length ? `Non scaricati: ${no.join(', ')}. Controlla la rete e riprova.` : 'Manuale pronto per l\'uso offline.');
    } catch (x) { avviso(x.message); }
    if (b.isConnected) rifai();
  });
  $('#blocca')?.addEventListener('click', async () => { await blocca(); avviso('Manuale bloccato su questo dispositivo.'); rifai(); });
  main.firstElementChild.addEventListener('click', e => { const c = e.target.closest('[data-cont]')?.dataset.cont; if (c) { impostaContatore(c); rifai(); } });

  const corpo = $('#gh-corpo');
  const disegnaGh = acceso => {
    if (!acceso) { corpo.innerHTML = ''; return; }
    if (conf) {
      corpo.innerHTML = `<div class="intestazione"><p>Repository: <strong>${esc(conf.repo)}</strong></p><p class="tenue piccolo">Ultima copia da qui: ${esc(quando(copia))}</p><div class="riga"><button class="btn pieno" id="invia">Invia copia</button><button class="btn" id="ripristina">Ripristina da GitHub</button></div></div>`;
      const fai = (id, fn) => $(id).addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { await fn(); } catch (x) { avviso(x.message); } b.disabled = false; });
      fai('#invia', async () => { await gh.invia((await creaBackup()).blob); await db.scrivi('ultimaCopia', new Date().toISOString()); avviso('Copia inviata al repository privato.'); rifai(); });
      fai('#ripristina', async () => importa(await gh.scaricaCopia()));
    } else {
      corpo.innerHTML = `<form class="intestazione"><p>Serve un repository privato e un token "fine-grained" limitato a quel solo repository, con permesso Contents in lettura e scrittura. Si crea in <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub, Personal access tokens</a>.</p>
        <div class="due"><label class="campo">Repository privato<input name="repo" placeholder="utente/nome" autocomplete="off" autocapitalize="off" spellcheck="false"></label><label class="campo">Token di accesso<input name="token" type="password" autocomplete="off"></label></div>
        <p class="tenue piccolo">Il token resta su questo dispositivo: non entra nel backup e non viene inviato ad altri che a GitHub. Su un dispositivo condiviso non attivare questa opzione.</p><div class="riga"><button class="btn pieno">Verifica e attiva</button></div></form>`;
      const f = $('form', corpo);
      f.addEventListener('submit', async e => { e.preventDefault(); const b = $('button', f); b.disabled = true; try { await gh.attiva(f.repo.value, f.token.value); avviso('Copia su GitHub attivata.'); rifai(); } catch (x) { avviso(x.message); b.disabled = false; } });
    }
  };
  $('#gh').addEventListener('change', async e => {
    if (!e.target.checked && conf) { await gh.disattiva(); avviso('Copia disattivata: il token è stato cancellato da questo dispositivo.'); rifai(); } else disegnaGh(e.target.checked);
  });
  disegnaGh(!!conf);
}
