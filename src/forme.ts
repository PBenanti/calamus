// Guide delle forme chiuse: confrontano la poesia con la forma scelta e dicono che cosa manca o eccede.
// Non impediscono mai di scrivere.

export interface Verso { riga: number; misura: number; rima: string; parola: string }
export interface Esito { sintesi: string; inRegola: boolean; note: string[]; righe: Set<number> }
export interface Forma {
  id: string; nome: string; descrizione: string;
  strofe?: number[];            // forma di lunghezza fissa: versi per strofa
  strofa?: number;              // forma a strofe ripetute: versi di ogni strofa
  misure?: number | number[];   // misura di tutti i versi, o di ciascun verso della strofa
  schemi?: string[];            // schemi ammessi: dell'intera poesia se fissa, di ogni strofa se ripetuta
  speciale?: 'terzarima' | 'sestina' | 'ballata';
}

const TERZINE = ['CDCDCD', 'CDECDE', 'CDEDCE', 'CDECED', 'CDCCDC', 'CDEEDC', 'CDEDEC'];
/** Un gruppo di versi del modello: una strofa o una sua parte, con rima e misura attese per ogni verso. */
export interface Gruppo { parte?: string; versi: [rima: string, misura: string][] }
const E = 'endecasillabo', S = 'endecasillabo o settenario';
const gruppo = (parte: string, schema: string, misura = E): Gruppo => ({ parte, versi: [...schema].map(l => [l, misura]) });
const TRACCE: Record<string, Gruppo[]> = {
  sonetto: [gruppo('prima quartina', 'ABBA'), gruppo('seconda quartina', 'ABBA'), gruppo('prima terzina', 'CDC'), gruppo('seconda terzina', 'DCD')],
  ottava: [gruppo('ottava', 'ABABABCC')],
  sestarima: [gruppo('sestina', 'ABABCC')],
  sestina: [['1', '2', '3', '4', '5', '6'], ['6', '1', '5', '2', '4', '3'], ['3', '6', '4', '1', '2', '5'], ['5', '3', '2', '6', '1', '4'], ['4', '5', '1', '3', '6', '2'], ['2', '4', '6', '5', '3', '1']]
    .map((o, i) => ({ parte: `${i + 1}ª strofa`, versi: o.map(n => [`parola ${n}`, E] as [string, string]) }))
    .concat([{ parte: 'congedo', versi: [['parole 1 e 2', E], ['parole 3 e 4', E], ['parole 5 e 6', E]] }]),
  ballata: [gruppo('ripresa', 'XX', S), { parte: 'stanza: due piedi e volta', versi: [['A', S], ['B', S], ['A', S], ['B', S], ['B', S], ['X', S]] }],
  quartine: [gruppo('quartina', 'ABAB', 'misura a scelta')],
  distici: [gruppo('distico', 'AA', 'misura a scelta')],
  haiku: [{ versi: [['—', 'quinario'], ['—', 'settenario'], ['—', 'quinario']] }],
};
/** Il gruppo atteso per la strofa numero k (da zero) della forma; undefined se la forma è finita. */
export function tracciaDi(forma: Forma, k: number): Gruppo | undefined {
  const L = (n: number) => String.fromCharCode(65 + (n % 26));
  if (forma.speciale === 'terzarima') return { parte: k === 0 ? 'terzine a rima incatenata' : undefined, versi: [[L(k), E], [L(k + 1), E], [L(k), E]] };
  const t = TRACCE[forma.id]; if (!t) return undefined;
  if (forma.speciale === 'ballata') return k === 0 ? t[0] : t[1];
  return forma.strofe ? t[k] : t[0];
}
/** Che cosa resta da scrivere: i versi mancanti della strofa in corso e le strofe che seguono. */
export function tracciaRestante(forma: Forma, testo: string): { gruppi: Gruppo[]; stacco: boolean; nota?: string } {
  let k = 0, j = 0;
  for (const riga of testo.replace(/\n$/, '').split('\n')) { if (riga.trim()) j++; else if (j > 0) { k++; j = 0; } }   // un solo a capo finale è il verso che si sta per scrivere
  const gruppi: Gruppo[] = []; const corrente = tracciaDi(forma, k);
  const resto = corrente ? corrente.versi.slice(j) : [];
  if (resto.length) gruppi.push({ parte: j === 0 ? corrente!.parte : undefined, versi: resto });
  if (forma.strofe) for (let i = k + 1; tracciaDi(forma, i); i++) gruppi.push(tracciaDi(forma, i)!);
  else if (!resto.length || forma.speciale === 'ballata' && k === 0) { const s = tracciaDi(forma, k + 1); if (s) gruppi.push(s); }
  const nota = forma.id === 'sonetto' ? 'Le quartine possono essere anche ABAB ABAB; le terzine anche CDE CDE o CDE DCE.'
    : forma.speciale === 'terzarima' ? 'Si chiude con un verso isolato, in rima con il centrale dell’ultima terzina.'
    : forma.speciale === 'ballata' ? 'La ripresa può avere da uno a quattro versi: piedi e volta si adattano.' : !forma.strofe ? 'La strofa si ripete quante volte vuoi.' : undefined;
  return { gruppi, stacco: j > 0 && !resto.length, nota };
}
/** Il modello intero, per la pagina dei modelli. */
export function tracciaIntera(forma: Forma): Gruppo[] {
  if (forma.strofe) return forma.strofe.map((_, i) => tracciaDi(forma, i)!).filter(Boolean);
  return [0, 1, 2].slice(0, forma.speciale === 'terzarima' ? 3 : 2).map(i => tracciaDi(forma, i)!).filter(Boolean);
}

