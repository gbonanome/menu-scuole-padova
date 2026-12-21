// Testo di una notizia di variazione -> variazione strutturata.
// Deterministico, senza LLM: estrae date, feed coinvolti e (solo se il pattern è chiaro) il piatto sostituito.
import { addDays, giornoSettimana, lunediDi, toIso } from './lib/dates.js';

const MESI = { gennaio: 1, febbraio: 2, marzo: 3, aprile: 4, maggio: 5, giugno: 6, luglio: 7, agosto: 8, settembre: 9, ottobre: 10, novembre: 11, dicembre: 12 };
const MESI_RE = Object.keys(MESI).join('|');

const VEICOLATI = ['nido-veicolato', 'infanzia-veicolato', 'primaria-secondaria-veicolato', 'primaria-lambruschini'];
const CUCINA_INTERNA = ['nido-cucina-interna', 'nido-integrato-cucina-interna', 'infanzia-cucina-interna'];

function risolviAnno(giorno, mese, pubblicata) {
  const y = Number(pubblicata.slice(0, 4));
  const cand = (yy) => `${yy}-${String(mese).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
  const iso = cand(y);
  // una data molto prima della pubblicazione si riferisce all'anno dopo (es. pubblicata a dicembre, "12 gennaio")
  return iso < addDays(pubblicata, -60) ? cand(y + 1) : iso;
}

function dataValida(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && toIso(d) === iso;
}

/** Tutte le date citate nel testo (anche "5 e 17 novembre", "05/10, 06/10 e 09/10", "domani"). */
export function estraiDate(testo, pubblicata, { anchePassate = false } = {}) {
  const t = testo.toLowerCase();
  const trovate = new Set();
  const aggiungi = (g, m, a) => {
    const anno = a ? (a < 100 ? 2000 + a : a) : null;
    const iso = anno ? `${anno}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}` : risolviAnno(g, m, pubblicata);
    if (m >= 1 && m <= 12 && dataValida(iso)) trovate.add(iso);
  };
  // 20/11/2026, 20/11/26, 20/11, 20.11.2026
  for (const m of t.matchAll(/\b(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2,4}))?\b/g)) aggiungi(Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : null);
  // "15 e 16 ottobre", "5, 6 e 9 ottobre 2026", "23 settembre 2026"
  const re = new RegExp(`((?:\\d{1,2}\\s*(?:,|e|ed)\\s*)*\\d{1,2})\\s+(${MESI_RE})(?:\\s+(\\d{4}))?`, 'g');
  for (const m of t.matchAll(re)) {
    for (const g of m[1].split(/\s*(?:,|e|ed)\s*/)) aggiungi(Number(g), MESI[m[2]], m[3] ? Number(m[3]) : null);
  }
  // "domani": giorno dopo la pubblicazione (lavorativo)
  if (/\bdomani\b/.test(t)) {
    let d = addDays(pubblicata, 1);
    while (['sab', 'dom'].includes(giornoSettimana(d))) d = addDays(d, 1);
    trovate.add(d);
  }
  if (/\boggi\b/.test(t)) trovate.add(pubblicata);
  // Le date precedenti alla pubblicazione sono richiami a fatti passati, non giorni da variare.
  return [...trovate].filter((d) => anchePassate || d >= pubblicata).sort();
}

/** Feed citati in una riga di testo, o null se la riga non nomina nessun ordine di scuola. */
export function feedCitati(riga) {
  const t = riga.toLowerCase();
  const feed = new Set();
  let esplicito = false;
  const nidoIntegrato = /nid[oi] integrat/.test(t);
  const cucinaInterna = /cucina interna|cuochi/.test(t);
  if (nidoIntegrato) {
    feed.add('nido-integrato-cucina-interna');
    esplicito = true;
  }
  if (/\bnid[oi]\b/.test(t) && !nidoIntegrato) {
    feed.add(cucinaInterna ? 'nido-cucina-interna' : 'nido-veicolato');
    esplicito = true;
  }
  if (/infanzi[ae]/.test(t)) {
    feed.add(cucinaInterna ? 'infanzia-cucina-interna' : 'infanzia-veicolato');
    esplicito = true;
  }
  if (/primari[ae]|secondari[ae]/.test(t)) {
    feed.add('primaria-secondaria-veicolato');
    feed.add('primaria-lambruschini');
    esplicito = true;
  }
  if (/lambruschini/.test(t)) {
    feed.add('primaria-lambruschini');
    esplicito = true;
  }
  if (!esplicito && cucinaInterna) {
    CUCINA_INTERNA.forEach((f) => feed.add(f));
    esplicito = true;
  }
  if (!esplicito && /veicolat/.test(t)) {
    VEICOLATI.forEach((f) => feed.add(f));
    esplicito = true;
  }
  return esplicito ? [...feed] : null;
}

const ART = '(?:il|lo|la|l[’\']|i|gli|le|dell[’\']|del|della|dello|dei|degli|delle|un|una)?\\s*';

/** Sostituzioni dal pattern chiaro "X al posto di Y" / "Y sostituit* con X" / "X (invece di Y)". */
export function estraiSostituzioni(frase) {
  const f = frase.replace(/\s+/g, ' ').trim();
  const out = [];
  if (/\brispettivamente\b/i.test(f)) return out; // più sostituzioni abbinate a più date: troppo ambiguo
  const pulisci = (s) => s.replace(/^[\s,:;-]+|[\s,.:;)-]+$/g, '').replace(/^(?:si comunica che|informiamo che|vi comunichiamo che)\s+/i, '').replace(/^(?:(?:il|lo|la|i|gli|le)\s+|l[’'])/i, '').replace(/\s+previst[oaie]\b.*$/i, '').trim();
  let m = /(?:verr[àa]|verranno|sar[àa]|saranno)\s+(?:servit[oaie]|somministrat[oaie]|proposto|proposta)\s+(?:come\s+\w+\s+)?(.+?)\s+\(?(?:al posto|in sostituzione|invece)\s+(?:d[ie]l?l?[oaie]?[’']?\s*|d[ie]\s+)?(.+)$/i.exec(f);
  if (m) out.push({ da: pulisci(m[2]), a: pulisci(m[1]) });
  else if ((m = /(?:al posto|invece)\s+d\S*\s+(.+?)\s+previst\S*\s+(?:per\s+\S+\s+)?(?:verr[àa]|verranno|sar[àa]|saranno)\s+(?:servit|somministrat)\S*\s+(.+)$/i.exec(f))) out.push({ da: pulisci(m[1]), a: pulisci(m[2]) });
  else if ((m = /(?:domani\s+)?al posto d\S*\s+(.+?)\s+previst\S*(?:\s+per\s+.+?)?\s+(?:verr[àa]|verranno|sar[àa])\s+(?:servit|somministrat)\S*\s+(.+)$/i.exec(f))) out.push({ da: pulisci(m[1]), a: pulisci(m[2]) });
  else if ((m = /(.+?)\s+previst\S*.*?\s+(?:verr[àa]|verranno|saranno)\s+sostituit\S*\s+(?:rispettivamente\s+)?con\s+(.+)$/i.exec(f))) out.push({ da: pulisci(m[1]), a: pulisci(m[2]) });
  return out.filter((s) => s.da && s.a && s.da.length < 90 && s.a.length < 90);
}

// Parole che dicono che un piatto cambia: dopo "invariato" vogliono dire che il menu non è del tutto invariato.
const CAMBIA_PIATTO = /sostitu|al posto|invece|sarà servit|verrà servit/i;

const minuscoloSeMaiuscolo = (s) => (s === s.toUpperCase() && /\p{Lu}/u.test(s) ? s.toLowerCase() : s);

/**
 * Sostituzioni elencate dopo "con la sostituzione":
 * "invariato con la sostituzione delle carote julienne previste con CAROTE ALL’OLIO e del pane con CRACKER"
 * -> [{ da: 'carote julienne', a: 'carote all’olio' }, { da: 'pane', a: 'cracker' }].
 */
export function estraiSostituzioniElenco(frase) {
  const f = frase.replace(/\s+/g, ' ').trim();
  const m = /\bsostituzion[ei]\s+((?:d[ie]|dell?[’']|del|dello|della|dei|degli|delle)\b.*)$/iu.exec(f) ?? /\bsostituzion[ei]\s+(dell[’'].*)$/iu.exec(f);
  if (!m) return [];
  const out = [];
  const voci = m[1].replace(/[.;]\s*$/, '').split(/\s+e\s+(?=(?:del|dello|della|dei|degli|delle|di)\b|dell[’'])/iu);
  for (const voce of voci) {
    const v = voce.replace(/^(?:del|dello|della|dei|degli|delle|di)\s+|^dell[’']\s*/iu, '');
    const c = /^(.+?)\s+previst[oaie]\b.*?\s+con\s+(.+)$/iu.exec(v) ?? /^(.+?)\s+con\s+(.+)$/iu.exec(v);
    if (!c) return []; // una voce non si legge: meglio nessuna sostituzione che una sbagliata
    const da = c[1].trim();
    const a = minuscoloSeMaiuscolo(c[2].replace(/[\s,.;]+$/, '').trim());
    if (!da || !a || da.length > 90 || a.length > 90) return [];
    out.push({ da, a });
  }
  return out;
}

/**
 * Scambio di piatti tra due giorni:
 * "i filettini di merluzzo previsti per mercoledì 28/10 verranno somministrati giovedì 12/11
 *  e che viceversa l’halibut gratinato previsto per quel giorno verrà somministrato il 28/10"
 * -> il 12/11 il merluzzo prende il posto dell'halibut, il 28/10 il contrario. Ogni sostituzione ha la sua data.
 */
export function estraiScambio(frase, pubblicata) {
  const f = frase.replace(/\s+/g, ' ').trim();
  const DATA = '(\\d{1,2}[\\/.]\\d{1,2}(?:[\\/.]\\d{2,4})?)';
  const re = new RegExp(
    `^(.+?)\\s+previst[oaie]\\b.*?\\bper\\s+(?:\\p{L}+\\s+)?${DATA}\\s+(?:verr[àa]|verranno|sar[àa]|saranno)\\s+(?:servit|somministrat|propost)\\S*\\s+(?:(?:il|per)\\s+)?(?:\\p{L}+\\s+)?${DATA}\\s+e\\s+(?:che\\s+)?viceversa\\s+(.+?)\\s+previst[oaie]\\b`,
    'iu'
  );
  const m = re.exec(f);
  if (!m) return [];
  const pulisci = (s) =>
    s
      .replace(/^(?:si comunica che|informiamo che|vi comunichiamo che)\s+/i, '')
      .replace(/^(?:(?:il|lo|la|i|gli|le)\s+|l[’'])/i, '')
      .trim();
  const [d1] = estraiDate(m[2], pubblicata, { anchePassate: true });
  const [d2] = estraiDate(m[3], pubblicata, { anchePassate: true });
  const a = pulisci(m[1]);
  const b = pulisci(m[4]);
  if (!d1 || !d2 || !a || !b || a.length > 90 || b.length > 90) return [];
  return [
    { da: b, a, date: [d2] },
    { da: a, a: b, date: [d1] }
  ];
}

/**
 * Inversione di tutto il menu tra due giorni:
 * "il menù verrà invertito tra giovedì 7 gennaio e venerdì 8 gennaio lasciando invariate merende e fine pasto"
 * -> [{ data: '2027-01-07', origine: '2027-01-08', soloPasto: true }, { data: '2027-01-08', origine: '2027-01-07', soloPasto: true }].
 * soloPasto: il giorno prende dall'altro solo il pasto (fino al pane); fine pasto e merende restano i suoi.
 * Non vale per l'inversione di un solo piatto ("l'inversione del secondo piatto tra...") né senza due date esplicite.
 */
export function estraiInversione(frase, pubblicata) {
  const f = frase.replace(/\s+/g, ' ').trim();
  const m = /\b(?:men[uù]\s+(?:\S+\s+){0,2}?invertit[oi]|invertit[oi]\s+(?:i\s+|il\s+)?men[uù]|inversione\s+(?:del\s+|dei\s+)?men[uù])(?![\p{L}])(.*?)\btra\s+(.+)$/iu.exec(f);
  if (!m || /\b(?:primo|secondo|contorno|piatt[oi]|frutta|dessert)\b/i.test(m[1])) return [];
  const [, , tra] = m;
  // senza i nomi dei giorni: "mercoledì 13 e giovedì 14 gennaio" -> "13 e 14 gennaio"
  const giorni = tra.split(/\b(?:lasciando|mantenendo|ferm[oie])\b/i)[0].replace(/\b(?:luned|marted|mercoled|gioved|venerd)ì\s*/giu, '');
  const date = estraiDate(giorni, pubblicata, { anchePassate: true });
  if (date.length !== 2) return [];
  const soloPasto = /\b(?:invariat[oaie]|restano|rimangono)\b/i.test(tra) && /merend|fine pasto|spuntin/i.test(tra);
  const [a, b] = date;
  return [
    { data: a, origine: b, soloPasto },
    { data: b, origine: a, soloPasto }
  ];
}

/**
 * "pasta al pomodoro, tonno all’olio, fagiolini all’olio, pane, frutta" -> elenco di piatti
 * (menu sostitutivo completo, tipico degli scioperi). Null se non sembra un elenco di piatti.
 */
export function menuCompleto(s) {
  if (!s || /\d{1,2}[\/.]\d{1,2}|invariat|lunedì|martedì|mercoledì|giovedì|venerdì/i.test(s.replace(/\([^)]*\)/g, ''))) return null;
  const voci = s
    .replace(/\([^)]*\)/g, '')
    .split(/,|\s+e\s+(?=[^,]*$)/)
    .map((v) => v.trim().replace(/[.;]$/, ''))
    .filter(Boolean);
  if (voci.length < 3 || voci.some((v) => v.length > 60)) return null;
  return voci.map((v) => v.charAt(0).toUpperCase() + v.slice(1));
}

const NOMI_GIORNI = { lunedì: 1, martedì: 2, mercoledì: 3, giovedì: 4, venerdì: 5 };

/** Giorni scritti solo come nome ("- Mercoledì:") nella settimana di una data già citata. */
export function giorniSenzaData(righe, date) {
  if (!date.length) return [];
  const lun = lunediDi(date[0]);
  const out = [];
  for (const r of righe) {
    if (/invariat|\d{1,2}[\/.]\d{1,2}|\d{1,2}\s+(?:gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/i.test(r)) continue;
    const m = /^[-•]?\s*(lunedì|martedì|mercoledì|giovedì|venerdì)(?![\p{L}])\s*:?/iu.exec(r);
    if (m) out.push(addDays(lun, NOMI_GIORNI[m[1].toLowerCase()] - 1));
  }
  return out;
}

/**
 * Sostituzioni in un altro giorno della stessa settimana, indicato solo col nome:
 * "(il frullato di martedì verrà sostituito da frutta fresca)" -> { da: 'frullato', a: 'frutta fresca', date: [martedì] }.
 * Il giorno si calcola nella settimana di `riferimento` (la data della variazione).
 */
export function estraiSostituzioniGiorno(testo, riferimento) {
  if (!riferimento) return [];
  const lun = lunediDi(riferimento);
  const re = /(?:\b(?:il|lo|la|i|gli|le)\s+|\bl[’'])([^(),.;:]+?)\s+(?:di|del|previst[oaie]\s+(?:per\s+)?(?:il\s+)?)\s*(lunedì|martedì|mercoledì|giovedì|venerdì)(?![\p{L}])\s+(?:verr[àa]|verranno|sar[àa]|saranno)\s+sostituit[oaie]\s+(?:da|con)\s+([^(),.;]+)/giu;
  const out = [];
  for (const m of testo.matchAll(re)) {
    const da = m[1].trim();
    const a = m[3].trim();
    if (!da || !a || da.length > 90 || a.length > 90) continue;
    out.push({ da, a, date: [addDays(lun, NOMI_GIORNI[m[2].toLowerCase()] - 1)] });
  }
  return out;
}

/** Distanza di Damerau-Levenshtein (una lettera scambiata con la vicina conta 1). */
function distanza(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/**
 * La notizia è una variazione del menu? Decide il titolo, tollerando i refusi:
 * "VARIAIZONE MENU 17/12" è una variazione, "MENU SPECIALE NATALE" no.
 */
export function eVariazione(titolo) {
  return titolo
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .some((w) => w.length >= 7 && (w.startsWith('variazion') || distanza(w, 'variazione') <= 2 || distanza(w, 'variazioni') <= 2));
}

/**
 * La notizia cambia il menu di qualche giorno? Sì se il titolo è da variazione, oppure se il titolo
 * parla di menu e il testo dice cosa si mangia: un menu completo per un ordine di scuola, piatti
 * sostituiti o giorni invertiti. Così "MENU' DI NATALE 22 DICEMBRE", che elenca i piatti per ogni
 * ordine, entra nei feed; "MENU SPECIALE NATALE", che rimanda solo alla locandina in PDF, no.
 */
export function cambiaMenu(notizia, v = parseVariazione(notizia)) {
  if (eVariazione(notizia.titolo)) return true;
  if (!/\bmen[uù]/i.test(notizia.titolo) || !v.date.length) return false;
  return v.parti.some((p) => p.menu) || v.sostituzioni.length > 0 || (v.inversioni?.length ?? 0) > 0;
}

/**
 * @param {{id:string,titolo:string,pubblicata:string,testo:string}} notizia
 */
export function parseVariazione({ id, titolo, pubblicata, testo }) {
  const righe = testo.split('\n').map((r) => r.trim()).filter(Boolean);
  const righe0 = righe;
  let date = estraiDate(`${titolo}\n${testo}`, pubblicata);
  const deduce = giorniSenzaData(righe0, date).filter((d) => !date.includes(d) && d >= pubblicata);

  // Ambito: righe con un ordine di scuola nominato (elenchi per ordine) oppure l'intero testo.
  const perRiga = righe.map((r) => ({ r, feed: feedCitati(r.replace(/^[-•]\s*/, '').split(/[:(]/)[0]) }));
  const specifiche = perRiga.filter((x) => x.feed && /^[-•]|^[A-ZÀ-Ý][^.]{0,60}:/.test(x.r));
  const motivi = [];
  // Sostituzioni in un altro giorno indicato col nome: valgono solo per l'ordine di scuola che le cita.
  const perGiorno = [];
  // Sostituzioni elencate dopo "con la sostituzione" (senza data propria: valgono per la data della variazione).
  const perParte = [];
  const dubbi = [];
  const giornoDi = (t, feed) => {
    for (const s of estraiSostituzioniGiorno(t, date[0])) if (s.date[0] >= pubblicata) perGiorno.push(feed ? { ...s, feed } : s);
  };
  let parti;
  if (specifiche.length >= 2) {
    // Preambolo e "N.B." valgono per tutti; le righe dopo un ordine di scuola appartengono a quell'ordine.
    const comuni = [];
    const proprie = new Map(specifiche.map((x) => [x, []]));
    let corrente = null;
    for (const x of perRiga) {
      if (specifiche.includes(x)) corrente = x;
      else if (!corrente || /^(n\.?\s?b\.?|nota)\b/i.test(x.r)) comuni.push(x.r);
      else proprie.get(corrente).push(x.r);
    }
    parti = specifiche.map((x) => {
      const riga = x.r.replace(/^[-•]\s*/, '');
      const parte = { feed: x.feed, testo: [...comuni.filter((c) => !/^(n\.?\s?b\.?|nota)\b/i.test(c)), riga, ...proprie.get(x), ...comuni.filter((c) => /^(n\.?\s?b\.?|nota)\b/i.test(c))].join('\n') };
      const dopo = riga.slice(riga.indexOf(':') + 1).trim();
      // "invariato con la sostituzione di X con Y": il menu resta quello del PDF, tranne i piatti nominati.
      const elenco = [dopo, ...proprie.get(x)].flatMap((t) => estraiSostituzioniElenco(t));
      for (const s of elenco) perParte.push({ ...s, feed: x.feed });
      if (/^invariat[oaie]\b/i.test(dopo) && !proprie.get(x).length) {
        if (elenco.length) {
          // non invariato: le sostituzioni lo dicono
        } else if (CAMBIA_PIATTO.test(dopo)) {
          // "invariato" ma con un piatto che cambia e non si legge: si mostra l'avviso, da verificare
          dubbi.push(`"${riga}": dice "invariato" ma cambia qualcosa che non è stato riconosciuto`);
        } else parte.invariato = true;
      }
      const menu = menuCompleto(dopo);
      if (menu && !proprie.get(x).length && date.length === 1) {
        parte.menu = menu;
        parte.dataMenu = date[0];
      }
      if (!parte.invariato) giornoDi([riga, ...proprie.get(x)].join('\n'), x.feed);
      return parte;
    });
    motivi.push('testo diviso per ordine di scuola');
  } else {
    const feed = feedCitati(`${titolo}\n${testo}`);
    parti = [{ feed: feed ?? VEICOLATI, testo: righe.join('\n') }];
    giornoDi(righe.join('\n'), null);
    for (const r of righe) perParte.push(...estraiSostituzioniElenco(r));
    if (!feed) motivi.push('nessun ordine di scuola nominato: applicata a tutti i veicolati');
  }

  if (deduce.length) {
    date = [...date, ...deduce].sort();
    motivi.push(`giorni indicati solo col nome, riferiti alla settimana del ${lunediDi(date[0])}`);
  }

  const nuoveDate = perGiorno.map((s) => s.date[0]).filter((d) => !date.includes(d));
  if (nuoveDate.length) {
    date = [...new Set([...date, ...nuoveDate])].sort();
    motivi.push(`piatto sostituito in un giorno indicato solo col nome, nella settimana del ${lunediDi(date[0])}`);
  }

  const sostituzioni = [...perGiorno];
  for (const s of perParte) {
    const d = estraiDate(s.da, pubblicata);
    sostituzioni.push({ da: s.da, a: s.a, date: d.length ? d : date.length === 1 ? date : [], ...(s.feed ? { feed: s.feed } : {}) });
  }
  const inversioni = [];
  for (const riga of righe) {
    for (const frase of riga.split(/(?<=[.;])\s+/)) {
      const inv = estraiInversione(frase, pubblicata);
      if (inv.length) {
        // pubblicata dopo il primo giorno: resta valido solo il giorno futuro
        inversioni.push(...inv.filter((i) => i.data >= pubblicata));
        continue;
      }
      const d = estraiDate(frase, pubblicata);
      const scambio = estraiScambio(frase, pubblicata);
      if (scambio.length) {
        sostituzioni.push(...scambio.filter((s) => s.date[0] >= pubblicata));
        continue;
      }
      for (const s of estraiSostituzioni(frase)) sostituzioni.push({ ...s, date: d.length ? d : date.length === 1 ? date : [] });
    }
  }

  let confidenza = deduce.length || nuoveDate.length ? 'media' : 'alta';
  if (!date.length) {
    confidenza = 'bassa';
    motivi.push('nessuna data riconosciuta');
  } else if (inversioni.length && !sostituzioni.length && inversioni.every((i) => date.includes(i.data) && date.includes(i.origine))) {
    // Inversione di tutto il menu tra due giorni con la data: si sa esattamente cosa si mangia, per ogni feed.
    // Senza un ordine di scuola nominato vale per tutti i veicolati, come ogni avviso generico.
    motivi.push(`menu invertito tra ${inversioni.map((i) => i.data).join(' e ')}${inversioni[0].soloPasto ? ' (merende e fine pasto invariati)' : ''}`);
  } else if (motivi.some((m) => m.startsWith('nessun ordine'))) {
    // Una sostituzione con data e piatto non ha bisogno dell'ordine di scuola: si applica solo ai feed che quel
    // giorno servono il piatto (src/lib/applica.js). Se il piatto non compare da nessuna parte, la issue la apre
    // ci.js dall'avviso di applica.js.
    confidenza = sostituzioni.length ? 'alta' : inversioni.length ? 'media' : 'bassa';
  }
  if (dubbi.length) {
    confidenza = 'bassa';
    motivi.push(...dubbi);
  }
  if (sostituzioni.some((s) => !s.date.length)) {
    confidenza = 'bassa';
    motivi.push('sostituzione senza data certa');
  }

  return { id, titolo, pubblicata, testo, date, parti, sostituzioni, ...(inversioni.length ? { inversioni } : {}), confidenza, motivi };
}
