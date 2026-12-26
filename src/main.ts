import './stile.css';
import { EditorView, keymap, placeholder } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { tutti, salva, nuovoId, soloMemoria, SCHEMA, type Poesia, type Frammento } from './db';
import { config } from './firebase-config';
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

// ---------- editor ----------
const editor = new EditorView({
  parent: $('editor'),
  state: EditorState.create({
    doc: '',
    extensions: [
      history(), keymap.of([...defaultKeymap, ...historyKeymap]), EditorView.lineWrapping,
      placeholder('Scrivi qui il primo verso…'),
      EditorView.contentAttributes.of({ autocapitalize: 'sentences', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Testo della poesia' }),
      EditorView.updateListener.of(u => {
        if (!u.docChanged || silenzio) return;
        corrente().testo = u.state.doc.toString();
        programmaSalvataggio();
      }),
    ],
  }),
});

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
  $('stato').textContent = soloMemoria ? 'archivio non disponibile: solo in memoria' : (sinc?.utente() ? 'salvato' : 'salvato sul dispositivo');
  sinc?.manda('poesie', p);
  $('piede').textContent = 'modificata il ' + data(p.modificata);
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
  $('piede').textContent = 'modificata il ' + data(p.modificata);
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
function apriFoglio(html: string) { $('foglio').innerHTML = html; $('foglio').hidden = false; $('velo').hidden = false; }
function chiudiFoglio() { $('foglio').hidden = true; $('velo').hidden = true; if (modo === 'parole') disegnaParole(); }
$('velo').onclick = chiudiFoglio;
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('foglio').hidden) chiudiFoglio(); });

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
    <h3>Suggerite</h3><p class="nota">I sinonimi proposti dall'app arrivano con il dizionario, nella tappa 3.</p>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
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

