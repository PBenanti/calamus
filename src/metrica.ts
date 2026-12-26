// Motore metrico italiano: sillabe, accento di parola, sinalefe, misura e nome del verso.
// Lavora per regole; un lessico di eccezioni (e quello personale dell'autore) le corregge.

const ACC = 'àèéìíòóùú';
const DIERESI = 'ïü';                       // la dieresi segnata dall'autore: la vocale fa sillaba a sé (grazïosa)
const VOC = 'aeiou' + ACC + DIERESI;
const èVoc = (c?: string) => !!c && VOC.includes(c);
const CIRC: Record<string, string> = { â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', ä: 'a', ë: 'e', ö: 'o' };
const min = (s: string) => s.toLocaleLowerCase('it').replace(/[âêîôûäëö]/g, c => CIRC[c]);   // côr, amâro: segni grafici senza peso metrico

/** Voce di lessico: ruoli delle lettere vocaliche (N nucleo, G semivocale, S muta) e accento contato dalla fine (1 = ultima). */
export interface Voce { ruoli?: string; daFine?: number }
export type Lessico = (parola: string) => Voce | undefined;

/** Ruolo predefinito di ogni lettera vocalica della parola. */
export function ruoli(parola: string): string {
  const L = [...min(parola)]; let out = '';
  const corta = /^[^aeiouàèéìíòóùú]*[iu][aeio]$/.test(L.join(''));   // mio, via, due, suo
  for (let k = 0; k < L.length; k++) {
    const c = L[k]; if (!èVoc(c)) continue;
    const p = L[k - 1], n = L[k + 1], pv = èVoc(p), nv = èVoc(n);
    if (ACC.includes(c) || DIERESI.includes(c) || 'aeo'.includes(c)) { out += 'N'; continue; }
    if (c === 'u') {
      if (p === 'q' || (p === 'g' && nv)) out += 'G';
      else if (nv) out += corta ? 'N' : n === 'i' && !pv ? 'N' : 'G';      // lui, cui, altrui: u nucleo
      else out += pv && out.slice(-1) === 'N' ? 'G' : 'N';        // fiume, giù: dopo una semivocale la u è nucleo
    } else {                                                               // i
      if (nv) {
        const dopoCG = p === 'c' || p === 'g' || (p === 'l' && L[k - 2] === 'g');
        if (dopoCG) out += 'S';
        else if (pv) out += 'G';
        else out += corta ? 'N' : 'G';
      } else out += pv && out.slice(-1) === 'N' ? 'G' : 'N';                // guida, qui: dopo una semivocale la i è nucleo
    }
  }
  return out;
}

/** Divide la parola in sillabe secondo i ruoli dati. Senza nuclei restituisce la parola intera. */
export function sillabe(parola: string, r = ruoli(parola)): string[] {
  const L = [...parola], l = [...min(parola)];
  const ruolo: (string | null)[] = []; let j = 0;
  for (const c of l) ruolo.push(èVoc(c) ? r[j++] ?? 'N' : null);
  const nuclei = ruolo.flatMap((x, i) => x === 'N' ? [i] : []);
  if (!nuclei.length) return [parola];
  const tagli: number[] = [];                       // indice della prima lettera di ogni sillaba dopo la prima
  for (let k = 0; k < nuclei.length - 1; k++) {
    const a = nuclei[k], b = nuclei[k + 1];
    let i = a + 1; while (i < b && ruolo[i] !== null) i++;      // semivocali dopo il nucleo
    let f = b; while (f > a + 1 && ruolo[f - 1] !== null) f--;  // semivocali prima del nucleo seguente
    if (i >= f) { tagli.push(Math.min(a + 1, f)); continue; }   // nessuna consonante: le semivocali vanno avanti
    const C = l.slice(i, f).join('');
    let prima = 0;                                              // quante consonanti restano alla sillaba precedente
    if (C.length > 1) {
      const dig = /^(ch|gh|gn|sc|qu)/.test(C) || (C.startsWith('gl') && l[f] === 'i');
      if (C[0] === C[1] || (C[0] === 'c' && C[1] === 'q')) prima = 1;
      else if (C[0] === 's' || (dig && C.length <= 3)) prima = 0;
      else if (C.length === 2 && 'lr'.includes(C[1]) && !'lrmn'.includes(C[0])) prima = 0;
      else prima = 1;
    }
    tagli.push(i + prima);
  }
  const out: string[] = []; let da = 0;
  for (const t of tagli) { out.push(L.slice(da, t).join('')); da = t; }
  out.push(L.slice(da).join(''));
  return out;
}

// Sdrucciole frequenti che le regole non riconoscono (vocale tonica chiusa, nessun suffisso tipico).
const SDR = new Set(('anima anime ultimo ultima ultimi ultime numero numeri isola isole tavolo tavola tavoli subito fragile fragili ' +
  'facile facili umile umili simile simili nuvola nuvole lacrima lacrime pagina pagine macchina musica unico unica pubblico giovane giovani ' +
  'albero alberi camera camere abito attimo attimi brivido brividi spirito spiriti limite limiti ordine ordini origine origini immagine immagini ' +
  'vergine margine margini polvere cenere fulmine fulmini uomini termine termini angolo angoli popolo popoli secolo secoli piccolo piccola piccoli piccole ' +
  'simbolo simboli favola favole regola regole stupido rapido rapida timido timida limpido limpida candido candida livido pallido pallida tiepido tiepida ' +
  'umido umida torbido nitido solido liquido arido arida avido gelido gelida fervido languido languida splendido lucido lucida placido placida ' +
  'tacito tacita solito solita subita debito merito spirito transito ambito gomito vomito palpito fremito gemito strepito ' +
  'sabato domenica lunedi rondine rondini vertice indice giudice codice calice salice complice semplice duplice ' +
  'cantico portico carico scarico traffico chierico ' +
  'amano cantano parlano guardano tornano passano restano cercano trovano portano lasciano chiamano pensano sembrano vedono credono vivono scrivono ' +
  'sentono dormono vengono tengono dicono possono vogliono devono debbono salgono cadono corrono mettono nascono crescono piangono ridono tremano ' +
  'brillano volano danzano suonano tacciono giacciono fuggono aprono coprono partono seguono bruciano scendono chiudono muoiono dondolano ' +
  'erano furono fossero avevano ebbero dissero fecero videro vennero diedero stettero ' +
  'essere credere vivere scrivere ridere chiudere nascere crescere correre mettere vincere fingere giungere piangere ardere rompere battere ' +
  'esule utile inutile nobile mobile debole agile docile sterile fertile angelo angeli').split(' '));
const PIANE_ERE = /(?:av|cad|dov|god|par|piac|pot|sap|sed|tac|tem|ten|val|ved|vol|giac|man|suad|sol|dol|pod)er(?:e|lo|la|li|le|mi|ti|ci|vi|si|ne|gli)$/;
const PIANE_ERE_NOMI = new Set('intere sincere severe austere primavere galere chimere atmosfere pantere megere ingegnere leggere messere'.split(' '));
const PIANE_ICO = /(?:am|nem|ant|fat|ort|form|moll|vesc|pud|lombr|ombel|intr|d|pred|bened|maled|contradd|rid|ridd)ic(?:o|a|i|he|hi)$/;
const SUFF_SDR = /(?:abil[ei]|ibil[ei]|evol[ei]|issim[oaie]|esim[oaie]|aggine|udine|[aei]vano|[aei]ssero|[aei]rono|ebbero|[aeo]ndo(?:lo|la|li|le|mi|ti|ci|vi|si|ne))$/;

/** Posizione dell'accento contata dalla fine (1 tronca, 2 piana, 3 sdrucciola), per sole regole. */
export function accentoPerRegola(parola: string, r: string): { daFine: number; certo: boolean } {
  const w = min(parola), n = [...r].filter(x => x === 'N').length;
  if (n <= 1) return { daFine: 1, certo: true };
  let k = 0, segnato = 0;                                   // accento grafico
  for (const c of w) if (èVoc(c)) { if (r[k] === 'N') segnato++; if (ACC.includes(c)) return { daFine: n - segnato + (r[k] === 'N' ? 1 : 0), certo: true }; k++; }
  if (/[lrnm]$/.test(w)) {                                   // forme apocopate: amor, pensier, trovar; ma popol, esser, nobil
    const piena = ['e', 'o'].some(v => { const q = accentoPerRegola(w + v, r + 'N'); return q.daFine === 3; });
    return { daFine: piena ? 2 : 1, certo: true };
  }
  if (/[aeou][iu]$/.test(w) && r.endsWith('NG')) return { daFine: 1, certo: true };   // trovai, colui, eroi
  if (n >= 3) {
    if (SDR.has(w) || SUFF_SDR.test(w)) return { daFine: 3, certo: true };
    if (/er(?:e|lo|la|li|le|mi|ti|ci|vi|si|ne|gli)$/.test(w) && !/ier[ei]$/.test(w) && !PIANE_ERE.test(w) && !PIANE_ERE_NOMI.has(w)) return { daFine: 3, certo: false };
    if (/[^aeiou]ic(?:o|a|i|he)$/.test(w) && !PIANE_ICO.test(w)) return { daFine: 3, certo: false };
  }
  // piana per difetto: la si segnala come presunta solo dove una sdrucciola è plausibile (tremano, nuvola, fragile)
  return { daFine: 2, certo: n < 3 || !/(?:[aoi]no|ol[oaie]|il[ei]|in[ei]|er[oaie]|ic[oaie]|id[oaie]|it[oaie]|im[oaie]|ul[oaie])$/.test(w) };
}

export interface Parola { testo: string; sill: string[]; tonica: number; certo: boolean; nuclei: number; iatoFinale: boolean; rima: string }

export function analizza(parola: string, lessico?: Lessico): Parola {
  const v = lessico?.(min(parola));
  const r = v?.ruoli && v.ruoli.length === ruoli(parola).length ? v.ruoli : ruoli(parola);
  const sill = sillabe(parola, r);
  const nuclei = [...r].filter(x => x === 'N').length;
  const reg = accentoPerRegola(parola, r);
  const daFine = Math.min(Math.max(v?.daFine ?? reg.daFine, 1), Math.max(nuclei, 1));
  const tonica = Math.max(0, sill.length - daFine);
  // vocale tonica seguita da vocale finale (mio, idea, avea): dentro il verso vale una sillaba, in fine verso due
  const iatoFinale = nuclei >= 2 && daFine === 2 && èVoc(min(sill[sill.length - 2]).slice(-1)) && èVoc(min(sill[sill.length - 1])[0]);
  // la rima: dalla vocale tonica alla fine, senza distinguere accenti grafici né vocali aperte e chiuse
  const lettere = [...min(parola)]; const dove: number[] = []; let k = 0;
  lettere.forEach((c, i) => { if (èVoc(c)) { if (r[k] === 'N') dove.push(i); k++; } });
  const da = dove[Math.max(0, dove.length - daFine)] ?? 0;
  const rima = lettere.slice(da).join('').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return { testo: parola, sill, tonica, certo: !!v?.daFine || reg.certo, nuclei, iatoFinale, rima };
}

const ATONE = new Set('il lo la i gli le l un di a da in con su per tra fra e ed o od ma se che mi ti ci vi si ne li del al dal nel sul col dei ai dai nei sui coi non dell nell all sull dall coll quell un una uno della dello delle degli nella nello nelle negli alla allo alle agli dalla dallo dalle dagli sulla sullo sulle sugli'.split(' '));
const NOMI: Record<number, string> = { 2: 'bisillabo', 3: 'trisillabo', 4: 'quaternario', 5: 'quinario', 6: 'senario', 7: 'settenario',
  8: 'ottonario', 9: 'novenario', 10: 'decasillabo', 11: 'endecasillabo', 12: 'dodecasillabo', 14: 'doppio settenario' };

export interface SillabaMetrica { testo: string; tonica: boolean; incerta: boolean; giuntura?: number }
export interface Scansione {
  sillabe: SillabaMetrica[]; misura: number; nome: string; uscita: 'tronco' | 'piano' | 'sdrucciolo' | '';
  ictus: number[]; giunture: { n: number; tra: string; sinalefe: boolean }[]; incerta: boolean;
}

/** Scansione metrica di un verso. dialefi: numeri d'ordine degli incontri vocalici da NON fondere. */
export function scandisci(verso: string, lessico?: Lessico, dialefi: number[] = []): Scansione {
  const vuota: Scansione = { sillabe: [], misura: 0, nome: '', uscita: '', ictus: [], giunture: [], incerta: false };
  const pezzi = [...verso.matchAll(/[\p{L}\p{M}]+/gu)].map(m => analizza(m[0], lessico));
  const parole = pezzi.filter(p => p.nuclei > 0);
  if (!parole.length) return vuota;
  const ultima = parole[parole.length - 1];
  const out: SillabaMetrica[] = []; const giunture: Scansione['giunture'] = [];
  let prefisso = '', precedente: Parola | null = null, consonanteInMezzo = false, tonicaUltima = -1;
  for (let q = 0; q < pezzi.length; q++) {
    const p = pezzi[q];
    if (p.nuclei === 0) { prefisso += p.testo + '’'; consonanteInMezzo = !/^h$/i.test(p.testo); continue; }
    let s = p.sill.map((t, i) => ({ testo: t, tonica: i === p.tonica && !(ATONE.has(min(p.testo)) && p !== ultima), incerta: i === p.tonica && !p.certo && p.nuclei > 2 }));
    // mio, via, avea: una sillaba dentro il verso, ma se segue vocale la tonica resta sola e fonde l'ultima (vi-a‿era)
    const seg = pezzi[q + 1];
    const segueVocale = !!seg && seg.nuclei > 0 && èVoc(min(seg.testo).replace(/^h/, '')[0]);
    if (p.iatoFinale && p !== ultima && !segueVocale) { const b = s.pop()!, a = s.pop()!; s.push({ testo: a.testo + b.testo, tonica: a.tonica || b.tonica, incerta: a.incerta }); }
    s[0].testo = prefisso + s[0].testo; prefisso = '';
    const iniz = min(p.testo).replace(/^h/, '')[0];
    if (precedente && !consonanteInMezzo && èVoc(min(precedente.testo).slice(-1)) && èVoc(iniz)) {
      const n = giunture.length;
      // terza vocale di fila (selvaggia‿e | aspra): si fonde solo se la sillaba che arriva è atona
      const giàFusa = out[out.length - 1].testo.includes('‿') && precedente.sill.length === 1 && s[0].tonica;
      const urto = out[out.length - 1].tonica && s[0].tonica && precedente.sill.length === 1;   // sì | aspre: due toniche a contatto
      const fondi = !dialefi.includes(n) && !giàFusa && !urto;
      giunture.push({ n, tra: precedente.testo + ' ' + p.testo, sinalefe: fondi });
      if (fondi) { const a = out.pop()!, b = s.shift()!; out.push({ testo: a.testo + '‿' + b.testo, tonica: a.tonica || b.tonica, incerta: a.incerta || b.incerta, giuntura: n }); }
      else out[out.length - 1].giuntura = n;
    }
    out.push(...s); precedente = p; consonanteInMezzo = false;
  }
  if (prefisso) out[out.length - 1].testo += prefisso.replace(/’$/, '');
  // la tonica dell'ultima parola: l'ultima sillaba tonica del verso
  tonicaUltima = out.map(x => x.tonica).lastIndexOf(true);
  if (tonicaUltima < 0) tonicaUltima = out.length - 1;
  const misura = tonicaUltima + 2, dopo = out.length - 1 - tonicaUltima;
  return {
    sillabe: out, misura, nome: NOMI[misura] ?? `verso di ${misura} sillabe`,
    uscita: dopo === 0 ? 'tronco' : dopo === 1 ? 'piano' : 'sdrucciolo',
    ictus: out.flatMap((x, i) => x.tonica && i <= tonicaUltima ? [i + 1] : []),
    giunture, incerta: !ultima.certo && ultima.nuclei > 2,
  };
}

/** Vocali e consonanti di una chiave di rima, per assonanza e consonanza. */
export const vocaliDi = (rima: string) => rima.replace(/[^aeiou]/g, '');
export const consonantiDi = (rima: string) => rima.replace(/[aeiou]/g, '-').replace(/-+/g, '-');

/** Ultima parola del verso che abbia almeno una vocale. */
export function ultimaParola(verso: string): string | null {
  const p = [...verso.matchAll(/[\p{L}\p{M}]+/gu)].map(m => m[0]).filter(w => /[aeiouàèéìíòóùú]/i.test(w));
  return p.length ? p[p.length - 1] : null;
}
