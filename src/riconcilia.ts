// Regola di riconciliazione tra copia locale (l) e copia remota (r).
// rev cambia a ogni salvataggio; sincronizzata è l'ultima rev che le due parti hanno condiviso.
export interface Sincronizzabile { id: string; rev: string; sincronizzata?: string; via?: boolean; [k: string]: unknown }
export type Mossa = 'niente' | 'prendi' | 'manda' | 'conflitto';

export function decidi(l: Pick<Sincronizzabile, 'rev' | 'sincronizzata'> | undefined, r: { rev: string } | undefined): Mossa {
  if (!r) return l ? 'manda' : 'niente';
  if (!l) return 'prendi';
  if (l.rev === r.rev) return 'niente';
  if (l.sincronizzata === r.rev) return 'manda';        // è cambiata solo la copia locale
  if (l.rev === l.sincronizzata) return 'prendi';       // è cambiata solo la copia remota
  return 'conflitto';                                   // sono cambiate entrambe
}
