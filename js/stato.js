// Preferenze leggere di questo browser: unità di misura, tema, contatore.
const leggi = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* archivio non disponibile */ } };

export const stato = {
  unita: Math.min(2, Math.max(0, +leggi('unita', 0) || 0)),
  contatore: leggi('contatore', 'km') === 'h' ? 'h' : 'km'
};
export const impostaUnita = u => { stato.unita = u; scrivi('unita', u); };
export const impostaContatore = c => { stato.contatore = c; scrivi('contatore', c); };
export const tema = () => document.documentElement.dataset.tema;
export function cambiaTema() {
  const t = tema() === 'chiaro' ? 'scuro' : 'chiaro';
  document.documentElement.dataset.tema = t; scrivi('tema', t);
  document.querySelector('meta[name=theme-color]').content = t === 'chiaro' ? '#fafafc' : '#151517';
}
