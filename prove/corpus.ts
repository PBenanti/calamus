// Versi di pubblico dominio con misura nota, per il collaudo del motore metrico.
export const CORPUS: { titolo: string; misura: number | number[]; versi: string }[] = [
  { titolo: 'Dante, Inferno I, 1-12', misura: 11, versi: `Nel mezzo del cammin di nostra vita
mi ritrovai per una selva oscura,
ché la diritta via era smarrita.
Ahi quanto a dir qual era è cosa dura
esta selva selvaggia e aspra e forte
che nel pensier rinova la paura!
Tant'è amara che poco è più morte;
ma per trattar del ben ch'i' vi trovai,
dirò de l'altre cose ch'i' v'ho scorte.
Io non so ben ridir com'i' v'intrai,
tant'era pien di sonno a quel punto
che la verace via abbandonai.` },
  { titolo: 'Petrarca, Canzoniere 1', misura: 11, versi: `Voi ch'ascoltate in rime sparse il suono
di quei sospiri ond'io nudriva 'l core
in sul mio primo giovenile errore
quand'era in parte altr'uom da quel ch'i' sono,
del vario stile in ch'io piango et ragiono
fra le vane speranze e 'l van dolore,
ove sia chi per prova intenda amore,
spero trovar pietà, nonché perdono.
Ma ben veggio or sì come al popol tutto
favola fui gran tempo, onde sovente
di me medesmo meco mi vergogno;
et del mio vaneggiar vergogna è 'l frutto,
e 'l pentersi, e 'l conoscer chiaramente
che quanto piace al mondo è breve sogno.` },
  { titolo: 'Leopardi, L\'infinito', misura: 11, versi: `Sempre caro mi fu quest'ermo colle,
e questa siepe, che da tanta parte
dell'ultimo orizzonte il guardo esclude.
Ma sedendo e mirando, interminati
spazi di là da quella, e sovrumani
silenzi, e profondissima quiete
io nel pensier mi fingo; ove per poco
il cor non si spaura. E come il vento
odo stormir tra queste piante, io quello
infinito silenzio a questa voce
vo comparando: e mi sovvien l'eterno,
e le morte stagioni, e la presente
e viva, e il suon di lei. Così tra questa
immensità s'annega il pensier mio:
e il naufragar m'è dolce in questo mare.` },
  { titolo: 'Foscolo, Alla sera', misura: 11, versi: `Forse perché della fatal quiete
tu sei l'immago a me sì cara vieni
o Sera! E quando ti corteggian liete
le nubi estive e i zeffiri sereni,
e quando dal nevoso aere inquiete
tenebre e lunghe all'universo meni
sempre scendi invocata, e le secrete
vie del mio cor soavemente tieni.
Vagar mi fai co' miei pensier su l'orme
che vanno al nulla eterno; e intanto fugge
questo reo tempo, e van con lui le torme
delle cure onde meco egli si strugge;
e mentre io guardo la tua pace, dorme
quello spirto guerrier ch'entro mi rugge.` },
  { titolo: 'Foscolo, A Zacinto', misura: 11, versi: `Né più mai toccherò le sacre sponde
ove il mio corpo fanciulletto giacque,
Zacinto mia, che te specchi nell'onde
del greco mar da cui vergine nacque
Venere, e fea quelle isole feconde
col suo primo sorriso, onde non tacque
le tue limpide nubi e le tue fronde
l'inclito verso di colui che l'acque
cantò fatali, ed il diverso esiglio
per cui bello di fama e di sventura
baciò la sua petrosa Itaca Ulisse.
Tu non altro che il canto avrai del figlio,
o materna mia terra; a noi prescrisse
il fato illacrimata sepoltura.` },
  { titolo: 'Carducci, Pianto antico', misura: 7, versi: `L'albero a cui tendevi
la pargoletta mano,
il verde melograno
da' bei vermigli fior,
nel muto orto solingo
rinverdì tutto or ora,
e giugno lo ristora
di luce e di calor.
Tu fior de la mia pianta
percossa e inaridita,
tu de l'inutil vita
estremo unico fior,
sei ne la terra fredda,
sei ne la terra negra;
né il sol più ti rallegra
né ti risveglia amor.` },
  { titolo: 'Pascoli, Lavandare', misura: 11, versi: `Nel campo mezzo grigio e mezzo nero
resta un aratro senza buoi, che pare
dimenticato, tra il vapor leggero.
E cadenzato dalla gora viene
lo sciabordare delle lavandare
con tonfi spessi e lunghe cantilene:
Il vento soffia e nevica la frasca,
e tu non torni ancora al tuo paese!
quando partisti, come son rimasta!
come l'aratro in mezzo alla maggese.` },
];

// Secondo gruppo, mai usato per mettere a punto le regole: misura la tenuta su versi nuovi.
export const CONTROLLO: typeof CORPUS = [
  { titolo: 'Leopardi, Alla luna', misura: 11, versi: `O graziosa luna, io mi rammento
che, or volge l'anno, sovra questo colle
io venia pien d'angoscia a rimirarti:
e tu pendevi allor su quella selva
siccome or fai, che tutta la rischiari.
Ma nebuloso e tremulo dal pianto
che mi sorgea sul ciglio, alle mie luci
il tuo volto apparia, che travagliosa
era mia vita: ed è, né cangia stile,
o mia diletta luna. E pur mi giova
la ricordanza, e il noverar l'etate
del mio dolore. Oh come grato occorre
nel tempo giovanil, quando ancor lungo
la speme e breve ha la memoria il corso,
il rimembrar delle passate cose,
ancor che triste, e che l'affanno duri!` },
  { titolo: 'Petrarca, Canzoniere 35', misura: 11, versi: `Solo et pensoso i più deserti campi
vo mesurando a passi tardi et lenti,
et gli occhi porto per fuggire intenti
ove vestigio human l'arena stampi.
Altro schermo non trovo che mi scampi
dal manifesto accorger de le genti,
perché negli atti d'alegrezza spenti
di fuor si legge com'io dentro avampi:
sì ch'io mi credo omai che monti et piagge
et fiumi et selve sappian di che tempre
sia la mia vita, ch'è celata altrui.
Ma pur sì aspre vie né sì selvagge
cercar non so ch'Amor non venga sempre
ragionando con meco, et io co llui.` },
  { titolo: 'Carducci, San Martino', misura: 7, versi: `La nebbia a gl'irti colli
piovigginando sale,
e sotto il maestrale
urla e biancheggia il mar;
ma per le vie del borgo
dal ribollir de' tini
va l'aspro odor de i vini
l'anime a rallegrar.
Gira su' ceppi accesi
lo spiedo scoppiettando:
sta il cacciator fischiando
su l'uscio a rimirar
tra le rossastre nubi
stormi d'uccelli neri,
com'esuli pensieri,
nel vespero migrar.` },
  { titolo: 'Dante, Inferno III, 1-9', misura: 11, versi: `Per me si va ne la città dolente,
per me si va ne l'etterno dolore,
per me si va tra la perduta gente.
Giustizia mosse il mio alto fattore;
fecemi la divina podestate,
la somma sapienza e 'l primo amore.
Dinanzi a me non fuor cose create
se non etterne, e io etterno duro.
Lasciate ogne speranza, voi ch'intrate.` },
];
