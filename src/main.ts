import '@fontsource/eb-garamond/400.css'; import '@fontsource/eb-garamond/400-italic.css'; import '@fontsource/eb-garamond/500.css'; import '@fontsource/eb-garamond/500-italic.css'; import '@fontsource/eb-garamond/600.css'; import '@fontsource/eb-garamond/600-italic.css';
import './stile.css';
document.documentElement.dataset.avviata = '1';
import { EditorView, highlightActiveLine, keymap, placeholder, gutter, GutterMarker, Decoration, ViewPlugin, WidgetType, type DecorationSet, type ViewUpdate } from '@codemirror/view';
import { EditorState, Annotation, RangeSetBuilder, StateField, type Text } from '@codemirror/state';
declare const __VERSIONE__: { numero: string; commit: string; data: string };
import { scandisci, analizza, ultimaParola, vocaliDi, consonantiDi, type Lessico } from './metrica';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { tutti, salva, nuovoId, soloMemoria, SCHEMA, type Poesia, type Frammento } from './db';
import { config } from './firebase-config';
import { creaDocx, stampa, leggi, zitto, staLeggendo, type Brano } from './uscite';
import { impostazioni, chiedi, riduciFoto, MODELLO_PREDEFINITO, SISTEMA_LETTORE, SISTEMA_DOMANDA, SISTEMA_FOTO } from './modello';
import { FORME, controlla, tracciaRestante, tracciaIntera, type Esito, type Verso, type Gruppo, type Forma } from './forme';
import { scomponi, scheda, aggiungi, togli, sostituisci, sospese, type Pezzo } from './parole';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const data = (t: number) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

const arch = { poesie: [] as Poesia[], frammenti: [] as Frammento[] };   // tutto, segnaposto compresi
let poesie: Poesia[] = [];         // le pagine visibili, in ordine
let frammenti: Frammento[] = [];
let sinc: Awaited<ReturnType<typeof import('./sync')['avvia']>> | null = null;
let statoSinc = '';
function vista() {
  const id = poesie[qui]?.id;
  poesie = arch.poesie.filter(p => !p.via).sort((a, b) => a.ordine - b.ordine);
  frammenti = arch.frammenti.filter(f => !f.via).sort((a, b) => b.creato - a.creato);
  const i = poesie.findIndex(p => p.id === id);
  qui = i >= 0 ? i : Math.max(0, Math.min(qui, poesie.length - 1));
}
let qui = 0;                       // indice della pagina aperta
let modo: 'scrivi' | 'parole' = 'scrivi';
let timer = 0;
let silenzio = false;              // true mentre si carica una pagina nell'editor

const corrente = () => poesie[qui];

// ---------- metrica ----------
let eccezioni: Record<string, string> = {};        // lessico distribuito con l'app: solo le parole che sfuggono alle regole
let personale: Record<string, number> = {};        // accenti corretti dall'autore (parola → posizione dalla fine)
const lessico: Lessico = w => {
  const v = eccezioni[w], d = personale[w];
  if (!v && !d) return undefined;
  const [r, a] = (v ?? '').split(',');
  return { ruoli: r || undefined, daFine: d ?? (a ? +a : undefined) };
};
const ID_LESSICO = 'lessico-personale';
function leggiPersonale() { personale = (arch.frammenti.find(f => f.id === ID_LESSICO)?.voci as Record<string, number>) ?? {}; }
async function fissaAccento(parola: string, daFine: number) {
  let f = arch.frammenti.find(x => x.id === ID_LESSICO);
  if (!f) { f = { id: ID_LESSICO, testo: '', creato: Date.now(), rev: nuovoId(), via: true, voci: {} }; arch.frammenti.push(f); }
  (f.voci as Record<string, number>)[parola.toLocaleLowerCase('it')] = daFine; f.rev = nuovoId();
  await salva('frammenti', f); sinc?.manda('frammenti', f); leggiPersonale(); rinfrescaMargine();
}
const Aggiorna = Annotation.define<boolean>();
function rinfrescaMargine() { giro++; editor.dispatch({ annotations: Aggiorna.of(true) }); aggiornaPiede(); }
const misuraDi = (verso: string) => scandisci(verso, lessico, corrente()?.metrica?.[verso.trim()]);
// ---------- rime ----------
interface RigaSchema { lettera: string; colore: number; da: number; a: number; misura: number; incerta: boolean; rima: string; parola: string }
let memoSchema = { testo: '\u0000', giro: -1, righe: [] as (RigaSchema | null)[] }; let giro = 0;
function schemaDi(testo: string): (RigaSchema | null)[] {
  if (memoSchema.testo === testo && memoSchema.giro === giro) return memoSchema.righe;
  const versi = testo.split('\n'); const conta = new Map<string, number>();
  const grezze = versi.map(v => {
    const u = v.trim() ? ultimaParola(v) : null; if (!u) return null;
    const s = misuraDi(v); const rima = analizza(u, lessico).rima; conta.set(rima, (conta.get(rima) ?? 0) + 1);
    const da = v.lastIndexOf(u); return { rima, da, a: da + u.length, misura: s.misura, incerta: s.incerta, parola: u.toLocaleLowerCase('it') };
  });
  const lettere = new Map<string, number>();
  const righe = grezze.map(g => {
    if (!g) return null;
    if ((conta.get(g.rima) ?? 0) < 2) return { ...g, lettera: 'x', colore: -1 };
    if (!lettere.has(g.rima)) lettere.set(g.rima, lettere.size);
    const n = lettere.get(g.rima)!; return { ...g, lettera: 'ABCDEFGHIJKLMNOPQRSTUVWYZ'[n % 25], colore: n };
  });
  memoSchema = { testo, giro, righe }; return righe;
}
/** Schema per strofe (ABBA ABBA CDC DCD) e, se riconoscibile, nome della forma. */
function riepilogo(testo: string): string {
  const righe = schemaDi(testo); const strofe: RigaSchema[][] = [[]];
  for (const r of righe) { if (r) strofe[strofe.length - 1].push(r); else if (strofe[strofe.length - 1].length) strofe.push([]); }
  const piene = strofe.filter(x => x.length); if (!piene.length) return '';
  const tutti = piene.flat(), n = piene.map(x => x.length).join('+'), misure = [...new Set(tutti.map(x => x.misura))];
  const tutte11 = misure.length === 1 && misure[0] === 11;
  let forma = '';
  if (tutte11 && n === '4+4+3+3') forma = 'sonetto';
  else if (tutte11 && n === '8' && tutti.map(x => x.lettera).join('') === 'ABABABCC') forma = 'ottava';
  else if (tutte11 && tutti.length >= 6 && piene.every(x => x.length === 3)) forma = 'terzine';
  else if (n === '3' && tutti.map(x => x.misura).join('-') === '5-7-5') forma = 'haiku';
  else if (tutte11 && piene.length > 1 && piene.every(x => x.length === 4)) forma = 'quartine di endecasillabi';
  else if (misure.length === 1 && tutti.length > 2) forma = `${tutti.length} versi di ${misure[0]} sillabe`;
  const schema = tutti.some(x => x.colore >= 0) ? piene.map(x => x.map(y => y.lettera).join('')).join(' ') : '';
  return [forma, schema].filter(Boolean).join(' · ');
}
/** Esito della guida per la forma scelta nella pagina aperta; null in verso libero. */
let memoForma = { chiave: '', esito: null as Esito | null };
function esitoForma(): Esito | null {
  const p = corrente(); const f = FORME.find(x => x.id === p?.forma); if (!p || !f) return null;
  const chiave = f.id + giro + p.testo; if (memoForma.chiave === chiave) return memoForma.esito;
  const strofe: Verso[][] = [[]];
  schemaDi(p.testo).forEach((r, riga) => { if (r) strofe[strofe.length - 1].push({ riga, misura: r.misura, rima: r.rima, parola: r.parola }); else if (strofe[strofe.length - 1].length) strofe.push([]); });
  memoForma = { chiave, esito: controlla(f, strofe.filter(x => x.length)) }; return memoForma.esito;
}
const colori = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(v: EditorView) { this.decorations = this.calcola(v); }
  update(u: ViewUpdate) { if (u.docChanged || u.transactions.some(t => t.annotation(Aggiorna))) this.decorations = this.calcola(u.view); }
  calcola(v: EditorView) {
    const b = new RangeSetBuilder<Decoration>(); const testo = v.state.doc.toString(); const righe = schemaDi(testo); let pos = 0;
    testo.split('\n').forEach((t, i) => { const r = righe[i]; if (r && r.colore >= 0) b.add(pos + r.da, pos + r.a, Decoration.mark({ class: 'rima rima-' + (r.colore % 8) })); pos += t.length + 1; });
    return b.finish();
  }
}, { decorations: v => v.decorations });
// Silenzio: le righe fuori dalla strofa del cursore arretrano
const altrove = Decoration.line({ class: 'altrove' });
const strofa = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(v: EditorView) { this.decorations = this.calcola(v); }
  update(u: ViewUpdate) { this.decorations = this.calcola(u.view); }
  calcola(v: EditorView) {
    const b = new RangeSetBuilder<Decoration>(); if (!document.body.classList.contains('solo-testo')) return b.finish();
    const d = v.state.doc, qui = d.lineAt(v.state.selection.main.head).number; let da = qui, a = qui;
    if (d.line(qui).text.trim()) { while (da > 1 && d.line(da - 1).text.trim()) da--; while (a < d.lines && d.line(a + 1).text.trim()) a++; }
    for (let n = 1; n <= d.lines; n++) if (n < da || n > a) b.add(d.line(n).from, d.line(n).from, altrove);
    return b.finish();
  }
}, { decorations: v => v.decorations });

// ---------- aspetto: tema, righe, livello di analisi ----------
const pref = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem('calamus-' + k); localStorage.setItem('calamus-' + k, v); } catch {} return null; };
const LUCI = ['Solo testo', 'Misure', 'Misure e rime'];
let luce = Math.min(2, Math.max(0, +(pref('luce') ?? 2))), tacere = 0;
function applicaAspetto() {
  const tema = pref('tema') ?? 'auto'; if (tema === 'auto') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = tema;
  document.body.classList.toggle('righe', pref('righe') === 'si');
  [0, 1, 2].forEach(i => document.body.classList.toggle('luce-' + i, i === luce));
  const b = document.getElementById('b-luce'); if (b) b.textContent = LUCI[luce];
  const scuro = tema === 'scuro' || (tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scuro ? '#0c0d10' : '#e8e1d3');
}
function staScrivendo() { document.body.classList.add('scrivendo'); clearTimeout(tacere); tacere = window.setTimeout(() => document.body.classList.remove('scrivendo'), 2000); }

// ---------- traccia del modello: i versi che restano da scrivere, come segnaposti sotto il testo ----------
function htmlGruppi(gruppi: Gruppo[], staccoIniziale = false): string {
  return gruppi.map((g, i) => `${i > 0 || staccoIniziale ? '<div class="tr-stacco"></div>' : ''}${g.versi.map(([rima, misura], n) =>
    `<div class="tr-verso"><span class="tr-linea"></span><span class="tr-nota">${n === 0 && g.parte ? `<i>${esc(g.parte)}</i> · ` : ''}<b>${esc(rima)}</b> · ${esc(misura)}</span></div>`).join('')}`).join('');
}
class Traccia extends WidgetType {
  constructor(readonly html: string) { super(); }
  eq(o: Traccia) { return o.html === this.html; }
  toDOM() { const d = document.createElement('div'); d.className = 'traccia'; d.setAttribute('aria-label', 'Versi che restano da scrivere secondo il modello'); d.innerHTML = this.html; return d; }
  ignoreEvent() { return true; }
}
function calcolaTraccia(doc: Text): DecorationSet {
  const f = FORME.find(x => x.id === poesie[qui]?.forma); if (!f) return Decoration.none;
  const t = tracciaRestante(f, doc.toString());
  const html = htmlGruppi(t.gruppi, t.stacco) + (t.nota ? `<div class="tr-coda">${esc(t.nota)}</div>` : '');
  return html ? Decoration.set([Decoration.widget({ widget: new Traccia(html), block: true, side: 1 }).range(doc.length)]) : Decoration.none;
}
const traccia = StateField.define<DecorationSet>({
  create: st => calcolaTraccia(st.doc),
  update: (v, tr) => tr.docChanged || tr.annotation(Aggiorna) ? calcolaTraccia(tr.state.doc) : v,
  provide: f => EditorView.decorations.from(f),
});

