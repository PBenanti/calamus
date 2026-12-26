# Calamus

Quaderno di poesia installabile su iPhone, Mac e PC: carta bianca, pagine che si sfogliano,
parole che si toccano per provarne le alternative, taccuino per i versi al volo.
I testi restano sul dispositivo e, dopo l'accesso, si sincronizzano con Firestore.

## Stato

Tappa 2 di 5. Fatti: quaderno, taccuino, parole-etichetta, indice, esportazione, sincronia;
misura del verso a margine, scansione con sinalefi e accenti correggibili.
In arrivo: rime, forme e sinonimi (tappa 3), varianti e DOCX (4), lettore critico e descrittore da foto (5).

## Metrica

Il motore (`src/metrica.ts`) lavora per regole. `public/lessico.json` contiene solo le parole che le regole
sbagliano, ricavate dalle pronunce di WikiPron (Wikizionario, licenza CC BY-SA) con `npm run lessico -- file.tsv`,
più le voci di `scripts/lessico-a-mano.json`. Il collaudo (`prove/metrica.test.ts`) usa versi di pubblico dominio.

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
