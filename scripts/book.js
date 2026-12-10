// Gerador dos books executivos (estrutura nova e atual)
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');
const { applyTheme } = require('/root/.claude/skills/synced/8e042461-e919-43d7-86dc-b9dd90ff2b4a_748576e8-5687-4014-a519-c48486cbe277/pptx/scripts/apply_theme.js');

const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/book.json'), 'utf8'));
const OUT = process.argv[2] || '/home/user/virangel/books';
fs.mkdirSync(path.join(OUT, 'regionais'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'gerencias'), { recursive: true });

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

const TOT = D.tot, PT = D.prodTot;
const TOT_MC = TOT.mc / TOT.rs, TOT_KG = TOT.mc / (TOT.t * 1000);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'];
const NOME_R = { 'Rio de Janeiro': 'Regional Rio de Janeiro', 'Sul': 'Regional Sul', 'SPC': 'Regional SPC', 'SPI': 'Regional SPI', 'Centro Oeste + MG': 'Regional Centro Oeste + MG', 'NONE': 'Regional NONE', 'Food Service': 'Food Service' };
const SUB_R = { 'Rio de Janeiro': 'Rio de Janeiro e Espírito Santo', 'Sul': 'Paraná, Santa Catarina e Rio Grande do Sul', 'SPC': 'São Paulo Capital e região metropolitana', 'SPI': 'Interior de São Paulo', 'Centro Oeste + MG': 'Centro Oeste e Minas Gerais', 'NONE': 'Norte e Nordeste', 'Food Service': 'Carteira da Food Brasil e indiretos DNA Food' };
const NOME_G = g => 'Gerência ' + g;
const PARA = r => r === 'Food Service' ? 'o Food Service' : 'a ' + NOME_R[r];
const EHFOOD = k => k === 'Food Service' || k === 'Food Brasil';
const CANAIS5 = ['RKA', 'Distribuidores', 'Cash & Carry Nacional', 'Cash & Carry Regional', 'Key Accounts Nacionais'];

const RK = Object.keys(D.R).sort((a, b) => D.R[b].t - D.R[a].t);
const GK = Object.keys(D.G).sort((a, b) => D.G[b].t - D.G[a].t);
const ratio = arr => Math.max(...arr) / Math.min(...arr);
const RAT_G = ratio(GK.filter(k => !EHFOOD(k)).map(k => D.G[k].t)), RAT_R = ratio(RK.filter(k => !EHFOOD(k)).map(k => D.R[k].t));

// matriz gerência x regional (volume)
const MAT = {};
GK.forEach(g => { MAT[g] = {}; D.G[g].destino.forEach(x => { MAT[g][x.R] = x; }); });

// fatos para o sumário
const kaTot = RK.reduce((s, r) => s + ((D.R[r].canais.find(c => c.CanalNovo === 'Key Accounts Nacionais') || {}).t || 0), 0);
const kaSPC = D.R.SPC.canais.find(c => c.CanalNovo === 'Key Accounts Nacionais');
const freqMin = RK.filter(k => !EHFOOD(k)).sort((a, b) => D.R[a].prod.freq - D.R[b].prod.freq).slice(0, 2);

// ---------- montagem da apresentação ----------
function novo(titulo) {
  const p = new pptxgen();
  p.layout = 'LAYOUT_WIDE';
  p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  p.title = titulo; p.author = 'Diretoria Comercial'; p.subject = 'Estrutura comercial por regional';
  const C = p.SchemeColor;
  const rodape = { text: { text: 'Painel Comercial  |  Base jan a nov/2026  |  Uso interno', options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 9, color: H.mute, fontFace: 'Arial' } } };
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
      { text: { text: 'Painel Comercial  |  Base jan a nov/2026', options: { x: 0.8, y: 7.0, w: 7, h: 0.3, fontSize: 9, color: C.accent3, fontFace: 'Arial' } } },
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

