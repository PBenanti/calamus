// Costruisce public/rimario.txt (chiave di rima → parole) e public/sinonimi.json.
// Rimario: forme di GLAFF-IT (CC BY-SA 3.0), con la chiave calcolata dallo stesso motore dell'app.
// Sinonimi: MultiWordNet (CC BY 3.0) e ItalWordNet (ODC-BY), dai file di Open Multilingual Wordnet.
// Uso: node scripts/costruisci-rimario.ts --glaff GLAFFIT.txt --wn file1.tab --wn2 file2.tab
import { readFileSync, writeFileSync } from 'node:fs';
import { analizza, type Lessico } from '../src/metrica.ts';

const arg = (n: string) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : ''; };
const dati: Record<string, string> = JSON.parse(readFileSync(new URL('../public/lessico.json', import.meta.url), 'utf8'));
const lessico: Lessico = p => { const v = dati[p]; if (!v) return; const [r, d] = v.split(','); return { ruoli: r || undefined, daFine: d ? +d : undefined }; };

// ---- rimario ----
// Entrano nomi, aggettivi, avverbi e, dei verbi, infinito, participi, gerundio e presente indicativo:
// le altre forme verbali rimano tra loro per desinenza e gonfierebbero gli elenchi.
const tenuta = (c: string) => /^(N|A|R|Vmn|Vmp|Vmg|Vmip)/.test(c);
const attestate = new Set<string>(); const forme = new Set<string>(); const lemmi = new Set<string>();
for (const riga of readFileSync(arg('glaff'), 'utf8').split('\n').slice(1)) {
  const c = riga.split('\t'); const f = c[0];
  if (!f || !/^[a-zàèéìíòóùú]{2,}$/.test(f) || !tenuta(c[1] ?? '')) continue;
  forme.add(f); if (c[15] === 'W') attestate.add(f); if (c[2] === f) lemmi.add(f);
}
const perChiave = new Map<string, string[]>();
for (const f of forme) { const k = analizza(f, lessico).rima; if (k.length < 2 && !/[aeiou]/.test(k)) continue; const a = perChiave.get(k) ?? []; a.push(f); perChiave.set(k, a); }
const peso = (w: string) => (attestate.has(w) ? 0 : lemmi.has(w) ? 1 : 2);
const righe = [...perChiave].filter(([, v]) => v.length > 1).sort((a, b) => a[0] < b[0] ? -1 : 1)
  .map(([k, v]) => k + ':' + v.sort((a, b) => peso(a) - peso(b) || a.length - b.length || (a < b ? -1 : 1)).join(' '));
writeFileSync('public/rimario.txt', righe.join('\n'));
console.log(`rimario: ${forme.size} forme, ${righe.length} rime`);

// ---- sinonimi ----
const insiemi = new Map<string, Set<string>>();
for (const file of [arg('wn'), arg('wn2')].filter(Boolean)) {
  for (const riga of readFileSync(file, 'utf8').split('\n')) {
    const [id, tipo, lemma] = riga.split('\t');
    if (!lemma || !tipo?.endsWith('lemma') || !/^[a-zàèéìíòóùú]+$/.test(lemma)) continue;
    const s = insiemi.get(file + id) ?? new Set(); s.add(lemma); insiemi.set(file + id, s);
  }
}
const sin = new Map<string, Set<string>>();
for (const s of insiemi.values()) if (s.size > 1) for (const a of s) { const t = sin.get(a) ?? new Set(); for (const b of s) if (b !== a) t.add(b); sin.set(a, t); }
const out: Record<string, string> = {};
for (const [w, s] of sin) out[w] = [...s].slice(0, 40).join(' ');
writeFileSync('public/sinonimi.json', JSON.stringify(out));
console.log(`sinonimi: ${Object.keys(out).length} lemmi`);
