# SFV4: manuale officina e libretto tagliandi

Web app statica per Ducati Streetfighter V4: procedure, figure zoomabili, coppie di serraggio e registro degli interventi. HTML, CSS e JavaScript puri: nessuna installazione, nessuna compilazione. Funziona su GitHub Pages, su telefono e anche senza rete.

**Sito:** https://aileorb.github.io/SFV4/

> I contenuti vengono dal manuale della **Streetfighter V4 SP 2022**. Su una V4 2023 confronta sempre i valori con la documentazione del tuo anno modello. Progetto personale, non collegato a Ducati.

## Cosa c'è nel repository e cosa no

| | Dove sta |
|---|---|
| App, indice delle sezioni, checklist | In chiaro, qui |
| Testi, figure e coppie del manuale | Cifrati, in `data/capitoli/*.enc` |
| Contenuti originali (`contenuti/`) | Solo sul tuo computer. `.gitignore` li esclude |
| Interventi, foto, token GitHub | Solo nel browser del dispositivo |

**Non caricare mai `contenuti/` o il PDF.** Se usi il caricamento dal sito di GitHub, `.gitignore` non ti protegge: controlla che i file finiscano in `.enc`.

## Primo avvio

1. Estrai `contenuti-SFV4.zip` sul computer.
2. Apri [lo strumento di cifratura](https://aileorb.github.io/SFV4/strumenti/cifra.html), scegli la cartella `contenuti`, imposta la password e scarica i file `.enc`.
3. Caricali in [`data/capitoli/`](https://github.com/Aileorb/SFV4/upload/main/data/capitoli) e premi "Commit changes".
4. Dopo un paio di minuti apri il sito e inserisci la password. Serve una volta per dispositivo.
5. Sul telefono aggiungi il sito alla schermata Home. Per l'uso senza rete, aprilo almeno due volte con la connessione attiva.

Da terminale, con Node 20 o successivo, al posto dei passaggi 2 e 3:

```bash
node strumenti/cifra.mjs          # legge ./contenuti e scrive data/capitoli/*.enc
git add data/capitoli
git commit -m "Aggiorna i capitoli"
git push
```

La password non si recupera. Se la perdi o vuoi cambiarla, cifra di nuovo **tutti** i capitoli insieme.

## Modificare testi e coppie

Ogni capitolo è una cartella:

```
contenuti/
├── 02-coppie/capitolo.json          tabella generale delle coppie
├── 04-manutenzione/
│   ├── capitolo.json                testi e procedure
│   └── img/                         figure del capitolo
└── 09-schema-elettrico/
```

Modifica il JSON, cifra di nuovo il capitolo con la stessa password e ricarica il file `.enc`.

### Un passaggio di procedura

```json
{
 "testo": "Serra il tappo (1) interponendo la guarnizione (2).",
 "coppia": { "nm": "14", "campo": "12-16", "filetto": "M14×1,5", "fonte": "Testo p. 104", "stato": "man" },
 "prodotto": "LOCK 2",
 "figure": [{ "file": "daf6fb.webp", "pagina": "105" }],
 "avvisi": [["N", "Testo della nota"]],
 "elenco": ["voce", "voce"],
 "tabella": [["Intestazione", "Intestazione"], ["cella", "cella"]]
}
```

Solo `testo` è obbligatorio.

- `(1)` e `(A)` diventano i cerchietti delle figure. Un titolo di sezione tra virgolette diventa un collegamento.
- `avvisi`: `A` attenzione, `I` importante, `N` nota, `S` smaltimento.
- Numeri: in `nm` e `campo` usa il punto per i decimali (`"2.5"`). La conversione in kgf·m e ft·lb è automatica.

### Stato di una coppia

| `stato` | Badge | Quando usarlo |
|---|---|---|
| `man` | verde, Manuale | Valore scritto nel testo o nelle tabelle |
| `dis` | bianco e rosso, Valori discordanti | Testo e tabella non concordano: `"nm": "2/5"` |
| `std` | giallo, Standard / Da verificare | Valore dedotto o esterno: spiega da dove viene |
| `nd` | giallo, Da verificare | Valore assente e non deducibile: `"nm": "nd"` |

Nella tabella generale `"sp": true` mostra il badge grigio "Solo SP". In una sezione lo stesso effetto si ottiene con `"modello": { "sp": true, "testo": "…" }`.

### Aggiungere una coppia alla tabella generale

In `contenuti/02-coppie/capitolo.json`, dentro `coppie`:

```json
{ "gruppo": "Freni", "insieme": "Freno posteriore", "vite": "Pinza alla piastra", "quantita": "2", "filetto": "M8", "nm": "25", "campo": "±5%", "nota": "GREASE B", "pagina": "56", "stato": "man" }
```

## Aggiungere immagini

- **Figure del manuale:** mettile in `contenuti/<capitolo>/img/`, richiamale con `"file": "nome.webp"` e cifra di nuovo il capitolo. Vanno bene WebP, JPEG e PNG.
- **Immagini tue, non riservate:** puoi metterle in chiaro in `/img/` e richiamarle allo stesso modo. L'app cerca prima nel capitolo cifrato, poi in `./img/`.
- Se un file manca, al suo posto compare un riquadro con il nome atteso.

## Aggiungere un capitolo

1. Crea `contenuti/<id>/capitolo.json` con `id`, `titolo`, `pagine` e `sezioni`, sul modello di quelli esistenti.
2. In `data/indice.json` trova il capitolo, aggiungi `"file": "<id>"` e controlla che `sezioni` contenga gli stessi `id` del JSON, come `["id", "Titolo", pagina]`.
3. Cifra il capitolo e carica il file `.enc` insieme a `data/indice.json`.

**Non modificare `sale` in `data/indice.json`:** i capitoli già cifrati non si aprirebbero più.

## Checklist degli interventi

Voci e scadenze sono in `data/checklist.json`: modificalo e fai commit.

## Pubblicare o ripubblicare

Il sito è servito da GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `(root)`**. Ogni commit su `main` lo aggiorna in un paio di minuti. Per pubblicare da zero in un altro repository:

```bash
git init -b main
git add .
git commit -m "Prima versione"
git remote add origin https://github.com/<utente>/<repo>.git
git push -u origin main
```

Tutti i percorsi sono relativi, quindi il nome del repository è libero. Se aggiungi file all'app, inseriscili anche nell'elenco di `sw.js` e aumenta `VERSIONE`.

Per provarlo sul computer serve un server locale, perché aprendo `index.html` con un doppio clic i moduli non si caricano:

```bash
python3 -m http.server 8000      # poi apri http://localhost:8000
```

## Interventi, backup e privacy

- Interventi e foto stanno in IndexedDB, nel browser: ogni dispositivo ha il suo archivio. Per spostarli usa **Dati → Esporta / Importa backup**.
- Cancellare i dati del sito cancella anche gli interventi: esporta un backup dopo ogni lavoro importante.
- **Copia su GitHub privato** è spenta di default. Richiede un repository privato, che l'app verifica a ogni invio, e un token "fine-grained" limitato a quel repository con permesso *Contents: Read and write*. Il token resta sul dispositivo.
- La cifratura è AES-256-GCM, con chiave derivata dalla password (PBKDF2-SHA256, 600.000 iterazioni). I file `.enc` sono pubblici e chiunque può tentare di indovinare la password: usane una lunga e casuale.

## Struttura

```
index.html · manifest.json · sw.js · .nojekyll
css/        tema.css (colori e badge), layout.css, stampa.css
js/         app.js (avvio e navigazione), menu.js, ricerca.js, manuale.js, coppie.js, lightbox.js,
            registro.js, backup.js, github-sync.js, dati.js, db.js, contenuti.js, cripto.js, sblocco.js
data/       indice.json, checklist.json, capitoli/*.enc
img/        icone e font Inter (licenza SIL OFL)
strumenti/  cifra.html e cifra.mjs
```
