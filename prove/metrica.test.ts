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