class Misura extends GutterMarker {
  constructor(readonly t: string, fuori = false) { super(); this.elementClass = fuori ? 'fuori' : ''; }
  eq(o: Misura) { return o.t === this.t && o.elementClass === this.elementClass; }
  toDOM() { const e = document.createElement('span'); e.textContent = this.t; return e; }
}
const margine = gutter({
  class: 'cm-misura',
  lineMarker(view, riga) {
    const n = view.state.doc.lineAt(riga.from).number - 1; const r = schemaDi(view.state.doc.toString())[n];
    const haVarianti = !!corrente()?.varianti?.[view.state.doc.lineAt(riga.from).text.trim()]?.length;
    return r?.misura ? new Misura((haVarianti ? '• ' : '') + r.misura + (r.incerta ? '?' : '') + (r.colore >= 0 ? ' ' + r.lettera : ''), !!esitoForma()?.righe.has(n)) : null;
  },
  lineMarkerChange: u => u.docChanged || u.transactions.some(t => t.annotation(Aggiorna)),
  domEventHandlers: { mousedown(view, riga) { apriScansione(view.state.doc.lineAt(riga.from).number - 1); return true; } },
});

// ---------- editor ----------
const editor = new EditorView({
  parent: $('editor'),
  state: EditorState.create({
    doc: '',
    extensions: [
      margine, colori, strofa, highlightActiveLine(), traccia, history(), keymap.of([...defaultKeymap, ...historyKeymap]), EditorView.lineWrapping,
      placeholder('Scrivi qui il primo verso…'),
      EditorView.contentAttributes.of({ autocapitalize: 'sentences', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Testo della poesia' }),
      EditorView.updateListener.of(u => {
        if (!u.docChanged || silenzio) return;
        nascondiPillola(); staScrivendo();
        const p = corrente(), nuovo = u.state.doc.toString();
        if (Date.now() - p.modificata > 10 * 60e3) fissaStesura(p, p.modificata);   // si riprende dopo una pausa: lo stato di prima resta in cronologia
        if (p.varianti) {                                                              // un solo verso ritoccato: le sue varianti lo seguono
          const a = p.testo.split('\n'), b = nuovo.split('\n');
          if (a.length === b.length) { const d = a.flatMap((x, i) => x !== b[i] ? [i] : []);
            if (d.length === 1) { const da = a[d[0]].trim(), verso = b[d[0]].trim(); if (p.varianti[da] && verso && !p.varianti[verso]) { p.varianti[verso] = p.varianti[da]; delete p.varianti[da]; } } }
        }
        p.testo = nuovo;
        programmaSalvataggio(); aggiornaPiede();
      }),
    ],
  }),
});

function aggiornaPiede() {
  const p = corrente(); if (!p) return;
  $('inviti').hidden = !!(p.testo.trim() || p.titolo.trim() || p.forma) || modo !== 'scrivi';
  const m = /(\d+) di (\d+)/.exec($('conta').textContent ?? ''); $('n-conta').textContent = m ? `${m[1]}/${m[2]}` : '';
  $('n-parole').setAttribute('aria-pressed', String(modo === 'parole'));
  const r = riepilogo(p.testo); const f = FORME.find(x => x.id === p.forma); const e = esitoForma();
  const schema = r.includes('·') ? r.split(' · ').pop()! : /^[A-Zx ]+$/.test(r) ? r : '';
  $('piede').textContent = (f && e ? `${f.nome}: ${e.sintesi}${schema ? ' · ' + schema : ''}` : r || 'forma libera') + ' — ' + data(p.modificata);
}
function fissaStesura(p: Poesia, quando = Date.now()): boolean {
  if (!p.testo.trim() || p.stesure?.at(-1)?.testo === p.testo) return false;
  (p.stesure ??= []).push({ quando, testo: p.testo, titolo: p.titolo });
  if (p.stesure.length > 40) p.stesure.splice(0, p.stesure.length - 40);
  return true;
}
// ---------- parola toccata nel testo: sinonimi e rime in una striscia ----------
let pillolaSu: Pezzo | null = null;
let pillolaVia = 0;
function nascondiPillola() { clearTimeout(pillolaVia); if (!pillolaSu) return; pillolaSu = null; $('pillola').hidden = true; }
function parolaAlla(pos: number): { riga: number; pz: Pezzo } | null {
  const l = editor.state.doc.lineAt(pos), off = pos - l.from;
  const pz = scomponi(l.text).find(x => x.parola && x.da <= off && off <= x.a && x.testo.length > 1);
  return pz ? { riga: l.number - 1, pz } : null;
}
let pillolaPos = 0;
function posaPillola() {
  const box = $('pillola'), st = box.style, vv = window.visualViewport; if (box.hidden) return;
  st.top = st.bottom = st.left = st.transform = st.width = '';
  if (matchMedia('(min-width: 900px) and (pointer: fine)').matches) {
    const c = editor.coordsAtPos(pillolaPos); if (!c) return; const w = Math.min(416, innerWidth - 16);
    st.width = box.classList.contains('chiusa') ? '' : w + 'px'; st.transform = 'none'; st.left = Math.max(8, Math.min(c.left - 24, innerWidth - w - 8)) + 'px';
    if (c.bottom + 140 < innerHeight) st.top = (c.bottom + 8) + 'px'; else { st.top = 'auto'; st.bottom = (innerHeight - c.top + 8) + 'px'; }
  } else {                                                 // sul telefono: dal lato opposto a quello della parola, mai sopra di lei
    const tastiera = Math.max(0, vv ? innerHeight - vv.height - vv.offsetTop : 0), c = editor.coordsAtPos(pillolaPos);
    const alto = vv?.offsetTop ?? 0, visibile = (vv?.height ?? innerHeight), inAlto = !c || (c.top + c.bottom) / 2 - alto < visibile / 2;
    if (inAlto) { st.top = 'auto'; st.bottom = (tastiera > 120 ? tastiera + 6 : 76) + 'px'; }
  }
}
window.visualViewport?.addEventListener('resize', posaPillola); addEventListener('resize', posaPillola);
function mostraPillola(riga: number, pz: Pezzo, aperta = false) {
  const p = corrente(), box = $('pillola'); clearTimeout(pillolaVia);
  if (pref('suggerimenti') === 'no') return;
  pillolaSu = pz; pillolaPos = editor.state.doc.line(riga + 1).from + pz.da; box.classList.toggle('chiusa', !aperta);
  if (!aperta) {                                           // un'etichetta sola: si apre se la tocchi, se ne va da sé
    box.innerHTML = `<button id="pl-apri"><b>«${esc(pz.testo)}»</b> sinonimi e rime ›</button><button id="pl-chiudi" aria-label="Chiudi">×</button>`;
    box.hidden = false; posaPillola();
    $('pl-apri').onclick = () => mostraPillola(riga, pz, true); $('pl-chiudi').onclick = nascondiPillola;
    pillolaVia = window.setTimeout(() => { if (pillolaSu === pz) nascondiPillola(); }, 4500); return;
  }
  box.innerHTML = `<div class="pl-testa"><b>«${esc(pz.testo)}»</b><span class="spazio"></span><button id="pl-scheda">Scheda</button><button id="pl-rime">Rimario</button><button id="pl-chiudi" aria-label="Chiudi">×</button></div>
    <div class="pl-riga" id="pl-sin"><i>sinonimi</i><span>…</span></div><div class="pl-riga" id="pl-rim"><i>rime</i><span>…</span></div>`;
  box.hidden = false; posaPillola();
  $('pl-chiudi').onclick = nascondiPillola;
  $('pl-scheda').onclick = () => { nascondiPillola(); apriParola(riga, pz); };
  $('pl-rime').onclick = () => { nascondiPillola(); apriRimario(pz.testo); };
  const scegli = async (w: string) => {                    // la parola scelta va nel verso, quella tolta resta in scheda
    aggiungi(p, pz.testo, w, 'app'); sostituisci(p, riga, pz, w);
    silenzio = true; editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: p.testo } }); silenzio = false;
    await salvaOra(); rinfrescaMargine();
    const nuovo = scomponi(p.testo.split('\n')[riga]).find(x => x.da === pz.da); if (nuovo) mostraPillola(riga, nuovo, true);
  };
  const riempi = (id: string, nome: string, parole: string[], vuoto: string) => {
    if (pillolaSu !== pz) return; const e = document.getElementById(id); if (!e) return;
    e.innerHTML = `<i>${nome}</i>` + (parole.length ? parole.map(w => `<button data-w="${esc(w)}">${esc(w)}</button>`).join('') : `<span>${vuoto}</span>`);
    e.querySelectorAll<HTMLElement>('[data-w]').forEach(b => b.onclick = () => scegli(b.dataset.w!));
  };
  caricaSinonimi().then(d => riempi('pl-sin', 'sinonimi', (cercaSinonimi(d, pz.testo)?.voci ?? []).slice(0, 14), 'nessuno nel dizionario')).catch(() => riempi('pl-sin', 'sinonimi', [], 'serve la rete la prima volta'));
  caricaRimario().then(r => riempi('pl-rim', 'rime', (r.get(analizza(pz.testo, lessico).rima) ?? '').split(' ').filter(w => w && w !== pz.testo.toLocaleLowerCase('it')).slice(0, 16), 'nessuna')).catch(() => riempi('pl-rim', 'rime', [], 'serve la rete la prima volta'));
}

function programmaSalvataggio() {
  $('stato').textContent = 'scrivo…';
  clearTimeout(timer);
  timer = window.setTimeout(salvaOra, 450);
}
async function salvaOra() {
  clearTimeout(timer);
  const p = corrente(); if (!p) return;
  p.modificata = Date.now(); p.rev = nuovoId();
  await salva('poesie', p);
  $('stato').textContent = soloMemoria ? 'archivio non disponibile: solo in memoria' : (sinc?.utente() ? 'salvato' : sinc ? 'Accedi per sincronizzare' : 'salvato sul dispositivo');
  sinc?.manda('poesie', p);
  aggiornaPiede();
}
addEventListener('visibilitychange', () => { if (document.hidden) salvaOra(); });
addEventListener('pagehide', () => { salvaOra(); });

// ---------- pagine ----------
function nuovaPoesia(testo = ''): Poesia {
  const ora = Date.now();
  return { id: nuovoId(), titolo: '', testo, ordine: Math.floor(Math.max(0, ...arch.poesie.map(p => p.ordine))) + 1, creata: ora, modificata: ora, schede: [], rev: nuovoId() };
}

function mostra() {
  const p = corrente();
  silenzio = true;
  editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: p.testo } });
  silenzio = false;
  $<HTMLInputElement>('titolo').value = p.titolo;
  $('conta').textContent = `pagina ${qui + 1} di ${poesie.length}`;
  aggiornaPiede();
  $<HTMLButtonElement>('b-prec').disabled = qui === 0;
  $('b-succ').setAttribute('aria-label', qui === poesie.length - 1 ? 'Nuova pagina' : 'Pagina successiva');
  impostaModo(modo);
}

// Sfoglio: una copia ferma della pagina ruota sul dorso mentre sotto compare l'altra.
async function vai(n: number) {
  if (n < 0 || n >= poesie.length || n === qui) return;
  await salvaOra();
  const avanti = n > qui;
  const pagina = $('pagina');
  const copia = () => { const c = pagina.cloneNode(true) as HTMLElement; c.removeAttribute('id'); c.className = 'foglio-volante';
    c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); c.setAttribute('aria-hidden', 'true'); return c; };
  if (avanti) {
    const f = copia(); $('libro').append(f);
    qui = n; mostra();
    f.classList.add('gira-avanti'); f.onanimationend = () => f.remove();
  } else {
    const vecchia = qui; qui = n; mostra();
    const f = copia();           // la pagina d'arrivo, che torna a posarsi
    qui = vecchia; mostra(); $('libro').append(f);
    f.classList.add('gira-indietro');
    f.onanimationend = () => { qui = n; mostra(); f.remove(); };
  }
}

async function aggiungiPagina(testo = '') {
  await salvaOra();
  const p = nuovaPoesia(testo); arch.poesie.push(p); poesie.push(p); await salva('poesie', p); sinc?.manda('poesie', p);
  modo = 'scrivi';
  await vai(poesie.length - 1);
  if (!testo) editor.focus();
}

// ---------- modi ----------
function impostaModo(m: typeof modo) {
  modo = m;
  $('m-scrivi').setAttribute('aria-selected', String(m === 'scrivi'));
  $('m-parole').setAttribute('aria-selected', String(m === 'parole'));
  $('editor').hidden = m !== 'scrivi'; $('parole').hidden = m !== 'parole';
  if (m === 'parole') disegnaParole();
}

