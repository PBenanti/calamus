# Calamus

Quaderno di poesia installabile su iPhone, Mac e PC: carta bianca, pagine che si sfogliano,
parole che si toccano per provarne le alternative, taccuino per i versi al volo.
I testi restano sul dispositivo e, dopo l'accesso, si sincronizzano con Firestore.

## Stato

Tappa 1 di 5. Fatti: quaderno, taccuino, parole-etichetta, indice, esportazione, sincronia.
In arrivo: metrica italiana (tappa 2), rime, forme e sinonimi (3), varianti e DOCX (4),
lettore critico e descrittore da foto (5).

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
