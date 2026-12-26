// Costruisce public/lessico.json: le sole parole per cui le regole di metrica.ts sbagliano.
// Fonti: GLAFF-IT (Calderone, Pascoli, Sajous, Hathout; CLLE-ERSS, Tolosa) e, per le parole che vi mancano,
// le pronunce di WikiPron. Entrambe derivano dal Wikizionario; GLAFF-IT è sotto CC BY-SA 3.0 e il file prodotto resta sotto la stessa licenza.
// Uso: node scripts/costruisci-lessico.ts --glaff GLAFFIT.txt --wikipron ita_latn_broad.tsv
import { readFileSync, writeFileSync } from 'node:fs';
import { ruoli, accentoPerRegola } from '../src/metrica.ts';

const arg = (n: string) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const VOC = 'aeiouàèéìíòóùú';
type Variante = { r: string; daFine: number | null };
const varianti = new Map<string, Variante[]>();
const aggiungi = (p: string, v: Variante) => { const a = varianti.get(p) ?? []; a.push(v); varianti.set(p, a); };

/** Allinea le lettere vocaliche della parola alla sequenza di vocali e semivocali della pronuncia. */
function allinea(parola: string, flusso: string[]): { r: string; nuclei: number; pos: number[] } | null {
  let p = 0, r = '', nuclei = 0; const pos: number[] = [];      // pos[k] = indice nel flusso del nucleo k
  for (const c of parola) {
    if (!VOC.includes(c)) continue;
    const b = c.normalize('NFD')[0], f = flusso[p];
    if (b === 'i') { if (f === 'i') { r += 'N'; pos.push(p++); nuclei++; } else if (f === 'j') { r += 'G'; p++; } else r += 'S'; }
    else if (b === 'u') { if (f === 'u') { r += 'N'; pos.push(p++); nuclei++; } else if (f === 'w') { r += 'G'; p++; } else return null; }
    else if ((b === 'a' && f === 'a') || (b === 'e' && (f === 'e' || f === 'ɛ')) || (b === 'o' && (f === 'o' || f === 'ɔ'))) { r += 'N'; pos.push(p++); nuclei++; }
    else return null;
  }
  return p === flusso.length && nuclei ? { r, nuclei, pos } : null;
}

const stat = { glaff: 0, glaffAccento: 0, terzePlurali: 0, wikipron: 0 };
if (arg('glaff')) {
  const righe = readFileSync(arg('glaff'), 'utf8').split('\n').slice(1).map(x => x.split('\t'));
  const leggi = (parola: string, fon: string) => {
    const s = fon.replace(/[AEIOU]/g, c => c.toLowerCase());
    const dove = s.lastIndexOf("'");
    const flusso = [...s].filter(c => 'aeɛioɔujw'.includes(c));
    const a = allinea(parola, flusso); if (!a) return null;
    const dopo = dove < 0 ? 0 : [...s.slice(dove)].filter(c => 'aeɛioɔu'.includes(c)).length;
    return { ...a, daFine: dove < 0 || !dopo ? null : dopo };
  };
  // la terza singolare del presente, per ricavarne la terza plurale (ama → àmano)
  const terza = new Map<string, number>();
  for (const c of righe) {
    if (!c[15] || !'WI'.includes(c[15]) || !/^Vm[is]p3s/.test(c[1])) continue;
    const a = leggi(c[0], c[14]); if (a?.daFine) terza.set(c[2] + c[1].slice(0, 4), a.daFine);
  }
  for (const c of righe) {
    const [forma, codice, lemma] = c; const origine = c[15], fon = c[14];
    if (!forma || !fon || !/^[a-zàèéìíòóùú]+$/.test(forma)) continue;
    const letta = leggi(forma, fon); if (!letta) continue;
    stat.glaff++;
    // le pronunce di origine P sono predette da un programma: non fanno testo né per l'accento né per i dittonghi
    const pred = ruoli(forma);
    const a = 'WI'.includes(origine) ? letta : { r: pred, nuclei: [...pred].filter(x => x === 'N').length, daFine: null };
    let daFine: number | null = a.daFine;
    if (origine === 'P' && /^Vm[is]p3p/.test(codice)) {            // accento predetto, spesso errato: si ricava dal paradigma
      const t = terza.get(lemma + codice.slice(0, 4));
      daFine = t ? t + 1 : a.nuclei >= 3 ? 3 : null; stat.terzePlurali++;
    }
    if (daFine) stat.glaffAccento++;
    aggiungi(forma, { r: a.r, daFine });
  }
}
if (arg('wikipron')) {
  for (const riga of readFileSync(arg('wikipron'), 'utf8').split('\n')) {
    const [parola, ipa] = riga.split('\t');
    if (!parola || !ipa || !/^[a-zàèéìíòóùú]+$/.test(parola) || (arg('glaff') && varianti.get(parola)?.some(v => v.daFine))) continue;
    const flusso = ipa.split(' ').map(f => f.replace(/[ːˈˌ.]/g, '')).filter(f => /^[aeɛioɔujw]$/.test(f));
    const a = allinea(parola, flusso); if (!a) continue;
    const aperte = a.pos.flatMap((p, k) => 'ɛɔ'.includes(flusso[p]) ? [k] : []);   // le vocali aperte sono solo toniche
    aggiungi(parola, { r: a.r, daFine: aperte.length === 1 && a.nuclei > 1 ? a.nuclei - aperte[0] : null });
    stat.wikipron++;
  }
}
// Più varianti per una parola: se una dà ragione alla regola sui ruoli, vale la regola; l'accento solo se concordano.
const out: Record<string, string> = {};
for (const [parola, v] of varianti) {
  const pred = ruoli(parola);
  const r = v.some(x => x.r === pred) ? pred : v[0].r;
  const accenti = new Set(v.filter(x => x.r === r && x.daFine !== null).map(x => x.daFine as number));
  let voce = r !== pred ? r : '';
  if (accenti.size === 1) { const d = [...accenti][0]; if (d !== accentoPerRegola(parola, r).daFine) voce += ',' + d; }
  if (voce) out[parola] = voce;
}
Object.assign(out, JSON.parse(readFileSync(new URL('./lessico-a-mano.json', import.meta.url), 'utf8')));
writeFileSync('public/lessico.json', JSON.stringify(out));
console.log(JSON.stringify(stat), `parole ${varianti.size}, eccezioni ${Object.keys(out).length}`);
