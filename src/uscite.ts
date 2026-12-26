// Uscite: file Word, stampa (da cui il PDF) e lettura ad alta voce.
export interface Brano { titolo: string; testo: string }

/** Documento Word: Garamond, A4, una poesia per pagina, versi a sinistra con rientro sporgente per quelli che vanno a capo. */
export async function creaDocx(brani: Brano[], frontespizio?: string): Promise<Blob> {
  const { Document, Packer, Paragraph, TextRun, AlignmentType } = await import('docx');
  const figli: InstanceType<typeof Paragraph>[] = [];
  if (frontespizio) figli.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 4800 }, children: [new TextRun({ text: frontespizio, size: 40, italics: true })] }));
  brani.forEach((b, i) => {
    const versi = b.testo.replace(/\s+$/, '').split('\n');
    figli.push(new Paragraph({ pageBreakBefore: i > 0 || !!frontespizio, spacing: { after: 360 }, children: [new TextRun({ text: b.titolo || ' ', italics: true, size: 28 })] }));
    for (const v of versi) figli.push(new Paragraph({ indent: { left: 567, hanging: 567 }, spacing: { line: 360, after: 0 }, children: v ? [new TextRun({ text: v })] : [] }));
  });
  const doc = new Document({
    styles: { default: { document: { run: { font: 'Garamond', size: 24, language: { value: 'it-IT' } } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1701, bottom: 1701, left: 1984, right: 1701 } } }, children: figli }],
  });
  return Packer.toBlob(doc);
}

/** Apre la stampa del sistema, da cui si salva anche in PDF. */
export function stampa(brani: Brano[], frontespizio?: string) {
  const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
  let box = document.getElementById('stampa');
  if (!box) { box = document.createElement('div'); box.id = 'stampa'; document.body.append(box); }
  box.innerHTML = (frontespizio ? `<section class="fronte"><h1>${esc(frontespizio)}</h1></section>` : '') +
    brani.map(b => `<section><h2>${esc(b.titolo) || '&nbsp;'}</h2>${b.testo.replace(/\s+$/, '').split('\n').map(v => `<p>${esc(v) || '&nbsp;'}</p>`).join('')}</section>`).join('');
  setTimeout(() => window.print(), 50);
}

let inLettura = false;
export const staLeggendo = () => inLettura;
/** Legge i versi con la voce italiana del dispositivo, con una pausa a ogni strofa. Restituisce false se la sintesi manca. */
export function leggi(testo: string, allaFine: () => void): boolean {
  const s = window.speechSynthesis; if (!s || typeof SpeechSynthesisUtterance === 'undefined') return false;
  s.cancel(); inLettura = true;
  const voci = s.getVoices().filter(v => v.lang.toLowerCase().startsWith('it'));
  const voce = voci.find(v => /enhanced|premium|natural/i.test(v.name)) ?? voci.find(v => v.localService) ?? voci[0];
  const strofe = testo.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  if (!strofe.length) { inLettura = false; return true; }
  strofe.forEach((st, i) => {
    const u = new SpeechSynthesisUtterance(st.replace(/\n/g, ',\n'));       // la virgola dà il respiro di fine verso
    u.lang = 'it-IT'; if (voce) u.voice = voce; u.rate = 0.88;
    if (i === strofe.length - 1) u.onend = u.onerror = () => { inLettura = false; allaFine(); };
    s.speak(u);
  });
  return true;
}
export function zitto() { window.speechSynthesis?.cancel(); inLettura = false; }