export const FORME: Forma[] = [
  { id: 'sonetto', nome: 'sonetto', descrizione: 'Quattordici endecasillabi: due quartine (ABBA ABBA o ABAB ABAB) e due terzine su due o tre rime nuove.',
    strofe: [4, 4, 3, 3], misure: 11, schemi: ['ABBAABBA', 'ABABABAB'].flatMap(q => TERZINE.map(t => q + t)) },
  { id: 'terzine', nome: 'terzine dantesche', descrizione: 'Terzine di endecasillabi a rima incatenata (ABA BCB CDC…), chiuse da un verso isolato che rima con il centrale dell’ultima terzina.',
    strofa: 3, misure: 11, speciale: 'terzarima' },
  { id: 'ottava', nome: 'ottava', descrizione: 'Strofe di otto endecasillabi: sei a rima alternata e un distico finale (ABABABCC).', strofa: 8, misure: 11, schemi: ['ABABABCC'] },
  { id: 'sestarima', nome: 'sesta rima', descrizione: 'Strofe di sei endecasillabi: quattro a rima alternata e un distico (ABABCC).', strofa: 6, misure: 11, schemi: ['ABABCC'] },
  { id: 'sestina', nome: 'sestina lirica', descrizione: 'Sei strofe di sei endecasillabi senza rima, che ripetono le stesse sei parole finali in ordine ruotato (6‑1‑5‑2‑4‑3); in coda un congedo di tre versi.',
    strofe: [6, 6, 6, 6, 6, 6, 3], misure: 11, speciale: 'sestina' },
  { id: 'ballata', nome: 'ballata', descrizione: 'Una ripresa di uno‑quattro versi, poi stanze fatte di due piedi sulle stesse rime e di una volta lunga quanto la ripresa, che ne riprende l’ultima rima. Endecasillabi e settenari. Ripresa e stanze vanno separate da una riga bianca.',
    speciale: 'ballata' },
  { id: 'quartine', nome: 'quartine', descrizione: 'Strofe di quattro versi a rima alternata (ABAB), incrociata (ABBA) o baciata (AABB).', strofa: 4, schemi: ['ABAB', 'ABBA', 'AABB'] },
  { id: 'distici', nome: 'distici a rima baciata', descrizione: 'Coppie di versi che rimano tra loro (AA BB CC…).', strofa: 2, schemi: ['AA'] },
  { id: 'haiku', nome: 'haiku', descrizione: 'Tre versi di cinque, sette e cinque sillabe, senza rima.', strofe: [3], misure: [5, 7, 5] },
];

const ord = (n: number) => n + 'º';
const plur = (n: number, s: string, p: string) => `${n} ${n === 1 ? s : p}`;

/** Confronta le rime dei versi con uno schema a lettere; restituisce i versi che non lo rispettano. */
function controllaSchema(versi: Verso[], schema: string): { errori: [number, number][] } {
  const errori: [number, number][] = []; const primo = new Map<string, number>();
  versi.forEach((v, i) => {
    const l = schema[i]; if (!l) return;
    if (!primo.has(l)) {                                   // rima nuova: non deve ripetere una rima già usata da un'altra lettera
      for (const [, j] of primo) if (versi[j].rima === v.rima) { errori.push([i, -j - 1]); break; }
      primo.set(l, i);
    } else if (versi[primo.get(l)!].rima !== v.rima) errori.push([i, primo.get(l)!]);
  });
  return { errori };
}
function migliore(versi: Verso[], schemi: string[]) {
  return schemi.map(s => ({ s, ...controllaSchema(versi, s) })).sort((a, b) => a.errori.length - b.errori.length)[0];
}