function disegnaParole(attiva?: { riga: number; da: number }) {
  const p = corrente(); const box = $('parole'); box.textContent = '';
  if (!p.testo.trim()) { box.innerHTML = '<p class="verso" style="color:var(--tenue);font-style:italic;text-indent:0;padding:0">Nessun verso ancora: passa a «Scrivi».</p>'; return; }
  p.testo.split('\n').forEach((v, riga) => {
    const d = document.createElement('div'); d.className = 'verso' + (v ? '' : ' vuoto');
    for (const pz of scomponi(v)) {
      if (!pz.parola) { d.append(pz.testo); continue; }
      const b = document.createElement('button'); b.className = 'etichetta'; b.textContent = pz.testo;
      const s = scheda(p, pz.testo);
      if (s) { b.classList.add('con-scheda'); b.title = s.opzioni.map(o => o.testo).join(', '); }
      if (attiva && attiva.riga === riga && attiva.da === pz.da) b.classList.add('attiva');
      b.onclick = () => apriParola(riga, pz);
      d.append(b);
    }
    box.append(d);
  });
  const so = sospese(p);
  if (so.length) {
    const d = document.createElement('div'); d.className = 'sospese'; d.append('In sospeso: ');
    for (const s of so) { const b = document.createElement('button'); b.textContent = s.parola; b.onclick = () => apriSospesa(s.parola); d.append(b); }
    box.append(d);
  }
}

// ---------- fogli inferiori ----------
function apriFoglio(html: string) { $('foglio').classList.remove('alto', 'tutto'); $('foglio').innerHTML = html; $('foglio').hidden = false; $('velo').hidden = false; }
function chiudiFoglio() { $('foglio').classList.remove('alto', 'tutto'); $('foglio').hidden = true; $('velo').hidden = true; if (modo === 'parole') disegnaParole(); }
$('velo').onclick = chiudiFoglio;
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('foglio').hidden) chiudiFoglio(); });

// ---------- rimario e sinonimi: scaricati alla prima richiesta ----------
let rimario: Map<string, string> | null = null, sinonimi: Record<string, string> | null = null;
async function caricaRimario() {
  if (!rimario) { const t = await (await fetch('rimario.txt')).text(); rimario = new Map(t.split('\n').map(r => { const i = r.indexOf(':'); return [r.slice(0, i), r.slice(i + 1)] as [string, string]; })); }
  return rimario;
}
async function caricaSinonimi() { if (!sinonimi) sinonimi = await (await fetch('sinonimi.json')).json(); return sinonimi!; }
/** Sinonimi della parola o, se è una forma flessa, della sua forma base più probabile. */
function cercaSinonimi(d: Record<string, string>, parola: string): { base: string; voci: string[] } | null {
  const w = parola.toLocaleLowerCase('it');
  const prove = [w, w.replace(/he$/, 'a'), w.replace(/hi$/, 'o'), w.replace(/i$/, 'o'), w.replace(/i$/, 'e'), w.replace(/e$/, 'a'), w.replace(/a$/, 'o'), w.replace(/i$/, 'a')];
  for (const b of prove) if (d[b]) return { base: b, voci: d[b].split(' ') };
  return null;
}

async function apriRimario(origine: string, cerca = origine, indietro?: () => void) {
  apriFoglio('<h2>Rimario</h2><p class="nota">Apro il rimario…</p>');
  let r: Map<string, string>;
  try { r = await caricaRimario(); } catch { apriFoglio('<h2>Rimario</h2><p class="nota">Il rimario si scarica alla prima apertura: serve la rete, poi resta sul dispositivo.</p><div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>'); $('chiudi').onclick = chiudiFoglio; return; }
  const chiave = analizza(cerca, lessico).rima, p = corrente();
  const perfette = (r.get(chiave) ?? '').split(' ').filter(w => w && w !== cerca.toLocaleLowerCase('it'));
  const affini = (uguale: (k: string) => boolean) => { const out: string[] = []; for (const [k, v] of r) if (k !== chiave && uguale(k)) out.push(...v.split(' ').slice(0, 6)); return out.slice(0, 60); };
  const ass = affini(k => k.length > 1 && vocaliDi(k) === vocaliDi(chiave) && k.length === chiave.length);
  const cons = affini(k => k.length > 1 && consonantiDi(k) === consonantiDi(chiave) && /[^aeiou]/.test(k));
  const giàIn = new Set(scheda(p, origine)?.opzioni.map(o => o.testo) ?? []);
  const elenco = (v: string[], max: number) => v.length ? `<div class="alternative rimario">${v.slice(0, max).map(w => `<span><button data-r="${esc(w)}"${giàIn.has(w) ? ' disabled' : ''}>${esc(w)}</button></span>`).join('')}</div>${v.length > max ? `<p class="nota">e altre ${v.length - max}</p>` : ''}` : '<p class="nota">Nessuna.</p>';
  apriFoglio(`<h2>Rime in «‑${esc(chiave)}»</h2>
    <form class="fila" id="f-rim" style="margin:0 0 .4rem"><input id="i-rim" value="${esc(cerca)}" autocapitalize="none" autocomplete="off" enterkeyhint="search" aria-label="Parola da rimare"><button class="bordo">Cerca</button></form>
    <p class="nota">Tocca una parola per tenerla tra le alternative di «${esc(origine)}».</p>
    <h3>Rime</h3>${elenco(perfette, 120)}
    <h3>Assonanze</h3>${elenco(ass, 60)}
    <h3>Consonanze</h3>${elenco(cons, 60)}
    <div class="fila">${indietro ? '<button class="bordo" id="indietro">Indietro</button>' : ''}<button class="bordo" id="chiudi">Chiudi</button></div>`);
  $<HTMLFormElement>('f-rim').onsubmit = e => { e.preventDefault(); const v = $<HTMLInputElement>('i-rim').value.trim(); if (v) apriRimario(origine, v, indietro); };
  $('foglio').querySelectorAll<HTMLButtonElement>('[data-r]').forEach(b => b.onclick = async () => { aggiungi(p, origine, b.dataset.r!, 'app'); b.disabled = true; await salvaOra(); });
  if (indietro) $('indietro').onclick = indietro;
  $('chiudi').onclick = chiudiFoglio;
}

function htmlAlternative(parola: string) {
  const s = scheda(corrente(), parola);
  if (!s?.opzioni.length) return '<p class="nota">Ancora nessuna alternativa per questa parola.</p>';
  return '<div class="alternative">' + s.opzioni.map((o, i) =>
    `<span><button data-usa="${i}">${esc(o.testo)}</button><button data-togli="${i}" aria-label="Togli ${esc(o.testo)}">×</button></span>`).join('') + '</div>';
}

function apriParola(riga: number, pz: Pezzo) {
  const p = corrente();
  disegnaParole({ riga, da: pz.da });
  apriFoglio(`<h2>«${esc(pz.testo)}»</h2>
    <h3>Alternative tenute in memoria</h3><div id="alt">${htmlAlternative(pz.testo)}</div>
    <p class="nota">Tocca un'alternativa per provarla nel verso: la parola tolta resta qui, pronta a tornare.</p>
    <form class="fila" id="f-alt"><input id="i-alt" placeholder="Aggiungi una parola tua" autocapitalize="none" autocomplete="off" enterkeyhint="done"><button class="pieno">Aggiungi</button></form>
    <h3>Sinonimi suggeriti</h3><div id="sin"><p class="nota">Cerco…</p></div>
    <div class="fila"><button class="bordo" id="b-rime">Rime di «${esc(pz.testo)}»</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('b-rime').onclick = () => apriRimario(pz.testo, pz.testo, () => apriParola(riga, pz));
  caricaSinonimi().then(d => {
    const box = document.getElementById('sin'); if (!box) return;
    const t = cercaSinonimi(d, pz.testo); const già = new Set(scheda(p, pz.testo)?.opzioni.map(o => o.testo) ?? []);
    if (!t) { box.innerHTML = '<p class="nota">Nessun sinonimo nel dizionario per questa parola.</p>'; return; }
    box.innerHTML = (t.base !== pz.testo.toLocaleLowerCase('it') ? `<p class="nota">Da «${esc(t.base)}»; la forma va accordata al verso.</p>` : '') +
      `<div class="alternative rimario">${t.voci.map(w => `<span><button data-s="${esc(w)}"${già.has(w) ? ' disabled' : ''}>${esc(w)}</button></span>`).join('')}</div>`;
    box.querySelectorAll<HTMLButtonElement>('[data-s]').forEach(b => b.onclick = async () => { aggiungi(p, pz.testo, b.dataset.s!, 'app'); b.disabled = true; await salvaOra(); ridisegna(); });
  }).catch(() => { const box = document.getElementById('sin'); if (box) box.innerHTML = '<p class="nota">I sinonimi si scaricano alla prima apertura: serve la rete, poi restano sul dispositivo.</p>'; });
  const ridisegna = () => { $('alt').innerHTML = htmlAlternative(pz.testo); lega(); };
  const lega = () => {
    $('alt').querySelectorAll<HTMLElement>('[data-usa]').forEach(b => b.onclick = async () => {
      const scelta = scheda(p, pz.testo)!.opzioni[+b.dataset.usa!].testo;
      sostituisci(p, riga, pz, scelta);
      silenzio = true; editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: p.testo } }); silenzio = false;
      await salvaOra();
      const nuovo = scomponi(p.testo.split('\n')[riga]).find(x => x.da === pz.da)!;
      apriParola(riga, nuovo);
    });
    $('alt').querySelectorAll<HTMLElement>('[data-togli]').forEach(b => b.onclick = async () => {
      togli(p, pz.testo, scheda(p, pz.testo)!.opzioni[+b.dataset.togli!].testo); await salvaOra(); ridisegna();
    });
  };
  lega();
  $<HTMLFormElement>('f-alt').onsubmit = async e => {
    e.preventDefault(); const i = $<HTMLInputElement>('i-alt');
    aggiungi(p, pz.testo, i.value); i.value = ''; await salvaOra(); ridisegna(); i.focus();
  };
  $('chiudi').onclick = chiudiFoglio;
}

function apriSospesa(parola: string) {
  const p = corrente(); const s = scheda(p, parola)!;
  apriFoglio(`<h2>«${esc(parola)}», in sospeso</h2>
    <p class="nota">Questa parola non è più nel testo. Le sue alternative restano finché non le scarti.</p>
    <div class="alternative">${s.opzioni.map(o => `<span><button disabled>${esc(o.testo)}</button></span>`).join('')}</div>
    <div class="fila"><button class="bordo rosso" id="scarta">Scarta la scheda</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('scarta').onclick = async () => { p.schede = p.schede.filter(x => x !== s); await salvaOra(); chiudiFoglio(); };
  $('chiudi').onclick = chiudiFoglio;
}

const ORD = ['', '1ª', '2ª', '3ª', '4ª', '5ª', '6ª', '7ª', '8ª', '9ª', '10ª', '11ª', '12ª', '13ª', '14ª', '15ª', '16ª'];
function apriScansione(riga: number) {
  const p = corrente(); const verso = p.testo.split('\n')[riga] ?? ''; const chiave = verso.trim();
  if (!chiave) return;
  const s = misuraDi(verso);
  const parole = [...new Map([...verso.matchAll(/[\p{L}\p{M}]+/gu)].map(m => [m[0].toLocaleLowerCase('it'), analizza(m[0], lessico)])).values()].filter(a => a.sill.length > 1);
  apriFoglio(`<h2>${s.misura} sillabe · ${esc(s.nome)} ${s.uscita}</h2>
    <div class="scansione">${s.sillabe.map((x, i) => `<span class="${x.tonica ? 'tonica' : ''}"><b>${esc(x.testo)}</b><small>${i + 1}</small></span>`).join('')}</div>
    <p class="nota">Accenti sulla ${s.ictus.map(i => ORD[i] ?? i + 'ª').join(', ')} sillaba.${s.incerta ? ' L’accento dell’ultima parola è presunto: se è sbagliato, correggilo qui sotto.' : ''}</p>
    ${s.giunture.length ? `<h3>Incontri di vocali</h3><ul class="elenco">${s.giunture.map(g =>
      `<li><button data-g="${g.n}"><span>${esc(g.tra)}</span><small>${g.sinalefe ? 'sinalefe: una sillaba' : 'dialefe: due sillabe'} · tocca per cambiare</small></button></li>`).join('')}</ul>` : ''}
    ${parole.length ? `<h3>Accento delle parole</h3><p class="nota">Tocca la sillaba su cui cade l’accento: la correzione vale per tutto il quaderno.</p>
      <div class="accenti">${parole.map(a => `<span>${a.sill.map((t, i) => `<button class="${i === a.tonica ? 'tonica' : ''}" data-p="${esc(a.testo)}" data-d="${a.sill.length - i}">${esc(t)}</button>`).join('')}</span>`).join('')}</div>` : ''}
    <h3>Varianti del verso</h3>
    ${(p.varianti?.[chiave] ?? []).length ? `<ul class="elenco">${p.varianti![chiave].map((v, i) => `<li><button data-v="${i}"><span>${esc(v)}</span><small>${misuraDi(v).misura} sillabe · tocca per metterla nel testo</small></button><button class="rosso" data-vx="${i}" aria-label="Scarta la variante">×</button></li>`).join('')}</ul>` : '<p class="nota">Nessuna variante. Scrivine una qui sotto: il verso nel testo non cambia finché non la scegli.</p>'}
    <form class="fila" id="f-var"><input id="i-var" placeholder="Un’altra stesura di questo verso" autocomplete="off" enterkeyhint="done"><button class="pieno">Tieni</button></form>
    <div class="fila">${ultimaParola(verso) ? `<button class="bordo" id="b-rime">Rime di «${esc(ultimaParola(verso)!)}»</button>` : ''}<button class="bordo" id="chiudi">Chiudi</button></div>`);
  if (ultimaParola(verso)) $('b-rime').onclick = () => apriRimario(ultimaParola(verso)!, ultimaParola(verso)!, () => apriScansione(riga));
  $<HTMLFormElement>('f-var').onsubmit = async e => {
    e.preventDefault(); const t = $<HTMLInputElement>('i-var').value.trim(); if (!t || t === chiave) return;
    const l = ((p.varianti ??= {})[chiave] ??= []); if (!l.includes(t)) l.push(t);
    await salvaOra(); rinfrescaMargine(); apriScansione(riga);
  };
  $('foglio').querySelectorAll<HTMLElement>('[data-v]').forEach(b => b.onclick = async () => {
    const l = p.varianti![chiave]; const scelta = l[+b.dataset.v!]; const righe = p.testo.split('\n');
    righe[riga] = (verso.match(/^\s*/)?.[0] ?? '') + scelta; p.testo = righe.join('\n');
    delete p.varianti![chiave]; p.varianti![scelta.trim()] = [chiave, ...l.filter(x => x !== scelta)];   // il verso tolto resta tra le varianti
    silenzio = true; editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: p.testo } }); silenzio = false;
    await salvaOra(); rinfrescaMargine(); apriScansione(riga);
  });
  $('foglio').querySelectorAll<HTMLElement>('[data-vx]').forEach(b => b.onclick = async () => {
    const l = p.varianti![chiave]; l.splice(+b.dataset.vx!, 1); if (!l.length) delete p.varianti![chiave];
    await salvaOra(); rinfrescaMargine(); apriScansione(riga);
  });
  $('foglio').querySelectorAll<HTMLElement>('[data-g]').forEach(b => b.onclick = async () => {
    const n = +b.dataset.g!; p.metrica ??= {}; const d = new Set(p.metrica[chiave] ?? []);
    const g = s.giunture[n]; if (g.sinalefe) d.add(n); else d.delete(n);
    // una fusione rifiutata dalle regole (dialefe predefinita) non si può forzare da qui
    if (d.size) p.metrica[chiave] = [...d]; else delete p.metrica[chiave];
    await salvaOra(); rinfrescaMargine(); apriScansione(riga);
  });
  $('foglio').querySelectorAll<HTMLElement>('[data-p]').forEach(b => b.onclick = async () => { await fissaAccento(b.dataset.p!, +b.dataset.d!); apriScansione(riga); });
  $('chiudi').onclick = chiudiFoglio;
}

