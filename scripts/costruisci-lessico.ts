// Costruisce public/lessico.json: le sole parole per cui le regole di metrica.ts sbagliano,
// ricavate dalle pronunce di WikiPron (Wikizionario, CC BY-SA). Uso: node scripts/costruisci-lessico.ts file.tsv
import { readFileSync, writeFileSync } from 'node:fs';
import { ruoli, accentoPerRegola } from '../src/metrica.ts';

const VOC = 'aeiouàèéìíòóùú';
const varianti = new Map<string, { r: string; daFine: number | null }[]>();
let lette = 0, allineate = 0, conAccento = 0;
for (const riga of readFileSync(process.argv[2], 'utf8').split('\n')) {
  const [parola, ipa] = riga.split('\t');
  if (!parola || !ipa || !/^[a-zàèéìíòóùú]+$/.test(parola)) continue;
  lette++;
  const flusso = ipa.split(' ').map(f => f.replace(/[ːˈˌ.]/g, '')).filter(f => /^[aeɛioɔujw]$/.test(f));
  let p = 0, r = '', ok = true, tonica = -1, nuclei = 0, aperte = 0;
  for (const c of parola) {
    if (!VOC.includes(c)) continue;
    const b = c.normalize('NFD')[0], f = flusso[p];
    if (b === 'i') { if (f === 'i') { r += 'N'; p++; nuclei++; } else if (f === 'j') { r += 'G'; p++; } else r += 'S'; }
    else if (b === 'u') { if (f === 'u') { r += 'N'; p++; nuclei++; } else if (f === 'w') { r += 'G'; p++; } else { ok = false; break; } }
    else if ((b === 'a' && f === 'a') || (b === 'e' && (f === 'e' || f === 'ɛ')) || (b === 'o' && (f === 'o' || f === 'ɔ'))) {
      if (f === 'ɛ' || f === 'ɔ') { tonica = nuclei; aperte++; }   // le vocali aperte in italiano sono solo toniche
      r += 'N'; p++; nuclei++;
    } else { ok = false; break; }
  }
  if (!ok || p !== flusso.length || !nuclei) continue;
  allineate++;
  const noto = aperte === 1 && nuclei > 1;
  if (noto) conAccento++;
  const v = varianti.get(parola) ?? [];
  v.push({ r, daFine: noto ? nuclei - tonica : null });
  varianti.set(parola, v);
}
// Varianti di pronuncia (lèttera, léttera): ruoli dalla prima; accento solo se le varianti che lo indicano concordano.
const out: Record<string, string> = {};
for (const [parola, v] of varianti) {
  const pred = ruoli(parola);
  const r = v.some(x => x.r === pred) ? pred : v[0].r;      // se una variante dà ragione alla regola, vale la regola
  const accenti = new Set(v.filter(x => x.r === r && x.daFine !== null).map(x => x.daFine as number));
  let voce = r !== pred ? r : '';
  const omografo = /(?:[ao]no|ino)$/.test(parola) && v.some(x => x.daFine === null);   // pèrdono / perdóno: non si decide
  if (accenti.size === 1 && !omografo) { const d = [...accenti][0]; if (d !== accentoPerRegola(parola, r).daFine) voce += ',' + d; }
  if (voce) out[parola] = voce;
}
Object.assign(out, JSON.parse(readFileSync(new URL('./lessico-a-mano.json', import.meta.url), 'utf8')));
writeFileSync('public/lessico.json', JSON.stringify(out));
console.log(`lette ${lette}, allineate ${allineate}, con accento noto ${conAccento}, parole ${varianti.size}, eccezioni ${Object.keys(out).length}`);
