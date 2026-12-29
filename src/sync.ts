// Sincronia con Firestore. L'archivio locale resta la copia di lavoro; qui si
// riconciliano le due parti senza mai sovrascrivere una versione non vista.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, runTransaction, type Firestore } from 'firebase/firestore';
import { decidi, type Sincronizzabile } from './riconcilia';
import { nuovoId, salva, type Poesia } from './db';

type Store = 'poesie' | 'frammenti';
export interface Ganci {
  archivio: Record<Store, Sincronizzabile[]>;
  cambiato: (store: Store, ids: string[]) => void;   // l'archivio in memoria è cambiato
  stato: (testo: string, utente: User | null) => void;
}

export function avvia(cfg: object, g: Ganci) {
  const app = initializeApp(cfg);
  const auth = getAuth(app);
  const db: Firestore = getFirestore(app);
  let uid = ''; let spegni: (() => void)[] = [];

  const rif = (s: Store, id: string) => doc(db, 'utenti', uid, s, id);

  async function conflitto(s: Store, l: Sincronizzabile, r: Sincronizzabile) {
    const ids = [l.id];
    if (s === 'poesie') {           // la versione locale diventa una pagina a sé: nessun verso si perde
      const p = l as Poesia;
      const copia: Poesia = { ...structuredClone(p), id: nuovoId(), rev: nuovoId(), ordine: p.ordine + 0.5,
        titolo: (p.titolo || 'Senza titolo') + ' (copia di conflitto)' };
      delete copia.sincronizzata;
      g.archivio.poesie.push(copia); await salva('poesie', copia); ids.push(copia.id); manda('poesie', copia);
    }
    for (const k of Object.keys(l)) delete (l as any)[k];
    Object.assign(l, r, { sincronizzata: r.rev });
    await salva(s, l); g.cambiato(s, ids);
  }

  async function manda(s: Store, l: Sincronizzabile) {
    if (!uid) return;
    const inviata = l.rev; const { sincronizzata, ...dati } = l;
    try {
      const esito = await runTransaction(db, async t => {
        const r = (await t.get(rif(s, l.id))).data() as Sincronizzabile | undefined;
        if (r && r.rev !== sincronizzata && r.rev !== inviata) return r;
        t.set(rif(s, l.id), JSON.parse(JSON.stringify(dati))); return null;
      });
      if (esito) await conflitto(s, l, esito);
      else { l.sincronizzata = inviata; await salva(s, l); g.stato('sincronizzato', auth.currentUser); }
    } catch (e: any) {                                                // si riprova al ritorno in primo piano
      g.stato(navigator.onLine === false ? 'in attesa della rete' : `invio non riuscito (${String(e?.code ?? e?.message ?? 'errore').replace('firestore/', '')})`, auth.currentUser);
    }
  }

  function inSospeso() {
    for (const s of ['poesie', 'frammenti'] as Store[])
      for (const l of g.archivio[s]) if (l.rev !== l.sincronizzata) manda(s, l);
  }

  function ascolta(s: Store) {
    let primo = true;
    return onSnapshot(collection(db, 'utenti', uid, s), async snap => {
      const toccati: string[] = [];
      for (const c of snap.docChanges()) {
        if (c.type === 'removed') continue;
        const r = c.doc.data() as Sincronizzabile;
        const l = g.archivio[s].find(x => x.id === r.id);
        const mossa = decidi(l, r);
        if (mossa === 'prendi') {
          if (l) { for (const k of Object.keys(l)) delete (l as any)[k]; Object.assign(l, r, { sincronizzata: r.rev }); await salva(s, l); }
          else { const n = { ...r, sincronizzata: r.rev }; g.archivio[s].push(n); await salva(s, n); }
          toccati.push(r.id);
        } else if (mossa === 'manda') manda(s, l!);
        else if (mossa === 'conflitto') await conflitto(s, l!, r);
        else if (l && l.sincronizzata !== r.rev) { l.sincronizzata = r.rev; await salva(s, l); }
      }
      if (primo) {                  // ciò che esiste solo qui va mandato
        primo = false; const remoti = new Set(snap.docs.map(d => d.id));
        for (const l of g.archivio[s]) if (!remoti.has(l.id)) manda(s, l);
      }
      if (toccati.length) g.cambiato(s, toccati);
      if (!snap.metadata.fromCache) g.stato('sincronizzato', auth.currentUser);
    }, () => g.stato('sincronia non autorizzata', auth.currentUser));
  }

  onAuthStateChanged(auth, u => {
    spegni.forEach(f => f()); spegni = []; uid = u?.uid ?? '';
    if (u) { spegni = [ascolta('poesie'), ascolta('frammenti')]; g.stato('collegamento…', u); }
    else g.stato('Accedi per sincronizzare', null);
  });
  getRedirectResult(auth).catch(() => {});
  addEventListener('online', inSospeso);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) inSospeso(); });

  return {
    manda, riprova: inSospeso,
    utente: () => auth.currentUser,
    async accedi() {
      const p = new GoogleAuthProvider();
      const installata = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
      if (installata) return signInWithRedirect(auth, p);
      try { await signInWithPopup(auth, p); }
      catch (e: any) { if (String(e?.code).includes('popup')) await signInWithRedirect(auth, p); else throw e; }
    },
    esci: () => signOut(auth),
  };
}
