// Archivio locale: IndexedDB, con ripiego in memoria dove il browser lo nega.
export interface Opzione { testo: string; fonte: 'autore' | 'app' | 'modello' }
export interface Scheda { parola: string; opzioni: Opzione[] }
export interface Poesia {
  [k: string]: unknown;
  id: string; titolo: string; testo: string; ordine: number;
  creata: number; modificata: number; schede: Scheda[];
  rev: string;          // cambia a ogni salvataggio: serve alla sincronia per riconoscere i conflitti
  stesure?: { quando: number; testo: string; titolo?: string }[]; // cronologia: stati precedenti della pagina
  varianti?: Record<string, string[]>; // per verso (testo del verso): versi alternativi tenuti da parte
  silloge?: string;     // nome della raccolta a cui la pagina appartiene
  forma?: string;       // forma chiusa scelta come guida (sonetto, terzine…); assente = verso libero
  metrica?: Record<string, number[]>; // per verso: incontri vocalici che l'autore non vuole fusi (dialefi)
  sincronizzata?: string; // ultima rev condivisa con Firestore (solo locale)
  via?: boolean;          // eliminata: resta come segnaposto perché l'eliminazione si propaghi
}
export interface Frammento { [k: string]: unknown; id: string; testo: string; creato: number; rev: string; sincronizzata?: string; via?: boolean }

export const SCHEMA = 1;
const NOME = 'quaderno-poesia';
let dbp: Promise<IDBDatabase> | null = null;
const mem: Record<string, Map<string, any>> = { poesie: new Map(), frammenti: new Map() };
export let soloMemoria = false;

function apri(): Promise<IDBDatabase> {
  if (!dbp) dbp = new Promise((ok, ko) => {
    const r = indexedDB.open(NOME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('poesie', { keyPath: 'id' });
      r.result.createObjectStore('frammenti', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  return dbp;
}

async function tx<T>(store: string, modo: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  if (soloMemoria) throw new Error('memoria');
  const db = await apri();
  return new Promise((ok, ko) => {
    const rq = f(db.transaction(store, modo).objectStore(store));
    rq.onsuccess = () => ok(rq.result as T);
    rq.onerror = () => ko(rq.error);
  });
}

export async function tutti<T>(store: 'poesie' | 'frammenti'): Promise<T[]> {
  try { return await tx<T[]>(store, 'readonly', s => s.getAll()); }
  catch { soloMemoria = true; return [...mem[store].values()]; }
}
export async function salva(store: 'poesie' | 'frammenti', v: { id: string }): Promise<void> {
  try { await tx(store, 'readwrite', s => s.put(v)); }
  catch { soloMemoria = true; mem[store].set(v.id, v); }
}
export async function elimina(store: 'poesie' | 'frammenti', id: string): Promise<void> {
  try { await tx(store, 'readwrite', s => s.delete(id)); }
  catch { soloMemoria = true; mem[store].delete(id); }
}
export const nuovoId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
