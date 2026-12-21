# Changelog

Le modifiche al progetto, versione per versione. Il formato segue [Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/) e i numeri di versione seguono [Semantic Versioning](https://semver.org/lang/it/):

- **maggiore** (2.0.0): cambia qualcosa che rompe le iscrizioni esistenti, per esempio l'indirizzo di un feed o gli UID degli eventi;
- **minore** (1.2.0): una funzione nuova;
- **correzione** (1.1.1): un errore sistemato, senza funzioni nuove.

Gli aggiornamenti automatici dei menu e delle variazioni sono dati, non versioni: non compaiono qui.

## [Non ancora rilasciato]

## [2.2.0] - 2026-12-21

### Modificato
- Nei giorni di chiusura la pagina mostra il riquadro *Menu del giorno* solo se una variazione richiama quel giorno, per esempio "mercoledì 9 verrà somministrato il menù di lunedì 7". Il richiamo può essere il nome del giorno con il numero, la data scritta o il giorno d'origine di un menu invertito. Negli altri ponti e nelle feste il riquadro non c'è più: era rumore, e nelle cucine interne compariva anche il 24 e 25 dicembre. I feed .ics non cambiano.

### Corretto
- Le variazioni scritte come "invariato con la sostituzione delle carote julienne previste con carote all'olio e del pane con cracker" venivano lette come "invariato" e basta: lo sciopero del 18/12 non è stato applicato a nessun giorno e la pagina mostrava il menu del PDF senza avviso. Ora ogni piatto nominato viene sostituito, solo per l'ordine di scuola che lo cita (issue #16). Se dopo "invariato" c'è un cambio che il parser non riesce a leggere, l'avviso compare comunque e si apre una issue da verificare.
- Una notizia con un refuso nel titolo, come "VARIAIZONE MENU 17/12", non veniva riconosciuta come variazione e restava fuori dalla pagina e dai feed. Ora il titolo è riconosciuto anche con una o due lettere sbagliate.
- Gli avvisi che invertono il menu tra due giorni, come "il menù verrà invertito tra giovedì 7 gennaio e venerdì 8 gennaio lasciando invariate merende e fine pasto", venivano pubblicati solo come testo, con confidenza bassa e una issue da verificare. Ora ogni giorno prende il pasto dell'altro (fino al pane compreso) e, se l'avviso lo dice, tiene il suo fine pasto e le sue merende. Vale per i veicolati, la pagina mostra *Menu variato* e i feed hanno i piatti giusti (issue #17). L'inversione di un solo piatto e gli avvisi senza le date dei due giorni restano come prima.
- Le issue delle variazioni da verificare vengono assegnate al proprietario del repo, così arriva la notifica via mail. Quando una variazione non è stata applicata a nessun giorno la issue lo dice chiaramente, invece di "pubblicata nei feed come testo".
- Se il sito di Dussmann cambiava il markup delle notizie, lo scraper non leggeva più nessuna variazione e nessuno se ne accorgeva. Ora a ogni giro confronta le notizie presenti nell'HTML (gli id `post_…`) con quelle lette davvero, e controlla che la data di pubblicazione sia leggibile. Se ne perde qualcuna, o la sezione notizie sparisce, apre la issue "Aggiornamento automatico non riuscito".
- Le notizie che danno il menu di un giorno senza la parola "variazione" nel titolo, come "MENU' DI NATALE 22 DICEMBRE", venivano salvate ma non pubblicate: il pranzo di Natale non compariva né nella pagina né nei feed. Ora conta anche il contenuto: se il titolo parla di menu e il testo dice cosa si mangia (un menu completo per un ordine di scuola, piatti sostituiti o giorni invertiti), la notizia è una variazione. Una notizia che rimanda solo a una locandina in PDF resta fuori.
- Una variazione con data e piatto ma senza un ordine di scuola nominato, come "mercoledì 23/12 verrà servita frittata al formaggio al posto dei bocconcini di tacchino", aveva confidenza media e apriva una issue da verificare, anche se veniva applicata giusta (issue #19). Ora ha confidenza alta: la sostituzione vale solo per i feed che quel giorno servono il piatto. La issue si apre se il piatto non compare in nessun menu di quel giorno, e dice chiaramente se la variazione è stata applicata o pubblicata solo come testo.
- L'aggiornamento automatico gira anche la sera prima dei giorni di scuola e di notte. GitHub fa partire le esecuzioni programmate con ore di ritardo: una variazione pubblicata il pomeriggio poteva arrivare sulla pagina solo a tarda mattinata del giorno dopo.

### Rimosso
- `BRIEF.md`, il documento di avvio del progetto: il funzionamento è descritto nel README.

## [2.1.0] - 2026-11-25

### Modificato
- Il testo del riquadro per le variazioni incerte è più breve: "Il menu forse è diverso: leggi l’avviso.", in tutte le lingue. Il testo precedente diceva che il menu originale era "sotto", ma non sempre è così, e occupava troppo spazio.

## [2.0.0] - 2026-11-25

### Aggiunto
- Dopo l'ultimo menu pubblicato la pagina dice chiaramente che il menu non è ancora uscito sul sito di Dussmann, invece di mostrare una fila di giorni vuoti: "Il menu dal 30 novembre non è ancora uscito sul sito di Dussmann. Viene aggiunto automaticamente appena viene pubblicato. Ultimo controllo: oggi alle 15.15.", con il link al sito ufficiale. Nella settimana i giorni scoperti diventano un solo riquadro (le chiusure restano), la navigazione si ferma alla settimana dell'avviso e il calendario del mese ha una sola nota sotto la griglia. Se oggi è uno di quei giorni, l'avviso è nel riquadro di oggi.
- L'ora dell'ultimo controllo compare solo se l'ultima lettura di pagina e PDF dei menu è riuscita: se è fallita, il menu potrebbe essere uscito senza che lo abbiamo letto.
- Nei giorni di chiusura dentro una settimana di scuola (ponti e feste, per esempio il 7 e l'8 dicembre) la pagina resta grigia con "Scuola chiusa" ma tiene il menu previsto dal PDF in un riquadro *Menu del giorno*, chiuso finché non lo si apre. Serve a leggere le variazioni che spostano quei piatti in un altro giorno ("mercoledì 9 il menu di lunedì 7"). Nelle vacanze lunghe, con tutta la settimana chiusa, il riquadro non c'è. I feed .ics non cambiano.
- Quando un avviso cambia tutto il menu del giorno, sopra i piatti un'etichetta dice se è il menu sostitutivo dell'avviso (*Menu variato*) o quello del PDF perché non è chiaro cosa cambia (*Menu originale*). Il singolo piatto sostituito resta segnato con il bollino.
- Le date citate nel testo di un avviso (25/11/2026, 12/11, 17 novembre, "lunedì 7") sono cliccabili: portano alla settimana di quel giorno ed evidenziano il suo riquadro.

### Modificato
- Nel calendario del mese la settimana mostrata è evidenziata in giallo burro invece che in verde, che si confondeva con i grigi della pagina; oggi resta in un giallo più acceso, e in tema scuro la settimana è ocra. Riscritto anche il testo del riquadro per le variazioni incerte, in tutte le lingue.

### Corretto
- Nel calendario del mese non compare più la scritta "null" sotto la griglia quando il mese non ha giorni con il menu ancora da pubblicare.
- I menu invernali dei veicolati (nido, infanzia, primaria e secondaria) non venivano letti: i PDF sono usciti con la pagina ruotata di 90° e l'aggiornamento si fermava con "Trovati 0 giorni in intestazione". Ora il parser raddrizza le pagine ruotate, e riconosce le note con il numero senza punto e i rimandi scritti "(1)".
- Il rimando a una nota a metà del nome di un piatto, per esempio "Polpettone/Polpette di pollo e tacchino¹ in umido", restava visibile nella pagina e il piatto della nota per quella data non veniva applicato. Ora il rimando va in fondo al piatto e la nota vale.
- Le note che abbinano più date a più piatti, come "03.02.27 + 05.02.27: crema al cavolfiore + riso ai piselli", danno a ogni data il suo piatto.
- Una data con l'anno sbagliato nel PDF, come "Dal 01.02.27 al 05.02.26", viene letta con l'anno giusto se così rientra nel periodo del menu, e la correzione compare tra gli avvisi della Pull Request del menu. Prima quei giorni sarebbero rimasti senza menu.
- Una nota che indica quale di due menu separati da "oppure" viene servito (per esempio "Menù pizza: 16.02.27") non sostituisce più i piatti con il testo della nota: restano visibili tutti e due i menu.
- Le variazioni che cambiano un piatto in un altro giorno indicato solo col nome, per esempio "(il frullato di martedì verrà sostituito da frutta fresca)" nell'avviso dello sciopero del 20/11, ora vengono applicate a quel giorno e solo all'ordine di scuola che le nomina. Prima la frase si perdeva: il 17/11 le primarie e il 19/11 le infanzie veicolate mostravano ancora il frullato. Il menu sostitutivo completo di uno sciopero vale solo per il suo giorno.

## [1.3.0] - 2026-11-11

### Aggiunto
- La build verifica i dati della pagina prima di pubblicarli (`src/contratto.js`): un giorno chiuso senza motivo, una variazione senza data, una scuola con un menu che non esiste e simili fermano la pubblicazione con l'elenco dei problemi, invece di arrivare sulla pagina come "null" o testi a metà.

### Corretto
- Se il menu della scuola non si carica (connessione assente, file non raggiungibile) la pagina lo dice, con il pulsante *Riprova*, invece di mostrare "niente mensa" e una settimana di giorni senza menu.
- Nel riquadro del menu di oggi (e del prossimo giorno con mensa) non compare più la scritta "null" sopra i piatti nei giorni senza variazioni.

## [1.2.2] - 2026-11-10

### Modificato
- Sul telefono la barra in basso resta visibile anche con il calendario del mese o le impostazioni aperti: la voce attiva è evidenziata, un secondo tocco chiude il pannello e si passa dall'uno all'altro senza chiuderlo prima. *Oggi* chiude tutto.

### Corretto
- In cima ai pannelli *Impostazioni* e *Vista mensile* gli angoli arrotondati non mostrano più un bordo dritto, e all'apertura delle impostazioni non compare più una riga verde (il focus va sul titolo).

## [1.2.1] - 2026-11-10

### Modificato
- Sul telefono il calendario del mese si apre con il titolo "Vista mensile" e il pulsante *Chiudi*, come il pannello *Impostazioni*.

## [1.2.0] - 2026-11-10

### Aggiunto
- Base per tradurre la pagina: i testi passano da `public/i18n.js` (italiano incluso) e le altre lingue da `public/lingue/<codice>.json`, tradotti in inglese, rumeno, cinese, bengalese, albanese, arabo e urdu (traduzioni non ancora riviste da madrelingua; i dubbi sono in `data/traduzioni/NOTE.md`). La lingua si sceglie nel pannello *Impostazioni* (o con `?lingua=<codice>` nell'indirizzo); quella salvata sul dispositivo vince sull'indirizzo e il default resta sempre l'italiano. In italiano la pagina non cambia.
- Nelle altre lingue i nomi dei piatti arrivano da `data/piatti-<codice>.json` (se manca una voce resta il nome italiano) e sotto il testo degli avvisi, che resta in italiano, c'è il link per tradurlo con Google Traduttore.
- Arabo e urdu da destra a sinistra: il foglio di stile usa proprietà logiche e le frecce della settimana si girano.
- Pannello *Impostazioni*: la lingua della pagina (italiano, inglese, rumeno, cinese, bengalese, albanese, arabo, urdu), le istruzioni per il calendario con l'indirizzo della scuola aperta e il pulsante *Copia*, quelle per la schermata Home, *Segnala un errore* e la nota sul progetto. Su telefono si apre come un foglio dal basso, da 700px come pannello laterale; si chiude con Esc, toccando fuori o con *Chiudi*, e non cambia l'indirizzo.
- Su telefono una barra fissa in basso con *Oggi* (torna alla settimana corrente e al vassoio), *Mese* e *Impostazioni*. Oggi e Mese compaiono quando c'è una scuola scelta.
- Pulsante *Condividi* sotto *Aggiungi al calendario*: condivide il link alla scuola aperta (con la lingua, se non è l'italiano) oppure lo copia negli appunti.
- Dizionario dei nomi dei piatti in inglese, rumeno, cinese, bengalese, albanese, arabo e urdu (`data/traduzioni/`), con i soli piatti in uso pubblicati in `data/piatti-<lingua>.json` per la pagina. `npm run piatti` elenca le traduzioni mancanti; la PR "Nuovo menu da rivedere" segnala i piatti nuovi ancora da tradurre.
- Calendario del mese, per saltare a una data e vedere a colpo d'occhio i giorni con variazioni, senza mensa o con il menu non ancora pubblicato. Solo lunedì–venerdì, oggi in giallo e la settimana mostrata evidenziata; toccando un giorno si passa alla sua settimana, e il mese segue le frecce della settimana e "Oggi". Da 900px è sempre visibile accanto al vassoio; tra 700 e 899px si apre dal titolo della settimana; sul telefono si apre dalla voce Mese della barra in basso, come foglio dal basso. Si usa anche da tastiera (frecce tra i giorni) ed è tradotto.

### Modificato
- I giorni con una variazione non hanno più lo sfondo rosso: bastano il riquadro "Variazione" e il bollino "variato" sul piatto.
- Le istruzioni per il calendario e per la schermata Home sono passate dalla pagina al pannello *Impostazioni*: sotto *Aggiungi al calendario* resta la riga "Come funziona? Istruzioni nelle impostazioni". Da 700px *Impostazioni* è in testata; su telefono in testata non c'è nessuna icona.
- Sotto i 700px il pulsante *Oggi* accanto alle frecce della settimana lascia il posto a quello della barra in basso.
- Su tablet e computer il vassoio di oggi (o del prossimo giorno di mensa) compare in alto, disposto in orizzontale: a sinistra il giorno, a destra il piatto principale grande e gli altri scomparti accanto. Sotto restano la navigazione e la settimana su 5 colonne. Da 900px accanto al vassoio c'è il calendario del mese.
- Su tablet e computer i riquadri delle variazioni del vassoio stanno sotto data e scomparti, a tutta larghezza (affiancati se sono due), invece di allungare la colonna di sinistra; il titolo del vassoio dice anche il mese ("Oggi martedì 10 novembre"). Sul telefono non cambia nulla.
- La riga "Oggi, …: niente mensa." sopra la settimana compare solo quando non c'è il vassoio, cioè quando nei prossimi 14 giorni non c'è mensa.

### Rimosso
- Il pulsante "?" in testata e il suo riquadro: la nota sul progetto è nel pannello *Impostazioni* (e resta nel piede).
- I due riquadri a scomparsa "Altri modi e istruzioni" e "Metti la pagina sulla schermata Home" in fondo alla pagina: il contenuto è nel pannello.

## [1.1.1] - 2026-11-08

### Modificato
- In testata l'icona accanto al nome, che è leggermente più grande.
- Il piatto variato non è più in grassetto: lo segnala il bollino "variato" (il grassetto resta solo sul primo piatto).

### Corretto
- Le variazioni che scambiano due piatti tra due giorni ("…e viceversa…") ora cambiano il menu dei giorni coinvolti, ciascuno con la sua data. Prima restava solo il testo dell'avviso: il 12/11 risultava ancora l'halibut invece dei filettini di merluzzo.

## [1.1.0] - 2026-11-08

### Aggiunto
- Fino a 3 scuole salvate, con una barra di pillole in cima per passare dall'una all'altra. L'indirizzo le ricorda tutte, per esempio `?scuola=montegrappa|la-coccinella#montegrappa`.
- Icona dedicata con la scritta "Menu scuole", manifest e istruzioni per mettere la pagina sulla schermata Home di iPhone e Android.
- Quando oggi non c'è mensa, la pagina lo dice con la data e il motivo (weekend, chiusura, menu non ancora pubblicato).
- Fascia gialla quando la data è simulata con `?oggi=`, con il link per tornare alla data reale.
- Versione della pagina nel piede, con il link a questo changelog.


### Modificato
- I dettagli della scuola (nome completo, menu, "Cambia scuola", "Rimuovi") si aprono toccando la pillola della scuola attiva, segnata da una matita.
- In testata un "?" porta alla nota "non ufficiale" in fondo alla pagina; su desktop apre un riquadro con la nota.
- "Segnala un errore" e la nota sull'abbinamento scuola-menu sono passati nel piede.
- Tolto il testo sotto il pulsante "Aggiungi al calendario"; più spazio sopra la nota in fondo.

### Corretto
- Su iPhone la pagina non si ingrandisce più toccando i campi di ricerca (causava lo scroll orizzontale).
- Safari non abbina più la pagina nuova al foglio di stile vecchio: CSS e JS hanno l'impronta del contenuto nell'indirizzo.
- L'icona sulla schermata Home apre la scuola che era aperta quando è stata creata, e poi l'ultima scuola vista nell'app.

## [1.0.0] - 2026-11-08

Prima versione pubblica.

### Aggiunto
- Un feed `.ics` per ogni tipo di menu (7 in tutto), con un evento di giornata intera per ogni giorno di mensa e nessun evento nei giorni di chiusura.
- Lettura automatica dei PDF dei menu di Dussmann (solo anno scolastico in corso) e delle notizie di variazione, più volte al giorno.
- Variazioni applicate agli eventi: piatti sostituiti con "(era: …)", menu sostitutivi degli scioperi, testo dell'avviso sempre incluso. Promemoria alle 7:00 solo nei giorni variati.
- UID stabili e SEQUENCE che aumenta solo quando un evento cambia davvero.
- Pagina web: ricerca della scuola, menu di oggi, settimane navigabili, variazioni in evidenza, iscrizione al calendario.
- Calendari scolastici 2026-27 (regionale e dei nidi comunali), con Sant'Antonio e San Francesco.
- Workflow GitHub: PR da rivedere per i nuovi menu stagionali, issue per errori e variazioni incerte, pubblicazione su GitHub Pages.
- Test su fixture reali, snapshot dei feed e rilettura con un parser indipendente.

[Non ancora rilasciato]: https://github.com/gbonanome/menu-scuole-padova/compare/v2.2.0...HEAD
[2.2.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.3.0...v2.0.0
[1.3.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.2.2...v1.3.0
[1.2.2]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gbonanome/menu-scuole-padova/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/gbonanome/menu-scuole-padova/releases/tag/v1.0.0
