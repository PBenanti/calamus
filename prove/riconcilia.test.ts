import { decidi } from '../src/riconcilia.ts';
const casi: [any, any, string, string][] = [
  [undefined, undefined, 'niente', 'nessuna delle due'],
  [{ rev: 'a' }, undefined, 'manda', 'solo locale, mai sincronizzata'],
  [undefined, { rev: 'a' }, 'prendi', 'solo remota'],
  [{ rev: 'a', sincronizzata: 'a' }, { rev: 'a' }, 'niente', 'uguali'],
  [{ rev: 'b', sincronizzata: 'a' }, { rev: 'a' }, 'manda', 'cambiata solo la locale'],
  [{ rev: 'a', sincronizzata: 'a' }, { rev: 'c' }, 'prendi', 'cambiata solo la remota'],
  [{ rev: 'b', sincronizzata: 'a' }, { rev: 'c' }, 'conflitto', 'cambiate entrambe fuori rete'],
  [{ rev: 'b' }, { rev: 'c' }, 'conflitto', 'stesso id da una copia ripristinata'],
];
let ko = 0;
for (const [l, r, atteso, nome] of casi) { const m = decidi(l, r); if (m !== atteso) { ko++; console.log('ERRORE', nome, m); } }
if (ko) process.exitCode = 1;
console.log(ko ? `${ko} falliti` : `${casi.length} casi su ${casi.length} corretti`);