function apriIndice() {
  const voce = (p: Poesia, i: number) => {
    const primo = p.testo.split('\n').find(r => r.trim()) ?? '';
    return `<li><button data-vai="${i}"><span>${esc(p.titolo || primo || 'Pagina bianca')}</span><small>${i + 1} · ${data(p.modificata)}</small></button>
      <button class="rosso" data-via="${i}" aria-label="Elimina pagina ${i + 1}">Elimina</button></li>`;
  };
  apriFoglio(`<h2>Indice del quaderno</h2>
    <div class="fila" style="margin:0 0 .5rem"><input id="cerca" type="search" placeholder="Cerca nei titoli e nei versi" autocomplete="off" aria-label="Cerca nel quaderno"></div>
    <ul class="elenco">${poesie.map(voce).join('')}</ul>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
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
    <div class="fila"><button class="pieno">Appunta</button><button type="button" class="bordo" id="chiudi">Chiudi</button></div></form>
    <h3>Appunti</h3>${frammenti.length ? `<ul class="elenco">${frammenti.map(voce).join('')}</ul>
    <p class="nota">Tocca un appunto per portarlo in fondo alla pagina aperta.</p>` : '<p class="nota">Nessun appunto.</p>'}`);
  $<HTMLTextAreaElement>('t-fr').focus();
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
const testoPoesia = (p: Poesia) => (p.titolo ? p.titolo + '\n\n' : '') + p.testo.replace(/\s+$/, '') + '\n';
const nomeFile = (s: string) => (s || 'poesia').normalize('NFC').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'poesia';

async function consegna(nome: string, contenuto: string, tipo = 'text/plain') {
  const file = new File([contenuto], nome, { type: tipo + ';charset=utf-8' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: nome }); return; } }
  catch (e) { if ((e as Error).name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = nome; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

function apriEsporta() {
  apriFoglio(`<h2>Esporta</h2><ul class="elenco">
    <li><button id="e-una"><span>Questa poesia</span><small>file di testo</small></button></li>
    <li><button id="e-copia"><span>Copia questa poesia negli appunti</span></button></li>
    <li><button id="e-tutte"><span>Tutto il quaderno</span><small>un solo file di testo, una poesia dopo l'altra</small></button></li>
    <li><button id="e-json"><span>Copia di sicurezza</span><small>poesie, alternative e appunti, da reimportare</small></button></li>
    <li><button id="e-imp"><span>Ripristina da una copia di sicurezza</span></button></li></ul>
    <input type="file" id="i-imp" accept="application/json,.json" hidden>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  const p = corrente(); const oggi = new Date().toISOString().slice(0, 10);
  $('e-una').onclick = () => consegna(nomeFile(p.titolo || p.testo.split('\n')[0]) + '.txt', testoPoesia(p));
  $('e-copia').onclick = async () => { await navigator.clipboard.writeText(testoPoesia(p)); $('e-copia').querySelector('span')!.textContent = 'Copiata'; };
  $('e-tutte').onclick = () => consegna(`Calamus ${oggi}.txt`, poesie.map(testoPoesia).join('\n\n* * *\n\n'));
  $('e-json').onclick = () => consegna(`Calamus ${oggi}.json`, JSON.stringify({ schema: SCHEMA, esportato: Date.now(), poesie, frammenti }, (k, v) => k === 'sincronizzata' ? undefined : v, 1), 'application/json')
    .then(() => { try { localStorage.setItem('ultima-copia', String(Date.now())); } catch {} });
  $('e-imp').onclick = () => $('i-imp').click();
  $<HTMLInputElement>('i-imp').onchange = async e => {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); const note = new Set(arch.poesie.map(x => x.id)); let n = 0;
      for (const x of d.poesie ?? []) if (x.id && typeof x.testo === 'string' && !note.has(x.id)) { x.schede ??= []; x.rev ??= nuovoId(); delete x.sincronizzata; arch.poesie.push(x); await salva('poesie', x); sinc?.manda('poesie', x); n++; }
      const noti = new Set(arch.frammenti.map(x => x.id));
      for (const x of d.frammenti ?? []) if (x.id && !noti.has(x.id)) { x.rev ??= nuovoId(); delete x.sincronizzata; arch.frammenti.push(x); await salva('frammenti', x); sinc?.manda('frammenti', x); }
      vista(); mostra(); chiudiFoglio(); avvisa(`${n} poesie ripristinate.`);
    } catch { avvisa('Il file non è una copia di sicurezza del quaderno.'); }
  };
  $('chiudi').onclick = chiudiFoglio;
}

function apriSincronia() {
  const u = sinc?.utente();
  apriFoglio(`<h2>Calamus</h2>
    <h3>Sincronia</h3>
    <p class="nota">${!sinc ? 'La sincronia non è ancora configurata: i testi restano su questo dispositivo.'
      : u ? `Collegato come ${esc(u.email ?? '')}. Stato: ${esc(statoSinc)}.` : 'Non collegato: i testi restano su questo dispositivo.'}</p>
    ${sinc ? `<div class="fila"><button class="pieno" id="s-acc">${u ? 'Esci' : 'Accedi con Google'}</button></div>` : ''}
    <h3>Informazioni</h3>
    <p class="nota">Calamus, quaderno di poesia. Ideato da Paolo Benanti. Uso personale e amatoriale; è vietato ogni uso commerciale. Per la licenza: info@paolobenanti.com</p>
    <div class="fila"><button class="bordo" id="chiudi">Chiudi</button></div>`);
  if (sinc) $('s-acc').onclick = async () => {
    try { if (u) await sinc!.esci(); else await sinc!.accedi(); chiudiFoglio(); }
    catch { avvisa('Accesso non riuscito. Riprova tra poco.'); }
  };
  $('chiudi').onclick = chiudiFoglio;
}

function avvisa(testo: string) {
  const a = $('avviso'); a.innerHTML = `<span style="flex:1">${testo}</span><button aria-label="Chiudi">×</button>`; a.hidden = false;
  a.querySelector('button')!.onclick = () => { a.hidden = true; };
}

// ---------- comandi ----------
$('b-prec').onclick = () => vai(qui - 1);
$('b-succ').onclick = () => qui === poesie.length - 1 ? aggiungiPagina() : vai(qui + 1);
$('b-nuova').onclick = () => aggiungiPagina();
$('b-indice').onclick = () => salvaOra().then(apriIndice);
$('b-taccuino').onclick = apriTaccuino;
$('b-esporta').onclick = () => salvaOra().then(apriEsporta);
$('stato').onclick = apriSincronia;
$('m-scrivi').onclick = () => impostaModo('scrivi');
$('m-parole').onclick = () => salvaOra().then(() => impostaModo('parole'));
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
  vista();
  if (!poesie.length) { const p = nuovaPoesia(); arch.poesie.push(p); await salva('poesie', p); vista(); }
  qui = poesie.length - 1; mostra();
  if (config) {
    const { avvia } = await import('./sync');
    sinc = avvia(config, {
      archivio: arch,
      stato: t => { statoSinc = t; if (!timer || t !== 'sincronizzato') $('stato').textContent = t; },
      cambiato: (s, ids) => {
        const aperta = corrente()?.id; const prima = corrente()?.testo;
        vista();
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
  if ('serviceWorker' in navigator && location.protocol === 'https:' && self === top)
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
