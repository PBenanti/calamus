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

// Guide delle forme.
import { FORME, controlla, type Verso } from '../src/forme.ts';
function strofe(testo: string): Verso[][] {
  const out: Verso[][] = [[]];
  testo.split('\n').forEach((v, riga) => {
    if (!v.trim()) { if (out[out.length - 1].length) out.push([]); return; }
    const u = ultimaParola(v)!; out[out.length - 1].push({ riga, misura: scandisci(v, lessico).misura, rima: analizza(u, lessico).rima, parola: u.toLowerCase() });
  });
  return out.filter(s => s.length);
}
const forma = (id: string) => FORME.find(f => f.id === id)!;
const testoDi = (t: string) => [...CORPUS, ...CONTROLLO].find(x => x.titolo === t)!.versi;
const casi: [string, string, string, (e: ReturnType<typeof controlla>) => boolean][] = [
  ['sonetto', 'Petrarca, Canzoniere 1', 'in regola', e => e.inRegola],
  ['sonetto', 'Foscolo, A Zacinto', 'in regola', e => e.inRegola],
  ['sonetto', 'Foscolo, Alla sera', 'un solo punto: il verso con «aere»', e => e.note.length === 1 && e.note[0].startsWith('Verso 5')],
  ['sonetto', 'Leopardi, L\'infinito', 'un verso in più e rime da rivedere', e => !e.inRegola && e.note.some(n => n.includes('in più'))],
  ['terzine', 'Dante, Inferno I, 1-12', 'rime incatenate giuste, manca la chiusura', e => e.note.some(n => n.includes('chiusura')) && !e.note.some(n => n.includes('rimare'))],
  ['quartine', 'Pascoli, Lavandare', 'strofe di tre versi segnalate', e => !e.inRegola],
];
let formeGiuste = 0;
for (const [id, titolo, attesa, prova] of casi) {
  const e = controlla(forma(id), strofe(testoDi(titolo)));
  if (prova(e)) formeGiuste++; else console.log(`  ${id} su ${titolo}: atteso «${attesa}», ottenuto «${e.sintesi}»\n    ${e.note.join('\n    ')}`);
}
const sonettoAMeta = controlla(forma('sonetto'), strofe(testoDi('Petrarca, Canzoniere 1').split('\n').slice(0, 6).join('\n')));
if (sonettoAMeta.sintesi === 'mancano 8 versi') formeGiuste++; else console.log('  sonetto a metà:', sonettoAMeta.sintesi, sonettoAMeta.note);
const haiku = controlla(forma('haiku'), strofe('Il vecchio stagno\nuna rana si tuffa\nrumore d\'acqua'));
if (haiku.inRegola) formeGiuste++; else console.log('  haiku:', haiku.sintesi, haiku.note);
console.log(`Guide delle forme: ${formeGiuste}/${casi.length + 2} casi`);
if (formeGiuste < casi.length + 2) process.exitCode = 1;