function apriForma() {
  const p = corrente(); const e = esitoForma(); const scelta = FORME.find(x => x.id === p.forma);
  apriFoglio(`<h2>Forma</h2>
    <p class="nota">La guida descrive che cosa manca o eccede rispetto alla forma scelta. Non impedisce mai di scrivere.</p>
    ${scelta && e ? `<h3>${esc(scelta.nome)}: ${esc(e.sintesi)}</h3>${e.note.length ? `<ul class="note">${e.note.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p class="nota">Misure, strofe e rime corrispondono alla forma.</p>'}` : ''}
    ${scelta ? `<div class="fila" style="margin:0 0 .3rem"><button class="bordo" id="f-modello">Com’è costruito il modello</button></div>` : ''}
    <h3>Scegli</h3><ul class="elenco">
      <li><button data-f=""><span>${!scelta ? '✓ ' : ''}Verso libero</span><small>Nessuna guida: l’officina si limita a descrivere.</small></button></li>
      ${FORME.map(f => `<li><button data-f="${f.id}"><span>${f.id === p.forma ? '✓ ' : ''}${esc(f.nome[0].toUpperCase() + f.nome.slice(1))}</span><small>${esc(f.descrizione)}</small></button></li>`).join('')}
    </ul><div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  if (scelta) $('f-modello').onclick = () => apriModelli(scelta.id);
  $('foglio').querySelectorAll<HTMLElement>('[data-f]').forEach(b => b.onclick = async () => {
    if (b.dataset.f) p.forma = b.dataset.f; else delete p.forma;
    await salvaOra(); rinfrescaMargine(); apriForma(); $('foglio').scrollTop = 0;
  });
  $('chiudi').onclick = chiudiFoglio;
}

// ---------- modello: lettore critico e descrittore da foto ----------
function modelloSpento(titolo: string) {
  apriFoglio(`<h2>${titolo}</h2>
    <p class="nota">Questa funzione usa un modello linguistico ed è spenta. Finché resta spenta, nessun testo e nessuna foto lasciano il dispositivo, a parte la sincronia del quaderno.</p>
    <p class="nota">Per accenderla serve una chiave dell’API di Anthropic, che resta su questo dispositivo.</p>
    <div class="fila"><button class="pieno" id="vai-imp">Apri le impostazioni</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('vai-imp').onclick = apriSincronia; $('chiudi').onclick = chiudiFoglio;
}
const aParagrafi = (t: string) => t.split(/\n\s*\n|\n/).filter(x => x.trim()).map(x => `<p>${esc(x.trim())}</p>`).join('');
async function tieniNelTaccuino(testo: string) {
  const f: Frammento = { id: nuovoId(), testo, creato: Date.now(), rev: nuovoId() }; arch.frammenti.push(f); vista(); await salva('frammenti', f); sinc?.manda('frammenti', f); return f;
}

function apriLettore(lettura = '', scambi: [string, string][] = []) {
  if (!impostazioni.acceso) return modelloSpento('Lettore critico');
  const p = corrente();
  const scheda = () => {
    const righe = schemaDi(p.testo); let n = 0;
    const versi = p.testo.split('\n').map((v, i) => { const r = righe[i]; return r ? `${++n}. ${v.trim()}   [${r.misura} sillabe${r.colore >= 0 ? ', rima ' + r.lettera : ''}]` : ''; }).join('\n');
    return `Titolo: ${p.titolo || '(senza titolo)'}\n${FORME.find(f => f.id === p.forma) ? 'Forma dichiarata: ' + FORME.find(f => f.id === p.forma)!.nome + '\n' : ''}\n${versi}`;
  };
  apriFoglio(`<div class="lt-testa"><button id="l-indietro">‹ Indietro</button></div><h2>Lettore critico</h2>
    ${lettura ? `<div class="lettura">${aParagrafi(lettura)}</div>` : '<p class="nota">Il lettore riceve questa poesia con la sua scansione e dice dove il ritmo cede, quali immagini sono consunte, che cosa si ripete. Non riscrive i versi.</p>'}
    ${scambi.map(([d, r]) => `<h3>${esc(d)}</h3><div class="lettura">${aParagrafi(r)}</div>`).join('')}
    <p class="nota" id="l-stato" aria-live="polite"></p>
    ${lettura ? `<form class="fila" id="f-dom"><input id="i-dom" placeholder="Una domanda su un punto preciso" autocomplete="off" enterkeyhint="send"><button class="pieno">Chiedi</button></form>` : ''}
    <div class="fila"><button class="${lettura ? 'bordo' : 'pieno'}" id="l-leggi">${lettura ? 'Rileggi' : 'Leggi questa poesia'}</button>${lettura ? '<button class="bordo" id="l-tieni">Tieni nel taccuino</button>' : ''}<button class="bordo" id="chiudi">Chiudi</button></div>
    <p class="nota">A ogni richiesta il testo della poesia va ad Anthropic, con il modello «${esc(impostazioni.nome)}». Non parte nulla da solo.</p>`);
  $('foglio').classList.add('tutto'); $('l-indietro').onclick = chiudiFoglio;
  const stato = (t: string) => { const e = document.getElementById('l-stato'); if (e) e.textContent = t; };
  $('l-leggi').onclick = async () => {
    if (!p.testo.trim()) { stato('La pagina è bianca.'); return; }
    stato('Il lettore sta leggendo…'); $<HTMLButtonElement>('l-leggi').disabled = true;
    try { apriLettore(await chiedi(SISTEMA_LETTORE, [{ type: 'text', text: scheda() }], 700)); }
    catch (e) { stato((e as Error).message); $<HTMLButtonElement>('l-leggi').disabled = false; }
  };
  if (lettura) {
    $('l-tieni').onclick = async () => { await tieniNelTaccuino(`Lettura di «${p.titolo || 'senza titolo'}»\n${lettura}`); $('l-tieni').textContent = 'Tenuta'; };
    $<HTMLFormElement>('f-dom').onsubmit = async e => {
      e.preventDefault(); const d = $<HTMLInputElement>('i-dom').value.trim(); if (!d) return;
      stato('Il lettore sta rispondendo…');
      try { const r = await chiedi(SISTEMA_DOMANDA, [{ type: 'text', text: `${scheda()}\n\nLa tua lettura precedente:\n${lettura}\n\nDomanda dell'autore: ${d}` }], 400); apriLettore(lettura, [...scambi, [d, r]]); $('foglio').scrollTop = $('foglio').scrollHeight; }
      catch (er) { stato((er as Error).message); }
    };
  }
  $('chiudi').onclick = chiudiFoglio;
}

function apriDescrittore() {
  if (!impostazioni.acceso) return modelloSpento('Da una foto');
  apriFoglio(`<h2>Da una foto</h2>
    <p class="nota">Scatta o scegli una foto: il modello ne dà una visione in prosa e un elenco di parole. Non scrive versi.</p>
    <input type="file" id="i-foto" accept="image/*" capture="environment" hidden><input type="file" id="i-foto2" accept="image/*" hidden>
    <div class="fila"><button class="pieno" id="d-scatta">Scatta</button><button class="bordo" id="d-scegli">Scegli dalle foto</button><button class="bordo" id="chiudi">Chiudi</button></div>
    <div id="d-esito"></div>
    <p class="nota">La foto viene ridotta su questo dispositivo, perde posizione e data, va ad Anthropic e non viene conservata da Calamus.</p>`);
  $('d-scatta').onclick = () => $('i-foto').click(); $('d-scegli').onclick = () => $('i-foto2').click(); $('chiudi').onclick = chiudiFoglio;
  const tratta = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0]; const box = $('d-esito'); if (!file) return;
    box.innerHTML = '<p class="nota">Riduco la foto…</p>';
    try {
      const f = await riduciFoto(file);
      box.innerHTML = `<img class="foto" src="${f.url}" alt="La foto inviata"><p class="nota">Inviata a ${f.larghezza}×${f.altezza} px, ${f.kB} kB. Il modello sta guardando…</p>`;
      const t = await chiedi(SISTEMA_FOTO, [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: f.base64 } }, { type: 'text', text: 'Ecco la fotografia.' }], 900);
      const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1)) as { visione?: string; sostantivi?: string[]; aggettivi?: string[]; verbi?: string[] };
      const gruppo = (nome: string, v?: string[]) => v?.length ? `<h3>${nome}</h3><div class="alternative rimario">${v.map(w => `<span><button data-w="${esc(String(w))}">${esc(String(w))}</button></span>`).join('')}</div>` : '';
      box.innerHTML = `<img class="foto" src="${f.url}" alt="La foto inviata"><div class="lettura">${aParagrafi(j.visione ?? '')}</div>
        <div class="fila"><button class="bordo" id="d-tieni">Tieni la visione nel taccuino</button></div>
        <p class="nota">Tocca le parole che vuoi portare nel taccuino: finiscono insieme in un solo appunto.</p>
        ${gruppo('Sostantivi', j.sostantivi)}${gruppo('Aggettivi', j.aggettivi)}${gruppo('Verbi', j.verbi)}`;
      $('d-tieni').onclick = async () => { await tieniNelTaccuino(j.visione ?? ''); $('d-tieni').textContent = 'Tenuta'; ($('d-tieni') as HTMLButtonElement).disabled = true; };
      let appunto: Frammento | null = null; const scelte: string[] = [];
      box.querySelectorAll<HTMLButtonElement>('[data-w]').forEach(b => b.onclick = async () => {
        scelte.push(b.dataset.w!); b.disabled = true;
        if (!appunto) appunto = await tieniNelTaccuino(scelte.join(', '));
        else { appunto.testo = scelte.join(', '); appunto.rev = nuovoId(); await salva('frammenti', appunto); sinc?.manda('frammenti', appunto); }
      });
    } catch (er) {
      box.innerHTML = `<p class="nota">${esc(er instanceof SyntaxError ? 'Il modello ha risposto in una forma che non so leggere: riprova.' : (er as Error).message || 'Non sono riuscito a trattare la foto.')}</p>`;
    }
  };
  $('i-foto').onchange = tratta; $('i-foto2').onchange = tratta;
}

