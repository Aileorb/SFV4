// Visualizzatore a schermo intero con zoom (pulsanti, rotella, pizzico, doppio tocco) e trascinamento.
import { esc, $, icona } from './util.js';

const MASSIMO = 8;
let chiudiAttuale = null;

export function apriVisore(lista, inizio = 0) {
  chiudiAttuale?.();
  const prima = document.activeElement, dita = new Map();
  let i = inizio, z = { s: 1, x: 0, y: 0 }, adattata = true, img = null, ultimoTocco = 0;
  const v = document.createElement('div');
  v.id = 'visore'; v.tabIndex = -1;
  v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', 'Visualizzatore immagini');
  v.innerHTML = `<div class="alto"><div><strong class="titolo"></strong><small class="posizione"></small></div><button class="chiudi">Chiudi</button></div>
    <div class="piano"></div>
    <div class="basso"><button data-a="prec" class="freccia">${icona('M15 5l-7 7 7 7', 20)}Prec.</button><button data-a="meno" class="segno" aria-label="Riduci">−</button><output aria-live="off"></output><button data-a="piu" class="segno" aria-label="Ingrandisci">+</button><button data-a="succ" class="freccia">Succ.${icona('M9 5l7 7-7 7', 20)}</button><button data-a="adatta">Adatta</button><button data-a="cento">100%</button></div>`;
  const piano = $('.piano', v), cifra = $('output', v);

  const applica = () => {
    if (!img) { cifra.textContent = ''; return; }
    img.style.transform = `translate(${z.x}px,${z.y}px) scale(${z.s})`;
    cifra.textContent = Math.round(z.s * 100) + '%';
  };
  const scalaAdatta = () => Math.min(piano.clientWidth / img.naturalWidth, piano.clientHeight / img.naturalHeight);
  const centra = s => { z = { s, x: (piano.clientWidth - img.naturalWidth * s) / 2, y: (piano.clientHeight - img.naturalHeight * s) / 2 }; applica(); };
  const adatta = () => { if (img?.naturalWidth) { adattata = true; centra(scalaAdatta()); } };
  // Tiene sempre una parte dell'immagine sullo schermo.
  const limita = () => {
    const w = img.naturalWidth * z.s, h = img.naturalHeight * z.s, m = 60;
    z.x = Math.min(piano.clientWidth - m, Math.max(m - w, z.x));
    z.y = Math.min(piano.clientHeight - m, Math.max(m - h, z.y));
  };
  const zoom = (f, cx = piano.clientWidth / 2, cy = piano.clientHeight / 2) => {
    if (!img?.naturalWidth) return;
    const s = Math.min(MASSIMO, Math.max(scalaAdatta() * 0.5, z.s * f));
    z = { s, x: cx - (cx - z.x) * s / z.s, y: cy - (cy - z.y) * s / z.s };
    adattata = false; limita(); applica();
  };
  const mostra = n => {
    i = (n + lista.length) % lista.length;
    const f = lista[i];
    $('.titolo', v).textContent = f.titolo;
    $('.posizione', v).textContent = `Figura ${i + 1} di ${lista.length}`;
    dita.clear(); img = null; applica();
    const m = new Image();
    m.alt = f.titolo; m.draggable = false;
    m.onload = () => { if (lista[i] === f) { img = m; piano.replaceChildren(m); adatta(); } };
    m.onerror = () => { if (lista[i] === f) { img = null; piano.innerHTML = `<div class="manca"><strong>Immagine non disponibile</strong>${esc(f.nota || (f.atteso ? 'File atteso: ' + f.atteso : 'Il file non si apre.'))}</div>`; applica(); } };
    m.src = f.src;
  };
  const chiudi = () => {
    removeEventListener('resize', ridimensiona); removeEventListener('hashchange', chiudi);
    v.remove(); chiudiAttuale = null; prima?.focus?.({ preventScroll: true });
  };
  const ridimensiona = () => { if (!img) return; if (adattata) adatta(); else { limita(); applica(); } };
  const azioni = { prec: () => mostra(i - 1), succ: () => mostra(i + 1), piu: () => zoom(1.5), meno: () => zoom(1 / 1.5), adatta, cento: () => { if (img) { adattata = false; centra(1); } } };
  const punto = e => { const r = piano.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  v.addEventListener('click', e => { if (e.target.closest('.chiudi')) chiudi(); else azioni[e.target.closest('[data-a]')?.dataset.a]?.(); });
  v.addEventListener('keydown', e => {
    const t = { Escape: chiudi, ArrowLeft: azioni.prec, ArrowRight: azioni.succ, '+': azioni.piu, '=': azioni.piu, '-': azioni.meno, 0: adatta }[e.key];
    if (t) { e.preventDefault(); t(); return; }
    if (e.key === 'Tab') { // il fuoco resta nel visualizzatore
      const b = [...v.querySelectorAll('button:not(:disabled)')], k = b.indexOf(document.activeElement);
      e.preventDefault(); b[(k + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
  piano.addEventListener('wheel', e => { e.preventDefault(); const p = punto(e); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y); }, { passive: false });
  piano.addEventListener('pointerdown', e => {
    try { piano.setPointerCapture(e.pointerId); } catch { /* puntatore già rilasciato */ }
    const p = punto(e);
    dita.set(e.pointerId, p);
    if (dita.size === 1) {
      const ora = performance.now();
      if (ora - ultimoTocco < 300) { if (adattata) zoom(2.5, p.x, p.y); else adatta(); ultimoTocco = 0; } else ultimoTocco = ora;
    }
  });
  piano.addEventListener('pointermove', e => {
    const o = dita.get(e.pointerId);
    if (!o || !img) return;
    const n = punto(e);
    if (Math.hypot(n.x - o.x, n.y - o.y) > 6) ultimoTocco = 0;
    if (dita.size === 1) { z.x += n.x - o.x; z.y += n.y - o.y; if (n.x !== o.x || n.y !== o.y) adattata = false; limita(); applica(); }
    else if (dita.size === 2) {
      const b = [...dita].find(([k]) => k !== e.pointerId)[1];
      zoom(Math.hypot(n.x - b.x, n.y - b.y) / (Math.hypot(o.x - b.x, o.y - b.y) || 1), (n.x + b.x) / 2, (n.y + b.y) / 2);
    }
    dita.set(e.pointerId, n);
  });
  for (const t of ['pointerup', 'pointercancel']) piano.addEventListener(t, e => dita.delete(e.pointerId));
  addEventListener('resize', ridimensiona); addEventListener('hashchange', chiudi);

  document.body.append(v);
  for (const a of ['prec', 'succ']) $(`[data-a=${a}]`, v).disabled = lista.length < 2;
  chiudiAttuale = chiudi;
  $('.chiudi', v).focus({ preventScroll: true });
  mostra(inizio);
}