/** Ballata: la struttura non è fissa, si ricava dalla ripresa (la prima strofa) e si verifica su ogni stanza. */
function controllaBallata(strofe: Verso[][]): Esito {
  const note: string[] = []; const righe = new Set<number>(); const tutti = strofe.flat();
  const num = new Map(tutti.map((v, i) => [v, i + 1]));
  const segna = (v: Verso, testo: string) => { note.push(`Verso ${num.get(v)}: ${testo}`); righe.add(v.riga); };
  for (const v of tutti) if (v.misura !== 11 && v.misura !== 7) segna(v, `${v.misura} sillabe; la ballata alterna endecasillabi e settenari.`);
  const rip = strofe[0], r = rip.length, chiusa = rip[r - 1];
  const tipo = ['', 'piccola', 'minore', 'mezzana', 'grande'][r] ?? 'stravagante';
  let manca = '';
  if (strofe.length === 1) manca = tutti.length > 4 ? 'separa con una riga bianca la ripresa dalle stanze' : 'manca la prima stanza';
  const lunghezze = new Set<number>();
  strofe.slice(1).forEach((s, k) => {
    const ultima = k === strofe.length - 2, corpo = s.length - r;
    if (corpo < 4 || corpo % 2) {
      if (ultima && s.length < r + 4) manca = `la ${ord(k + 1)} stanza ha ${plur(s.length, 'verso', 'versi')}: ne servono almeno ${r + 4}`;
      else note.push(`La ${ord(k + 1)} stanza ha ${plur(s.length, 'verso', 'versi')}: tolta la volta di ${r}, i due piedi devono avere lo stesso numero di versi, almeno due ciascuno.`);
      return;
    }
    lunghezze.add(s.length);
    const p = corpo / 2, p1 = s.slice(0, p), p2 = s.slice(p, 2 * p), volta = s.slice(2 * p);
    const r1 = new Set(p1.map(v => v.rima)), r2 = new Set(p2.map(v => v.rima));
    p2.forEach(v => { if (!r1.has(v.rima)) segna(v, `nel secondo piede esce in «‑${v.rima}», rima che il primo piede non ha.`); });
    p1.forEach(v => { if (!r2.has(v.rima)) segna(v, `la rima «‑${v.rima}» del primo piede non torna nel secondo.`); });
    const fine = volta[volta.length - 1];
    if (fine.rima !== chiusa.rima) segna(fine, `l’ultimo verso della volta deve riprendere la rima «‑${chiusa.rima}» che chiude la ripresa, ma esce in «‑${fine.rima}».`);
    if (r > 1 && volta[0].rima !== p2[p - 1].rima) segna(volta[0], `di norma il primo verso della volta rima con l’ultimo del secondo piede («‑${p2[p - 1].rima}»).`);
  });
  if (lunghezze.size > 1) note.push('Le stanze non hanno tutte lo stesso numero di versi.');
  const difetti = note.length;
  const sintesi = [tipo, manca, difetti ? plur(difetti, 'punto da rivedere', 'punti da rivedere') : ''].filter(Boolean).join(', ') + (!manca && !difetti ? ', in regola' : '');
  if (manca) note.unshift(manca[0].toUpperCase() + manca.slice(1) + '.');
  note.unshift(`Ripresa di ${plur(r, 'verso', 'versi')}: ballata ${tipo}.`);
  return { sintesi, inRegola: !manca && !difetti, note, righe };
}

