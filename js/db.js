// Archivio locale (IndexedDB): interventi, foto e impostazioni restano su questo dispositivo.
const NOME = 'sfv4', VERSIONE = 1;
let aperto;

function apri() {
  return aperto ??= new Promise((ok, no) => {
    const r = indexedDB.open(NOME, VERSIONE);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('interventi')) d.createObjectStore('interventi', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('foto')) d.createObjectStore('foto', { keyPath: 'id' }).createIndex('intervento', 'intervento');
      if (!d.objectStoreNames.contains('impostazioni')) d.createObjectStore('impostazioni');
    };
    r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
    r.onerror = () => no(r.error);
    r.onblocked = () => no(new Error('Archivio occupato da un\'altra scheda: chiudila e riprova.'));
  });
}

const promessa = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

async function transazione(depositi, modo, fn) {
  const d = await apri();
  return new Promise((ok, no) => {
    const t = d.transaction(depositi, modo);
    let esito;
    t.oncomplete = () => ok(esito);
    t.onerror = t.onabort = () => no(t.error || new Error('Salvataggio non riuscito.'));
    Promise.resolve(fn(...depositi.map(n => t.objectStore(n)))).then(v => { esito = v; }, e => { try { t.abort(); } catch { /* già chiusa */ } no(e); });
  });
}

export const leggi = async (chiave, predefinito) => {
  const v = await transazione(['impostazioni'], 'readonly', s => promessa(s.get(chiave)));
  return v === undefined ? predefinito : v;
};
export const scrivi = (chiave, valore) => transazione(['impostazioni'], 'readwrite', s => { s.put(valore, chiave); });
export const dimentica = chiave => transazione(['impostazioni'], 'readwrite', s => { s.delete(chiave); });

export const interventi = () => transazione(['interventi'], 'readonly', s => promessa(s.getAll()));
export const tutteLeFoto = () => transazione(['foto'], 'readonly', s => promessa(s.getAll()));
export const contaFoto = () => transazione(['foto'], 'readonly', s => promessa(s.count()));
export const fotoDi = id => transazione(['foto'], 'readonly', s => promessa(s.index('intervento').getAll(id)));

// Salva l'intervento e allinea le sue foto in un'unica operazione.
export const salvaIntervento = (intervento, foto) => transazione(['interventi', 'foto'], 'readwrite', async (si, sf) => {
  si.put(intervento);
  const tieni = new Set(foto.map(f => f.id));
  for (const k of await promessa(sf.index('intervento').getAllKeys(intervento.id))) if (!tieni.has(k)) sf.delete(k);
  for (const f of foto) sf.put({ id: f.id, intervento: intervento.id, nome: f.nome, blob: f.blob });
});

export const eliminaIntervento = id => transazione(['interventi', 'foto'], 'readwrite', async (si, sf) => {
  si.delete(id);
  for (const k of await promessa(sf.index('intervento').getAllKeys(id))) sf.delete(k);
});

// sostituisci = true svuota prima l'archivio. Altrimenti vince la versione modificata più di recente.
export const importa = (lista, foto, sostituisci) => transazione(['interventi', 'foto'], 'readwrite', async (si, sf) => {
  if (sostituisci) { si.clear(); sf.clear(); }
  const presenti = new Map((sostituisci ? [] : await promessa(si.getAll())).map(i => [i.id, i]));
  let scritti = 0;
  for (const i of lista) {
    const p = presenti.get(i.id);
    if (p && (p.modificato || '') >= (i.modificato || '')) continue;
    if (p) for (const k of await promessa(sf.index('intervento').getAllKeys(i.id))) sf.delete(k);
    si.put(i);
    for (const f of foto) if (f.intervento === i.id) sf.put(f);
    scritti++;
  }
  return scritti;
});
