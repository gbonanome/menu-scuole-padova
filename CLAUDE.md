# CLAUDE.md

Feed `.ics` e pagina web (non ufficiali) dei menu delle mense scolastiche di Padova, ricavati dal sito di Dussmann (<https://www.scuoledussmann.it/padova>). Il funzionamento per chi usa e mantiene il progetto è nel [README](README.md); il brief originale è in [BRIEF.md](BRIEF.md).

## Comandi

- `npm test`: tutti i test (`node:test`), compresa la pipeline sulle fixture e gli snapshot.
- `UPDATE_SNAPSHOTS=1 npm test`: rigenera gli snapshot in `test/snapshots/`. Solo se il cambiamento è voluto, e guardando il diff.
- `node src/update.js --dry`: scraping del sito vero senza scrivere niente. È il modo più rapido per capire se il sito è cambiato o se una notizia viene riconosciuta.
- `node src/update.js --dati <copia di data/>`: come sopra ma scrive in una copia dei dati, per provare la pipeline completa senza toccare `data/`.

## Regole del progetto

- Codice, commenti, test, documentazione, commit e PR sono in italiano.
- Nessuna modifica che rompa le iscrizioni esistenti: indirizzi dei feed e UID degli eventi non cambiano.
- Ogni modifica al codice o alla pagina va annotata in [CHANGELOG.md](CHANGELOG.md), nella sezione *Non ancora rilasciato*. I dati aggiornati dal bot non vanno nel changelog.
- Nei commit l'autore è `1076656+gbonanome@users.noreply.github.com`, mai un indirizzo personale: il repo è pubblico.
- `data/notizie`, `data/variations.json`, `data/state.json` e `data/ics-state.json` li scrive il workflow con commit diretti su `main`. Non vanno modificati a mano: `variations.json` è derivato dalle notizie salvate e si rigenera a ogni esecuzione. Per correggere una variazione si cambia `src/parse-variation.js` e si aggiunge un test con il testo vero della notizia.
- I menu stagionali (`data/menus`) non vanno su `main` dal workflow: passano dalla PR "Nuovo menu da rivedere".

## Variazioni: cose non ovvie

- Una notizia è una variazione se il titolo contiene "variazione", anche con un refuso (`eVariazione`), oppure se il titolo parla di menu e il testo dice cosa si mangia (`cambiaMenu`, in `src/parse-variation.js`). Il titolo da solo non basta: Dussmann pubblica variazioni vere con titoli come "MENU' DI NATALE 22 DICEMBRE".
- Una sostituzione di piatto vale solo per i feed che quel giorno servono quel piatto (`src/lib/applica.js`). Per questo una sostituzione con data ha confidenza alta anche senza un ordine di scuola nominato.
- Le issue nascono in `src/ci.js`. "Aggiornamento automatico non riuscito" si apre per qualsiasi voce in `rep.errori` e si chiude da sola. "Variazione da verificare" si apre una sola volta per variazione: confidenza non alta, nessun giorno trovato, piatto da sostituire assente dai menu.
- Lo scraper non deve mai fallire in silenzio: se il sito cambia, deve finire in `rep.errori` (vedi `anomalieNotizie` in `src/scrape.js`). Quando aggiungi una lettura nuova del sito, aggiungi anche il controllo che si accorga se smette di funzionare.

## Se "manca una variazione"

Prima di cambiare il parser:

1. Controlla quando è girato davvero il workflow: `gh run list --workflow update.yml`. GitHub fa partire i cron con ore di ritardo e a volte li salta: spesso la variazione semplicemente non è ancora stata letta.
2. `node src/update.js --dry`: se la notizia compare in `variazioniNuove` il problema è il ritardo; se non compare, guarda in `data/state.json` se la notizia è stata scaricata e con che titolo.
