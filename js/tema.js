// Caricato prima della pagina per evitare il lampo del tema sbagliato. Scuro se non hai scelto.
(function () {
  var t = 'scuro';
  try { t = localStorage.getItem('tema') || t; } catch (e) { /* archivio non disponibile */ }
  document.documentElement.dataset.tema = t;
})();
