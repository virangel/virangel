// Gerador dos books executivos (estrutura nova e atual)
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');
const { applyTheme } = require('/root/.claude/skills/synced/8e042461-e919-43d7-86dc-b9dd90ff2b4a_748576e8-5687-4014-a519-c48486cbe277/pptx/scripts/apply_theme.js');
const OUT = process.argv[2] || '/home/user/virangel/books';
fs.mkdirSync(OUT, { recursive: true });

const THEME = {
  name: 'Painel Comercial',
  headFontFace: 'Montserrat',
  bodyFontFace: 'Arial',
  colors: {
    dk1: '2B1A1A', lt1: 'FFFFFF', dk2: '7C2529', lt2: 'F9F1E4',
    accent1: '7C2529', accent2: 'CE0E2D', accent3: 'CE965F', accent4: '5E0615',
    accent5: 'F9F1E4', accent6: 'FF7752', hlink: 'A5452B', folHlink: '5E0615',
  },
};
// paleta do template institucional Catupiry
const H = { navy: '7C2529', red: 'CE0E2D', steel: 'A5452B', gold: 'CE965F', wine: '5E0615', cream: 'F9F1E4', grid: 'EADFD3', ink: '2B1A1A', mute: '7D6B63', soft: 'FBF6EF' };
const IMG = n => path.join(__dirname, 'tplimg', n);

// ---------- formatação pt-BR ----------
const nf = (v, d = 0) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const fT = v => nf(v, 0) + ' t';
const fMi = v => 'R$ ' + nf(v / 1e6, 1) + ' mi';
const fP = (v, d = 1) => nf(v * 100, d) + '%';
// margem absoluta em reais: mil abaixo de R$ 1 mi, mi a partir dele
const fMa = v => Math.abs(v) < 1e6 ? 'R$ ' + nf(v / 1e3, 0) + ' mil' : 'R$ ' + nf(v / 1e6, 1) + ' mi';
const fDMa = (a, b) => { const d = b - a; return Math.abs(d) < 500 ? 'R$ 0' : (d > 0 ? '+' : '-') + fMa(Math.abs(d)); };
const pmc = u => u.rs ? u.mc / u.rs : 0;
const rkg = u => u.t ? u.mc / (u.t * 1000) : 0;
const fK = v => 'R$ ' + nf(v, 2) + '/kg';
const clean = s => String(s).replace(/\s+-\s+/g, ' | ').replace(/[–—]/g, ' ');
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'];

// ---------- montagem da apresentação ----------
function novo(titulo) {
  const p = new pptxgen();
  p.layout = 'LAYOUT_WIDE';
  p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  p.title = titulo; p.author = 'Diretoria Comercial'; p.subject = 'Diagnóstico comercial';
  const C = p.SchemeColor;
  const rodape = { text: { text: 'Diagnóstico comercial  |  Base jan a nov/2026  |  Uso interno', options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 9, color: H.mute, fontFace: 'Arial' } } };
  p.defineSlideMaster({
    title: 'CAPA', background: { path: IMG('capa.jpg') },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 3.05, w: 7.4, h: 1.45, fontSize: 34, bold: true, color: C.background1, fontFace: 'Montserrat', valign: 'bottom', align: 'left', margin: 0 }, text: 'Título' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.6, w: 7.4, h: 0.85, fontSize: 15, color: C.background2, fontFace: 'Arial', valign: 'top', align: 'left', margin: 0 }, text: 'Subtítulo' } },
    ],
  });
  p.defineSlideMaster({
    title: 'SECAO', background: { path: IMG('secao.jpg') },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 0.9, w: 7.5, h: 1.1, fontSize: 34, bold: true, color: C.background1, fontFace: 'Montserrat', valign: 'bottom', align: 'left', margin: 0 }, text: 'Seção' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 2.05, w: 7.5, h: 0.8, fontSize: 15, color: C.accent3, fontFace: 'Arial', valign: 'top', align: 'left', margin: 0 }, text: 'Descrição' } },
      { text: { text: 'Diagnóstico comercial  |  Base jan a nov/2026', options: { x: 0.8, y: 7.0, w: 7, h: 0.3, fontSize: 9, color: C.accent3, fontFace: 'Arial' } } },
    ],
    slideNumber: { x: 7.3, y: 7.0, w: 0.6, h: 0.3, fontSize: 9, color: H.gold, align: 'right' },
  });
  p.defineSlideMaster({
    title: 'CONTEUDO', background: { color: 'FFFFFF' },
    margin: [0.5, 0.5, 0.7, 0.5],
    objects: [
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.3, w: 11.5, h: 0.32, fontSize: 11, bold: true, color: C.accent2, fontFace: 'Arial', margin: 0, charSpacing: 1, align: 'left' }, text: 'Contexto' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.62, w: 11.5, h: 0.85, fontSize: 22, bold: true, color: C.accent1, fontFace: 'Montserrat', valign: 'top', align: 'left', margin: 0 }, text: 'Título' } },
      rodape,
      { image: { path: IMG('logo.png'), x: 12.3, y: 0.12, w: 0.75, h: 0.75 } },
    ],
    slideNumber: { x: 12.3, y: 7.05, w: 0.6, h: 0.3, fontSize: 9, color: H.mute, align: 'right' },
  });
  p.defineSlideMaster({ title: 'FIM', background: { path: IMG('fim.jpg') }, objects: [] });
  return p;
}

function conteudo(p, secao, kicker, titulo) {
  const s = p.addSlide({ masterName: 'CONTEUDO', sectionTitle: secao });
  s.addText(kicker.toUpperCase(), { placeholder: 'kicker' });
  s.addText(titulo, { placeholder: 'title' });
  return s;
}

