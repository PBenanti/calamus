// Parole-etichetta: scomposizione del verso e schede di alternative.
import type { Poesia, Scheda, Opzione } from './db';

export interface Pezzo { testo: string; parola: boolean; da: number; a: number }
const RE = /[\p{L}\p{M}]+/gu;

export function scomponi(verso: string): Pezzo[] {
  const out: Pezzo[] = []; let i = 0;
  for (const m of verso.matchAll(RE)) {
    const da = m.index!;
    if (da > i) out.push({ testo: verso.slice(i, da), parola: false, da: i, a: da });
    out.push({ testo: m[0], parola: true, da, a: da + m[0].length });
    i = da + m[0].length;
  }
  if (i < verso.length) out.push({ testo: verso.slice(i), parola: false, da: i, a: verso.length });
  return out;
}

export const chiave = (p: string) => p.toLocaleLowerCase('it');
export const scheda = (po: Poesia, parola: string): Scheda | undefined =>
  po.schede.find(s => s.parola === chiave(parola));

export function aggiungi(po: Poesia, parola: string, testo: string, fonte: Opzione['fonte'] = 'autore') {
  testo = testo.trim(); if (!testo) return;
  let s = scheda(po, parola);
  if (!s) { s = { parola: chiave(parola), opzioni: [] }; po.schede.push(s); }
  if (chiave(testo) !== s.parola && !s.opzioni.some(o => chiave(o.testo) === chiave(testo)))
    s.opzioni.push({ testo, fonte });
}

export function togli(po: Poesia, parola: string, testo: string) {
  const s = scheda(po, parola); if (!s) return;
  s.opzioni = s.opzioni.filter(o => o.testo !== testo);
  if (!s.opzioni.length) po.schede = po.schede.filter(x => x !== s);
}

// Mantiene la maiuscola iniziale della parola sostituita.
function comeOriginale(orig: string, nuova: string) {
  const maiusc = orig[0] !== orig[0].toLocaleLowerCase('it');
  return maiusc ? nuova[0].toLocaleUpperCase('it') + nuova.slice(1) : nuova;
}

// Scambia la parola nel testo con un'alternativa: la parola tolta resta in scheda.
export function sostituisci(po: Poesia, riga: number, pz: Pezzo, scelta: string): void {
  const righe = po.testo.split('\n');
  const v = righe[riga];
  righe[riga] = v.slice(0, pz.da) + comeOriginale(pz.testo, scelta) + v.slice(pz.a);
  po.testo = righe.join('\n');
  const s = scheda(po, pz.testo);
  if (!s) return;
  s.opzioni = s.opzioni.filter(o => chiave(o.testo) !== chiave(scelta));
  s.opzioni.unshift({ testo: chiave(pz.testo), fonte: 'autore' });
  const altra = po.schede.find(x => x !== s && x.parola === chiave(scelta));
  s.parola = chiave(scelta);
  if (altra) {
    for (const o of altra.opzioni) if (!s.opzioni.some(q => chiave(q.testo) === chiave(o.testo))) s.opzioni.push(o);
    po.schede = po.schede.filter(x => x !== altra);
  }
}

// Schede la cui parola non compare più nel testo: restano «in sospeso».
export function sospese(po: Poesia): Scheda[] {
  const presenti = new Set([...po.testo.matchAll(RE)].map(m => chiave(m[0])));
  return po.schede.filter(s => !presenti.has(s.parola));
}
