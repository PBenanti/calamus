// Aiuto: ogni schermata di Calamus con i suoi comandi. Le immagini stanno in public/aiuto/ e si rigenerano con prove/schermate.py.
export interface Voce { id: string; titolo: string; intro: string; comandi: [string, string][] }
export const AIUTO: Voce[] = [
  { id: 'pagina', titolo: 'La pagina', intro: 'Ogni pagina è una poesia. Qui si scrive; i comandi stanno nella barra in basso, che si fa da parte mentre scrivi e torna dopo due secondi.', comandi: [
    ['Titolo', 'Il titolo della poesia; resta vuoto se non lo scrivi.'],
    ['Quattro frecce in alto a destra', 'Schermo pieno: resta solo il testo, con la strofa in cui lavori in piena luce. Si esce con × o con Esc.'],
    ['Numero a margine', 'Le sillabe metriche del verso e, se rima, la lettera dello schema; le parole in rima hanno una sottolineatura dello stesso colore. Un punto «•» segna i versi con varianti; il rosso, i versi fuori dalla forma scelta. Toccandolo si apre il foglio del verso.'],
    ['Solo testo · Misure · Misure e rime', 'In basso a sinistra della pagina: sceglie che cosa mostrare accanto al testo.'],
    ['Riga in basso a destra', 'Forma e schema delle rime; toccandola si sceglie una forma come guida.'],
    ['Pagine', 'Le miniature di tutte le pagine; accanto, la pagina in cui sei.'],
    ['Parole', 'Mostra le parole come etichette da toccare; un secondo tocco torna al testo.'],
    ['Nuova', 'Una pagina nuova in fondo al quaderno.'],
    ['Strumenti', 'Ascolto, stesure, forma, modelli, taccuino, lettore critico.'],
    ['Altro', 'Indice, esportazione, manuale di poetica, aiuto, impostazioni. Il manuale si apre in una finestra a parte sul computer e a tutto schermo sul telefono, con «Indietro» in alto a sinistra.'],
    ['Dito a destra o a sinistra', 'Sfoglia le pagine. Con il mouse compaiono due frecce ai lati della barra.'],
    ['Pagina vuota', 'Propone tre modi di cominciare: da un modello, da un appunto, dall’aiuto.'] ] },
  { id: 'strumenti', titolo: 'Strumenti', intro: 'Ciò che serve mentre si lavora a una poesia.', comandi: [
    ['Lettore critico', 'Una lettura della poesia, a tutto schermo, se hai acceso il modello linguistico; «‹ Indietro» riporta alla pagina.'],
    ['Ascolta', 'Legge la poesia con la voce italiana del dispositivo; la stessa voce la ferma.'],
    ['Stesure', 'Gli stati precedenti della pagina.'],
    ['Forma di questa pagina', 'Sceglie una forma come guida.'],
    ['Modelli di componimento', 'Come è costruita ogni forma, e una pagina già impostata.'],
    ['Taccuino', 'Appunti al volo e parole da una fotografia.'] ] },
  { id: 'parola', titolo: 'Toccare una parola', intro: 'Toccando una parola del testo compare una piccola etichetta, dal lato dello schermo opposto alla parola, che se ne va da sola dopo qualche secondo.', comandi: [
    ['L’etichetta', 'Un tocco la apre e mostra sinonimi e rime della parola.'],
    ['Una parola suggerita', 'La mette nel verso al posto di quella toccata; la parola tolta resta in memoria nella scheda.'],
    ['Scheda', 'Apre la scheda completa: alternative tue, sinonimi, rime.'],
    ['Rimario', 'Tutte le rime, le assonanze e le consonanze.'],
    ['×', 'Chiude subito. L’etichetta sparisce anche quando riprendi a scrivere.'],
    ['Per non vederla mai', 'Altro › Impostazioni › Aspetto › «Nessun suggerimento». Sinonimi e rime restano nel modo Parole.'] ] },
  { id: 'scheda', titolo: 'La scheda di una parola', intro: 'Raccoglie le alternative che vuoi tenere in memoria mentre lavori al verso.', comandi: [
    ['Un’alternativa', 'La prova nel verso; quella tolta prende il suo posto in scheda.'],
    ['× accanto', 'Toglie l’alternativa dalla scheda.'],
    ['Aggiungi', 'Tiene in memoria una parola scritta da te.'],
    ['Sinonimi suggeriti', 'Un tocco li porta tra le alternative.'],
    ['Rime di…', 'Apre il rimario per quella parola.'] ] },
  { id: 'verso', titolo: 'Il foglio del verso', intro: 'Si apre toccando il numero a margine.', comandi: [
    ['Sillabe numerate', 'La scansione; in rosso le sillabe accentate.'],
    ['Incontri di vocali', 'Un tocco separa due vocali (dialefe) o le riunisce (sinalefe).'],
    ['Accento delle parole', 'Tocca la sillaba giusta se l’accento è sbagliato: vale per tutto il quaderno.'],
    ['Varianti del verso', 'Tieni da parte altre stesure dello stesso verso; toccandone una la scambi con quella nel testo.'],
    ['Rime di…', 'Il rimario per l’ultima parola del verso.'] ] },
  { id: 'rimario', titolo: 'Il rimario', intro: 'Rime, assonanze e consonanze per la parola cercata.', comandi: [
    ['Campo in alto', 'Cerca le rime di qualunque altra parola.'],
    ['Una parola', 'La tiene tra le alternative della parola di partenza.'] ] },
  { id: 'forma', titolo: 'Forme e modelli', intro: 'Una forma scelta fa da guida: dice che cosa manca o eccede, senza impedire di scrivere.', comandi: [
    ['Riga in fondo alla pagina', 'Apre il foglio «Forma», con l’elenco dei punti da rivedere.'],
    ['Strumenti › Modelli di componimento', 'Mostra com’è costruita ogni forma, verso per verso.'],
    ['Nuova pagina con questo modello', 'Apre una pagina con i segnaposti dei versi da scrivere.'],
    ['Usalo in questa pagina', 'Applica il modello alla poesia aperta.'],
    ['Verso libero', 'Toglie la guida.'] ] },
  { id: 'traccia', titolo: 'I segnaposti', intro: 'Su una pagina con un modello, i versi che restano compaiono sotto il testo.', comandi: [
    ['Lettera', 'La rima attesa: versi con la stessa lettera rimano tra loro.'],
    ['Parola accanto', 'La misura attesa.'],
    ['Scritta in maiuscoletto', 'La parte della forma: quartina, ripresa, congedo.'] ] },
  { id: 'miniature', titolo: 'Le miniature', intro: 'Tutte le pagine a colpo d’occhio.', comandi: [
    ['Una pagina', 'La apre.'],
    ['Seleziona', 'Attiva la scelta multipla.'],
    ['Tutte · Le bianche · Nessuna', 'Scorciatoie di selezione.'],
    ['◀ Sposta · Sposta ▶', 'Con una sola pagina scelta, ne cambia la posizione.'],
    ['Silloge…', 'Raccoglie le pagine scelte in una silloge, o le toglie.'],
    ['Elimina', 'Chiede conferma con un secondo tocco; poi «Annulla» le riporta indietro.'],
    ['Nomi in alto', 'Filtrano per silloge.'],
    ['Cestino', 'Le pagine eliminate, da riprendere.'] ] },
  { id: 'stesure', titolo: 'Le stesure', intro: 'La pagina conserva il suo stato quando riprendi a scrivere dopo una pausa.', comandi: [
    ['Fissa la stesura attuale', 'Conserva lo stato di adesso.'],
    ['Una stesura', 'La mostra; «Ripristina» la rimette sulla pagina e conserva quella sostituita.'],
    ['Varianti in sospeso', 'Versi tenuti da parte il cui verso d’origine non c’è più.'] ] },
  { id: 'taccuino', titolo: 'Il taccuino', intro: 'Per ciò che arriva quando non hai tempo di aprire una pagina.', comandi: [
    ['Appunta', 'Salva il testo scritto nel campo.'],
    ['Un appunto', 'Lo porta in fondo alla pagina aperta.'],
    ['×', 'Elimina l’appunto.'],
    ['Da una foto', 'Con il modello acceso: una visione in prosa e parole da una fotografia.'] ] },
  { id: 'esporta', titolo: 'Esportare', intro: 'La poesia, la sua silloge o tutto il quaderno.', comandi: [
    ['Testo', 'Un file di solo testo.'],
    ['Word', 'Garamond, A4, una poesia per pagina.'],
    ['Stampa o PDF', 'Apre la stampa del dispositivo, da cui si salva in PDF.'],
    ['Immagine da condividere', 'La poesia come cartolina in Garamond.'],
    ['Copia di sicurezza', 'Tutto il quaderno in un file da reimportare.'],
    ['Ripristina', 'Rilegge una copia di sicurezza senza toccare ciò che c’è.'] ] },
  { id: 'impostazioni', titolo: 'Le impostazioni', intro: 'Aspetto, sincronia, modello linguistico, versione.', comandi: [
    ['Come il dispositivo · Chiaro · Scuro', 'Il tema della pagina.'],
    ['Foglio bianco · Foglio a righe', 'Le righe del quaderno, per chi le preferisce.'],
    ['Accedi con Google', 'Sincronizza il quaderno tra i tuoi dispositivi. L’accesso va fatto su ciascun dispositivo: finché manca, un punto rosso segna la voce Altro.'],
    ['Sincronizza ora', 'Rimanda subito ciò che non è ancora partito e mostra lo stato.'],
    ['Chiave e modello', 'Accendono lettore critico e descrittore da foto; la chiave resta su questo dispositivo.'],
    ['Spegni · Dimentica la chiave', 'Spengono il modello o cancellano la chiave.'],
    ['Verifica aggiornamenti', 'Confronta la versione che gira con quella pubblicata; «Aggiorna ora» compare se serve.'] ] },
  { id: 'pieno', titolo: 'Schermo pieno', intro: 'Per scrivere senza nient’altro che il testo: la strofa in cui stai lavorando resta in piena luce, le altre arretrano.', comandi: [
    ['×', 'Esce. Vale anche il tasto Esc.'],
    ['Dito a destra o a sinistra', 'Sfoglia le pagine.'] ] },
];