// cartão de indicador
function card(p, s, x, y, w, h, valor, rotulo, nota, opt = {}) {
  const C = p.SchemeColor;
  s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: opt.dark ? C.accent1 : C.background2 }, line: { color: opt.dark ? C.accent1 : C.background2 }, objectName: 'cartao ' + rotulo });
  s.addText(valor, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: h * 0.48, fontSize: opt.size || 26, bold: true, fontFace: 'Montserrat', color: opt.dark ? C.background1 : C.accent1, valign: 'bottom', margin: 0, isTextBox: true, fit: 'shrink' });
  s.addText(rotulo, { x: x + 0.2, y: y + h * 0.56, w: w - 0.4, h: 0.3, fontSize: 11, bold: true, color: opt.dark ? C.background2 : C.text1, margin: 0, isTextBox: true });
  if (nota) s.addText(nota, { x: x + 0.2, y: y + h * 0.56 + 0.28, w: w - 0.4, h: h - h * 0.56 - 0.32, fontSize: 10, color: opt.dark ? C.accent3 : H.mute, valign: 'top', margin: 0, isTextBox: true });
}

// tabela padrão
function tabela(p, s, head, rows, x, y, w, colW, opt = {}) {
  const C = p.SchemeColor;
  const fs = opt.fs || 11;
  const hdr = head.map((h, i) => ({ text: h, options: { bold: true, color: C.background1, fill: { color: H.navy }, align: i === 0 || (opt.left || []).includes(i) ? 'left' : 'right', fontSize: fs } }));
  const body = rows.map((r, ri) => r.map((c, i) => {
    const o = typeof c === 'object' && c !== null && c.text !== undefined ? c : { text: String(c) };
    return { text: o.text, options: Object.assign({ fontSize: fs, color: H.ink, align: i === 0 || (opt.left || []).includes(i) ? 'left' : 'right', fill: { color: ri % 2 ? H.soft : 'FFFFFF' } }, o.options || {}) };
  }));
  s.addTable([hdr, ...body], { x, y, w, colW, rowH: opt.rowH || 0.34, border: { type: 'solid', pt: 0.5, color: H.grid }, margin: [0.03, 0.08, 0.03, 0.08], valign: 'middle', fontFace: 'Arial', autoPage: false });
}

function barras(p, s, labels, vals, x, y, w, h, opt = {}) {
  s.addChart(p.ChartType.bar, [{ name: opt.name || 'Volume (t)', labels, values: vals }], {
    x, y, w, h, barDir: opt.dir || 'bar', barGapWidthPct: 45,
    chartColors: opt.colors || [H.navy], invertedColors: undefined,
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: opt.fmt || '#,##0', dataLabelFontSize: 10, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: opt.dir === 'col' ? 'minMax' : 'maxMin',
    valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, catAxisLineShow: false,
    showLegend: false, showTitle: !!opt.title, title: opt.title, titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt',
    objectName: opt.objectName || 'grafico de barras',
  });
}


// ponte de volume desenhada com formas
function ponte(p, s, itens, x, y, w, h) {
  const n = itens.length, cw = w / n, bw = Math.min(0.85, cw * 0.62);
  const top = y + 0.35, base = y + h - 0.8, alt = base - top;
  let run = 0, mx = 0;
  const seg = itens.map(it => {
    let a, b;
    if (it.k === 'ini') { a = 0; b = it.v; run = it.v; }
    else if (it.k === 'neg') { a = run - it.v; b = run; run = a; }
    else if (it.k === 'pos') { a = run; b = run + it.v; run = b; }
    else { a = 0; b = it.v; }
    mx = Math.max(mx, b); return { ...it, a, b };
  });
  const Y = v => base - (v / mx) * alt;
  const cor = { ini: H.steel, neg: H.red, pos: H.gold, fim: H.navy };
  s.addShape(p.ShapeType.line, { x, y: base, w, h: 0, line: { color: H.grid, width: 1 } });
  seg.forEach((it, i) => {
    const cx = x + i * cw + (cw - bw) / 2;
    const y1 = Y(it.b), hh = Math.max(0.03, Y(it.a) - Y(it.b));
    s.addShape(p.ShapeType.rect, { x: cx, y: y1, w: bw, h: hh, fill: { color: cor[it.k] }, line: { color: cor[it.k], width: 0 }, objectName: 'ponte ' + it.lab });
    if (i < n - 1) {
      const lvl = it.k === 'neg' ? it.a : it.b;
      s.addShape(p.ShapeType.line, { x: cx + bw, y: Y(lvl), w: cw - bw, h: 0, line: { color: H.mute, width: 0.75, dashType: 'dash' } });
    }
    const val = (it.k === 'neg' ? '-' : it.k === 'pos' ? '+' : '') + nf(it.v);
    s.addText(val, { x: x + i * cw, y: y1 - 0.3, w: cw, h: 0.28, align: 'center', valign: 'bottom', fontSize: it.k === 'ini' || it.k === 'fim' ? 12 : 10.5, bold: true, color: it.k === 'neg' ? H.red : H.ink, margin: 0, isTextBox: true });
    s.addText(it.lab, { x: x + i * cw + 0.02, y: base + 0.06, w: cw - 0.04, h: 0.7, align: 'center', valign: 'top', fontSize: 9, bold: it.k === 'ini' || it.k === 'fim', color: it.k === 'fim' ? H.navy : H.ink, margin: 0, isTextBox: true, fit: 'shrink' });
  });
}