export function controlla(forma: Forma, strofeScritte: Verso[][]): Esito {
  const note: string[] = []; const righe = new Set<number>();
  const tutti = strofeScritte.flat(); const n = tutti.length;
  const num = new Map(tutti.map((v, i) => [v, i + 1]));
  if (!n) return { sintesi: 'pagina bianca', inRegola: false, note: ['Nessun verso ancora.'], righe };
  if (forma.speciale === 'ballata') return controllaBallata(strofeScritte);
  // se la forma ha strofe fisse e la poesia è scritta di seguito, la si divide idealmente
  let strofe = strofeScritte;
  if (forma.strofe && strofeScritte.length === 1) { strofe = []; let k = 0; for (const s of forma.strofe) { if (k < n) strofe.push(tutti.slice(k, k + s)); k += s; } if (k < n) strofe.push(tutti.slice(k)); }
  let manca = '';

  // 1. quantità
  if (forma.strofe) {
    const totale = forma.strofe.reduce((a, b) => a + b, 0);
    const senzaCongedo = forma.speciale === 'sestina' ? totale - 3 : totale;
    if (n < senzaCongedo) manca = `mancano ${plur(senzaCongedo - n, 'verso', 'versi')}`;
    else if (n > totale) note.push(`${plur(n - totale, 'verso', 'versi')} in più: la forma ne ha ${totale}.`);
    else if (forma.speciale === 'sestina' && n < totale) note.push(n === senzaCongedo ? 'Manca il congedo di tre versi, che è facoltativo.' : `Il congedo ha ${plur(n - senzaCongedo, 'verso', 'versi')} su tre.`);
    strofe.forEach((s, i) => { const att = forma.strofe![i]; if (att && s.length !== att && !(i === strofe.length - 1 && s.length < att)) note.push(`La ${ord(i + 1)} strofa ha ${plur(s.length, 'verso', 'versi')} invece di ${att}.`); });
  } else if (forma.strofa) {
    strofe.forEach((s, i) => {
      const ultima = i === strofe.length - 1;
      if (forma.speciale === 'terzarima' && ultima && (s.length === 1 || s.length === 4)) return;
      if (s.length < forma.strofa! && ultima) manca = `l’ultima strofa ha ${plur(s.length, 'verso', 'versi')} su ${forma.strofa}`;
      else if (s.length !== forma.strofa) note.push(`La ${ord(i + 1)} strofa ha ${plur(s.length, 'verso', 'versi')} invece di ${forma.strofa}.`);
    });
    if (forma.speciale === 'terzarima' && !manca && n % 3 === 0) note.push('Manca il verso di chiusura, che rima con il centrale dell’ultima terzina.');
  }

  // 2. misura
  if (forma.misure) strofe.forEach(s => s.forEach((v, i) => {
    const att = Array.isArray(forma.misure) ? forma.misure[i] : forma.misure!;
    if (att && v.misura !== att) { note.push(`Verso ${num.get(v)}: ${v.misura} sillabe invece di ${att}.`); righe.add(v.riga); }
  }));

  // 3. rime
  const segnala = (versi: Verso[], errori: [number, number][], schema: string) => errori.forEach(([i, j]) => {
    const v = versi[i]; righe.add(v.riga);
    if (j >= 0) note.push(`Verso ${num.get(v)}: dovrebbe rimare con il verso ${num.get(versi[j])} («‑${versi[j].rima}»), ma esce in «‑${v.rima}» (schema ${schema}).`);
    else note.push(`Verso ${num.get(v)}: qui lo schema ${schema} vuole una rima nuova, ma «‑${v.rima}» ripete quella del verso ${num.get(versi[-j - 1])}.`);
  });
  if (forma.speciale === 'terzarima') {
    let schema = ''; const L = (k: number) => String.fromCharCode(65 + (k % 26));
    for (let i = 0; i < n; i++) { const t = Math.floor(i / 3); schema += i % 3 === 1 ? L(t + 1) : L(t); }
    if (n % 3 === 1 && n > 3) schema = schema.slice(0, -1) + L(Math.floor((n - 1) / 3));   // il verso di chiusura
    segnala(tutti, controllaSchema(tutti, schema).errori, 'ABA BCB CDC');
  } else if (forma.speciale === 'sestina') {
    const giro = [5, 0, 4, 1, 3, 2];
    for (let s = 1; s < Math.min(strofe.length, 6); s++) strofe[s].forEach((v, i) => {
      const att = strofe[s - 1][giro[i]]?.parola;
      if (att && v.parola !== att) { note.push(`Verso ${num.get(v)}: dovrebbe chiudere con «${att}», non con «${v.parola}».`); righe.add(v.riga); }
    });
  } else if (forma.schemi && forma.strofe) {
    const m = migliore(tutti, forma.schemi.map(s => s.slice(0, n)));
    const mostra = forma.id === 'sonetto' ? `${m.s.slice(0, 4)} ${m.s.slice(4, 8)} ${m.s.slice(8, 11)} ${m.s.slice(11)}`.trim() : m.s;
    segnala(tutti, m.errori, mostra);
  } else if (forma.schemi && forma.strofa) {
    strofe.forEach(s => { const m = migliore(s, forma.schemi!.map(x => x.slice(0, s.length))); segnala(s, m.errori, m.s.length === forma.strofa ? m.s : forma.schemi![0]); });
  }

  const inRegola = !note.filter(x => !x.includes('facoltativo')).length && !manca;
  const difetti = note.filter(x => !x.includes('facoltativo')).length;
  const sintesi = [manca, difetti ? plur(difetti, 'punto da rivedere', 'punti da rivedere') : ''].filter(Boolean).join(', ') || 'in regola';
  if (manca) note.unshift(manca[0].toUpperCase() + manca.slice(1) + '.');
  return { sintesi, inRegola, note, righe };
}