// ---------- stesure ----------
const ora = (t: number) => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
function apriStesure() {
  const p = corrente(); const st = [...(p.stesure ?? [])].map((x, i) => ({ ...x, i })).reverse();
  const versi = new Set(p.testo.split('\n').map(x => x.trim()));
  const sospese = Object.entries(p.varianti ?? {}).filter(([k]) => !versi.has(k));
  apriFoglio(`<h2>Stesure</h2>
    <p class="nota">Calamus conserva lo stato della pagina ogni volta che riprendi a scrivere dopo una pausa. Puoi anche fissarlo tu.</p>
    <div class="fila" style="margin:0 0 .5rem"><button class="pieno" id="s-fissa">Fissa la stesura attuale</button></div>
    ${st.length ? `<ul class="elenco">${st.map(x => `<li><button data-s="${x.i}"><span>${ora(x.quando)}</span><small>${x.testo.split('\n').filter(l => l.trim()).length} versi · ${esc(x.testo.split('\n').find(l => l.trim()) ?? '')}</small></button></li>`).join('')}</ul>` : '<p class="nota">Ancora nessuna stesura conservata.</p>'}
    ${sospese.length ? `<h3>Varianti in sospeso</h3><p class="nota">Versi tenuti da parte il cui verso d’origine non è più nel testo.</p><ul class="elenco">${sospese.map(([k, v]) => `<li><button disabled><span>${v.map(esc).join('<br>')}</span><small>da: ${esc(k)}</small></button><button class="rosso" data-sx="${esc(k)}">Scarta</button></li>`).join('')}</ul>` : ''}
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('s-fissa').onclick = async () => { const fatto = fissaStesura(p); await salvaOra(); apriStesure(); if (!fatto) avvisa('La stesura attuale è già conservata.'); };
  $('foglio').querySelectorAll<HTMLElement>('[data-s]').forEach(b => b.onclick = () => {
    const x = p.stesure![+b.dataset.s!];
    apriFoglio(`<h2>Stesura del ${ora(x.quando)}</h2><pre class="anteprima">${esc(x.testo)}</pre>
      <div class="fila"><button class="pieno" id="s-rip">Ripristina questa stesura</button><button class="bordo" id="indietro">Indietro</button></div>`);
    $('indietro').onclick = apriStesure;
    $('s-rip').onclick = async () => { fissaStesura(p); p.testo = x.testo; mostra(); await salvaOra(); chiudiFoglio(); avvisa('Stesura ripristinata. Quella di prima resta in cronologia.'); };
  });
  $('foglio').querySelectorAll<HTMLElement>('[data-sx]').forEach(b => b.onclick = async () => { delete p.varianti![b.dataset.sx!]; await salvaOra(); apriStesure(); });
  $('chiudi').onclick = chiudiFoglio;
}

// ---------- miniature ----------
const èVuota = (p: Poesia) => !p.titolo.trim() && !p.testo.trim();
function apriMiniature(selezione = false, scelte = new Set<string>(), filtro = '') {
  const sillogi = [...new Set(poesie.map(p => p.silloge).filter(Boolean))] as string[];
  const viste = filtro ? poesie.filter(p => p.silloge === filtro) : poesie;
  const cestino = arch.poesie.filter(p => p.via && !èVuota(p));
  const ancora = (sel = selezione, sc = scelte, f = filtro) => { const y = $('foglio').scrollTop; apriMiniature(sel, sc, f); $('foglio').scrollTop = y; };
  const carta = (p: Poesia) => { const i = poesie.indexOf(p); return `<button class="mini${i === qui ? ' aperta' : ''}${scelte.has(p.id) ? ' scelta' : ''}" data-id="${p.id}" data-i="${i}" aria-label="Pagina ${i + 1}${p.titolo ? ': ' + esc(p.titolo) : ''}"${selezione ? ` aria-pressed="${scelte.has(p.id)}"` : ''}>
      ${selezione ? '<i class="spunta" aria-hidden="true"></i>' : ''}
      <b>${esc(p.titolo) || '&nbsp;'}</b><span>${esc(p.testo.split('\n').slice(0, 14).join('\n')) || (èVuota(p) ? '<em>pagina bianca</em>' : '')}</span><small>${i + 1}${p.silloge && !filtro ? ' · ' + esc(p.silloge) : ''}</small></button>`; };
  const una = scelte.size === 1 ? poesie.find(p => scelte.has(p.id)) : undefined;
  apriFoglio(`<div class="testata"><h2>${selezione ? `${scelte.size} ${scelte.size === 1 ? 'pagina scelta' : 'pagine scelte'}` : `Pagine (${viste.length})`}</h2>
      <button class="bordo" id="m-sel">${selezione ? 'Fine' : 'Seleziona'}</button></div>
    ${sillogi.length ? `<div class="sillogi"><button data-sil=""${!filtro ? ' class="attiva"' : ''}>Tutte</button>${sillogi.map(n => `<button data-sil="${esc(n)}"${filtro === n ? ' class="attiva"' : ''}>${esc(n)}</button>`).join('')}</div>` : ''}
    ${selezione ? `<div class="fila strumenti"><button class="bordo" id="m-tutte">Tutte</button><button class="bordo" id="m-vuote">Le bianche</button><button class="bordo" id="m-nessuna">Nessuna</button>
      <button class="bordo" id="m-prima"${una ? '' : ' disabled'} aria-label="Sposta prima">◀ Sposta</button><button class="bordo" id="m-dopo"${una ? '' : ' disabled'} aria-label="Sposta dopo">Sposta ▶</button>
      <button class="bordo" id="m-sil"${scelte.size ? '' : ' disabled'}>Silloge…</button></div>`
      : '<p class="nota">Tocca una pagina per aprirla.</p>'}
    <div class="griglia">${viste.map(carta).join('')}</div>
    <div class="fila fissa">${selezione ? `<button class="pieno rosso-pieno" id="m-via"${scelte.size ? '' : ' disabled'}>Elimina${scelte.size ? ' ' + scelte.size : ''}</button>` : cestino.length ? `<button class="bordo" id="m-cestino">Cestino (${cestino.length})</button>` : ''}<button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('foglio').classList.add('alto');
  $('m-sel').onclick = () => apriMiniature(!selezione, new Set(), filtro);
  $('foglio').querySelectorAll<HTMLElement>('[data-sil]').forEach(b => b.onclick = () => apriMiniature(selezione, new Set(), b.dataset.sil!));
  $('foglio').querySelectorAll<HTMLElement>('.mini').forEach(b => b.onclick = () => {
    if (!selezione) { chiudiFoglio(); vai(+b.dataset.i!); return; }
    const id = b.dataset.id!; if (scelte.has(id)) scelte.delete(id); else scelte.add(id); ancora();
  });
  const tocca = async (p: Poesia) => { p.rev = nuovoId(); p.modificata = Date.now(); await salva('poesie', p); sinc?.manda('poesie', p); };
  if (!selezione && cestino.length) $('m-cestino').onclick = () => {
    apriFoglio(`<h2>Cestino</h2><p class="nota">Pagine eliminate. Restano qui finché non le riprendi.</p>
      <ul class="elenco">${cestino.map(p => `<li><button disabled><span>${esc(p.titolo || p.testo.split('\n').find(l => l.trim()) || '')}</span><small>eliminata il ${data(p.modificata)}</small></button><button data-rip="${p.id}">Riprendi</button></li>`).join('')}</ul>
      <div class="fila"><button class="bordo" id="indietro">Indietro</button></div>`);
    $('indietro').onclick = () => apriMiniature(false, new Set(), filtro);
    $('foglio').querySelectorAll<HTMLElement>('[data-rip]').forEach(b => b.onclick = async () => { const p = arch.poesie.find(x => x.id === b.dataset.rip)!; delete p.via; await tocca(p); vista(); mostra(); apriMiniature(false, new Set(), filtro); });
  };
  if (selezione) {
    $('m-tutte').onclick = () => apriMiniature(true, new Set(viste.map(p => p.id)), filtro);
    $('m-vuote').onclick = () => apriMiniature(true, new Set(viste.filter(èVuota).map(p => p.id)), filtro);
    $('m-nessuna').onclick = () => apriMiniature(true, new Set(), filtro);
    const sposta = async (verso: number) => {
      if (!una) return; const i = viste.indexOf(una), altra = viste[i + verso]; if (!altra) return;
      const aperta = corrente().id; [una.ordine, altra.ordine] = [altra.ordine, una.ordine]; await tocca(una); await tocca(altra);
      vista(); qui = Math.max(0, poesie.findIndex(p => p.id === aperta)); mostra(); ancora();
    };
    $('m-prima').onclick = () => sposta(-1); $('m-dopo').onclick = () => sposta(1);
    $('m-sil').onclick = () => {
      const scelteOra = poesie.filter(p => scelte.has(p.id));
      apriFoglio(`<h2>Silloge per ${scelteOra.length} ${scelteOra.length === 1 ? 'pagina' : 'pagine'}</h2>
        ${sillogi.length ? `<ul class="elenco">${sillogi.map(n => `<li><button data-n="${esc(n)}"><span>${esc(n)}</span></button></li>`).join('')}</ul>` : ''}
        <form class="fila" id="f-sil"><input id="i-sil" placeholder="Nome di una nuova silloge" autocomplete="off" enterkeyhint="done"><button class="pieno">Crea</button></form>
        <div class="fila"><button class="bordo" id="s-togli">Togli dalla silloge</button><button class="bordo" id="indietro">Indietro</button></div>`);
      const assegna = async (nome: string) => { for (const p of scelteOra) { if (nome) p.silloge = nome; else delete p.silloge; await tocca(p); } apriMiniature(false, new Set(), nome && filtro ? nome : filtro && sillogi.includes(filtro) ? filtro : ''); };
      $('foglio').querySelectorAll<HTMLElement>('[data-n]').forEach(b => b.onclick = () => assegna(b.dataset.n!));
      $<HTMLFormElement>('f-sil').onsubmit = e => { e.preventDefault(); const n = $<HTMLInputElement>('i-sil').value.trim(); if (n) assegna(n); };
      $('s-togli').onclick = () => assegna('');
      $('indietro').onclick = () => apriMiniature(true, scelte, filtro);
    };
    $('m-via').onclick = async () => {
      const b = $('m-via');
      if (!b.dataset.conferma) { b.dataset.conferma = '1'; b.textContent = `Conferma: elimina ${scelte.size} ${scelte.size === 1 ? 'pagina' : 'pagine'}`; return; }
      const tolte = poesie.filter(p => scelte.has(p.id)); const aperta = corrente()?.id;
      const segna = async (via: boolean) => { for (const p of tolte) { if (via) p.via = true; else delete p.via; await tocca(p); } };
      await segna(true); vista();
      if (!poesie.length) { const n = nuovaPoesia(); arch.poesie.push(n); await salva('poesie', n); sinc?.manda('poesie', n); vista(); }
      if (!poesie.some(p => p.id === aperta)) qui = Math.min(qui, poesie.length - 1);
      mostra(); chiudiFoglio();
      avvisa(`${tolte.length} ${tolte.length === 1 ? 'pagina eliminata' : 'pagine eliminate'}. Le ritrovi nel cestino.`, { etichetta: 'Annulla', fai: async () => { await segna(false); vista(); mostra(); } });
    };
  }
  $('chiudi').onclick = chiudiFoglio;
}

// ---------- menu e modelli di componimento ----------
function apriMenu() {
  apriFoglio(`<h2>Calamus</h2><ul class="elenco">
    <li><button id="mn-indice"><span>Indice</span><small>l’elenco delle pagine, con la ricerca</small></button></li>
    <li><button id="mn-esporta"><span>Esporta</span><small>testo, Word, stampa o PDF, immagine, copia di sicurezza</small></button></li>
    <li><button id="mn-poetica"><span>Manuale di poetica</span><small>il verso, le misure, la rima, le forme, il verso libero, le figure, il lavoro di scrittura</small></button></li>
    <li><button id="mn-aiuto"><span>Aiuto</span><small>ogni schermata con i suoi comandi</small></button></li>
    <li><button id="mn-imp"><span>Impostazioni</span><small>aspetto, sincronia, modello linguistico, versione</small></button></li></ul>
    <div class="fila"><button class="bordo" id="mn-sinc">Sincronia: ${esc(statoSinc || 'solo su questo dispositivo')}</button></div>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('mn-sinc').onclick = apriSincronia; $('mn-indice').onclick = apriIndice; $('mn-esporta').onclick = () => $('b-esporta').click();
  $('mn-poetica').onclick = apriManuale; $('mn-aiuto').onclick = () => apriAiuto(); $('mn-imp').onclick = apriSincronia; $('chiudi').onclick = chiudiFoglio;
}
function apriStrumenti() {
  apriFoglio(`<h2>Strumenti</h2><ul class="elenco">
    <li><button id="st-lettore"><span>Lettore critico</span><small>una lettura della poesia, se il modello linguistico è acceso</small></button></li>
    <li><button id="st-ascolta"><span>${staLeggendo() ? 'Ferma la lettura' : 'Ascolta'}</span><small>la poesia letta dalla voce del dispositivo</small></button></li>
    <li><button id="st-stesure"><span>Stesure</span><small>gli stati precedenti della pagina, da ripristinare</small></button></li>
    <li><button id="st-forma"><span>Forma di questa pagina</span><small>scegli una forma come guida e vedi che cosa manca</small></button></li>
    <li><button id="st-modelli"><span>Modelli di componimento</span><small>sonetto, ballata, terzine…: come sono costruiti, e una pagina già impostata</small></button></li>
    <li><button id="st-taccuino"><span>Taccuino</span><small>appunti al volo e parole da una fotografia</small></button></li>
</ul>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('st-ascolta').onclick = () => { chiudiFoglio(); $('m-ascolta').click(); };
  $('st-stesure').onclick = () => $('m-stesure').click(); $('st-lettore').onclick = () => { chiudiFoglio(); salvaOra().then(() => apriLettore()); };
  $('st-forma').onclick = () => apriForma(); $('st-modelli').onclick = () => apriModelli(); $('st-taccuino').onclick = () => $('b-taccuino').click();
  $('chiudi').onclick = chiudiFoglio;
}
// la poesia come immagine: una cartolina in Garamond, sempre su carta chiara
async function cartolina(p: Poesia): Promise<Blob> {
  await Promise.all(['400 40px "EB Garamond"', 'italic 500 40px "EB Garamond"'].map(f => document.fonts.load(f)));
  const L = 1080, M = 120, righe = p.testo.replace(/\s+$/, '').split('\n'); const c = document.createElement('canvas'), g = c.getContext('2d')!;
  let corpo = 50; const larga = () => Math.max(...righe.map(r => g.measureText(r).width));
  for (; corpo > 26; corpo -= 2) { g.font = `400 ${corpo}px "EB Garamond"`; if (larga() <= L - 2 * M) break; }
  const passo = corpo * 1.55, titolo = p.titolo.trim(), alto = (titolo ? corpo * 2.6 : 0) + righe.length * passo;
  c.width = L; c.height = Math.max(1350, Math.ceil(alto + 2 * M + 90));
  g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1c1b1a'; g.textBaseline = 'alphabetic';
  let y = Math.max(M, (c.height - 90 - alto) / 2) + corpo;
  if (titolo) { g.font = `italic 500 ${Math.round(corpo * 1.3)}px "EB Garamond"`; g.fillText(titolo, M, y, L - 2 * M); y += corpo * 2.6; }
  g.font = `400 ${corpo}px "EB Garamond"`; righe.forEach(r => { g.fillText(r, M, y, L - 2 * M); y += passo; });
  g.fillStyle = '#8a2b2b'; g.beginPath(); g.arc(L / 2, c.height - 80, 7, 0, 7); g.fill();
  return new Promise(ok => c.toBlob(b => ok(b!), 'image/png'));
}
// Il manuale si legge a tutta finestra: in una finestra a parte sul computer, a tutto schermo con «Indietro» sul telefono.
const finestraManuale = new URLSearchParams(location.search).has('manuale');
const canale = 'BroadcastChannel' in window ? new BroadcastChannel('calamus') : null;
canale?.addEventListener('message', e => { if (!finestraManuale && e.data?.modello) { window.focus(); apriModelli(e.data.modello); } });
function chiudiLettura() { if (finestraManuale) { window.close(); setTimeout(() => { location.href = './'; }, 200); } else $('lettura').hidden = true; }
function apriManuale() {
  chiudiFoglio();
  if (matchMedia('(min-width: 1000px) and (pointer: fine)').matches && window.open('?manuale', 'calamus-manuale', 'popup,width=640,height=880')) return;
  apriPoetica();
}
async function apriPoetica(id?: string) {
  const { CAPITOLI } = await import('./poetica'); const c = CAPITOLI.find(x => x.id === id), box = $('lettura'); box.hidden = false;
  if (!c) {
    box.innerHTML = `<header><button id="lt-indietro">‹ ${finestraManuale ? 'Chiudi' : 'Indietro'}</button><b>Manuale di poetica</b></header>
      <div class="manuale lt-corpo"><p class="nota">Come è fatto un verso, come si misura, come si lega agli altri, e come si lavora a una poesia.</p>
      <ul class="elenco">${CAPITOLI.map((x, n) => `<li><button data-c="${x.id}"><span>${n + 1}. ${esc(x.titolo)}</span><small>${esc(x.sommario)}</small></button></li>`).join('')}</ul></div>`;
    box.querySelectorAll<HTMLElement>('[data-c]').forEach(b => b.onclick = () => apriPoetica(b.dataset.c));
    $('lt-indietro').onclick = chiudiLettura; return;
  }
  const succ = CAPITOLI[CAPITOLI.indexOf(c) + 1];
  box.innerHTML = `<header><button id="lt-indietro">‹ Indice</button><b>Manuale di poetica</b></header>
    <div class="manuale lt-corpo"><h2>${esc(c.titolo)}</h2>${c.html}
    <div class="fila">${succ ? `<button class="pieno" id="succ">${esc(succ.titolo)} ›</button>` : ''}<button class="bordo" id="lt-indice">Indice</button></div></div>`;
  box.querySelectorAll<HTMLElement>('[data-modello]').forEach(b => b.onclick = () => {
    if (finestraManuale && canale) { canale.postMessage({ modello: b.dataset.modello }); avvisa('Il modello si è aperto nella finestra di Calamus.'); }
    else { box.hidden = true; apriModelli(b.dataset.modello); } });
  $('lt-indietro').onclick = $('lt-indice').onclick = () => apriPoetica(); if (succ) $('succ').onclick = () => apriPoetica(succ.id);
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lettura').hidden && !finestraManuale) $('lettura').hidden = true; });
if (finestraManuale) { document.title = 'Manuale di poetica · Calamus'; apriPoetica(); }
async function apriAiuto(id?: string) {
  const { AIUTO } = await import('./aiuto'); const v = AIUTO.find(x => x.id === id);
  if (!v) {
    apriFoglio(`<div class="testata"><h2>Aiuto</h2></div>
      <p class="nota">Ogni schermata di Calamus, con i suoi comandi.</p>
      <div class="griglia aiuti">${AIUTO.map(x => `<button class="mini aiuto" data-a="${x.id}"><img src="aiuto/${x.id}.jpg" alt="" loading="lazy"><b>${esc(x.titolo)}</b></button>`).join('')}</div>
      <div class="fila fissa"><button class="bordo" id="indietro">Indietro</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
    $('foglio').classList.add('alto');
    $('foglio').querySelectorAll<HTMLElement>('[data-a]').forEach(b => b.onclick = () => apriAiuto(b.dataset.a));
    $('indietro').onclick = apriMenu; $('chiudi').onclick = chiudiFoglio; return;
  }
  const i = AIUTO.indexOf(v), succ = AIUTO[i + 1];
  apriFoglio(`<div class="testata"><h2>${esc(v.titolo)}</h2></div>
    <div class="manuale"><p>${esc(v.intro)}</p><img class="schermata" src="aiuto/${v.id}.jpg" alt="Schermata: ${esc(v.titolo)}" loading="lazy">
      <dl class="comandi">${v.comandi.map(([c, d]) => `<dt>${esc(c)}</dt><dd>${esc(d)}</dd>`).join('')}</dl></div>
    <div class="fila fissa"><button class="bordo" id="indietro">Indice</button>${succ ? `<button class="pieno" id="succ">${esc(succ.titolo)} ›</button>` : ''}<button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('foglio').classList.add('alto');
  $('indietro').onclick = () => apriAiuto(); if (succ) $('succ').onclick = () => apriAiuto(succ.id); $('chiudi').onclick = chiudiFoglio;
}
function apriModelli(id?: string) {
  const f = FORME.find(x => x.id === id);
  if (!f) {
    apriFoglio(`<div class="testata"><h2>Modelli di componimento</h2></div>
      <p class="nota">Scegli un modello per vedere com’è costruito. Da lì puoi aprire una pagina già impostata, con i segnaposti dei versi da scrivere.</p>
      <div class="griglia modelli">${FORME.map(x => `<button class="mini modello" data-m="${x.id}"><b>${esc(x.nome[0].toUpperCase() + x.nome.slice(1))}</b>
        <span class="ritmo">${tracciaIntera(x).map(g => `<i>${g.versi.map(([r]) => `<u>${esc(r.replace(/^parol[ae] /, ''))}</u>`).join('')}</i>`).join('')}</span></button>`).join('')}</div>
      <div class="fila fissa"><button class="bordo" id="indietro">Indietro</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
    $('foglio').classList.add('alto');
    $('foglio').querySelectorAll<HTMLElement>('[data-m]').forEach(b => b.onclick = () => apriModelli(b.dataset.m));
    $('indietro').onclick = apriMenu; $('chiudi').onclick = chiudiFoglio; return;
  }
  const t = tracciaRestante(f, '');
  apriFoglio(`<div class="testata"><h2>${esc(f.nome[0].toUpperCase() + f.nome.slice(1))}</h2></div>
    <p class="nota">${esc(f.descrizione)}</p>
    <div class="traccia modello-intero">${htmlGruppi(tracciaIntera(f))}${t.nota ? `<div class="tr-coda">${esc(t.nota)}</div>` : ''}</div>
    <p class="nota">Ogni riga è un verso: la lettera dice con quali versi rima, la parola accanto la misura. Sulla pagina i segnaposti stanno sotto il testo e si consumano mentre scrivi.</p>
    <div class="fila fissa"><button class="pieno" id="md-nuova">Nuova pagina con questo modello</button><button class="bordo" id="md-qui">Usalo in questa pagina</button><button class="bordo" id="indietro">Indietro</button></div>`);
  $('foglio').classList.add('alto');
  $('md-nuova').onclick = async () => { chiudiFoglio(); await aggiungiPagina(); corrente().forma = f.id; await salvaOra(); rinfrescaMargine(); };
  $('md-qui').onclick = async () => { corrente().forma = f.id; await salvaOra(); rinfrescaMargine(); chiudiFoglio(); };
  $('indietro').onclick = () => apriModelli();
}

// ---------- versione e aggiornamenti ----------
let versioneInRete: typeof __VERSIONE__ | null = null, ultimaVerifica = 0;
async function verificaVersione(): Promise<'pari' | 'nuova' | 'ignota'> {
  try {
    const r = await fetch('versione.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return 'ignota';
    versioneInRete = await r.json(); ultimaVerifica = Date.now();
    return versioneInRete!.commit === __VERSIONE__.commit ? 'pari' : 'nuova';
  } catch { return 'ignota'; }
}
async function aggiornaOra() {
  await salvaOra();
  try { const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); for (const k of await caches.keys()) await caches.delete(k); } catch { /* si ricarica comunque */ }
  location.reload();
}
async function verificaInSilenzio() {
  if (Date.now() - ultimaVerifica < 30 * 60e3) return;
  if (await verificaVersione() === 'nuova') avvisa('È disponibile una versione più recente di Calamus.', { etichetta: 'Aggiorna', fai: aggiornaOra });
}

function apriIndice() {
  const voce = (p: Poesia, i: number) => {
    const primo = p.testo.split('\n').find(r => r.trim()) ?? '';
    return `<li><button data-vai="${i}"><span>${esc(p.titolo || primo || 'Pagina bianca')}</span><small>${i + 1} · ${data(p.modificata)}</small></button>
      <button class="rosso" data-via="${i}" aria-label="Elimina pagina ${i + 1}">Elimina</button></li>`;
  };
  apriFoglio(`<h2>Indice del quaderno</h2>
    <div class="fila" style="margin:0 0 .5rem"><input id="cerca" type="search" placeholder="Cerca nei titoli e nei versi" autocomplete="off" aria-label="Cerca nel quaderno"></div>
    <ul class="elenco">${poesie.map(voce).join('')}</ul>
    <div class="fila"><button class="bordo" id="i-mini">Miniature</button><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('i-mini').onclick = () => apriMiniature();
  $<HTMLInputElement>('cerca').oninput = e => {
    const q = (e.target as HTMLInputElement).value.toLocaleLowerCase('it');
    $('foglio').querySelectorAll<HTMLElement>('.elenco li').forEach((li, i) =>
      li.hidden = !!q && !(poesie[i].titolo + '\n' + poesie[i].testo).toLocaleLowerCase('it').includes(q));
  };
  $('foglio').querySelectorAll<HTMLElement>('[data-vai]').forEach(b => b.onclick = () => { chiudiFoglio(); vai(+b.dataset.vai!); });
  $('foglio').querySelectorAll<HTMLElement>('[data-via]').forEach(b => b.onclick = async () => {
    if (b.textContent !== 'Conferma') { b.textContent = 'Conferma'; return; }
    const i = +b.dataset.via!; const tolta = poesie[i]; const aperta = corrente().id;
    tolta.via = true; tolta.rev = nuovoId(); tolta.modificata = Date.now(); await salva('poesie', tolta); sinc?.manda('poesie', tolta);
    if (tolta.id === aperta) qui = Math.max(0, i - 1);
    vista();
    if (!poesie.length) { const n = nuovaPoesia(); arch.poesie.push(n); await salva('poesie', n); vista(); }
    mostra(); apriIndice();
  });
  $('chiudi').onclick = chiudiFoglio;
}

async function viaFrammento(f: Frammento) {
  f.via = true; f.rev = nuovoId(); await salva('frammenti', f); sinc?.manda('frammenti', f); vista();
}

function apriTaccuino() {
  const voce = (f: Frammento) => `<li><button data-usa="${f.id}"><span>${esc(f.testo).replace(/\n/g, '<br>')}</span><small>${data(f.creato)}</small></button>
    <button class="rosso" data-via="${f.id}" aria-label="Elimina appunto">×</button></li>`;
  apriFoglio(`<h2>Taccuino</h2>
    <form id="f-fr"><textarea id="t-fr" placeholder="Un verso, un'immagine, una parola…"></textarea>
    <div class="fila"><button class="pieno">Appunta</button><button type="button" class="bordo" id="t-foto">Da una foto</button><button type="button" class="bordo" id="chiudi">Chiudi</button></div></form>
    <h3>Appunti</h3>${frammenti.length ? `<ul class="elenco">${frammenti.map(voce).join('')}</ul>
    <p class="nota">Tocca un appunto per portarlo in fondo alla pagina aperta.</p>` : '<p class="nota">Nessun appunto.</p>'}`);
  $<HTMLTextAreaElement>('t-fr').focus();
  $('t-foto').onclick = apriDescrittore;
  $<HTMLFormElement>('f-fr').onsubmit = async e => {
    e.preventDefault(); const t = $<HTMLTextAreaElement>('t-fr').value.trim(); if (!t) return;
    const f: Frammento = { id: nuovoId(), testo: t, creato: Date.now(), rev: nuovoId() }; arch.frammenti.push(f); vista(); await salva('frammenti', f); sinc?.manda('frammenti', f); apriTaccuino();
  };
  $('foglio').querySelectorAll<HTMLElement>('[data-usa]').forEach(b => b.onclick = async () => {
    const f = frammenti.find(x => x.id === b.dataset.usa)!; const p = corrente();
    p.testo = p.testo.trim() ? p.testo.replace(/\n*$/, '\n') + f.testo : f.testo;
    await viaFrammento(f);
    mostra(); await salvaOra(); chiudiFoglio();
  });
  $('foglio').querySelectorAll<HTMLElement>('[data-via]').forEach(b => b.onclick = async () => {
    await viaFrammento(frammenti.find(x => x.id === b.dataset.via)!); apriTaccuino();
  });
  $('chiudi').onclick = chiudiFoglio;
}

// ---------- esportazione ----------
const testoPoesia = (p: Brano) => (p.titolo ? p.titolo + '\n\n' : '') + p.testo.replace(/\s+$/, '') + '\n';
const nomeFile = (s: string) => (s || 'poesia').normalize('NFC').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'poesia';

async function consegna(nome: string, contenuto: string | Blob, tipo = 'text/plain') {
  const file = typeof contenuto === 'string' ? new File([contenuto], nome, { type: tipo + ';charset=utf-8' }) : new File([contenuto], nome, { type: tipo });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: nome }); return; } }
  catch (e) { if ((e as Error).name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function apriEsporta() {
  const p = corrente(); const oggi = new Date().toISOString().slice(0, 10);
  const insiemi: { id: string; nome: string; file: string; brani: Brano[]; fronte?: string }[] = [
    { id: 'una', nome: 'Questa poesia', file: nomeFile(p.titolo || p.testo.split('\n')[0]), brani: [p] }];
  if (p.silloge) insiemi.push({ id: 'sil', nome: `La silloge «${p.silloge}»`, file: nomeFile(p.silloge), brani: poesie.filter(x => x.silloge === p.silloge && !èVuota(x)), fronte: p.silloge });
  insiemi.push({ id: 'tutte', nome: 'Tutto il quaderno', file: `Calamus ${oggi}`, brani: poesie.filter(x => !èVuota(x)) });
  apriFoglio(`<h2>Esporta</h2>
    ${insiemi.map(x => `<h3>${esc(x.nome)}${x.brani.length > 1 ? ` · ${x.brani.length} poesie` : ''}</h3>
      <div class="fila tre"><button class="bordo" data-e="${x.id}:txt">Testo</button><button class="bordo" data-e="${x.id}:docx">Word</button><button class="bordo" data-e="${x.id}:pdf">Stampa o PDF</button></div>`).join('')}
    <p class="nota">Il file Word è in Garamond, A4, una poesia per pagina. Per il PDF scegli «Stampa», poi il salvataggio in PDF del dispositivo.</p>
    <h3>Altro</h3><ul class="elenco">
    <li><button id="e-img"><span>Immagine da condividere</span><small>questa poesia come cartolina, in Garamond</small></button></li>
    <li><button id="e-copia"><span>Copia questa poesia negli appunti</span></button></li>
    <li><button id="e-json"><span>Copia di sicurezza</span><small>poesie con alternative, varianti e stesure, appunti e accenti corretti: da reimportare</small></button></li>
    <li><button id="e-imp"><span>Ripristina da una copia di sicurezza</span></button></li></ul>
    <input type="file" id="i-imp" accept="application/json,.json" hidden>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('e-img').onclick = async () => { if (èVuota(p)) { avvisa('Non c’è ancora nulla da esportare.'); return; } await consegna(insiemi[0].file + '.png', await cartolina(p), 'image/png'); };
  $('foglio').querySelectorAll<HTMLElement>('[data-e]').forEach(b => b.onclick = async () => {
    const [id, formato] = b.dataset.e!.split(':'); const x = insiemi.find(y => y.id === id)!;
    if (!x.brani.length) { avvisa('Non c’è ancora nulla da esportare.'); return; }
    if (formato === 'txt') return consegna(x.file + '.txt', x.brani.map(testoPoesia).join('\n\n* * *\n\n'));
    if (formato === 'pdf') { chiudiFoglio(); return stampa(x.brani, x.fronte); }
    const etichetta = b.textContent; b.textContent = 'Preparo…';
    try { await consegna(x.file + '.docx', await creaDocx(x.brani, x.fronte), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); }
    catch { avvisa('Non sono riuscito a preparare il file Word. Riprova con la rete attiva.'); }
    b.textContent = etichetta;
  });
  $('e-copia').onclick = async () => { await navigator.clipboard.writeText(testoPoesia(p)); $('e-copia').querySelector('span')!.textContent = 'Copiata'; };
  $('e-json').onclick = () => consegna(`Calamus ${oggi}.json`, JSON.stringify({ schema: SCHEMA, esportato: Date.now(), poesie, frammenti: [...frammenti, ...arch.frammenti.filter(f => f.id === ID_LESSICO)] }, (k, v) => k === 'sincronizzata' ? undefined : v, 1), 'application/json')
    .then(() => { try { localStorage.setItem('ultima-copia', String(Date.now())); } catch {} });
  $('e-imp').onclick = () => $('i-imp').click();
  $<HTMLInputElement>('i-imp').onchange = async e => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); const note = new Set(arch.poesie.map(x => x.id)); let n = 0;
      for (const x of d.poesie ?? []) if (x.id && typeof x.testo === 'string' && !note.has(x.id)) { x.schede ??= []; x.rev ??= nuovoId(); delete x.sincronizzata; arch.poesie.push(x); await salva('poesie', x); sinc?.manda('poesie', x); n++; }
      const noti = new Set(arch.frammenti.map(x => x.id));
      for (const x of d.frammenti ?? []) if (x.id && !noti.has(x.id)) { x.rev ??= nuovoId(); delete x.sincronizzata; arch.frammenti.push(x); await salva('frammenti', x); sinc?.manda('frammenti', x); }
      leggiPersonale(); vista(); mostra(); chiudiFoglio(); avvisa(`${n} poesie ripristinate.`);
    } catch { avvisa('Il file non è una copia di sicurezza del quaderno.'); }
  };
  $('chiudi').onclick = chiudiFoglio;
}

function apriSincronia() {
  const u = sinc?.utente();
  const tema = pref('tema') ?? 'auto', righe = pref('righe') === 'si';
  apriFoglio(`<h2>Impostazioni</h2>
    <h3>Aspetto</h3>
    <div class="scelte" id="a-tema">${[['auto', 'Come il dispositivo'], ['chiaro', 'Chiaro'], ['scuro', 'Scuro']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${tema === k}">${n}</button>`).join('')}</div>
    <div class="scelte" id="a-sugg"><button data-s="si" aria-pressed="${pref('suggerimenti') !== 'no'}">Suggerimenti al tocco</button><button data-s="no" aria-pressed="${pref('suggerimenti') === 'no'}">Nessun suggerimento</button></div>
    <div class="scelte" id="a-righe"><button data-r="no" aria-pressed="${!righe}">Foglio bianco</button><button data-r="si" aria-pressed="${righe}">Foglio a righe</button></div>
    <h3>Sincronia</h3>
    <p class="nota">${!sinc ? 'La sincronia non è ancora configurata: i testi restano su questo dispositivo.'
      : u ? `Collegato come ${esc(u.email ?? '')}. Stato: ${esc(statoSinc)}.` : 'Non collegato: i testi restano su questo dispositivo.'}</p>
    ${sinc ? `<div class="fila">${u ? '<button class="pieno" id="s-ora">Sincronizza ora</button>' : ''}<button class="${u ? 'bordo' : 'pieno'}" id="s-acc">${u ? 'Esci' : 'Accedi con Google'}</button></div>` : ''}
    <h3>Modello linguistico</h3>
    <p class="nota">Serve solo a «Lettore» e a «Da una foto». ${impostazioni.acceso ? 'È acceso: riceve un testo o una foto soltanto quando lo chiedi.' : 'È spento: nessun testo e nessuna foto lasciano il dispositivo, a parte la sincronia.'}</p>
    <form id="f-mod"><div class="fila"><input id="i-chiave" type="password" placeholder="${impostazioni.haChiave ? 'Chiave salvata su questo dispositivo' : 'Chiave dell’API di Anthropic'}" autocomplete="off" aria-label="Chiave dell’API"></div>
      <div class="fila"><input id="i-modello" value="${esc(impostazioni.nome)}" autocapitalize="none" autocomplete="off" aria-label="Nome del modello"></div>
      <div class="fila"><button class="pieno">${impostazioni.acceso ? 'Salva' : 'Salva e accendi'}</button>${impostazioni.acceso ? '<button type="button" class="bordo" id="mod-spegni">Spegni</button>' : ''}${impostazioni.haChiave ? '<button type="button" class="bordo rosso" id="mod-dimentica">Dimentica la chiave</button>' : ''}</div></form>
    <p class="nota">La chiave resta su questo dispositivo e non si sincronizza: va inserita su ciascuno. Chi avesse accesso al dispositivo sbloccato potrebbe leggerla.</p>
    <h3>Versione e aggiornamenti</h3>
    <p class="nota">Calamus ${esc(__VERSIONE__.numero)}, compilata il ${new Date(__VERSIONE__.data).toLocaleString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} (${esc(__VERSIONE__.commit)}).</p>
    <p class="nota" id="v-esito" aria-live="polite"></p>
    <div class="fila" style="margin:0 0 .4rem"><button class="bordo" id="v-verifica">Verifica aggiornamenti</button><button class="pieno" id="v-aggiorna" hidden>Aggiorna ora</button></div>
    <h3>Informazioni</h3>
    <div class="fila" style="margin:0 0 .4rem"><button class="bordo" id="apri-guida">Aiuto</button></div>
    <p class="nota">Calamus, quaderno di poesia. Ideato da Paolo Benanti. Uso personale e amatoriale; è vietato ogni uso commerciale. Per la licenza: info@paolobenanti.com</p>
    <p class="nota">Lessico degli accenti e rimario derivano da GLAFF-IT (B. Calderone, M. Pascoli, F. Sajous, N. Hathout, laboratorio CLLE-ERSS di Tolosa) e da WikiPron, entrambi tratti dal Wikizionario. GLAFF-IT è distribuito con licenza Creative Commons BY-SA 3.0, e così i dati che ne derivano. I sinonimi vengono da MultiWordNet (FBK, CC BY 3.0) e ItalWordNet (CNR, ODC-BY), tramite Open Multilingual Wordnet. Il carattere è EB Garamond di Georg Duffner e Octavio Pardo, con licenza SIL Open Font 1.1.</p>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  $('apri-guida').onclick = () => apriAiuto();
  $('a-tema').querySelectorAll<HTMLElement>('button').forEach(b => b.onclick = () => { pref('tema', b.dataset.t!); applicaAspetto(); apriSincronia(); });
  if (sinc?.utente()) $('s-ora').onclick = async () => { $('s-ora').textContent = 'Sincronizzo…'; await salvaOra(); await sinc!.riprova(); setTimeout(apriSincronia, 1200); };
  $('a-sugg').querySelectorAll<HTMLElement>('button').forEach(b => b.onclick = () => { pref('suggerimenti', b.dataset.s!); nascondiPillola(); apriSincronia(); });
  $('a-righe').querySelectorAll<HTMLElement>('button').forEach(b => b.onclick = () => { pref('righe', b.dataset.r!); applicaAspetto(); apriSincronia(); });
  const esitoVersione = (e: 'pari' | 'nuova' | 'ignota') => {
    const quando = versioneInRete ? new Date(versioneInRete.data).toLocaleString('it-IT', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    $('v-esito').textContent = e === 'pari' ? 'Stai usando la versione più recente.' : e === 'nuova' ? `C’è una versione più recente, del ${quando}.` : 'Non riesco a verificare: serve la rete.';
    $('v-aggiorna').hidden = e !== 'nuova';
  };
  $('v-verifica').onclick = async () => { $('v-esito').textContent = 'Verifico…'; esitoVersione(await verificaVersione()); };
  $('v-aggiorna').onclick = aggiornaOra;
  if (versioneInRete) esitoVersione(versioneInRete.commit === __VERSIONE__.commit ? 'pari' : 'nuova');
  $<HTMLFormElement>('f-mod').onsubmit = e => {
    e.preventDefault(); const k = $<HTMLInputElement>('i-chiave').value.trim();
    if (k) impostazioni.chiave(k);
    impostazioni.modello($<HTMLInputElement>('i-modello').value || MODELLO_PREDEFINITO);
    if (impostazioni.haChiave) impostazioni.accendi(true); else avvisa('Per accendere il modello serve la chiave.');
    apriSincronia();
  };
  document.getElementById('mod-spegni')?.addEventListener('click', () => { impostazioni.accendi(false); apriSincronia(); });
  document.getElementById('mod-dimentica')?.addEventListener('click', () => { impostazioni.chiave(''); apriSincronia(); });
  if (sinc) $('s-acc').onclick = async () => {
    try { if (u) await sinc!.esci(); else await sinc!.accedi(); chiudiFoglio(); }
    catch { avvisa('Accesso non riuscito. Riprova tra poco.'); }
  };
  $('chiudi').onclick = chiudiFoglio;
}

let avvisatoAccesso = false;
function avvisa(testo: string, azione?: { etichetta: string; fai: () => void }) {
  const a = $('avviso');
  a.innerHTML = `<span style="flex:1">${testo}</span>${azione ? `<button class="azione">${azione.etichetta}</button>` : ''}<button aria-label="Chiudi">×</button>`; a.hidden = false;
  const b = a.querySelectorAll('button');
  b[b.length - 1].onclick = () => { a.hidden = true; };
  if (azione) b[0].onclick = () => { a.hidden = true; azione.fai(); };
}

// ---------- comandi ----------
$('b-prec').onclick = () => vai(qui - 1);
$('b-succ').onclick = () => qui === poesie.length - 1 ? aggiungiPagina() : vai(qui + 1);
$('b-nuova').onclick = () => aggiungiPagina();
$('n-pagine').onclick = () => $('conta').click(); $('n-strumenti').onclick = () => salvaOra().then(apriStrumenti); $('n-altro').onclick = () => $('b-indice').click();
$('n-parole').onclick = () => { impostaModo(modo === 'parole' ? 'scrivi' : 'parole'); aggiornaPiede(); };
$('in-modello').onclick = () => apriModelli(); $('in-appunto').onclick = () => $('b-taccuino').click(); $('in-aiuto').onclick = () => apriAiuto();
$('b-indice').onclick = () => salvaOra().then(apriMenu);
$('b-imp').onclick = () => salvaOra().then(apriSincronia);
$('b-taccuino').onclick = apriTaccuino;
$('b-esporta').onclick = () => salvaOra().then(apriEsporta);
$('stato').onclick = apriSincronia;
$('piede').onclick = () => salvaOra().then(apriForma);
$('conta').onclick = () => salvaOra().then(() => apriMiniature());
$('m-scrivi').onclick = () => impostaModo('scrivi');
$('m-parole').onclick = () => salvaOra().then(() => impostaModo('parole'));
$('m-stesure').onclick = () => salvaOra().then(apriStesure);
// schermo pieno: resta solo il testo
function soloTesto(si: boolean) {
  document.body.classList.toggle('solo-testo', si);
  const b = $('b-pieno'); b.innerHTML = si ? '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' : '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>'; b.setAttribute('aria-label', si ? 'Esci dallo schermo pieno' : 'Schermo pieno');
  if (si) { if (modo !== 'scrivi') impostaModo('scrivi'); document.documentElement.requestFullscreen?.().catch(() => {}); editor.focus(); }
  else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  editor.dispatch({}); editor.requestMeasure();
}
// un tocco su una parola (anche la stessa di prima) mostra l'etichetta; un trascinamento o una selezione lunga no
editor.contentDOM.addEventListener('click', e => {
  const sel = editor.state.selection.main; if (sel.to - sel.from > 40) return nascondiPillola();
  const pos = editor.posAtCoords({ x: e.clientX, y: e.clientY }); const t = pos == null ? null : parolaAlla(pos);
  if (t) mostraPillola(t.riga, t.pz); else nascondiPillola();
});
applicaAspetto(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applicaAspetto);
$('b-luce').onclick = () => { luce = (luce + 1) % 3; pref('luce', String(luce)); applicaAspetto(); };
$('b-pieno').onclick = () => soloTesto(!document.body.classList.contains('solo-testo'));
addEventListener('keydown', e => { if (e.key === 'Escape' && $('foglio').hidden && document.body.classList.contains('solo-testo')) soloTesto(false); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('solo-testo')) soloTesto(false); });
$('m-lettore').onclick = () => salvaOra().then(() => apriLettore());
$('m-ascolta').onclick = () => {
  const b = $('m-ascolta');
  if (staLeggendo()) { zitto(); b.textContent = 'Ascolta'; return; }
  if (!corrente().testo.trim()) return;
  if (leggi(corrente().testo, () => { b.textContent = 'Ascolta'; })) b.textContent = 'Ferma'; else avvisa('Questo dispositivo non offre la lettura ad alta voce.');
};
$<HTMLInputElement>('titolo').oninput = e => { corrente().titolo = (e.target as HTMLInputElement).value; programmaSalvataggio(); };

// sfoglio con il dito, solo fuori dall'editor in scrittura
let x0 = 0, y0 = 0;
$('pagina').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
$('pagina').addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5 || editor.hasFocus || !$('foglio').hidden) return;
  if (dx < 0 && qui < poesie.length - 1) vai(qui + 1); else if (dx > 0) vai(qui - 1);
}, { passive: true });

// ---------- avvio ----------
(async () => {
  if (location.hostname.endsWith('.web.app'))   // un solo indirizzo, quello su cui l'accesso Google resta nello stesso dominio
    { location.replace(location.href.replace('.web.app', '.firebaseapp.com')); return; }
  arch.poesie = await tutti<Poesia>('poesie'); arch.frammenti = await tutti<Frammento>('frammenti');
  for (const x of [...arch.poesie, ...arch.frammenti]) x.rev ??= nuovoId();
  leggiPersonale();
  fetch('lessico.json').then(r => r.json()).then(d => { eccezioni = d; rinfrescaMargine(); }).catch(() => {});
  vista();
  if (!poesie.length) { const p = nuovaPoesia(); arch.poesie.push(p); await salva('poesie', p); vista(); }
  qui = poesie.length - 1; mostra();
  if (config) {
    const { avvia } = await import('./sync');
    sinc = avvia(config, {
      archivio: arch,
      stato: t => { statoSinc = t; if (!timer || t !== 'sincronizzato') $('stato').textContent = t;
        const fermo = !/^(sincronizzato|collegamento…)$/.test(t); document.body.classList.toggle('non-sinc', fermo);
        if (t === 'Accedi per sincronizzare' && !avvisatoAccesso) { avvisatoAccesso = true; avvisa('Questo dispositivo non sincronizza: non hai fatto l’accesso.', { etichetta: 'Accedi', fai: apriSincronia }); } },
      cambiato: (s, ids) => {
        const aperta = corrente()?.id; const prima = corrente()?.testo;
        vista();
        if (s === 'frammenti') { leggiPersonale(); rinfrescaMargine(); }
        if (!poesie.length) return;
        const scrivendo = $('stato').textContent === 'scrivo…';
        if (s === 'poesie' && !scrivendo && (ids.includes(aperta!) || corrente().id !== aperta || corrente().testo !== prima)) mostra();
        else $('conta').textContent = `pagina ${qui + 1} di ${poesie.length}`;
      },
    });
  } else statoSinc = 'sincronia non ancora configurata';
  $('stato').textContent = soloMemoria ? 'archivio non disponibile: solo in memoria' : 'solo su questo dispositivo';

  const installata = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (ios && !installata && !sessionStorage.getItem('visto'))
    { avvisa('Per scrivere su iPhone installa Calamus: tocca Condividi, poi «Aggiungi alla schermata Home». Ciò che scrivi in Safari non passa all’app installata.'); try { sessionStorage.setItem('visto', '1'); } catch {} }
  // promemoria settimanale: una PWA non può fare copie da sola in sottofondo
  let ultima = 0; try { ultima = +(localStorage.getItem('ultima-copia') ?? 0); } catch {}
  const scritto = poesie.some(p => p.testo.trim());
  if (scritto && Date.now() - ultima > 7 * 864e5 && (installata || !ios) && ultima)
    avvisa('È passata più di una settimana dall’ultima copia di sicurezza: la trovi in Esporta.');
  if (!ultima) try { localStorage.setItem('ultima-copia', String(Date.now())); } catch {}
  navigator.storage?.persist?.().catch(() => {});
  verificaInSilenzio();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verificaInSilenzio(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:' && self === top)
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
