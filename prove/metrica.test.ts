import { readFileSync } from 'node:fs';
import { scandisci, type Lessico } from '../src/metrica.ts';
import { CORPUS, CONTROLLO } from './corpus.ts';
const dati: Record<string, string> = JSON.parse(readFileSync(new URL('../public/lessico.json', import.meta.url), 'utf8'));
const lessico: Lessico = p => { const v = dati[p]; if (!v) return; const [r, d] = v.split(','); return { ruoli: r || undefined, daFine: d ? +d : undefined }; };
const dettagli = process.argv.includes('--dettagli');
function prova(nome: string, corpus: typeof CORPUS) {
  let tot = 0, ok = 0;
  for (const c of corpus) {
    let giusti = 0; const versi = c.versi.split('\n');
    for (const v of versi) {
      const s = scandisci(v, lessico); tot++;
      if (s.misura === c.misura) { giusti++; ok++; }
      else if (dettagli) console.log(`  ${s.misura}  ${s.sillabe.map(x => x.tonica ? x.testo.toUpperCase() : x.testo).join(' | ')}`);
    }
    console.log(`${giusti}/${versi.length}  ${c.titolo}`);
  }
  console.log(`${nome}: ${ok}/${tot} versi con la misura attesa (${Math.round(100 * ok / tot)}%)\n`);
  return ok / tot;
}
if (prova('Messa a punto', CORPUS) < 0.9) process.exitCode = 1;
if (prova('Controllo', CONTROLLO) < 0.8) process.exitCode = 1;

// Schema delle rime: i due sonetti di Petrarca e quelli di Foscolo del corpus.
import { analizza, ultimaParola } from '../src/metrica.ts';
function schema(versi: string): string {
  const k = versi.split('\n').map(v => analizza(ultimaParola(v)!, lessico).rima); const l = new Map<string, string>();
  return k.map(x => { if (!l.has(x)) l.set(x, 'ABCDEFGH'[l.size]); return l.get(x); }).join('');
}
const attesi: [string, string][] = [['Petrarca, Canzoniere 1', 'ABBAABBACDECDE'], ['Petrarca, Canzoniere 35', 'ABBAABBACDECDE'], ['Foscolo, Alla sera', 'ABABABABCDCDCD'], ['Foscolo, A Zacinto', 'ABABABABCDECED']];
let schemiGiusti = 0;
for (const [titolo, atteso] of attesi) {
  const c = [...CORPUS, ...CONTROLLO].find(x => x.titolo === titolo)!; const s = schema(c.versi);
  if (s === atteso) schemiGiusti++; else console.log(`  schema ${s} invece di ${atteso}  ${titolo}`);
}
console.log(`Schemi di rima: ${schemiGiusti}/${attesi.length} sonetti`);
if (schemiGiusti < attesi.length - 1) process.exitCode = 1;
