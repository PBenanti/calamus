// Manuale di poetica: testo dentro l'app, caricato solo quando lo si apre.
// Gli esempi sono di autori in pubblico dominio. I pulsanti data-modello aprono il modello corrispondente.
export interface Capitolo { id: string; titolo: string; sommario: string; html: string }
const es = (versi: string, fonte: string) => `<blockquote class="es">${versi.split('\n').join('<br>')}<cite>${fonte}</cite></blockquote>`;
const modello = (id: string, nome: string) => `<p><button class="bordo" data-modello="${id}">Apri il modello: ${nome}</button></p>`;

export const CAPITOLI: Capitolo[] = [
  { id: 'verso', titolo: 'Che cos’è un verso', sommario: 'Sillabe metriche, accenti, incontri di vocali', html: `
<p>Un verso è una riga di parole che finisce dove decide chi scrive e non dove finisce il margine. Tutto il resto, misure, rime, strofe, discende da questa decisione: andando a capo si impone al lettore una pausa che la sintassi da sola non chiederebbe, e in quella pausa la parola che chiude il verso pesa più delle altre.</p>
<p>Il verso italiano si misura contando le sillabe e guardando dove cadono gli accenti. Le sillabe che contano sono però quelle metriche, che non coincidono con quelle della grammatica, perché le vocali che si incontrano possono fondersi o restare distinte.</p>
<h4>Quando due parole si toccano</h4>
<p>Se una parola finisce per vocale e la successiva comincia per vocale, di norma le due vocali contano come una sillaba sola: è la <b>sinalefe</b>. Il primo verso del Canzoniere ne ha due.</p>
${es('Voi ch’ascoltate‿in rime sparse‿il suono', 'Petrarca, Canzoniere, 1')}
<p>Il caso contrario, più raro, è la <b>dialefe</b>: le due vocali restano separate, quasi sempre perché una delle due porta un accento forte.</p>
${es('Tant’era pien di sonno | a quel punto', 'Dante, Inferno, I, 11')}
<h4>Dentro la parola</h4>
<p>Due vocali vicine nella stessa parola possono contare per una sillaba anche quando la grammatica ne vede due (<b>sineresi</b>: «Beatrice» detto in tre sillabe), oppure per due quando l’uso ne sente una (<b>dieresi</b>). La dieresi si segna con due puntini, e Calamus la rispetta se la scrivi.</p>
${es('la somma sapïenza e ’l primo amore', 'Dante, Inferno, III, 6')}
<h4>Dove finisce il conto</h4>
<p>Il nome del verso dipende dall’ultimo accento. Un endecasillabo ha l’ultimo accento sulla decima sillaba; dopo ne viene di solito una sola, perché in italiano quasi tutte le parole sono piane. Se il verso chiude con una parola tronca le sillabe sono dieci, se chiude con una sdrucciola sono dodici, e il verso resta un endecasillabo. Lo stesso vale per ogni misura.</p>
${es('né ti risveglia amor', 'Carducci, Pianto antico: settenario tronco, sei sillabe')}
${es('Ei fu. Siccome immobile', 'Manzoni, Il cinque maggio: settenario sdrucciolo, otto sillabe')}
<p>In Calamus il numero a margine di ogni verso è questo conto; toccandolo si vedono le sillabe, gli accenti e gli incontri di vocali, che puoi separare o riunire.</p>` },

  { id: 'misure', titolo: 'Le misure', sommario: 'Dal quinario all’endecasillabo, e il loro passo', html: `
<p>I versi italiani si dividono in due famiglie. Quelli con un numero pari di sillabe (senario, ottonario, decasillabo) hanno accenti in posizioni quasi fisse e un passo cantilenante, da canzone o da marcia. Quelli dispari (quinario, settenario, novenario, endecasillabo) lasciano più libertà agli accenti e reggono il discorso lungo. Su settenario ed endecasillabo poggia quasi tutta la lirica italiana.</p>
<table class="tavola"><tr><th>Verso</th><th>Ultimo accento</th><th>Carattere</th></tr>
<tr><td>Quinario</td><td>4ª</td><td>Breve, spesso in coppia o in chiusa di strofa</td></tr>
<tr><td>Senario</td><td>5ª</td><td>Accenti su 2ª e 5ª: ritmo battuto</td></tr>
<tr><td>Settenario</td><td>6ª</td><td>Agile, accenti interni liberi; compagno naturale dell’endecasillabo</td></tr>
<tr><td>Ottonario</td><td>7ª</td><td>Accenti su 3ª e 7ª: il verso dei canti e delle ballate popolari</td></tr>
<tr><td>Novenario</td><td>8ª</td><td>Accenti su 2ª, 5ª e 8ª: un’onda regolare, cara a Pascoli</td></tr>
<tr><td>Decasillabo</td><td>9ª</td><td>Accenti su 3ª, 6ª e 9ª: passo di marcia</td></tr>
<tr><td>Endecasillabo</td><td>10ª</td><td>Il più vario: regge il racconto, il ragionamento, il canto</td></tr></table>
${es('Quant’è bella giovinezza', 'Lorenzo de’ Medici: ottonario')}
${es('Dov’era la luna? ché il cielo', 'Pascoli, L’assiuolo: novenario')}
${es('S’ode a destra uno squillo di tromba', 'Manzoni, Il conte di Carmagnola: decasillabo')}
${es('Silvia, rimembri ancora', 'Leopardi, A Silvia: settenario')}
<h4>L’endecasillabo</h4>
<p>Oltre all’accento fisso sulla decima, l’endecasillabo ne vuole uno forte sulla quarta o sulla sesta. Nel primo caso si dice <i>a minore</i>: il verso si apre con un passo breve e poi si distende. Nel secondo si dice <i>a maiore</i>: parte largo e chiude stretto. Alternare i due tipi è ciò che impedisce a una serie di endecasillabi di diventare una nenia.</p>
${es('Nel mezzo del cammìn di nostra vìta', 'Dante, Inferno, I, 1: a maiore, accenti di 6ª e 10ª')}
${es('Voi ch’ascoltàte in rime spàrse il suòno', 'Petrarca: a minore, accenti di 4ª, 8ª e 10ª')}
<p>Un endecasillabo con accenti di quarta e settima suona diverso, più cantabile e più raro: Dante lo usa, Petrarca lo evita. Se un tuo verso conta undici sillabe ma «non gira», quasi sempre il motivo sta lì: guarda nella scansione dove cadono gli accenti.</p>
<h4>Versi sciolti</h4>
<p>Gli endecasillabi senza rima si chiamano sciolti. Sono il verso dei Sepolcri di Foscolo e degli idilli di Leopardi: tolta la rima, il ritmo deve reggersi su accenti e inarcature.</p>` },

  { id: 'rima', titolo: 'La rima e i suoi parenti', sommario: 'Rime, assonanze, consonanze, e come disporle', html: `
<p>Due parole rimano quando sono uguali dalla vocale accentata in poi: <i>amóre</i> e <i>dolóre</i>, <i>vìta</i> e <i>smarrìta</i>. La rima lega due versi a distanza e fa attendere il secondo; per questo una rima prevedibile delude, e una rima tra parole lontane per senso o per categoria (un nome con un verbo, una parola comune con una rara) dà il piccolo urto che la rende viva.</p>
<h4>Le disposizioni</h4>
<table class="tavola"><tr><th>Nome</th><th>Schema</th><th>Dove si trova</th></tr>
<tr><td>Baciata</td><td>AA BB</td><td>Distici, chiuse di ottava</td></tr>
<tr><td>Alternata</td><td>ABAB</td><td>Quartine, ottava, sesta rima</td></tr>
<tr><td>Incrociata</td><td>ABBA</td><td>Quartine del sonetto</td></tr>
<tr><td>Incatenata</td><td>ABA BCB CDC</td><td>Terzine dantesche</td></tr>
<tr><td>Ripetuta</td><td>ABC ABC</td><td>Terzine del sonetto, piedi della canzone</td></tr></table>
<p>La rima può anche cadere dentro il verso (rima <b>al mezzo</b>), legando la fine di un verso alla metà del successivo.</p>
<h4>Rime imperfette</h4>
<p>Nell’<b>assonanza</b> coincidono le vocali e cambiano le consonanti (<i>sole</i> e <i>amore</i>); nella <b>consonanza</b> il contrario (<i>amore</i> e <i>amaro</i>). La poesia del Novecento le ha preferite alla rima piena perché legano i versi senza chiuderli: l’orecchio sente una parentela.</p>
<h4>Avvertenze di mestiere</h4>
<p>Le rime facili sono quelle grammaticali: due infiniti in <i>-are</i>, due participi in <i>-ato</i>, due avverbi in <i>-mente</i>. Rimano per desinenza, e il lettore lo sente. Diffida anche della parola messa in fondo al verso solo perché rima: se per arrivarci hai dovuto torcere la frase, la rima sta comandando.</p>
<p>In Calamus le parole in rima prendono lo stesso colore, e dalla scheda di una parola o dalla scansione di un verso si apre il rimario, con rime, assonanze e consonanze.</p>` },

  { id: 'forme', titolo: 'Le strofe e le forme', sommario: 'Sonetto, terzina, ottava, canzone, ballata, sestina, haiku', html: `
<p>Una forma chiusa è un contratto: fissa quanti versi, di che misura, con quali rime. Più che mettere ordine in ciò che si è già pensato, fa trovare ciò che senza il vincolo non si sarebbe cercato. Chi deve chiudere una quartina su una rima data finisce per scrivere una cosa che non aveva in mente, ed è spesso la migliore.</p>
<h4>Sonetto</h4>
<p>Quattordici endecasillabi in due quartine e due terzine. Nasce alla corte di Federico II con Giacomo da Lentini e da otto secoli è la forma breve per eccellenza. La sua forza è nella svolta: le quartine pongono una situazione, le terzine la rovesciano o la sciolgono. Un sonetto che dice la stessa cosa per quattordici versi ha sprecato la forma.</p>
${modello('sonetto', 'sonetto')}
<h4>Terzine dantesche</h4>
<p>Terzine di endecasillabi in cui il verso centrale di ognuna dà la rima alla successiva. La catena non si chiude mai, e per questo è la forma del racconto lungo: ogni terzina consegna qualcosa alla seguente.</p>
${modello('terzine', 'terzine dantesche')}
<h4>Ottava e sesta rima</h4>
<p>L’ottava (ABABABCC) è la strofa dei poemi cavallereschi, da Boccaccio ad Ariosto e Tasso: sei versi che avanzano e un distico che chiude, spesso con una punta d’ironia. La sesta rima ne è la sorella minore.</p>
${modello('ottava', 'ottava')}
<h4>Canzone</h4>
<p>La forma più alta della lirica antica: stanze tutte uguali, di endecasillabi e settenari, divise in una fronte e una sirma, chiuse da un congedo più breve. Petrarca ne fissa il modello. Leopardi la scioglie: nella sua canzone libera endecasillabi e settenari si alternano senza schema fisso e la rima torna quando serve. <i>A Silvia</i> è scritta così.</p>
<h4>Ballata</h4>
<p>Nata per il canto e la danza, si apre con una ripresa, cioè un ritornello, e prosegue con stanze il cui ultimo verso torna sempre alla rima della ripresa. È una forma circolare: qualunque strada prenda, la stanza torna a casa.</p>
${modello('ballata', 'ballata')}
<h4>Sestina lirica</h4>
<p>Sei strofe di sei versi senza rima, in cui le stesse sei parole chiudono i versi di ogni strofa in un ordine che ruota. La inventa il trovatore Arnaut Daniel, la porta in italiano Dante. È una forma ossessiva, adatta a ciò che non si riesce a smettere di pensare.</p>
${modello('sestina', 'sestina lirica')}
<h4>Madrigale e ode</h4>
<p>Il madrigale è un componimento breve, in origine di due o tre terzine seguite da uno o due distici, legato alla musica. L’ode è una lirica in strofe brevi e regolari, di tono elevato: Parini e Manzoni ne sono i maestri italiani.</p>
<h4>Haiku</h4>
<p>Tre versi di cinque, sette e cinque sillabe, senza rima e senza titolo. In giapponese il conto si fa su unità più brevi delle nostre sillabe, quindi l’haiku italiano è un adattamento. Più del conto importa il procedimento: due immagini accostate senza spiegare il legame, un riferimento alla stagione, nessun commento.</p>
${modello('haiku', 'haiku')}` },

  { id: 'libero', titolo: 'Il verso libero', sommario: 'Senza misura fissa, non senza regole', html: `
<p>Tra la fine dell’Ottocento e i primi del Novecento i poeti italiani smettono di sentire come obbligatorie la misura fissa e la rima. Il verso libero nasce allora, e da allora è la condizione normale di chi scrive. Tolta la misura resta l’a capo, e ogni a capo chiede una ragione.</p>
${es('Taci. Su le soglie\ndel bosco non odo\nparole che dici\numane;', 'D’Annunzio, La pioggia nel pineto')}
<p>Qui nessun verso ha la misura del precedente, eppure l’orecchio riconosce il passo: versi brevi, accenti ravvicinati, e quell’«umane» isolato in fondo, che l’a capo carica di tutto il peso.</p>
<h4>Dove andare a capo</h4>
<p>Il verso può finire dove la voce si fermerebbe, ed è il criterio del respiro. Può finire dove una pausa cambia il significato di ciò che precede o di ciò che segue. E poiché la parola in fine di verso e quella in principio del successivo sono le più esposte, si va a capo anche per mettere lì le parole che lo meritano. Un verso che finisce su «che», «di» o «e» deve avere una ragione precisa per farlo.</p>
<h4>L’inarcatura</h4>
<p>Quando la frase scavalca la fine del verso si ha un’inarcatura, o <i>enjambement</i>. Più stretto è il legame spezzato, aggettivo e nome o verbo e oggetto, più forte l’effetto: la voce è sospesa e la parola rimandata arriva con più forza.</p>
${es('interminati\nspazi di là da quella, e sovrumani\nsilenzi, e profondissima quiete', 'Leopardi, L’infinito')}
<p>Gli aggettivi restano in bilico in fine di verso e i nomi cadono all’inizio del successivo: lo sguardo, come il pensiero, deve sporgersi oltre il limite per trovarli.</p>
<h4>Il metro che resta</h4>
<p>Anche nel verso libero l’orecchio italiano riconosce endecasillabi e settenari quando passano. Molti versi liberi sono fatti di queste misure nascoste, spezzate o sommate. Calamus continua a contare le sillabe anche quando non scegli una forma, perché tu sappia che cosa sta facendo il tuo orecchio.</p>
<p>Conta infine il bianco. Una riga vuota è una pausa lunga, un rientro è un’esitazione, un verso isolato è un grido o un sussurro. Sulla pagina lo spazio fa parte del testo.</p>` },

  { id: 'figure', titolo: 'Le figure', sommario: 'Di suono, di ordine, di senso', html: `
<p>Le figure sono i modi in cui la lingua, messa sotto pressione, dice più di quanto direbbe in prosa; chi le tratta come ornamenti da aggiungere a un pensiero già fatto le usa male. Conoscerne i nomi serve soprattutto a rileggere: a capire perché un verso funziona e un altro no.</p>
<h4>Figure di suono</h4>
<p>L’<b>allitterazione</b> ripete un suono in parole vicine, e il suono ripetuto finisce per significare.</p>
${es('di me medesmo meco mi vergogno', 'Petrarca, Canzoniere, 1')}
<p>L’<b>onomatopea</b> imita un rumore con i suoni della parola.</p>
${es('un breve gre gre di ranelle', 'Pascoli, La mia sera')}
<h4>Figure di ordine</h4>
<p>L’<b>anafora</b> ripete la stessa parola all’inizio di versi successivi, e batte come un martello.</p>
${es('Per me si va ne la città dolente,\nper me si va ne l’etterno dolore,\nper me si va tra la perduta gente.', 'Dante, Inferno, III, 1-3')}
<p>Il <b>chiasmo</b> dispone quattro elementi a specchio, il primo con il quarto e il secondo con il terzo.</p>
${es('Le donne, i cavallier, l’arme, gli amori', 'Ariosto, Orlando furioso, I, 1')}
<p>L’<b>iperbato</b> separa parole che la sintassi vorrebbe unite, e l’<b>anastrofe</b> ne inverte l’ordine. Usate per necessità di rima invecchiano il verso; usate per mettere una parola dove pesa di più sono uno strumento di precisione.</p>
<h4>Figure di senso</h4>
<p>La <b>similitudine</b> accosta due cose dichiarando il confronto.</p>
${es('Come d’autunno si levan le foglie\nl’una appresso de l’altra', 'Dante, Inferno, III, 112-113')}
<p>La <b>metafora</b> toglie il «come» e dice una cosa con il nome di un’altra. La <b>metonimia</b> nomina una cosa attraverso ciò che le sta accanto: il bicchiere per il vino, il ferro per la spada.</p>
<p>La <b>sinestesia</b> scambia i sensi tra loro.</p>
${es('voci di tenebra azzurra', 'Pascoli, La mia sera')}
<p>L’<b>ossimoro</b> tiene insieme due termini che si contraddicono.</p>
${es('o viva morte, o dilettoso male', 'Petrarca, Canzoniere, 132')}
<p>La poesia moderna usa spesso l’<b>analogia</b>, una metafora a cui è stato tolto ogni ponte logico: due immagini accostate, e al lettore il compito di sentire che cosa le lega.</p>
<p>Una prova utile su ogni figura: se la togli e il verso dice la stessa cosa, era decorazione.</p>` },

  { id: 'scrivere', titolo: 'Scrivere e riscrivere', sommario: 'Pratiche di lavoro, dal primo appunto all’ultima stesura', html: `
<p>Nessun manuale insegna a scrivere una poesia. Può però descrivere come lavorano quelli che ne scrivono, e i loro modi si somigliano più di quanto si creda.</p>
<h4>Partire da una cosa</h4>
<p>Le poesie che reggono partono quasi sempre da una cosa vista o toccata, di rado da un’idea. «Solitudine» è un’idea; un cappotto rimasto appeso nell’ingresso è una cosa, e porta con sé la solitudine senza nominarla. Eliot chiamava questo procedimento correlativo oggettivo: una serie di oggetti, una situazione, che siano la formula di un’emozione. Pound, negli stessi anni, lo riduceva a due precetti: trattare direttamente la cosa, e non usare nessuna parola che non serva.</p>
<p>Per questo il taccuino viene prima della pagina. Annota ciò che vedi con il suo nome esatto, il nome dell’albero, del tessuto, dell’attrezzo, e lascia stare ciò che provi: quello arriverà da solo quando le cose saranno al loro posto.</p>
<h4>Il preciso e il vago</h4>
<p>Leopardi annota nello Zibaldone che parole come «lontano» e «antico» sono poeticissime perché destano idee vaste e indefinite. Le due indicazioni stanno insieme: il vago funziona quando poggia su un particolare esatto. Nell’<i>Infinito</i> c’è una siepe, quella siepe, ed è perché la siepe è precisa che gli spazi oltre di essa possono essere interminati.</p>
<h4>La prima stesura</h4>
<p>Scrivila in fretta e senza giudicare. In questa fase serve materia. Non fermarti a cercare la parola giusta: metti quella che viene e segnala, torni dopo. In Calamus puoi toccare una parola e tenerne da parte le alternative senza decidere subito.</p>
<h4>La revisione</h4>
<p>Qui comincia il lavoro vero, e consiste per lo più nel togliere. Togli il primo verso e guarda se la poesia comincia meglio dal secondo: accade spesso, perché il primo serviva a te per avviarti. Togli l’ultimo se spiega ciò che la poesia aveva già fatto capire. Togli gli aggettivi che ripetono ciò che il nome dice già, e gli avverbi quasi tutti. Diffida dei versi di cui sei più fiero: sono i più difficili da giudicare.</p>
<p>Cerca le parole stanche: cuore, anima, infinito, silenzio, luce. Non sono vietate, ma ognuna ha già lavorato in migliaia di poesie e arriva consumata; se la usi, deve fare qualcosa che non ha ancora fatto.</p>
<h4>L’orecchio</h4>
<p>Leggi ad alta voce ogni stesura. Dove inciampi, il verso inciampa. Dove ti manca il fiato, il verso è troppo lungo o l’a capo è nel punto sbagliato. Dove la voce accelera da sola, hai trovato il ritmo. Poi fattela leggere da una voce che non è la tua, anche quella del dispositivo: ascoltare il proprio testo senza la propria intonazione mostra che cosa c’è davvero sulla pagina.</p>
<h4>Il tempo</h4>
<p>Lascia riposare. Una poesia riletta dopo una settimana mostra difetti che il giorno stesso erano invisibili; per questo Calamus conserva le stesure e ti lascia tornare indietro. Valéry diceva che una poesia non si finisce mai, la si abbandona soltanto.</p>
<h4>Il vincolo</h4>
<p>Quando non viene nulla, datti una regola: un sonetto, una serie di settenari, una poesia senza aggettivi, sette versi che cominciano con la stessa parola. Il vincolo sposta l’attenzione dal «che cosa dico» al «come lo faccio stare», e nel frattempo il che cosa arriva.</p>
<h4>Leggere</h4>
<p>Si impara a scrivere versi leggendone, a voce alta e a memoria. Copiare a mano una poesia che ami, contarne le sillabe, guardare dove va a capo e chiedersi perché lì, è l’esercizio più antico e resta il migliore.</p>` },

  { id: 'letture', titolo: 'Letture', sommario: 'I libri di riferimento e le fonti di questo manuale', html: `
<p>Questo manuale è una sintesi di lavoro. Per la metrica segue l’impostazione dei manuali universitari italiani; per le pratiche di scrittura raccoglie indicazioni ricorrenti nei poeti che hanno riflettuto sul proprio mestiere. Chi vuole andare a fondo ha a disposizione alcuni testi di riferimento.</p>
<p><b>Sulla metrica.</b> Pietro G. Beltrami, <i>La metrica italiana</i> e, più agile, <i>Gli strumenti della poesia. Guida alla metrica italiana</i> (il Mulino). Aldo Menichetti, <i>Metrica italiana. Fondamenti metrici, prosodia, rima</i> (Antenore), il trattato più completo. Paolo Giovannetti e Gianfranca Lavezzi, <i>La metrica italiana contemporanea</i> (Carocci), per il Novecento e il verso libero.</p>
<p><b>Sul verso libero.</b> Elena Coppo, <i>La nascita del verso libero fra Italia e Francia</i> (Padova University Press, 2023), <a href="https://www.padovauniversitypress.it/system/files/download-count/attachments/2023-09/9788869382963.pdf" target="_blank" rel="noopener">disponibile ad accesso aperto</a>.</p>
<p><b>In rete.</b> L’<a href="https://www.dilass.unich.it/sites/st06/files/metrica_compendio_studenti.pdf" target="_blank" rel="noopener">avviamento alla metrica italiana</a> di Balbo, Badolato e Bianconi, chiaro e ricco di esempi.</p>
<p><b>Sul mestiere.</b> Lo <i>Zibaldone</i> di Leopardi, per le pagine sul vago e l’indefinito. Di Ezra Pound, <i>A Few Don’ts by an Imagiste</i> (1913). Di T. S. Eliot, il saggio su Amleto del 1919, dove compare il correlativo oggettivo. Di Edgar Allan Poe, <i>La filosofia della composizione</i> (1846), sul lavoro a tavolino che sta dietro una poesia.</p>
<p>Gli esempi citati sono di autori in pubblico dominio. Le scansioni metriche sono quelle correnti nei manuali; dove la tradizione discute, come per alcune dieresi, è indicata la lettura più comune.</p>` },
];
