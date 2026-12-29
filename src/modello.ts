// Modello linguistico: spento in partenza. Nulla parte verso la rete se l'autore non lo accende e non lo chiede.
// La chiave resta su questo dispositivo (non si sincronizza) e la chiamata va diretta all'API, senza servizi intermedi.
const K = { acceso: 'calamus-modello-acceso', chiave: 'calamus-modello-chiave', nome: 'calamus-modello-nome' };
const leggi = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const scrivi = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch {} };
export const MODELLO_PREDEFINITO = 'claude-sonnet-5-6';

export const impostazioni = {
  get acceso() { return leggi(K.acceso) === '1' && !!leggi(K.chiave); },
  get haChiave() { return !!leggi(K.chiave); },
  get nome() { return leggi(K.nome) || MODELLO_PREDEFINITO; },
  accendi(si: boolean) { scrivi(K.acceso, si ? '1' : ''); },
  chiave(v: string) { scrivi(K.chiave, v.trim()); if (!v.trim()) scrivi(K.acceso, ''); },
  modello(v: string) { scrivi(K.nome, v.trim() === MODELLO_PREDEFINITO ? '' : v.trim()); },
};

// I modelli recenti ragionano prima di rispondere, e quel ragionamento conta nel tetto di token: un tetto basso dà una risposta vuota.
const RISERVA = 8000;
export type Blocco = { type: 'text'; text: string } | { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg'; data: string } };

/** Una richiesta al modello. Rifiuta se il modello è spento: è l'unico punto dell'app da cui un testo può uscire. */
export async function chiedi(sistema: string, contenuto: Blocco[], maxToken = 1200): Promise<string> {
  if (!impostazioni.acceso) throw new Error('Il modello è spento.');
  let r: Response;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': leggi(K.chiave), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: impostazioni.nome, max_tokens: Math.max(maxToken, RISERVA), system: sistema, messages: [{ role: 'user', content: contenuto }] }),
    });
  } catch { throw new Error('Non raggiungo il modello: controlla la rete.'); }
  if (!r.ok) {
    const d = await r.json().catch(() => null); const m = d?.error?.message as string | undefined;
    if (r.status === 401) throw new Error('La chiave non è stata accettata.');
    if (r.status === 404) throw new Error(`Il modello «${impostazioni.nome}» non esiste per questa chiave: correggi il nome nelle impostazioni.`);
    if (r.status === 429) throw new Error('Troppe richieste o credito esaurito: riprova più tardi.');
    throw new Error(m ? `Il modello ha risposto con un errore: ${m}` : `Il modello ha risposto con l’errore ${r.status}.`);
  }
  const d = await r.json();
  const testo = ((d.content ?? []) as { type: string; text?: string }[]).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  if (!testo) throw new Error(d.stop_reason === 'max_tokens' ? 'Il modello ha esaurito lo spazio prima di rispondere: riprova.' : `Il modello non ha dato una risposta (${d.stop_reason ?? 'motivo ignoto'}).`);
  return testo;
}

/** Riduce la foto sul dispositivo: lato lungo al più 1568 px, JPEG. Ridisegnarla toglie anche posizione e data dai metadati. */
export async function riduciFoto(file: Blob, lato = 1568): Promise<{ base64: string; url: string; kB: number; larghezza: number; altezza: number }> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const f = Math.min(1, lato / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * f); c.height = Math.round(bmp.height * f);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  const url = c.toDataURL('image/jpeg', 0.82); const base64 = url.slice(url.indexOf(',') + 1);
  return { base64, url, kB: Math.round(base64.length * 0.75 / 1024), larghezza: c.width, altezza: c.height };
}

export const SISTEMA_LETTORE = `Sei un lettore di poesia italiana esigente e leale. Ricevi una poesia in lavorazione con la sua scansione metrica.
Di' all'autore, in italiano e in non più di 220 parole: dove il ritmo cede o si fa meccanico; quali immagini o accostamenti sono consunti; quali parole si ripetono senza necessità; che cosa invece regge e va protetto.
Cita sempre il numero del verso. Sii concreto e franco, senza elogi di cortesia e senza preamboli.
Non riscrivere versi, non proporre parole o versi sostitutivi, non offrire una tua versione: indichi il punto e la ragione, la soluzione è dell'autore.
Se la misura indicata per un verso ti sembra sbagliata, dillo. Scrivi in prosa piana, senza elenchi puntati né grassetti.`;
export const SISTEMA_DOMANDA = `Sei un lettore di poesia italiana esigente e leale. L'autore ti fa una domanda precisa su un punto della sua poesia.
Rispondi in italiano, in non più di 120 parole, solo a quella domanda. Se chiede esplicitamente alternative per una parola o un verso, puoi proporne al massimo tre, brevi; altrimenti non proporne. Prosa piana, senza elenchi né grassetti.`;
export const SISTEMA_FOTO = `Guardi una fotografia scattata da un poeta italiano che cerca materia per scrivere. Non scrivere una poesia e non scrivere versi.
Rispondi solo con un oggetto JSON, senza altro testo, con questi campi:
"visione": tre o quattro frasi in prosa italiana che dicono che cosa nella scena merita uno sguardo poetico (luce, rapporti tra le cose, ciò che sta per accadere o è appena accaduto), concrete e senza enfasi;
"sostantivi": da 8 a 12 sostantivi italiani precisi, anche tecnici o rari, per ciò che si vede;
"aggettivi": da 8 a 12 aggettivi italiani non ovvi;
"verbi": da 6 a 10 verbi italiani all'infinito.
Non descrivere né identificare persone riconoscibili: di una persona di' solo postura, gesto, posizione nella scena.`;