// ---------- slides comuns ----------
function capa(p, titulo, sub, secao) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: secao });
  s.addText('PAINEL COMERCIAL  |  ESTRUTURA DE REGIONAIS E CANAIS', { x: 0.8, y: 2.7, w: 7.4, h: 0.35, fontSize: 11, bold: true, color: H.gold, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText(titulo, { placeholder: 'title' });
  s.addText(sub, { placeholder: 'body' });
  const C = p.SchemeColor;
  [[fT(TOT.t), 'volume no período'], [fMi(TOT.rs), 'receita líquida'], [fMa(TOT.mc), 'margem absoluta'], [fP(TOT_MC), 'margem de contribuição'], [fK(TOT_KG), 'margem por quilo']].forEach((k, i) => {
    const x = 0.8 + i * 1.6;
    s.addText(k[0], { x, y: 5.5, w: 1.5, h: 0.45, fit: 'shrink', fontSize: 14, bold: true, fontFace: 'Montserrat', color: C.background1, margin: 0, isTextBox: true });
    s.addText(k[1], { x, y: 5.95, w: 1.5, h: 0.3, fontSize: 9, color: C.accent3, margin: 0, isTextBox: true });
  });
  s.addText('Base: notas fiscais de janeiro a novembro de 2026  |  Margem: resultados por gerência, outubro de 2026', { x: 0.8, y: 6.75, w: 7.4, h: 0.45, fontSize: 9, color: H.gold, margin: 0, isTextBox: true });
}

function sumario(p, secao) {
  const s = conteudo(p, secao, 'Sumário executivo', 'A nova estrutura organiza a carteira por território, mas concentra volume de baixa margem em SPC');
  const kaPct = kaSPC.t / kaTot;
  const itens = [
    ['Tamanho da operação', `${fT(TOT.t)} e ${fMi(TOT.rs)} de receita entre janeiro e novembro, com margem de ${fP(TOT_MC)} (${fMa(TOT.mc)}; ${fK(TOT_KG)}).`],
    ['Antes e depois', `Sete gerências dão lugar a seis regionais territoriais e ao Food Service, que soma a Food Brasil e os indiretos DNA Food (${fT(D.R['Food Service'].t)}). No varejo, a distância entre a maior e a menor unidade passa de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x.`],
    ['Ponto de decisão', `${fP(kaPct, 1)} do volume de Key Accounts Nacionais cai em SPC pelos centros de distribuição, com margem de ${fP(pmc(kaSPC))} (${fMa(kaSPC.mc)}). SPC fica com a maior carteira e a menor margem (${fP(pmc(D.R.SPC))}, ${fMa(D.R.SPC.mc)}).`],
    ['Produtividade', `${freqMin.map(r => NOME_R[r].replace('Regional ', '')).join(' e ')} têm a menor frequência de compra (${nf(D.R[freqMin[0]].prod.freq, 1)} pedidos por PDV ao mês, contra ${nf(PT.freq, 1)} da empresa).`],
  ];
  itens.forEach((it, i) => {
    const y = 1.75 + i * 1.25;
    s.addShape(p.ShapeType.ellipse, { x: 0.6, y: y + 0.05, w: 0.6, h: 0.6, fill: { color: i === 2 ? H.red : H.navy }, line: { color: i === 2 ? H.red : H.navy }, objectName: 'marcador ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.6, y: y + 0.05, w: 0.6, h: 0.6, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: 'FFFFFF', fontFace: 'Montserrat', margin: 0, isTextBox: true });
    s.addText(it[0], { x: 1.45, y, w: 3.0, h: 0.7, fontSize: 15, bold: true, color: H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: 4.5, y, w: 8.2, h: 0.95, fontSize: 14, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addNotes('Mensagem central: a proposta organiza a carteira por território, mas o volume de Key Accounts Nacionais faturado nos centros de distribuição de São Paulo derruba a margem de SPC. Decisão pedida: como tratar essas contas na nova estrutura.');
}

function antesDepois(p, secao) {
  const s = conteudo(p, secao, 'Antes e depois', `No varejo, o desequilíbrio entre unidades aumenta de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x na proposta`);
  s.addText('ANTES  |  7 gerências', { x: 0.6, y: 1.6, w: 5.9, h: 0.35, fontSize: 13, bold: true, color: H.mute, margin: 0, isTextBox: true });
  s.addText('DEPOIS  |  6 regionais e Food Service', { x: 6.85, y: 1.6, w: 5.9, h: 0.35, fontSize: 13, bold: true, color: H.navy, margin: 0, isTextBox: true });
  barras(p, s, GK.map(NOME_G), GK.map(k => Math.round(D.G[k].t)), 0.5, 2.0, 6.0, 3.6, { colors: [H.steel], objectName: 'volume por gerencia' });
  barras(p, s, RK.map(k => NOME_R[k].replace('Regional ', '')), RK.map(k => Math.round(D.R[k].t)), 6.75, 2.0, 6.0, 3.6, { colors: [H.navy], objectName: 'volume por regional' });
  const lin = (lst, getU, nome) => lst.map(k => `${nome(k)}: ${fMa(getU(k).mc)} | ${fP(pmc(getU(k)))} | ${fK(rkg(getU(k)))}`);
  s.addText([{ text: 'Margem por unidade', options: { bold: true, breakLine: true, color: H.navy } }, { text: lin(GK, k => D.G[k], NOME_G).map(x => x.replace('Gerência ', '')).join('   ·   '), options: {} }], { x: 0.6, y: 5.8, w: 5.9, h: 1.1, fontSize: 10, color: H.ink, valign: 'top', margin: 0, isTextBox: true, fit: 'shrink' });
  s.addText([{ text: 'Margem por unidade', options: { bold: true, breakLine: true, color: H.navy } }, { text: lin(RK, k => D.R[k], k => k).join('   ·   '), options: {} }], { x: 6.85, y: 5.8, w: 5.9, h: 1.1, fontSize: 10, color: H.ink, valign: 'top', margin: 0, isTextBox: true, fit: 'shrink' });
}

function organograma(p, secao, tipo) {
  const nova = tipo === 'nova';
  const keys = nova ? RK : GK;
  const U = k => nova ? D.R[k] : D.G[k];
  const s = conteudo(p, secao, nova ? 'Organograma proposto' : 'Organograma atual', nova ? 'Seis regionais territoriais com os cinco canais principais e o Food Service com canais próprios' : 'Sete gerências hoje: seis de varejo, com recortes territoriais e por tipo de cliente, e a Food Brasil');
  const C = p.SchemeColor;
  s.addShape(p.ShapeType.roundRect, { x: 5.17, y: 1.6, w: 3.0, h: 0.6, rectRadius: 0.08, fill: { color: H.navy }, line: { color: H.navy }, objectName: 'diretoria' });
  s.addText('Diretoria Comercial', { x: 5.17, y: 1.6, w: 3.0, h: 0.6, align: 'center', valign: 'middle', fontSize: 14, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
  s.addShape(p.ShapeType.line, { x: 6.67, y: 2.2, w: 0, h: 0.25, line: { color: H.steel, width: 1.25 } });
  const gap = 0.08, x0 = 0.6, w = (12.1 - (keys.length - 1) * gap) / keys.length;
  s.addShape(p.ShapeType.line, { x: x0 + w / 2, y: 2.45, w: (keys.length - 1) * (w + gap), h: 0, line: { color: H.steel, width: 1.25 } });
  keys.forEach((k, i) => {
    const u = U(k), x = x0 + i * (w + gap);
    s.addShape(p.ShapeType.line, { x: x + w / 2, y: 2.45, w: 0, h: 0.2, line: { color: H.steel, width: 1.25 } });
    s.addShape(p.ShapeType.roundRect, { x, y: 2.65, w, h: 1.25, rectRadius: 0.08, fill: { color: H.cream }, line: { color: H.navy, width: 1 }, objectName: 'unidade ' + k });
    s.addText([
      { text: k, options: { bold: true, fontSize: 11.5, color: H.navy, breakLine: true, fontFace: 'Montserrat' } },
      { text: fT(u.t), options: { bold: true, fontSize: 11, color: H.ink, breakLine: true } },
      { text: `MC ${fMa(u.mc)}  |  ${fP(pmc(u))}  |  ${fK(rkg(u))}`, options: { fontSize: 8.5, color: H.mute, breakLine: true } },
      { text: `${nf(u.pdv)} PDVs  |  ${nf(u.cli)} clientes`, options: { fontSize: 8.5, color: H.mute } },
    ], { x: x + 0.08, y: 2.68, w: w - 0.16, h: 1.2, align: 'center', valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
    // canais
    const cs = u.canais.slice().sort((a, b) => b.t - a.t);
    const rows = cs.slice(0, 7).map(c => [{ text: clean(c.CanalNovo).replace('Key Accounts Nacionais', 'KA Nacionais').replace('Cash & Carry', 'C&C'), options: { fontSize: 8 } }, { text: nf(c.t), options: { fontSize: 8 } }]);
    s.addTable(rows, { x, y: 4.05, w, colW: [w - 0.58, 0.58], rowH: 0.27, fontFace: 'Arial', color: H.ink, border: { type: 'solid', pt: 0.5, color: H.grid }, margin: [0.02, 0.05, 0.02, 0.05], valign: 'middle', align: 'left', autoPage: false });
  });
  s.addText(nova ? 'Volume em toneladas por canal, do maior para o menor. C&C: Cash & Carry; KA: Key Accounts.' : 'Volume em toneladas por canal, classificado no mesmo critério de canais da proposta. C&C: Cash & Carry; KA: Key Accounts.', { x: 0.6, y: 6.55, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function matriz(p, secao) {
  const s = conteudo(p, secao, 'Migração de volume', 'Food Brasil vai inteira para Food Service; SP e Key Account se dividem entre SPC e SPI');
  const head = ['Gerência atual \\ Unidade nova', ...RK.map(k => k.replace('Centro Oeste + MG', 'CO + MG')), 'Total'];
  const max = Math.max(...GK.flatMap(g => RK.map(r => (MAT[g][r] || {}).t || 0)));
  const shade = v => { const a = v / max; if (a > 0.6) return [H.navy, 'FFFFFF']; if (a > 0.25) return [H.steel, 'FFFFFF']; if (a > 0.05) return ['F1E3D0', H.ink]; return ['FFFFFF', H.mute]; };
  const rows = GK.map(g => [{ text: NOME_G(g), options: { bold: true } }, ...RK.map(r => { const v = (MAT[g][r] || {}).t || 0; const [f, c] = shade(v); return { text: v >= 0.5 ? nf(v) : '', options: { fill: { color: f }, color: c, align: 'center', bold: v / max > 0.25 } }; }), { text: nf(D.G[g].t), options: { bold: true } }]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...RK.map(r => ({ text: nf(D.R[r].t), options: { bold: true, align: 'center' } })), { text: nf(TOT.t), options: { bold: true } }]);
  tabela(p, s, head, rows, 0.6, 1.75, 12.1, [2.4, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.2, 1.3], { fs: 11.5, rowH: 0.42 });
  s.addText('Volume em toneladas, janeiro a novembro de 2026. Leitura: cada linha mostra para onde vai o volume de uma gerência atual; cada coluna mostra de onde vem o volume de uma unidade nova. Food Service já inclui os indiretos DNA Food.', { x: 0.6, y: 5.95, w: 12.1, h: 0.5, fontSize: 10.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function comparativo(p, secao, tipo) {
  const nova = tipo === 'nova';
  const keys = nova ? RK : GK, U = k => nova ? D.R[k] : D.G[k];
  const s = conteudo(p, secao, 'Indicadores por unidade', nova ? 'Comparativo das regionais: margem por quilo varia de ' + nf(Math.min(...RK.map(k => rkg(D.R[k]))), 2) + ' a ' + nf(Math.max(...RK.map(k => rkg(D.R[k]))), 2) + ' R$/kg' : 'Comparativo das gerências: Key Account tem a menor margem por quilo da estrutura atual');
  const rows = keys.map(k => { const u = U(k), pr = u.prod; return [{ text: nova ? NOME_R[k].replace('Regional ', '') : k, options: { bold: true } }, nf(u.t), nf(u.t / TOT.t * 100, 1) + '%', nf(u.rs / 1e6, 1), nf(u.mc / 1e6, 1), { text: fP(pmc(u)), options: { color: pmc(u) < TOT_MC ? H.red : H.ink, bold: pmc(u) < TOT_MC } }, nf(rkg(u), 2), nf(u.pdv), nf(u.cli), fP(pr.tx), nf(pr.ipm, 1), nf(pr.freq, 1)]; });
  rows.push([{ text: 'Total', options: { bold: true } }, nf(TOT.t), '100,0%', nf(TOT.rs / 1e6, 1), nf(TOT.mc / 1e6, 1), fP(TOT_MC), nf(TOT_KG, 2), nf(TOT.pdv), '', fP(PT.tx), nf(PT.ipm, 1), nf(PT.freq, 1)].map(c => typeof c === 'object' ? c : { text: c, options: { bold: true } }));
  tabela(p, s, [nova ? 'Regional' : 'Gerência', 'Volume (t)', '% vol.', 'Receita (R$ mi)', 'MC (R$ mi)', '% MC', 'R$/kg', 'PDVs', 'Clientes', 'Positivação', 'Itens/PDV mês', 'Pedidos/PDV mês'], rows, 0.6, 1.75, 12.1, [2.0, 0.95, 0.7, 1.05, 0.95, 0.8, 0.75, 0.75, 0.85, 1.0, 1.1, 1.2], { fs: 10.5, rowH: 0.42 });
  s.addText('Margem abaixo da média da empresa destacada em vermelho. Positivação: média mensal de PDVs com compra sobre a base de PDVs que compraram no período.', { x: 0.6, y: 5.95, w: 12.1, h: 0.5, fontSize: 10.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

// ---------- slides por unidade ----------
function divisor(p, secao, nome, sub, u) {
  const s = p.addSlide({ masterName: 'SECAO', sectionTitle: secao });
  s.addText(nome, { placeholder: 'title' });
  s.addText(sub + '  |  UFs: ' + (u.ufs.length > 12 ? u.ufs.length + ' estados' : u.ufs.join(', ')), { placeholder: 'body' });
  const k = [[fT(u.t), 'volume', fP(u.t / TOT.t) + ' do total'], [fMi(u.rs), 'receita', fP(u.rs / TOT.rs) + ' do total'], [fMa(u.mc), 'margem de contribuição', fP(pmc(u)) + ' da receita; empresa: ' + fP(TOT_MC)], [fK(rkg(u)), 'margem por quilo', 'empresa: ' + fK(TOT_KG)], [nf(u.pdv), 'PDVs ativos', nf(u.cli) + ' clientes']];
  k.forEach((c, i) => {
    const x = 0.8 + (i % 3) * 2.5, y = i < 3 ? 3.1 : 4.45;
    s.addText(c[0], { x, y, w: 2.35, h: 0.6, fontSize: 22, bold: true, fontFace: 'Montserrat', color: 'FFFFFF', margin: 0, isTextBox: true, fit: 'shrink' });
    s.addText(c[1], { x, y: y + 0.6, w: 2.35, h: 0.3, fontSize: 12, bold: true, color: H.cream, margin: 0, isTextBox: true });
    s.addText(c[2], { x, y: y + 0.88, w: 2.35, h: 0.3, fontSize: 10, color: H.gold, margin: 0, isTextBox: true });
  });
  const flag = pmc(u) < TOT_MC;
  s.addText((flag ? 'Margem abaixo da média da empresa. ' : 'Margem acima da média da empresa. ') + `Concentração: os 10 maiores clientes somam ${fP(u.top10share, 0)} do volume.`, { x: 0.8, y: 5.85, w: 7.4, h: 0.7, fontSize: 12, italic: true, color: flag ? 'F6C9B8' : H.cream, margin: 0, isTextBox: true });
}

function canais(p, secao, nome, u) {
  const cs = u.canais.filter(c => c.t > 0.5).sort((a, b) => b.t - a.t);
  const top = cs[0];
  const s = conteudo(p, secao, nome + '  |  Canais', `${clean(top.CanalNovo)} responde por ${fP(top.t / u.t, 0)} do volume, com margem de ${fK(rkg(top))} (${fMa(top.mc)})`);
  barras(p, s, cs.map(c => clean(c.CanalNovo)), cs.map(c => Math.round(c.t)), 0.4, 1.65, 4.9, 4.9, { objectName: 'volume por canal' });
  const rows = cs.map(c => [{ text: clean(c.CanalNovo), options: { bold: CANAIS5.includes(c.CanalNovo) } }, nf(c.t), fP(c.t / u.t), nf(c.rs / 1e6, 1), nf(c.mc / 1e6, 1), { text: fP(pmc(c)), options: { color: pmc(c) < TOT_MC ? H.red : H.ink } }, nf(rkg(c), 2), nf(c.pdv), nf(c.cli)]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...[nf(u.t), '100,0%', nf(u.rs / 1e6, 1), nf(u.mc / 1e6, 1), fP(pmc(u)), nf(rkg(u), 2), nf(u.pdv), nf(u.cli)].map(t => ({ text: t, options: { bold: true } }))]);
  tabela(p, s, ['Canal', 'Volume (t)', '% vol.', 'R$ mi', 'MC R$ mi', '% MC', 'R$/kg', 'PDVs', 'Clientes'], rows, 5.5, 1.75, 7.25, [1.85, 0.85, 0.65, 0.7, 0.75, 0.65, 0.6, 0.55, 0.65], { fs: 10.5, rowH: Math.min(0.42, 4.4 / (rows.length + 1)) });
  s.addText('Margem abaixo da média da empresa em vermelho. Os cinco canais principais aparecem em negrito.', { x: 5.5, y: 6.6, w: 7.25, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function produtividade(p, secao, nome, u) {
  const pr = u.prod;
  const s = conteudo(p, secao, nome + '  |  Produtividade', `Frequência de ${nf(pr.freq, 1)} pedidos por PDV ao mês e ${nf(pr.ipm, 1)} itens por PDV, contra ${nf(PT.freq, 1)} e ${nf(PT.ipm, 1)} da empresa`);
  const cmp = (v, t, d, suf = '') => { const dif = v / t - 1; return `empresa: ${nf(t, d)}${suf}  |  ${dif >= 0 ? '+' : ''}${nf(dif * 100, 0)}%`; };
  const ks = [
    [fP(pr.tx), 'Positivação mensal', `${nf(pr.posm, 0)} de ${nf(pr.base)} PDVs  |  empresa: ${fP(PT.tx)}`],
    [nf(pr.ipm, 1), 'Itens por PDV no mês', cmp(pr.ipm, PT.ipm, 1)],
    [nf(pr.ir, 1), 'Itens por rede', cmp(pr.ir, PT.ir, 1)],
    [nf(pr.freq, 1), 'Pedidos por PDV no mês', cmp(pr.freq, PT.freq, 1)],
    [nf(pr.vkg, 1) + ' kg', 'Volume médio por item', cmp(pr.vkg, PT.vkg, 1, ' kg')],
    ['R$ ' + nf(pr.vrs, 0), 'Valor médio por item', cmp(pr.vrs, PT.vrs, 0).replace('empresa: ', 'empresa: R$ ')],
  ];
  ks.forEach((k, i) => { const c = i % 2, r = Math.floor(i / 2); card(p, s, 0.6 + c * 2.95, 1.7 + r * 1.65, 2.8, 1.5, k[0], k[1], k[2], { size: 24 }); });
  s.addChart(p.ChartType.line, [{ name: 'PDVs positivados', labels: MESES, values: pr.pos }], {
    x: 6.75, y: 1.65, w: 6.0, h: 4.95, chartColors: [H.navy], lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 7,
    showValue: true, dataLabelPosition: 't', dataLabelFormatCode: '#,##0', dataLabelFontSize: 10, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.mute, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true,
    valAxisMinVal: Math.max(0, Math.floor(Math.min(...pr.pos) - 0.35 * (Math.max(...pr.pos) - Math.min(...pr.pos)) - 0.05 * Math.max(...pr.pos))), valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    showLegend: false, showTitle: true, title: 'PDVs positivados por mês, 2026', titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: 'positivacao mensal',
  });
}

function topClientes(p, secao, nome, u) {
  const s = conteudo(p, secao, nome + '  |  Principais clientes', `Os 10 maiores clientes concentram ${fP(u.top10share, 0)} do volume da unidade`);
  const rows = u.top.map((c, i) => [{ text: `${i + 1}. ${clean(c.Cliente)}`, options: { bold: i < 3 } }, { text: clean(c.CanalNovo), options: { align: 'left' } }, { text: c.ufs, options: { align: 'left' } }, nf(c.t), fP(c.t / u.t), nf(c.rs / 1e6, 1), nf(c.mc / 1e6, 1), { text: fP(pmc(c)), options: { color: pmc(c) < TOT_MC ? H.red : H.ink } }, nf(rkg(c), 2), nf(c.pdv)]);
  tabela(p, s, ['Cliente', 'Canal', 'UFs', 'Volume (t)', '% vol.', 'R$ mi', 'MC R$ mi', '% MC', 'R$/kg', 'PDVs'], rows, 0.6, 1.7, 12.1, [3.1, 2.0, 1.2, 1.0, 0.75, 0.85, 0.9, 0.8, 0.7, 0.8], { fs: 11, rowH: 0.41, left: [1, 2] });
  s.addText('Cliente: grupo econômico, ou nome fantasia quando não há grupo. Margem abaixo da média da empresa em vermelho.', { x: 0.6, y: 6.4, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function origem(p, secao, r) {
  const u = D.R[r], nome = NOME_R[r];
  const og = u.origemG.slice().sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, nome.replace('Regional ', '') + '  |  Antes da mudança', og.length === 1 ? `Toda a carteira vem da ${NOME_G(og[0].G)}: a mudança é de nome e escopo, não de carteira` : `A regional junta carteiras de ${og.length} gerências; ${NOME_G(og[0].G)} entrega ${fP(og[0].t / u.t, 0)} do volume`);
  barras(p, s, og.map(o => NOME_G(o.G)), og.map(o => Math.round(o.t)), 0.4, 1.65, 4.9, Math.min(4.9, 1.2 + og.length * 0.75), { colors: [H.steel], objectName: 'origem por gerencia' });
  const oe = u.origemE.slice().sort((a, b) => b.t - a.t).filter(e => e.t > 0.5).slice(0, 10);
  const rows = oe.map(e => [e.G, { text: e.E, options: { align: 'left' } }, nf(e.t), fP(e.t / u.t), nf(e.mc / 1e6, 1), { text: fP(pmc(e)), options: { color: pmc(e) < TOT_MC ? H.red : H.ink } }, nf(rkg(e), 2)]);
  tabela(p, s, ['Gerência atual', 'Equipe atual', 'Volume (t)', '% da regional', 'MC R$ mi', '% MC', 'R$/kg'], rows, 5.5, 1.75, 7.25, [1.4, 2.2, 0.85, 0.95, 0.7, 0.6, 0.55], { fs: 10.5, rowH: 0.38, left: [1] });
  s.addText('Equipes de origem com volume transferido para esta regional, janeiro a novembro de 2026.', { x: 5.5, y: 6.6, w: 7.25, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function equipes(p, secao, g) {
  const u = D.G[g];
  const eq = u.equipes.slice().sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, g + '  |  Equipes hoje', `${eq.length} equipes; ${clean(eq[0].E)} responde por ${fP(eq[0].t / u.t, 0)} do volume da gerência`);
  barras(p, s, eq.map(e => e.E), eq.map(e => Math.round(e.t)), 0.4, 1.65, 4.9, Math.min(4.9, 1.2 + eq.length * 0.8), { colors: [H.steel], objectName: 'volume por equipe' });
  const rows = eq.map(e => [{ text: e.E, options: { bold: true } }, nf(e.t), fP(e.t / u.t), nf(e.rs / 1e6, 1), nf(e.mc / 1e6, 1), { text: fP(pmc(e)), options: { color: pmc(e) < TOT_MC ? H.red : H.ink } }, nf(rkg(e), 2), nf(e.pdv), nf(e.cli)]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...[nf(u.t), '100,0%', nf(u.rs / 1e6, 1), nf(u.mc / 1e6, 1), fP(pmc(u)), nf(rkg(u), 2), nf(u.pdv), nf(u.cli)].map(t => ({ text: t, options: { bold: true } }))]);
  tabela(p, s, ['Equipe', 'Volume (t)', '% vol.', 'R$ mi', 'MC R$ mi', '% MC', 'R$/kg', 'PDVs', 'Clientes'], rows, 5.5, 1.75, 7.25, [1.85, 0.85, 0.65, 0.7, 0.75, 0.65, 0.6, 0.55, 0.65], { fs: 10.5, rowH: 0.42 });
}

function destino(p, secao, g) {
  const u = D.G[g];
  const ds = u.destino.slice().filter(d => d.t > 0.5).sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, g + '  |  Depois da mudança', ds.length === 1 ? `Toda a carteira vai para ${PARA(ds[0].R)}` : `A carteira se divide em ${ds.length} unidades; ${fP(ds[0].t / u.t, 0)} vai para ${PARA(ds[0].R)}`);
  barras(p, s, ds.map(d => NOME_R[d.R].replace('Regional ', '')), ds.map(d => Math.round(d.t)), 0.4, 1.65, 5.6, Math.min(4.9, 1.2 + ds.length * 0.8), { colors: [H.navy], objectName: 'destino por regional' });
  const rows = ds.map(d => [{ text: NOME_R[d.R], options: { bold: true } }, nf(d.t), fP(d.t / u.t), nf(d.rs / 1e6, 1), nf(d.mc / 1e6, 1), { text: fP(pmc(d)), options: { color: pmc(d) < TOT_MC ? H.red : H.ink } }, nf(rkg(d), 2), fP(d.t / D.R[d.R].t)]);
  tabela(p, s, ['Unidade nova', 'Volume (t)', '% da gerência', 'R$ mi', 'MC R$ mi', '% MC', 'R$/kg', '% da unidade'], rows, 6.2, 1.75, 6.55, [1.95, 0.8, 0.8, 0.6, 0.7, 0.6, 0.5, 0.6], { fs: 10.5, rowH: 0.42 });
  s.addText('% da unidade: participação deste volume no total da unidade que o recebe.', { x: 6.2, y: 1.85 + (rows.length + 1) * 0.42 + 0.1, w: 6.55, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function atencao(p, secao, nome, u, extra) {
  const pts = [];
  const cs = u.canais.filter(c => c.t > 1).sort((a, b) => b.t - a.t);
  const piorC = cs.filter(c => c.t / u.t > 0.05).sort((a, b) => rkg(a) - rkg(b))[0];
  const melhorC = cs.filter(c => c.t / u.t > 0.03).sort((a, b) => rkg(b) - rkg(a))[0];
  const m = pmc(u);
  pts.push(m < TOT_MC
    ? ['Margem', `Margem de ${fP(m)} (${fMa(u.mc)}; ${fK(rkg(u))}), abaixo da média de ${fP(TOT_MC)}. O canal que mais pesa é ${clean(piorC.CanalNovo)}, a ${fK(rkg(piorC))} (${fMa(piorC.mc)}) com ${fP(piorC.t / u.t, 0)} do volume.`, true]
    : ['Margem', `Margem de ${fP(m)} (${fMa(u.mc)}; ${fK(rkg(u))}), acima da média de ${fP(TOT_MC)}. Proteger ${clean(melhorC.CanalNovo)}, que entrega ${fK(rkg(melhorC))} (${fMa(melhorC.mc)}).`, false]);
  pts.push(u.top10share > 0.7
    ? ['Concentração', `Os 10 maiores clientes somam ${fP(u.top10share, 0)} do volume; ${clean(u.top[0].Cliente)} sozinho responde por ${fP(u.top[0].t / u.t, 0)}. Perda de um grande cliente afeta a unidade inteira.`, true]
    : ['Concentração', `Carteira pulverizada: os 10 maiores clientes somam ${fP(u.top10share, 0)} do volume. Exige cobertura de campo e rotina de visitas bem dimensionadas.`, false]);
  const pr = u.prod;
  pts.push(pr.freq < PT.freq
    ? ['Frequência', `${nf(pr.freq, 1)} pedidos por PDV ao mês, abaixo dos ${nf(PT.freq, 1)} da empresa. Há espaço para aumentar a recorrência com roteiro e televendas.`, true]
    : ['Frequência', `${nf(pr.freq, 1)} pedidos por PDV ao mês, acima dos ${nf(PT.freq, 1)} da empresa. O desafio é ampliar o sortimento: ${nf(pr.ipm, 1)} itens por PDV ao mês.`, false]);
  if (extra) pts.push(extra);
  const s = conteudo(p, secao, nome + '  |  Pontos de atenção', 'O que a gestão da unidade precisa acompanhar a partir da mudança');
  const n = pts.length, w = (12.1 - (n - 1) * 0.25) / n;
  pts.forEach((pt, i) => {
    const x = 0.6 + i * (w + 0.25);
    s.addShape(p.ShapeType.roundRect, { x, y: 1.75, w, h: 4.0, rectRadius: 0.08, fill: { color: pt[2] ? 'FBE9EA' : H.cream }, line: { color: pt[2] ? 'FBE9EA' : H.cream }, objectName: 'ponto ' + pt[0] });
    s.addShape(p.ShapeType.ellipse, { x: x + 0.3, y: 2.05, w: 0.55, h: 0.55, fill: { color: pt[2] ? H.red : H.navy }, line: { color: pt[2] ? H.red : H.navy }, objectName: 'icone ' + pt[0] });
    s.addText(pt[2] ? '!' : '✓', { x: x + 0.3, y: 2.05, w: 0.55, h: 0.55, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
    s.addText(pt[0], { x: x + 0.3, y: 2.8, w: w - 0.6, h: 0.45, fontSize: 17, bold: true, fontFace: 'Montserrat', color: pt[2] ? H.wine : H.navy, margin: 0, isTextBox: true });
    s.addText(pt[1], { x: x + 0.3, y: 3.3, w: w - 0.6, h: 2.4, fontSize: 14, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  });
}

function premissas(p, secao) {
  const s = conteudo(p, secao, 'Premissas e próximos passos', 'Os números são de vendas realizadas; a margem usa outubro como referência');
  const prem = [
    'Notas fiscais de janeiro a novembro de 2026 (auditoria de 8/12), sete gerências incluindo Food Brasil, em toneladas e receita líquida.',
    'Margem de contribuição por quilo de outubro de 2026 (Resultados por Gerência), aplicada por carteira e produto; na falta, por atuação, produto, linha e média geral.',
    'Regional definida pela UF e pelo município do cliente; SPC compreende os 39 municípios da região metropolitana de São Paulo. Food Service reúne a Food Brasil e os indiretos DNA Food.',
    'Distribuidores reúnem Distribuidor, Distribuidor Food e Distribuidor Atacadista.',
    'DNA Distribuidor: indiretos com 80% ou mais do faturamento em produtos do segmento Food são DNA Food e vão para Food Service; os demais são DNA Varejo. Classificação por grupo de cliente.',
    'Positivação mede PDVs com compra no mês sobre a base de PDVs que compraram no período; não inclui cadastros sem compra, o que eleva a taxa.',
  ];
  const prox = [
    'Validar com cada gestor a carteira transferida, cliente a cliente.',
    'Definir a política para Key Accounts Nacionais faturados nos centros de distribuição de SPC.',
    'Fixar metas de volume e margem por regional e por canal para 2027.',
    'Montar plano de cobertura e frequência para as regionais com menos pedidos por PDV.',
    'Medir positivação sobre a base cadastrada ativa e definir cronograma de transição.',
    'Validar com Food Service a absorção dos clientes DNA Food e revisar caso a caso a fronteira de 60% a 80%.',
  ];
  const bloco = (x, tit, arr, cor) => {
    s.addText(tit, { x, y: 1.7, w: 5.85, h: 0.4, fontSize: 16, bold: true, fontFace: 'Montserrat', color: cor, margin: 0, isTextBox: true });
    s.addText(arr.map((t, i) => ({ text: t, options: { bullet: tit.startsWith('Próximos') ? { type: 'number' } : true, breakLine: i < arr.length - 1, paraSpaceAfter: 8 } })), { x, y: 2.2, w: 5.85, h: 4.5, fontSize: 12.5, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  };
  bloco(0.6, 'Premissas', prem, H.navy);
  bloco(6.85, 'Próximos passos', prox, H.red);
}

function encerramento(p, secao, txt) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: secao });
  s.addText('Decisões para a diretoria', { placeholder: 'title' });
  s.addText(txt, { placeholder: 'body' });
  p.addSlide({ masterName: 'FIM', sectionTitle: secao });
}

// ---------- seções por unidade ----------
function dnaUnidade(p, sec, nome, x, filtro) {
  const F = x.food, Vr = x.varejo;
  const s = conteudo(p, sec, nome + '  |  DNA Distribuidor', F.t >= 0.5
    ? `${fT(F.t)} de indiretos DNA Food (${fP(F.t / x.antes.t, 0)} do volume) saem para Food Service; a margem vai de ${fK(rkg(x.antes))} para ${fK(rkg(x.depois))} (${fMa(x.antes.mc)} para ${fMa(x.depois.mc)})`
    : 'A unidade não tem indiretos DNA Food: nada sai para Food Service');
  const ks = [[fT(x.antes.t), 'Volume antes', `${fMa(x.antes.mc)}  |  ${fP(pmc(x.antes))}  |  ${fK(rkg(x.antes))}`], [fT(Vr.t), 'DNA Varejo fica', `${nf(Vr.cli)} clientes  |  ${fMa(Vr.mc)}  |  ${fK(rkg(Vr))}`], [fT(F.t), 'DNA Food vai para FS', `${nf(F.cli)} clientes  |  ${fMa(F.mc)}  |  ${fK(rkg(F))}`], [fT(x.depois.t), 'Volume depois', `${fMa(x.depois.mc)}  |  ${fP(pmc(x.depois))}  |  ${fK(rkg(x.depois))}`]];
  ks.forEach((k, i) => card(p, s, 0.6 + i * 3.06, 1.7, 2.9, 1.45, k[0], k[1], k[2], { size: 24, dark: i === 2 }));
  const L = DX.cli.filter(filtro).filter(c => c[11] === 'DNA Food').slice(0, 8);
  const B = DX.cli.filter(filtro).filter(c => c[11] === 'DNA Varejo' && c[9] >= 0.6).slice(0, 8);
  const tb = (arr, tit, xx) => {
    s.addText(tit, { x: xx, y: 3.4, w: 5.9, h: 0.35, fontSize: 13, bold: true, fontFace: 'Montserrat', color: H.navy, margin: 0, isTextBox: true });
    if (!arr.length) { s.addText('Nenhum cliente nesta condição.', { x: xx, y: 3.85, w: 5.9, h: 0.4, fontSize: 11, italic: true, color: H.mute, margin: 0, isTextBox: true }); return; }
    tabela(p, s, ['Cliente', 'Subcanal', 'Volume do grupo (t)', 'R$/kg', '% Food'], arr.map(c => [clean(c[0]), { text: c[1].charAt(0) + c[1].slice(1).toLowerCase(), options: { align: 'left' } }, nf(c[5]), nf(c[5] ? c[7] / (c[5] * 1000) : 0, 2), fP(c[9], 0)]), xx, 3.8, 5.9, [2.25, 1.4, 0.95, 0.6, 0.65], { fs: 10, rowH: 0.32, left: [1] });
  };
  tb(L, 'Principais clientes DNA Food (vão para Food Service)', 0.6);
  tb(B, 'DNA Varejo na fronteira, de 60% a 80% de Food (ficam)', 6.8);
}

function secaoRegional(p, r) {
  const u = D.R[r], nome = NOME_R[r], sec = nome, curto = nome.replace('Regional ', '');
  p.addSection({ title: sec });
  divisor(p, sec, nome, SUB_R[r], u);
  origem(p, sec, r);
  canais(p, sec, curto, u);
  produtividade(p, sec, curto, u);
  if (SO.R[r]) sellOutUnidade(p, sec, curto, SO.R[r], u, x => x.R === r);
  topClientes(p, sec, curto, u);
  const og = u.origemG.slice().sort((a, b) => b.t - a.t);
  const extra = og.length > 1 ? ['Transição', `Carteira montada a partir de ${og.map(o => NOME_G(o.G).replace('Gerência ', '')).join(', ')}. Clientes mudam de gestor: priorizar a passagem dos 10 maiores.`, true] : ['Transição', `Carteira já gerida pela ${NOME_G(og[0].G)}; a mudança é de escopo e de nomenclatura, com baixo risco de ruptura.`, false];
  { const dx = DX.R.find(x => x.u === r); if (dx && dx.food.t / dx.antes.t > 0.05) extra[1] = extra[1].replace(', com baixo risco de ruptura', '') + ` Com o DNA Distribuidor, ${fT(dx.food.t)} (${fP(dx.food.t / dx.antes.t, 0)}) saem para Food Service.`, extra[2] = true; }
  if (DX.R.find(x => x.u === r)) dnaUnidade(p, sec, curto, DX.R.find(x => x.u === r), c => String(c[2]).split(', ').includes(r));
  atencao(p, sec, curto, u, extra);
}

function secaoGerencia(p, g) {
  const u = D.G[g], nome = NOME_G(g), sec = nome;
  p.addSection({ title: sec });
  divisor(p, sec, nome, 'Estrutura atual  |  ' + u.equipes.length + ' equipes', u);
  equipes(p, sec, g);
  canais(p, sec, g, u);
  produtividade(p, sec, g, u);
  if (SO.G[g]) sellOutUnidade(p, sec, g, SO.G[g], u, x => x.G === g);
  topClientes(p, sec, g, u);
  destino(p, sec, g);
  const ds = u.destino.filter(d => d.t > 0.5);
  const extra = ds.length > 1 ? ['Transição', `A gerência se divide entre ${ds.map(d => d.R).join(', ')}. Definir quem assume cada equipe e cada grande cliente antes da virada.`, true] : ['Transição', `A carteira segue inteira para ${PARA(ds[0].R)}; a transição é de escopo.`, false];
  { const dx = DX.G.find(x => x.u === g); if (dx && dx.food.t / dx.antes.t > 0.05) extra[1] = extra[1].replace(', com baixo risco de ruptura', '') + ` Com o DNA Distribuidor, ${fT(dx.food.t)} (${fP(dx.food.t / dx.antes.t, 0)}) saem para Food Service.`, extra[2] = true; }
  if (DX.G.find(x => x.u === g)) dnaUnidade(p, sec, g, DX.G.find(x => x.u === g), c => String(c[3]).split(', ').includes(g));
  atencao(p, sec, g, u, extra);
}


// ---------- Sell out dos distribuidores ----------
const SO = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/so.json'), 'utf8'));
const SOT = SO.tot;
function sellOutUnidade(p, sec, nome, o, u, filtro) {
  const pr = u.prod, giro = o.si ? o.t / o.si : 0;
  const s = conteudo(p, sec, nome + '  |  Sell out dos distribuidores', `Os distribuidores levam a unidade a ${nf(o.pdv)} PDVs, ${nf(o.pdv / pr.base, 1)} vezes a base direta, com positivação de ${fP(o.tx, 0)} contra ${fP(pr.tx, 0)} na venda direta`);
  [[fT(o.t), 'Sell out, jan a nov', `${nf(o.dist)} distribuidores  |  sell in de ${fT(o.si)}`], [nf(o.pdv), 'PDVs via distribuidores', `${nf(pr.base)} PDVs diretos`], [fP(giro, 0), 'Giro', 'sell out sobre sell in'], [fP(o.tx, 0), 'Positivação mensal', `venda direta: ${fP(pr.tx, 0)}`]].forEach((c, i) => card(p, s, 0.6 + i * 3.06, 1.6, 2.9, 1.3, c[0], c[1], c[2], { size: 22, dark: i === 3 }));
  const L = SO.grp.filter(filtro).sort((a, b) => b.t - a.t).slice(0, 8);
  const rows = L.map(g => [{ text: g.a + (g.n > 1 ? ` (${g.n})` : ''), options: { bold: true } }, { text: g.dna, options: { align: 'left' } }, nf(g.si), nf(g.t), g.si ? fP(g.t / g.si, 0) : '', nf(g.pdv), { text: fP(g.fpdv, 0), options: { color: (g.dna === 'DNA Varejo' && g.fpdv >= 0.5) || (g.dna === 'DNA Food' && g.fpdv < 0.5) ? H.red : H.ink, bold: (g.dna === 'DNA Varejo' && g.fpdv >= 0.5) || (g.dna === 'DNA Food' && g.fpdv < 0.5) } }]);
  tabela(p, s, ['Distribuidor', 'DNA', 'Sell in (t)', 'Sell out (t)', 'Giro', 'PDVs', '% em PDV food'], rows, 0.6, 3.1, 8.1, [2.9, 1.1, 0.85, 0.9, 0.7, 0.75, 0.9], { fs: 10, rowH: 0.36, left: [1] });
  const mix = [['Varejo', o.varejo, H.navy], ['Food service', o.food, H.red], ['Outros', o.outros, H.gold]];
  s.addText('Para quem vendem', { x: 9.0, y: 3.1, w: 3.75, h: 0.3, fontSize: 12, bold: true, color: H.navy, margin: 0, isTextBox: true });
  mix.forEach((m, i) => {
    const y = 3.5 + i * 0.75, sh = o.t ? m[1] / o.t : 0;
    s.addText(`${m[0]}: ${fP(sh, 0)}  (${fT(m[1])})`, { x: 9.0, y, w: 3.75, h: 0.28, fontSize: 10.5, color: H.ink, margin: 0, isTextBox: true });
    s.addShape(p.ShapeType.rect, { x: 9.0, y: y + 0.3, w: 3.75, h: 0.2, fill: { color: H.soft }, line: { color: H.soft, width: 0 }, objectName: 'fundo ' + m[0] });
    s.addShape(p.ShapeType.rect, { x: 9.0, y: y + 0.3, w: Math.max(0.03, 3.75 * sh), h: 0.2, fill: { color: m[2] }, line: { color: m[2], width: 0 }, objectName: 'barra ' + m[0] });
  });
  s.addText(`${nf(o.kgpdv, 1)} kg por PDV ativo no mês  |  ${nf(o.sku, 1)} SKUs por PDV  |  ${nf(o.meses, 1)} meses com compra, de 11`, { x: 9.0, y: 5.85, w: 3.75, h: 0.55, fontSize: 10, color: H.mute, margin: 0, isTextBox: true });
  s.addText('Sell out informado pelos distribuidores, jan a nov/2026. Em vermelho: DNA que não confere com o sell out. Giro abaixo de 100% indica estoque no distribuidor ou envio incompleto.', { x: 0.6, y: 6.5, w: 12.1, h: 0.35, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function secaoSellOut(p, tipo) {
  const nova = tipo === 'nova', sec = 'Sell out dos distribuidores';
  p.addSection({ title: sec });
  const sd = p.addSlide({ masterName: 'SECAO', sectionTitle: sec });
  sd.addText('Sell out dos distribuidores', { placeholder: 'title' });
  sd.addText(`${nf(SOT.dist)} distribuidores, ${fT(SOT.t)} vendidas a ${nf(SOT.pdv)} PDVs de janeiro a novembro de 2026`, { placeholder: 'body' });
  const keys = nova ? RK : GK, U = k => nova ? D.R[k] : D.G[k], O = k => (nova ? SO.R : SO.G)[k];
  const s = conteudo(p, sec, 'Sell out por ' + (nova ? 'unidade' : 'gerência'), `Os distribuidores atendem ${nf(SOT.pdv / SO.dir.Todas, 0)} vezes os PDVs da venda direta, mas a positivação mensal é de ${fP(SOT.tx, 0)}, contra ${fP(PT.tx, 0)} na venda direta`);
  const rows = keys.filter(k => O(k)).map(k => { const o = O(k), pr = U(k).prod; return [{ text: nova ? NOME_R[k].replace('Regional ', '') : NOME_G(k), options: { bold: true } }, nf(o.dist), nf(o.si), nf(o.t), fP(o.t / o.si, 0), nf(pr.base), nf(o.pdv), nf(o.pdv / pr.base, 1) + 'x', fP(pr.tx, 0), { text: fP(o.tx, 0), options: { bold: true, color: o.tx < SOT.tx * 0.95 ? H.red : H.ink } }, fP(o.varejo / o.t, 0), fP(o.food / o.t, 0)]; });
  rows.push([{ text: 'Total', options: { bold: true, color: H.navy } }, nf(SOT.dist), nf(SO.si_tot), nf(SOT.t), fP(SOT.t / SO.si_tot, 0), nf(SO.dir.Todas), nf(SOT.pdv), nf(SOT.pdv / SO.dir.Todas, 1) + 'x', fP(PT.tx, 0), fP(SOT.tx, 0), fP(SOT.varejo / SOT.t, 0), fP(SOT.food / SOT.t, 0)].map(c => ({ text: typeof c === 'object' ? c.text : c, options: Object.assign({ fill: { color: H.cream }, bold: true }, typeof c === 'object' ? c.options : {}) })));
  tabela(p, s, [nova ? 'Unidade' : 'Gerência', 'Distrib.', 'Sell in (t)', 'Sell out (t)', 'Giro', 'PDVs diretos', 'PDVs via distrib.', 'Indireto / direto', 'Positiv. direta', 'Positiv. distrib.', '% varejo', '% food'], rows, 0.6, 1.65, 12.1, [1.9, 0.75, 1.0, 1.0, 0.75, 1.0, 1.1, 1.05, 1.0, 1.0, 0.8, 0.75], { fs: 10.5, rowH: 0.42 });
  s.addText('Positivação direta: pontos de entrega com compra no mês na venda da Catupiry. Positivação via distribuidor: PDVs com compra no mês no sell out. Unidade e gerência vêm do cadastro do distribuidor na base de notas fiscais.', { x: 0.6, y: 6.3, w: 12.1, h: 0.45, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
  // DNA conferido
  const F = SO.dna['DNA Food'], V = SO.dna['DNA Varejo'];
  const dv = SO.grp.filter(g => (g.dna === 'DNA Varejo' && g.fpdv >= 0.5) || (g.dna === 'DNA Food' && g.fpdv < 0.5 && g.t >= 5));
  const s2 = conteudo(p, sec, 'DNA conferido pelo sell out', `O sell out confirma o critério: DNA Food vende ${fP(F.food / F.t, 0)} a PDVs de food service, DNA Varejo ${fP(V.food / V.t, 0)}; ${dv.length} grupos divergem`);
  [[fP(F.food / F.t, 0), 'DNA Food em PDV food', `${nf(F.dist)} distribuidores, ${fT(F.t)}`], [fP(V.food / V.t, 0), 'DNA Varejo em PDV food', `${nf(V.dist)} distribuidores, ${fT(V.t)}`]].forEach((c, i) => card(p, s2, 0.6, 1.6 + i * 1.55, 3.6, 1.4, c[0], c[1], c[2], { size: 28, dark: i === 0 }));
  const r2 = dv.map(g => [{ text: g.a + (g.n > 1 ? ` (${g.n} filiais)` : ''), options: { bold: true } }, { text: nova ? g.R : g.G, options: { align: 'left' } }, { text: g.dna, options: { align: 'left' } }, fP(g.fprod, 0), { text: fP(g.fpdv, 0), options: { bold: true, color: H.red } }, nf(g.t), { text: g.dna === 'DNA Varejo' ? 'Avaliar passagem ao Food Service' : 'Avaliar permanência no Food Service', options: { align: 'left' } }]);
  tabela(p, s2, ['Grupo', nova ? 'Unidade' : 'Gerência', 'DNA', '% food no produto', '% food no PDV', 'Sell out (t)', 'Sugestão'], r2, 4.45, 1.6, 8.3, [1.85, 1.0, 0.95, 0.95, 0.95, 0.85, 1.75], { fs: 10, rowH: 0.48, left: [1, 2, 6] });
  s2.addText('% food no produto: produtos Food no que o distribuidor compra (critério do DNA). % food no PDV: restaurantes, padarias, lanchonetes, pizzarias e demais PDVs de food service no que ele vende.', { x: 4.45, y: 4.9, w: 8.3, h: 0.6, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

// Seção DNA Distribuidor para os books
const DX = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/dna.json'), 'utf8'));
function secaoDNA(p) {
  const sec = 'DNA Distribuidor';
  const F = DX.dna['DNA Food'], V = DX.dna['DNA Varejo'], I = DX.ind;
  const FSD = DX.dep.find(d => d.u === 'Food Service'), FBD = (DX.mat['Food Brasil'] || {})['Food Service'];
  const fr = DX.cli.filter(c => c[9] >= 0.6 && c[9] < 0.8), frt = fr.reduce((a, c) => a + c[5], 0);
  p.addSection({ title: sec });
  const s0 = p.addSlide({ masterName: 'SECAO', sectionTitle: sec });
  s0.addText('DNA Distribuidor', { placeholder: 'title' });
  s0.addText('Indiretos com 80% ou mais do faturamento em Food vão para Food Service; os demais ficam na regional', { placeholder: 'body' });
  [[fT(I.t), 'indiretos', nf(I.cli) + ' clientes'], [fT(F.t), 'DNA Food', nf(F.cli) + ' clientes, vão para FS'], [fP(pmc(F)), 'margem DNA Food', fMa(F.mc) + '  |  ' + fK(rkg(F))], [fT(V.t), 'DNA Varejo', nf(V.cli) + ' clientes, ficam'], [fP(pmc(V)), 'margem DNA Varejo', fMa(V.mc) + '  |  ' + fK(rkg(V))]].forEach((c, i) => {
    const x = 0.8 + (i % 3) * 2.5, y = i < 3 ? 3.1 : 4.45;
    s0.addText(c[0], { x, y, w: 2.35, h: 0.6, fontSize: 22, bold: true, fontFace: 'Montserrat', color: 'FFFFFF', margin: 0, isTextBox: true, fit: 'shrink' });
    s0.addText(c[1], { x, y: y + 0.6, w: 2.35, h: 0.3, fontSize: 12, bold: true, color: H.cream, margin: 0, isTextBox: true });
    s0.addText(c[2], { x, y: y + 0.88, w: 2.35, h: 0.3, fontSize: 10, color: H.gold, margin: 0, isTextBox: true });
  });

  // 1. classificação
  let s = conteudo(p, sec, 'DNA Distribuidor  |  Classificação', `${nf(F.cli)} indiretos são DNA Food: ${fT(F.t)} com margem de ${fK(rkg(F))} (${fMa(F.mc)}), contra ${fK(rkg(V))} do DNA Varejo`);
  s.addChart(p.ChartType.bar, [{ name: 'Volume (t)', labels: DX.faixas.map(f => f.fx), values: DX.faixas.map(f => Math.round(f.t)) }], {
    x: 0.4, y: 1.65, w: 6.6, h: 4.6, barDir: 'col', barGapWidthPct: 40, chartColors: [H.navy, H.navy, H.navy, H.steel, H.steel, H.red, H.red],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', dataLabelFontSize: 10, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    showLegend: false, showTitle: true, title: 'Volume dos indiretos por faixa de faturamento em Food (t)', titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: 'faixas de food',
  });
  s.addText('Vinho: DNA Varejo. Terracota: DNA Varejo na fronteira (60% a 80%). Vermelho: DNA Food.', { x: 0.6, y: 6.3, w: 6.3, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
  const subs = [...new Set(DX.sub.map(x => x.sub))];
  const gs = (sb, k) => DX.sub.find(x => x.sub === sb && x.dna === k) || { t: 0, cli: 0 };
  const rows = subs.map(sb => { const a = gs(sb, 'DNA Food'), b = gs(sb, 'DNA Varejo'); return [{ text: sb.charAt(0) + sb.slice(1).toLowerCase(), options: { bold: true } }, nf(a.t), nf(a.cli), nf(b.t), nf(b.cli), fP(a.t / (a.t + b.t), 0)]; });
  rows.push([{ text: 'Total', options: { bold: true } }, ...[nf(F.t), nf(F.cli), nf(V.t), nf(V.cli), fP(F.t / I.t, 0)].map(t => ({ text: t, options: { bold: true } }))]);
  tabela(p, s, ['Subcanal', 'Food (t)', 'Clientes', 'Varejo (t)', 'Clientes', '% Food'], rows, 7.3, 1.75, 5.45, [1.85, 0.75, 0.7, 0.8, 0.7, 0.65], { fs: 10.5, rowH: 0.42 });
  s.addText(`Fronteira: ${nf(fr.length)} clientes e ${fT(frt)} entre 60% e 80% de Food ficam como DNA Varejo. Uma mudança pequena de mix muda a classificação.`, { x: 7.3, y: 4.5, w: 5.45, h: 0.9, fontSize: 12, color: H.wine, bold: true, margin: 0, isTextBox: true });

  // 2 e 3. antes e depois
  const mig = (lst, nm, tit, kick) => {
    const ss = conteudo(p, sec, kick, tit);
    const L = lst.slice().sort((a, b) => b.food.t - a.food.t);
    const r = L.map(x => { const d = rkg(x.depois) - rkg(x.antes); return [{ text: x.u, options: { bold: true } }, nf(x.antes.t), nf(x.antes.mc / 1e6, 1), fP(pmc(x.antes)), nf(rkg(x.antes), 2), nf(x.varejo.t), { text: nf(x.food.t), options: { bold: true, color: H.red } }, fP(x.food.t / x.antes.t), nf(x.depois.t), nf(x.depois.mc / 1e6, 1), fP(pmc(x.depois)), nf(rkg(x.depois), 2), { text: (d >= 0 ? '+' : '') + nf(d, 2), options: { color: d < -0.1 ? H.red : H.ink } }]; });
    r.push([{ text: 'Food Service', options: { bold: true, color: H.red } }, '', '', '', '', '', { text: nf(F.t), options: { bold: true, color: H.red } }, '', { text: nf(F.t), options: { bold: true } }, { text: nf(F.mc / 1e6, 1), options: { bold: true } }, { text: fP(pmc(F)), options: { bold: true } }, { text: nf(rkg(F), 2), options: { bold: true } }, '']);
    tabela(p, ss, [nm, 'Antes (t)', 'MC antes (R$ mi)', '% MC antes', 'R$/kg antes', 'Varejo fica (t)', 'Food sai (t)', '% sai', 'Depois (t)', 'MC depois (R$ mi)', '% MC depois', 'R$/kg depois', 'Var. R$/kg'], r, 0.6, 1.75, 12.1, [2.0, 0.85, 0.85, 0.85, 0.85, 0.95, 0.85, 0.7, 0.85, 0.85, 0.85, 0.9, 0.75], { fs: 10, rowH: 0.45 });
    ss.addText('Antes: unidade com todos os clientes. Depois: sem os indiretos DNA Food, que passam para Food Service. Volume em toneladas, janeiro a novembro de 2026.', { x: 0.6, y: 1.85 + (r.length + 1) * 0.45 + 0.1, w: 12.1, h: 0.4, fontSize: 10, italic: true, color: H.mute, margin: 0, isTextBox: true });
  };
  const sul = DX.R.find(x => x.u === 'Sul');
  mig(DX.R, 'Regional', `Sul perde ${fP(sul.food.t / sul.antes.t, 0)} do volume para Food Service e a margem cai de ${fK(rkg(sul.antes))} para ${fK(rkg(sul.depois))} (${fMa(sul.antes.mc)} para ${fMa(sul.depois.mc)})`, 'DNA Distribuidor  |  Antes e depois nas regionais');
  const gsul = DX.G.slice().sort((a, b) => b.food.t / b.antes.t - a.food.t / a.antes.t);
  mig(DX.G, 'Gerência', `Na estrutura atual, Sul, NE e CENO são as gerências que mais cedem volume para Food Service`, 'DNA Distribuidor  |  Antes e depois nas gerências');

  // 4. matriz com FS
  s = conteudo(p, sec, 'DNA Distribuidor  |  Migração de regionais', 'Com o DNA, o Food Service chega a ' + fT(FSD.t) + '; no varejo, a distância entre a maior e a menor regional vai a ' + nf(Math.max(...DX.dep.slice(0, 6).map(d => d.t)) / Math.min(...DX.dep.slice(0, 6).map(d => d.t)), 1) + 'x');
  const D7 = ['SPC', 'NONE', 'SPI', 'Rio de Janeiro', 'Sul', 'Centro Oeste + MG', 'Food Service'];
  const G6 = Object.keys(DX.mat);
  const mx = Math.max(...G6.flatMap(g => D7.map(r => (DX.mat[g][r] || {}).t || 0)));
  const sh = (v, fs) => { const a = v / mx; if (v < 0.5) return ['FFFFFF', H.mute]; if (fs) return a > 0.25 ? [H.red, 'FFFFFF'] : ['F6D3D6', H.ink]; if (a > 0.6) return [H.navy, 'FFFFFF']; if (a > 0.25) return [H.steel, 'FFFFFF']; return ['F1E3D0', H.ink]; };
  const mr = G6.map(g => { let tt = 0; return [{ text: NOME_G(g), options: { bold: true } }, ...D7.map(r => { const v = (DX.mat[g][r] || {}).t || 0; tt += v; const [f, c] = sh(v, r === 'Food Service'); return { text: v >= 0.5 ? nf(v) : '', options: { fill: { color: f }, color: c, align: 'center' } }; }), { text: nf(tt), options: { bold: true } }]; });
  mr.push([{ text: 'Total depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: nf(d.t), options: { bold: true, align: 'center' } })), { text: nf(TOT.t), options: { bold: true } }]);
  mr.push([{ text: 'MC depois (R$ mi)', options: { bold: true } }, ...DX.dep.map(d => ({ text: nf(d.mc / 1e6, 1), options: { align: 'center' } })), nf(TOT.mc / 1e6, 1)]);
  mr.push([{ text: '% MC depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: fP(pmc(d)), options: { align: 'center', color: pmc(d) < TOT_MC ? H.red : H.ink } })), fP(TOT_MC)]);
  mr.push([{ text: 'R$/kg depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: nf(rkg(d), 2), options: { align: 'center' } })), nf(TOT_KG, 2)]);
  tabela(p, s, ['Gerência atual', 'SPC', 'NONE', 'SPI', 'Rio de Janeiro', 'Sul', 'CO + MG', 'Food Service', 'Total'], mr, 0.6, 1.75, 12.1, [2.2, 1.15, 1.15, 1.15, 1.35, 1.15, 1.15, 1.4, 1.4], { fs: 11.5, rowH: 0.4 });
  s.addText('Volume em toneladas. Cada linha mostra para onde vai o volume de uma gerência atual, já com os indiretos DNA Food em Food Service.', { x: 0.6, y: 6.5, w: 12.1, h: 0.3, fontSize: 10, italic: true, color: H.mute, margin: 0, isTextBox: true });

  // 5. Food Service recebe
  s = conteudo(p, sec, 'DNA Distribuidor  |  Food Service', `Food Service recebe ${fT(F.t)} de indiretos DNA Food a ${fK(rkg(F))} e, somado à Food Brasil, chega a ${fT(FSD.t)} com ${fK(rkg(FSD))} (${fMa(FSD.mc)})`);
  const pr = DX.FS.porR.slice().sort((a, b) => b.t - a.t);
  barras(p, s, pr.map(x => x.u), pr.map(x => Math.round(x.t)), 0.4, 1.65, 4.6, 4.6, { colors: [H.red], title: 'Origem por regional (t)', objectName: 'food service por regional' });
  const top = DX.cli.filter(c => c[11] === 'DNA Food').slice(0, 10);
  const tr = top.map((c, i) => [{ text: `${i + 1}. ${clean(c[0])}`, options: { bold: i < 3 } }, { text: c[1].charAt(0) + c[1].slice(1).toLowerCase(), options: { align: 'left' } }, { text: c[2], options: { align: 'left' } }, nf(c[5]), nf(c[7] / 1e6, 2), fP(c[6] ? c[7] / c[6] : 0), nf(c[5] ? c[7] / (c[5] * 1000) : 0, 2), fP(c[9], 0)]);
  tabela(p, s, ['Maiores clientes DNA Food', 'Subcanal', 'Regional', 'Volume (t)', 'MC R$ mi', '% MC', 'R$/kg', '% Food'], tr, 5.2, 1.75, 7.55, [2.05, 1.2, 1.0, 0.7, 0.7, 0.6, 0.65, 0.65], { fs: 10, rowH: 0.39, left: [1, 2] });

  // 6. pontos de atenção
  const brd = DX.cli.filter(c => c[9] >= 0.7 && c[9] < 0.8).sort((a, b) => b[5] - a[5]).slice(0, 2);
  const dfv = gs('DISTRIBUIDOR FOOD', 'DNA Varejo');
  const pts = [
    ['Regional Sul', `Perde ${fT(sul.food.t)} (${fP(sul.food.t / sul.antes.t, 0)} do volume) e cai para a menor regional depois de Centro Oeste + MG. A estrutura de campo precisa ser redimensionada.`, true],
    ['Fronteira de 80%', `${brd.map(c => clean(c[0]) + ' (' + fP(c[9], 0) + ')').join(' e ')} estão logo abaixo do corte. Definir se a regra é rígida ou se há revisão caso a caso.`, true],
    ['Distribuidor Food', `${nf(dfv.cli)} clientes cadastrados como Distribuidor Food (${fT(dfv.t)}) ficam como DNA Varejo pelo mix. O cadastro de subcanal não reflete o DNA real.`, true],
    ['Margem', `Food Service recebe ${fMa(F.mc)} de margem com o DNA Food (${fK(rkg(F))}). As regionais perdem margem média: o varejo vai de ${fK((TOT.mc - FBD.mc) / ((TOT.t - FBD.t) * 1000))} para ${fK((TOT.mc - FSD.mc) / ((TOT.t - FSD.t) * 1000))}, ou de ${fMa(TOT.mc - FBD.mc)} para ${fMa(TOT.mc - FSD.mc)}. Metas de 2027 precisam refletir isso.`, false],
  ];
  s = conteudo(p, sec, 'DNA Distribuidor  |  Pontos de atenção', 'O que decidir antes de transferir os indiretos DNA Food');
  const w = (12.1 - 3 * 0.25) / 4;
  pts.forEach((pt, i) => {
    const x = 0.6 + i * (w + 0.25);
    s.addShape(p.ShapeType.roundRect, { x, y: 1.75, w, h: 4.0, rectRadius: 0.08, fill: { color: pt[2] ? 'FBE9EA' : H.cream }, line: { color: pt[2] ? 'FBE9EA' : H.cream }, objectName: 'ponto dna ' + i });
    s.addShape(p.ShapeType.ellipse, { x: x + 0.3, y: 2.05, w: 0.55, h: 0.55, fill: { color: pt[2] ? H.red : H.navy }, line: { color: pt[2] ? H.red : H.navy }, objectName: 'icone dna ' + i });
    s.addText('!', { x: x + 0.3, y: 2.05, w: 0.55, h: 0.55, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
    s.addText(pt[0], { x: x + 0.3, y: 2.8, w: w - 0.6, h: 0.45, fontSize: 17, bold: true, fontFace: 'Montserrat', color: pt[2] ? H.wine : H.navy, margin: 0, isTextBox: true });
    s.addText(pt[1], { x: x + 0.3, y: 3.3, w: w - 0.6, h: 2.4, fontSize: 13, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  });
}

const ENC = 'Validar a política de Key Accounts Nacionais em SPC, aprovar a transferência dos indiretos DNA Food para Food Service, aprovar metas por regional e canal, e definir o cronograma de transição das carteiras.';

async function salvar(p, arq) {
  await p.writeFile({ fileName: arq });
  await applyTheme(arq, THEME);
  console.log('ok', arq);
}

async function main() {
  // Book estrutura nova
  let p = novo('Book Estrutura Nova');
  p.addSection({ title: 'Abertura' });
  capa(p, 'Book da Estrutura Nova', 'Seis regionais territoriais e Food Service: antes e depois da mudança, canais, produtividade e principais clientes', 'Abertura');
  sumario(p, 'Abertura');
  p.addSection({ title: 'Visão geral' });
  organograma(p, 'Visão geral', 'nova');
  antesDepois(p, 'Visão geral');
  matriz(p, 'Visão geral');
  comparativo(p, 'Visão geral', 'nova');
  RK.forEach(r => secaoRegional(p, r));
  secaoDNA(p);
  secaoSellOut(p, 'nova');
  p.addSection({ title: 'Encerramento' });
  premissas(p, 'Encerramento');
  encerramento(p, 'Encerramento', ENC);
  await salvar(p, path.join(OUT, 'Book_Estrutura_Nova_Regionais.pptx'));

  // Book estrutura atual
  p = novo('Book Estrutura Atual');
  p.addSection({ title: 'Abertura' });
  capa(p, 'Book da Estrutura Atual', 'Sete gerências como estão hoje: equipes, canais, produtividade, principais clientes e para onde vai cada carteira', 'Abertura');
  sumario(p, 'Abertura');
  p.addSection({ title: 'Visão geral' });
  organograma(p, 'Visão geral', 'atual');
  antesDepois(p, 'Visão geral');
  matriz(p, 'Visão geral');
  comparativo(p, 'Visão geral', 'atual');
  GK.forEach(g => secaoGerencia(p, g));
  secaoDNA(p);
  secaoSellOut(p, 'atual');
  p.addSection({ title: 'Encerramento' });
  premissas(p, 'Encerramento');
  encerramento(p, 'Encerramento', ENC);
  await salvar(p, path.join(OUT, 'Book_Estrutura_Atual_Gerencias.pptx'));

  // individuais
  const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\+/g, 'e').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  for (const r of RK) {
    p = novo(NOME_R[r]);
    p.addSection({ title: 'Abertura' });
    capa(p, NOME_R[r], SUB_R[r] + '  |  Antes e depois da mudança', 'Abertura');
    antesDepois(p, 'Abertura');
    secaoRegional(p, r);
    p.addSection({ title: 'Encerramento' });
    premissas(p, 'Encerramento');
    p.addSlide({ masterName: 'FIM', sectionTitle: 'Encerramento' });
    await salvar(p, path.join(OUT, 'regionais', slug(NOME_R[r]) + '.pptx'));
  }
  for (const g of GK) {
    p = novo(NOME_G(g));
    p.addSection({ title: 'Abertura' });
    capa(p, NOME_G(g), 'Estrutura atual  |  Antes e depois da mudança', 'Abertura');
    antesDepois(p, 'Abertura');
    secaoGerencia(p, g);
    p.addSection({ title: 'Encerramento' });
    premissas(p, 'Encerramento');
    p.addSlide({ masterName: 'FIM', sectionTitle: 'Encerramento' });
    await salvar(p, path.join(OUT, 'gerencias', slug(NOME_G(g)) + '.pptx'));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
