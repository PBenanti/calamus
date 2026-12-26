# Calamus

Quaderno di poesia installabile su iPhone, Mac e PC: carta bianca, pagine che si sfogliano,
parole che si toccano per provarne le alternative, taccuino per i versi al volo.
I testi restano sul dispositivo e, dopo l'accesso, si sincronizzano con Firestore.

## Stato

Le cinque tappe del piano sono costruite. Fatti: quaderno, taccuino, parole-etichetta, indice, esportazione, sincronia;
misura del verso a margine, scansione con sinalefi e accenti correggibili;
rime colorate, schema della strofa, rimario con assonanze e consonanze, sinonimi suggeriti,
guide delle forme chiuse (sonetto, terzine, ottava, sesta rima, sestina, ballata, quartine, distici, haiku),
schermo pieno per scrivere. Menu, pannello delle impostazioni, verifica della versione e degli aggiornamenti
(`versione.json`, generato a ogni compilazione), modelli di componimento con segnaposti di rima e misura sotto il testo.
Miniature delle pagine con selezione multipla e cestino; varianti per verso, cronologia delle stesure,
sillogi, esportazione in testo, Word e stampa (PDF), lettura ad alta voce.
Lettore critico e descrittore da foto, spenti in partenza: usano l'API di Anthropic con una chiave che resta
sul dispositivo (`src/modello.ts` è l'unico punto da cui un testo o una foto possono uscire). Guida dentro l'app.

## Metrica

Il motore (`src/metrica.ts`) lavora per regole. `public/lessico.json` contiene solo le parole che le regole
sbagliano (circa 63.000 su 393.000 forme esaminate), ricavate da GLAFF-IT e, per le parole che vi mancano, da
WikiPron; vi si aggiungono le voci di `scripts/lessico-a-mano.json`. I file di partenza non sono nel repository:
si scaricano dalle rispettive pagine e si passano a `npm run lessico -- --glaff GLAFFIT.txt --wikipron ita_latn_broad.tsv`.
Il collaudo (`prove/metrica.test.ts`) usa versi di pubblico dominio.

`public/rimario.txt` e `public/sinonimi.json` si rigenerano con `scripts/costruisci-rimario.ts` da GLAFF-IT e dai
file italiani di Open Multilingual Wordnet (MultiWordNet e ItalWordNet); l'app li scarica alla prima richiesta.

## Sviluppo

    npm ci
    npm run dev        # in locale
    npm run verifica   # tipi e regola di riconciliazione
    npm run build      # in dist/

La configurazione del progetto Firebase sta in `src/firebase-config.ts`; finché vale `null`
l'app lavora solo sul dispositivo. Le regole di accesso sono in `firestore.rules`.
Ogni push su `main` pubblica su Firebase Hosting.

## Licenza

Uso personale e amatoriale; vietato ogni uso commerciale. Vedi `LICENSE`.

## Aiuto e manuale

Il menu ☰ apre l'**Aiuto** (ogni schermata con i suoi comandi, `src/aiuto.ts`) e il **Manuale di poetica** (`src/poetica.ts`). Entrambi sono caricati solo quando si aprono.
Le schermate dell'aiuto stanno in `public/aiuto/` e si rigenerano, dopo ogni modifica dell'interfaccia, con:

    npm run build && npx vite preview --port 4173 &
    python3 prove/schermate.py

Lo stesso script controlla la striscia dei sinonimi e delle rime che compare toccando una parola del testo.

## Aspetto

Il testo è in EB Garamond (SIL Open Font License 1.1), incluso nell'app tramite `@fontsource/eb-garamond`. Il tema segue il dispositivo o si fissa da Impostazioni (chiaro, scuro); le righe del quaderno sono un'opzione. Il comando in basso a sinistra della pagina sceglie che cosa mostrare accanto al testo (solo testo, misure, misure e rime); mentre si scrive l'analisi tace e torna dopo due secondi. Nello schermo pieno la strofa del cursore resta in luce e le altre arretrano. Queste preferenze restano sul dispositivo e non si sincronizzano.

## Comandi

Una sola barra in basso (Pagine, Parole, Nuova, Strumenti, Altro), che si fa da parte mentre si scrive. Da 1000 px di larghezza i fogli si aprono a lato del testo e restano aperti mentre si scrive; la striscia della parola toccata compare accanto alla parola con il mouse e sopra la tastiera sul telefono. Una pagina vuota propone tre modi di cominciare. Da Altro › Esporta si ottiene anche la poesia come immagine.
