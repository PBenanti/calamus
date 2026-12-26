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
  speciale?: 'terzarima' | 'sestina';
}

const TERZINE = ['CDCDCD', 'CDECDE', 'CDEDCE', 'CDECED', 'CDCCDC', 'CDEEDC', 'CDEDEC'];
export const FORME: Forma[] = [
  { id: 'sonetto', nome: 'sonetto', descrizione: 'Quattordici endecasillabi: due quartine (ABBA ABBA o ABAB ABAB) e due terzine su due o tre rime nuove.',
    strofe: [4, 4, 3, 3], misure: 11, schemi: ['ABBAABBA', 'ABABABAB'].flatMap(q => TERZINE.map(t => q + t)) },
  { id: 'terzine', nome: 'terzine dantesche', descrizione: 'Terzine di endecasillabi a rima incatenata (ABA BCB CDC…), chiuse da un verso isolato che rima con il centrale dell’ultima terzina.',
    strofa: 3, misure: 11, speciale: 'terzarima' },
  { id: 'ottava', nome: 'ottava', descrizione: 'Strofe di otto endecasillabi: sei a rima alternata e un distico finale (ABABABCC).', strofa: 8, misure: 11, schemi: ['ABABABCC'] },
  { id: 'sestarima', nome: 'sesta rima', descrizione: 'Strofe di sei endecasillabi: quattro a rima alternata e un distico (ABABCC).', strofa: 6, misure: 11, schemi: ['ABABCC'] },
  { id: 'sestina', nome: 'sestina lirica', descrizione: 'Sei strofe di sei endecasillabi senza rima, che ripetono le stesse sei parole finali in ordine ruotato (6‑1‑5‑2‑4‑3); in coda un congedo di tre versi.',
    strofe: [6, 6, 6, 6, 6, 6, 3], misure: 11, speciale: 'sestina' },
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

export function controlla(forma: Forma, strofeScritte: Verso[][]): Esito {
  const note: string[] = []; const righe = new Set<number>();
  const tutti = strofeScritte.flat(); const n = tutti.length;
  const num = new Map(tutti.map((v, i) => [v, i + 1]));
  if (!n) return { sintesi: 'pagina bianca', inRegola: false, note: ['Nessun verso ancora.'], righe };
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
