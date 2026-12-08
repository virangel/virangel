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
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1F2A36', lt1: 'FFFFFF', dk2: '003049', lt2: 'FDF0D5',
    accent1: '003049', accent2: 'C1121F', accent3: '669BBC', accent4: '780000',
    accent5: 'FDF0D5', accent6: '9FB8C8', hlink: '669BBC', folHlink: '780000',
  },
};
const H = { navy: '003049', red: 'C1121F', steel: '669BBC', wine: '780000', cream: 'FDF0D5', grid: 'E3E8EC', ink: '1F2A36', mute: '6B7785', soft: 'F4F7F9' };

// ---------- formatação pt-BR ----------
const nf = (v, d = 0) => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
const fT = v => nf(v, 0) + ' t';
const fMi = v => 'R$ ' + nf(v / 1e6, 1) + ' mi';
const fP = (v, d = 1) => nf(v * 100, d) + '%';
const pmc = u => u.rs ? u.mc / u.rs : 0;
const rkg = u => u.t ? u.mc / (u.t * 1000) : 0;
const fK = v => 'R$ ' + nf(v, 2) + '/kg';
const clean = s => String(s).replace(/\s+-\s+/g, ' | ').replace(/[–—]/g, ' ');

const TOT = D.tot, PT = D.prodTot;
const TOT_MC = TOT.mc / TOT.rs, TOT_KG = TOT.mc / (TOT.t * 1000);
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'];
const NOME_R = { 'Rio de Janeiro': 'Regional Rio de Janeiro', 'Sul': 'Regional Sul', 'SPC': 'Regional SPC', 'SPI': 'Regional SPI', 'Centro Oeste + MG': 'Regional Centro Oeste + MG', 'NONE': 'Regional NONE' };
const SUB_R = { 'Rio de Janeiro': 'Rio de Janeiro e Espírito Santo', 'Sul': 'Paraná, Santa Catarina e Rio Grande do Sul', 'SPC': 'São Paulo Capital e região metropolitana', 'SPI': 'Interior de São Paulo', 'Centro Oeste + MG': 'Centro Oeste e Minas Gerais', 'NONE': 'Norte e Nordeste' };
const NOME_G = g => 'Gerência ' + g;
const CANAIS5 = ['RKA', 'Distribuidores', 'Cash & Carry Nacional', 'Cash & Carry Regional', 'Key Accounts Nacionais'];

const RK = Object.keys(D.R).sort((a, b) => D.R[b].t - D.R[a].t);
const GK = Object.keys(D.G).sort((a, b) => D.G[b].t - D.G[a].t);
const ratio = arr => Math.max(...arr) / Math.min(...arr);
const RAT_G = ratio(GK.map(k => D.G[k].t)), RAT_R = ratio(RK.map(k => D.R[k].t));

// matriz gerência x regional (volume)
const MAT = {};
GK.forEach(g => { MAT[g] = {}; D.G[g].destino.forEach(x => { MAT[g][x.R] = x; }); });

// fatos para o sumário
const kaTot = RK.reduce((s, r) => s + ((D.R[r].canais.find(c => c.CanalNovo === 'Key Accounts Nacionais') || {}).t || 0), 0);
const kaSPC = D.R.SPC.canais.find(c => c.CanalNovo === 'Key Accounts Nacionais');
const freqMin = RK.slice().sort((a, b) => D.R[a].prod.freq - D.R[b].prod.freq).slice(0, 2);

// ---------- montagem da apresentação ----------
function novo(titulo) {
  const p = new pptxgen();
  p.layout = 'LAYOUT_WIDE';
  p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  p.title = titulo; p.author = 'Diretoria Comercial'; p.subject = 'Estrutura comercial por regional';
  const C = p.SchemeColor;
  const rodape = { text: { text: 'Painel Comercial  |  Base jan a nov/2026  |  Uso interno', options: { x: 0.6, y: 7.05, w: 8, h: 0.3, fontSize: 9, color: C.accent3, fontFace: 'Calibri' } } };
  p.defineSlideMaster({
    title: 'CAPA', background: { color: H.navy },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.3, w: 11.5, h: 1.6, fontSize: 44, bold: true, color: C.background1, fontFace: 'Cambria', valign: 'bottom', align: 'left', margin: 0 }, text: 'Título' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.05, w: 11.5, h: 1.0, fontSize: 20, color: C.background2, fontFace: 'Calibri', valign: 'top', align: 'left', margin: 0 }, text: 'Subtítulo' } },
    ],
  });
  p.defineSlideMaster({
    title: 'SECAO', background: { color: H.navy },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 0.9, w: 11.7, h: 1.1, fontSize: 40, bold: true, color: C.background1, fontFace: 'Cambria', valign: 'bottom', align: 'left', margin: 0 }, text: 'Seção' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 2.05, w: 11.7, h: 0.6, fontSize: 18, color: C.accent3, fontFace: 'Calibri', valign: 'top', align: 'left', margin: 0 }, text: 'Descrição' } },
      { text: { text: 'Painel Comercial  |  Base jan a nov/2026', options: { x: 0.8, y: 7.0, w: 8, h: 0.3, fontSize: 9, color: C.accent3, fontFace: 'Calibri' } } },
    ],
    slideNumber: { x: 12.3, y: 7.0, w: 0.6, h: 0.3, fontSize: 9, color: H.steel, align: 'right' },
  });
  p.defineSlideMaster({
    title: 'CONTEUDO', background: { color: 'FFFFFF' },
    margin: [0.5, 0.5, 0.7, 0.5],
    objects: [
      { placeholder: { options: { name: 'kicker', type: 'body', x: 0.6, y: 0.3, w: 12.1, h: 0.32, fontSize: 11, bold: true, color: C.accent2, fontFace: 'Calibri', margin: 0, charSpacing: 1, align: 'left' }, text: 'Contexto' } },
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.62, w: 12.1, h: 0.85, fontSize: 24, bold: true, color: C.accent1, fontFace: 'Cambria', valign: 'top', align: 'left', margin: 0 }, text: 'Título' } },
      rodape,
    ],
    slideNumber: { x: 12.3, y: 7.05, w: 0.6, h: 0.3, fontSize: 9, color: H.steel, align: 'right' },
  });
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
  s.addText(valor, { x: x + 0.2, y: y + 0.12, w: w - 0.4, h: h * 0.48, fontSize: opt.size || 26, bold: true, fontFace: 'Cambria', color: opt.dark ? C.background1 : C.accent1, valign: 'bottom', margin: 0, isTextBox: true, fit: 'shrink' });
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
  s.addTable([hdr, ...body], { x, y, w, colW, rowH: opt.rowH || 0.34, border: { type: 'solid', pt: 0.5, color: H.grid }, margin: [0.03, 0.08, 0.03, 0.08], valign: 'middle', fontFace: 'Calibri', autoPage: false });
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
  s.addText('PAINEL COMERCIAL  |  ESTRUTURA DE REGIONAIS E CANAIS', { x: 0.8, y: 1.55, w: 11.5, h: 0.4, fontSize: 13, bold: true, color: H.steel, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText(titulo, { placeholder: 'title' });
  s.addText(sub, { placeholder: 'body' });
  const C = p.SchemeColor;
  [[fT(TOT.t), 'volume no período'], [fMi(TOT.rs), 'receita líquida'], [fP(TOT_MC), 'margem de contribuição'], [fK(TOT_KG), 'margem por quilo']].forEach((k, i) => {
    const x = 0.8 + i * 2.95;
    s.addText(k[0], { x, y: 5.45, w: 2.8, h: 0.5, fontSize: 22, bold: true, fontFace: 'Cambria', color: C.background1, margin: 0, isTextBox: true });
    s.addText(k[1], { x, y: 5.95, w: 2.8, h: 0.3, fontSize: 11, color: C.accent3, margin: 0, isTextBox: true });
  });
  s.addText('Base: vendas de janeiro a novembro de 2026  |  Margem: resultados por gerência, outubro de 2026', { x: 0.8, y: 6.75, w: 11.5, h: 0.3, fontSize: 10, color: H.steel, margin: 0, isTextBox: true });
}

function sumario(p, secao) {
  const s = conteudo(p, secao, 'Sumário executivo', 'A nova estrutura organiza a carteira por território, mas concentra volume de baixa margem em SPC');
  const kaPct = kaSPC.t / kaTot;
  const itens = [
    ['Tamanho da operação', `${fT(TOT.t)} e ${fMi(TOT.rs)} de receita entre janeiro e novembro, com margem de ${fP(TOT_MC)} (${fK(TOT_KG)}).`],
    ['Antes e depois', `Seis gerências dão lugar a seis regionais territoriais. A distância entre a maior e a menor unidade passa de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x.`],
    ['Ponto de decisão', `${fP(kaPct, 1)} do volume de Key Accounts Nacionais cai em SPC pelos centros de distribuição, com margem de ${fP(pmc(kaSPC))}. SPC fica com a maior carteira e a menor margem (${fP(pmc(D.R.SPC))}).`],
    ['Produtividade', `${freqMin.map(r => NOME_R[r].replace('Regional ', '')).join(' e ')} têm a menor frequência de compra (${nf(D.R[freqMin[0]].prod.freq, 1)} pedidos por PDV ao mês, contra ${nf(PT.freq, 1)} da empresa).`],
  ];
  itens.forEach((it, i) => {
    const y = 1.75 + i * 1.25;
    s.addShape(p.ShapeType.ellipse, { x: 0.6, y: y + 0.05, w: 0.6, h: 0.6, fill: { color: i === 2 ? H.red : H.navy }, line: { color: i === 2 ? H.red : H.navy }, objectName: 'marcador ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.6, y: y + 0.05, w: 0.6, h: 0.6, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: 'FFFFFF', fontFace: 'Cambria', margin: 0, isTextBox: true });
    s.addText(it[0], { x: 1.45, y, w: 3.0, h: 0.7, fontSize: 15, bold: true, color: H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: 4.5, y, w: 8.2, h: 0.95, fontSize: 14, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addNotes('Mensagem central: a proposta organiza a carteira por território, mas o volume de Key Accounts Nacionais faturado nos centros de distribuição de São Paulo derruba a margem de SPC. Decisão pedida: como tratar essas contas na nova estrutura.');
}

function antesDepois(p, secao) {
  const s = conteudo(p, secao, 'Antes e depois', `O desequilíbrio entre unidades aumenta de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x na proposta`);
  s.addText('ANTES  |  6 gerências', { x: 0.6, y: 1.6, w: 5.9, h: 0.35, fontSize: 13, bold: true, color: H.mute, margin: 0, isTextBox: true });
  s.addText('DEPOIS  |  6 regionais', { x: 6.85, y: 1.6, w: 5.9, h: 0.35, fontSize: 13, bold: true, color: H.navy, margin: 0, isTextBox: true });
  barras(p, s, GK.map(NOME_G), GK.map(k => Math.round(D.G[k].t)), 0.5, 2.0, 6.0, 3.6, { colors: [H.steel], objectName: 'volume por gerencia' });
  barras(p, s, RK.map(k => NOME_R[k].replace('Regional ', '')), RK.map(k => Math.round(D.R[k].t)), 6.75, 2.0, 6.0, 3.6, { colors: [H.navy], objectName: 'volume por regional' });
  const lin = (lst, getU, nome) => lst.map(k => `${nome(k)}: ${fP(pmc(getU(k)))} | ${fK(rkg(getU(k)))}`);
  s.addText([{ text: 'Margem por unidade', options: { bold: true, breakLine: true, color: H.navy } }, { text: lin(GK, k => D.G[k], NOME_G).map(x => x.replace('Gerência ', '')).join('   ·   '), options: {} }], { x: 0.6, y: 5.8, w: 5.9, h: 1.1, fontSize: 10, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  s.addText([{ text: 'Margem por unidade', options: { bold: true, breakLine: true, color: H.navy } }, { text: lin(RK, k => D.R[k], k => k).join('   ·   '), options: {} }], { x: 6.85, y: 5.8, w: 5.9, h: 1.1, fontSize: 10, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
}

function organograma(p, secao, tipo) {
  const nova = tipo === 'nova';
  const keys = nova ? RK : GK;
  const U = k => nova ? D.R[k] : D.G[k];
  const s = conteudo(p, secao, nova ? 'Organograma proposto' : 'Organograma atual', nova ? 'Seis regionais territoriais, cada uma com os cinco canais principais sob a mesma gestão' : 'Seis gerências hoje, combinando recortes territoriais e recortes por tipo de cliente');
  const C = p.SchemeColor;
  s.addShape(p.ShapeType.roundRect, { x: 5.17, y: 1.6, w: 3.0, h: 0.6, rectRadius: 0.08, fill: { color: H.navy }, line: { color: H.navy }, objectName: 'diretoria' });
  s.addText('Diretoria Comercial', { x: 5.17, y: 1.6, w: 3.0, h: 0.6, align: 'center', valign: 'middle', fontSize: 14, bold: true, color: 'FFFFFF', margin: 0, isTextBox: true });
  s.addShape(p.ShapeType.line, { x: 6.67, y: 2.2, w: 0, h: 0.25, line: { color: H.steel, width: 1.25 } });
  const w = 1.98, gap = 0.1, x0 = 0.6;
  s.addShape(p.ShapeType.line, { x: x0 + w / 2, y: 2.45, w: 5 * (w + gap), h: 0, line: { color: H.steel, width: 1.25 } });
  keys.forEach((k, i) => {
    const u = U(k), x = x0 + i * (w + gap);
    s.addShape(p.ShapeType.line, { x: x + w / 2, y: 2.45, w: 0, h: 0.2, line: { color: H.steel, width: 1.25 } });
    s.addShape(p.ShapeType.roundRect, { x, y: 2.65, w, h: 1.25, rectRadius: 0.08, fill: { color: H.cream }, line: { color: H.navy, width: 1 }, objectName: 'unidade ' + k });
    s.addText([
      { text: nova ? k : k, options: { bold: true, fontSize: 13, color: H.navy, breakLine: true, fontFace: 'Cambria' } },
      { text: fT(u.t), options: { bold: true, fontSize: 12, color: H.ink, breakLine: true } },
      { text: `${fP(pmc(u))}  |  ${fK(rkg(u))}`, options: { fontSize: 9.5, color: H.mute, breakLine: true } },
      { text: `${nf(u.pdv)} PDVs  |  ${nf(u.cli)} clientes`, options: { fontSize: 9.5, color: H.mute } },
    ], { x: x + 0.08, y: 2.68, w: w - 0.16, h: 1.2, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    // canais
    const cs = u.canais.slice().sort((a, b) => b.t - a.t);
    const rows = cs.slice(0, 7).map(c => [{ text: clean(c.CanalNovo).replace('Key Accounts Nacionais', 'KA Nacionais').replace('Cash & Carry', 'C&C'), options: { fontSize: 9 } }, { text: nf(c.t), options: { fontSize: 9 } }]);
    s.addTable(rows, { x, y: 4.05, w, colW: [1.38, 0.6], rowH: 0.27, fontFace: 'Calibri', color: H.ink, border: { type: 'solid', pt: 0.5, color: H.grid }, margin: [0.02, 0.05, 0.02, 0.05], valign: 'middle', align: 'left', autoPage: false });
  });
  s.addText(nova ? 'Volume em toneladas por canal, do maior para o menor. C&C: Cash & Carry; KA: Key Accounts.' : 'Volume em toneladas por canal, classificado no mesmo critério de canais da proposta. C&C: Cash & Carry; KA: Key Accounts.', { x: 0.6, y: 6.55, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function matriz(p, secao) {
  const s = conteudo(p, secao, 'Migração de volume', 'Leste, Sul e NE migram quase inteiras; SP e Key Account se dividem entre SPC e SPI');
  const head = ['Gerência atual \\ Regional nova', ...RK.map(k => k.replace('Centro Oeste + MG', 'CO + MG')), 'Total'];
  const max = Math.max(...GK.flatMap(g => RK.map(r => (MAT[g][r] || {}).t || 0)));
  const shade = v => { const a = v / max; if (a > 0.6) return [H.navy, 'FFFFFF']; if (a > 0.25) return [H.steel, 'FFFFFF']; if (a > 0.05) return ['D6E3EC', H.ink]; return ['FFFFFF', H.mute]; };
  const rows = GK.map(g => [{ text: NOME_G(g), options: { bold: true } }, ...RK.map(r => { const v = (MAT[g][r] || {}).t || 0; const [f, c] = shade(v); return { text: v >= 0.5 ? nf(v) : '', options: { fill: { color: f }, color: c, align: 'center', bold: v / max > 0.25 } }; }), { text: nf(D.G[g].t), options: { bold: true } }]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...RK.map(r => ({ text: nf(D.R[r].t), options: { bold: true, align: 'center' } })), { text: nf(TOT.t), options: { bold: true } }]);
  tabela(p, s, head, rows, 0.6, 1.75, 12.1, [2.6, 1.3, 1.3, 1.3, 1.3, 1.3, 1.3, 1.7], { fs: 12, rowH: 0.48 });
  s.addText('Volume em toneladas, janeiro a novembro de 2026. Leitura: cada linha mostra para onde vai o volume de uma gerência atual; cada coluna mostra de onde vem o volume de uma regional nova.', { x: 0.6, y: 5.85, w: 12.1, h: 0.5, fontSize: 10.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function comparativo(p, secao, tipo) {
  const nova = tipo === 'nova';
  const keys = nova ? RK : GK, U = k => nova ? D.R[k] : D.G[k];
  const s = conteudo(p, secao, 'Indicadores por unidade', nova ? 'Comparativo das regionais: margem por quilo varia de ' + nf(Math.min(...RK.map(k => rkg(D.R[k]))), 2) + ' a ' + nf(Math.max(...RK.map(k => rkg(D.R[k]))), 2) + ' R$/kg' : 'Comparativo das gerências: Key Account tem a menor margem por quilo da estrutura atual');
  const rows = keys.map(k => { const u = U(k), pr = u.prod; return [{ text: nova ? NOME_R[k].replace('Regional ', '') : k, options: { bold: true } }, nf(u.t), nf(u.t / TOT.t * 100, 1) + '%', nf(u.rs / 1e6, 1), { text: fP(pmc(u)), options: { color: pmc(u) < TOT_MC ? H.red : H.ink, bold: pmc(u) < TOT_MC } }, nf(rkg(u), 2), nf(u.pdv), nf(u.cli), fP(pr.tx), nf(pr.ipm, 1), nf(pr.freq, 1)]; });
  rows.push([{ text: 'Total', options: { bold: true } }, nf(TOT.t), '100,0%', nf(TOT.rs / 1e6, 1), fP(TOT_MC), nf(TOT_KG, 2), nf(TOT.pdv), '', fP(PT.tx), nf(PT.ipm, 1), nf(PT.freq, 1)].map(c => typeof c === 'object' ? c : { text: c, options: { bold: true } }));
  tabela(p, s, [nova ? 'Regional' : 'Gerência', 'Volume (t)', '% vol.', 'Receita (R$ mi)', '% MC', 'R$/kg', 'PDVs', 'Clientes', 'Positivação', 'Itens/PDV mês', 'Pedidos/PDV mês'], rows, 0.6, 1.75, 12.1, [2.2, 1.05, 0.8, 1.2, 0.85, 0.8, 0.8, 0.9, 1.1, 1.2, 1.2], { fs: 11, rowH: 0.45 });
  s.addText('Margem abaixo da média da empresa destacada em vermelho. Positivação: média mensal de PDVs com compra sobre a base de PDVs que compraram no período.', { x: 0.6, y: 5.6, w: 12.1, h: 0.5, fontSize: 10.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

// ---------- slides por unidade ----------
function divisor(p, secao, nome, sub, u) {
  const s = p.addSlide({ masterName: 'SECAO', sectionTitle: secao });
  s.addText(nome, { placeholder: 'title' });
  s.addText(sub + '  |  UFs: ' + u.ufs.join(', '), { placeholder: 'body' });
  const k = [[fT(u.t), 'volume', fP(u.t / TOT.t) + ' do total'], [fMi(u.rs), 'receita', fP(u.rs / TOT.rs) + ' do total'], [fP(pmc(u)), 'margem de contribuição', 'empresa: ' + fP(TOT_MC)], [fK(rkg(u)), 'margem por quilo', 'empresa: ' + fK(TOT_KG)], [nf(u.pdv), 'PDVs ativos', nf(u.cli) + ' clientes']];
  k.forEach((c, i) => {
    const x = 0.8 + i * 2.4;
    s.addText(c[0], { x, y: 3.4, w: 2.3, h: 0.7, fontSize: 26, bold: true, fontFace: 'Cambria', color: 'FFFFFF', margin: 0, isTextBox: true, fit: 'shrink' });
    s.addText(c[1], { x, y: 4.1, w: 2.3, h: 0.3, fontSize: 12, bold: true, color: H.cream, margin: 0, isTextBox: true });
    s.addText(c[2], { x, y: 4.4, w: 2.3, h: 0.3, fontSize: 11, color: H.steel, margin: 0, isTextBox: true });
  });
  const flag = pmc(u) < TOT_MC;
  s.addText((flag ? 'Margem abaixo da média da empresa. ' : 'Margem acima da média da empresa. ') + `Concentração: os 10 maiores clientes somam ${fP(u.top10share, 0)} do volume.`, { x: 0.8, y: 5.4, w: 11.7, h: 0.5, fontSize: 14, italic: true, color: flag ? 'F2A7AD' : H.cream, margin: 0, isTextBox: true });
}

function canais(p, secao, nome, u) {
  const cs = u.canais.filter(c => c.t > 0.5).sort((a, b) => b.t - a.t);
  const top = cs[0];
  const s = conteudo(p, secao, nome + '  |  Canais', `${clean(top.CanalNovo)} responde por ${fP(top.t / u.t, 0)} do volume, com margem de ${fK(rkg(top))}`);
  barras(p, s, cs.map(c => clean(c.CanalNovo)), cs.map(c => Math.round(c.t)), 0.4, 1.65, 4.9, 4.9, { objectName: 'volume por canal' });
  const rows = cs.map(c => [{ text: clean(c.CanalNovo), options: { bold: CANAIS5.includes(c.CanalNovo) } }, nf(c.t), fP(c.t / u.t), nf(c.rs / 1e6, 1), { text: fP(pmc(c)), options: { color: pmc(c) < TOT_MC ? H.red : H.ink } }, nf(rkg(c), 2), nf(c.pdv), nf(c.cli)]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...[nf(u.t), '100,0%', nf(u.rs / 1e6, 1), fP(pmc(u)), nf(rkg(u), 2), nf(u.pdv), nf(u.cli)].map(t => ({ text: t, options: { bold: true } }))]);
  tabela(p, s, ['Canal', 'Volume (t)', '% vol.', 'R$ mi', '% MC', 'R$/kg', 'PDVs', 'Clientes'], rows, 5.5, 1.75, 7.25, [2.1, 0.95, 0.75, 0.75, 0.7, 0.65, 0.6, 0.75], { fs: 10.5, rowH: Math.min(0.42, 4.4 / (rows.length + 1)) });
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
  const rows = u.top.map((c, i) => [{ text: `${i + 1}. ${clean(c.Cliente)}`, options: { bold: i < 3 } }, { text: clean(c.CanalNovo), options: { align: 'left' } }, { text: c.ufs, options: { align: 'left' } }, nf(c.t), fP(c.t / u.t), nf(c.rs / 1e6, 1), { text: fP(pmc(c)), options: { color: pmc(c) < TOT_MC ? H.red : H.ink } }, nf(rkg(c), 2), nf(c.pdv)]);
  tabela(p, s, ['Cliente', 'Canal', 'UFs', 'Volume (t)', '% vol.', 'R$ mi', '% MC', 'R$/kg', 'PDVs'], rows, 0.6, 1.7, 12.1, [3.4, 2.2, 1.3, 1.05, 0.8, 0.85, 0.85, 0.8, 0.85], { fs: 11, rowH: 0.41, left: [1, 2] });
  s.addText('Cliente: grupo econômico, ou nome fantasia quando não há grupo. Margem abaixo da média da empresa em vermelho.', { x: 0.6, y: 6.4, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function origem(p, secao, r) {
  const u = D.R[r], nome = NOME_R[r];
  const og = u.origemG.slice().sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, nome.replace('Regional ', '') + '  |  Antes da mudança', og.length === 1 ? `Toda a carteira vem da ${NOME_G(og[0].G)}: a mudança é de nome e escopo, não de carteira` : `A regional junta carteiras de ${og.length} gerências; ${NOME_G(og[0].G)} entrega ${fP(og[0].t / u.t, 0)} do volume`);
  barras(p, s, og.map(o => NOME_G(o.G)), og.map(o => Math.round(o.t)), 0.4, 1.65, 4.9, Math.min(4.9, 1.2 + og.length * 0.75), { colors: [H.steel], objectName: 'origem por gerencia' });
  const oe = u.origemE.slice().sort((a, b) => b.t - a.t).filter(e => e.t > 0.5).slice(0, 10);
  const rows = oe.map(e => [e.G, { text: e.E, options: { align: 'left' } }, nf(e.t), fP(e.t / u.t), { text: fP(pmc(e)), options: { color: pmc(e) < TOT_MC ? H.red : H.ink } }, nf(rkg(e), 2)]);
  tabela(p, s, ['Gerência atual', 'Equipe atual', 'Volume (t)', '% da regional', '% MC', 'R$/kg'], rows, 5.5, 1.75, 7.25, [1.5, 2.4, 0.95, 1.0, 0.7, 0.7], { fs: 10.5, rowH: 0.38, left: [1] });
  s.addText('Equipes de origem com volume transferido para esta regional, janeiro a novembro de 2026.', { x: 5.5, y: 6.6, w: 7.25, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function equipes(p, secao, g) {
  const u = D.G[g];
  const eq = u.equipes.slice().sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, g + '  |  Equipes hoje', `${eq.length} equipes; ${clean(eq[0].E)} responde por ${fP(eq[0].t / u.t, 0)} do volume da gerência`);
  barras(p, s, eq.map(e => e.E), eq.map(e => Math.round(e.t)), 0.4, 1.65, 4.9, Math.min(4.9, 1.2 + eq.length * 0.8), { colors: [H.steel], objectName: 'volume por equipe' });
  const rows = eq.map(e => [{ text: e.E, options: { bold: true } }, nf(e.t), fP(e.t / u.t), nf(e.rs / 1e6, 1), { text: fP(pmc(e)), options: { color: pmc(e) < TOT_MC ? H.red : H.ink } }, nf(rkg(e), 2), nf(e.pdv), nf(e.cli)]);
  rows.push([{ text: 'Total', options: { bold: true } }, ...[nf(u.t), '100,0%', nf(u.rs / 1e6, 1), fP(pmc(u)), nf(rkg(u), 2), nf(u.pdv), nf(u.cli)].map(t => ({ text: t, options: { bold: true } }))]);
  tabela(p, s, ['Equipe', 'Volume (t)', '% vol.', 'R$ mi', '% MC', 'R$/kg', 'PDVs', 'Clientes'], rows, 5.5, 1.75, 7.25, [2.1, 0.95, 0.75, 0.75, 0.7, 0.65, 0.6, 0.75], { fs: 10.5, rowH: 0.42 });
}

function destino(p, secao, g) {
  const u = D.G[g];
  const ds = u.destino.slice().filter(d => d.t > 0.5).sort((a, b) => b.t - a.t);
  const s = conteudo(p, secao, g + '  |  Depois da mudança', ds.length === 1 ? `Toda a carteira vai para a ${NOME_R[ds[0].R]}` : `A carteira se divide em ${ds.length} regionais; ${fP(ds[0].t / u.t, 0)} vai para a ${NOME_R[ds[0].R]}`);
  barras(p, s, ds.map(d => NOME_R[d.R].replace('Regional ', '')), ds.map(d => Math.round(d.t)), 0.4, 1.65, 5.6, Math.min(4.9, 1.2 + ds.length * 0.8), { colors: [H.navy], objectName: 'destino por regional' });
  const rows = ds.map(d => [{ text: NOME_R[d.R], options: { bold: true } }, nf(d.t), fP(d.t / u.t), nf(d.rs / 1e6, 1), { text: fP(pmc(d)), options: { color: pmc(d) < TOT_MC ? H.red : H.ink } }, nf(rkg(d), 2), fP(d.t / D.R[d.R].t)]);
  tabela(p, s, ['Regional nova', 'Volume (t)', '% da gerência', 'R$ mi', '% MC', 'R$/kg', '% da regional'], rows, 6.2, 1.75, 6.55, [2.25, 0.85, 0.85, 0.7, 0.65, 0.6, 0.65], { fs: 10.5, rowH: 0.42 });
  s.addText('% da regional: participação deste volume no total da regional que o recebe.', { x: 6.2, y: 1.85 + (rows.length + 1) * 0.42 + 0.1, w: 6.55, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function atencao(p, secao, nome, u, extra) {
  const pts = [];
  const cs = u.canais.filter(c => c.t > 1).sort((a, b) => b.t - a.t);
  const piorC = cs.filter(c => c.t / u.t > 0.05).sort((a, b) => rkg(a) - rkg(b))[0];
  const melhorC = cs.filter(c => c.t / u.t > 0.03).sort((a, b) => rkg(b) - rkg(a))[0];
  const m = pmc(u);
  pts.push(m < TOT_MC
    ? ['Margem', `Margem de ${fP(m)} (${fK(rkg(u))}), abaixo da média de ${fP(TOT_MC)}. O canal que mais pesa é ${clean(piorC.CanalNovo)}, a ${fK(rkg(piorC))} com ${fP(piorC.t / u.t, 0)} do volume.`, true]
    : ['Margem', `Margem de ${fP(m)} (${fK(rkg(u))}), acima da média de ${fP(TOT_MC)}. Proteger ${clean(melhorC.CanalNovo)}, que entrega ${fK(rkg(melhorC))}.`, false]);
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
    s.addText(pt[0], { x: x + 0.3, y: 2.8, w: w - 0.6, h: 0.45, fontSize: 17, bold: true, fontFace: 'Cambria', color: pt[2] ? H.wine : H.navy, margin: 0, isTextBox: true });
    s.addText(pt[1], { x: x + 0.3, y: 3.3, w: w - 0.6, h: 2.4, fontSize: 14, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  });
}

function premissas(p, secao) {
  const s = conteudo(p, secao, 'Premissas e próximos passos', 'Os números são de vendas realizadas; a margem usa outubro como referência');
  const prem = [
    'Vendas de janeiro a novembro de 2026 (bases Varejo 1º e 2º semestre), em toneladas e receita líquida.',
    'Margem de contribuição por quilo de outubro de 2026 (Resultados por Gerência), aplicada por carteira e produto; na falta, por atuação, produto, linha e média geral.',
    'Regional definida pela UF e pelo município do cliente; SPC compreende os 39 municípios da região metropolitana de São Paulo.',
    'Distribuidores reúnem Distribuidor, Distribuidor Food e Distribuidor Atacadista.',
    'Positivação mede PDVs com compra no mês sobre a base de PDVs que compraram no período; não inclui cadastros sem compra, o que eleva a taxa.',
  ];
  const prox = [
    'Validar com cada gestor a carteira transferida, cliente a cliente.',
    'Definir a política para Key Accounts Nacionais faturados nos centros de distribuição de SPC.',
    'Fixar metas de volume e margem por regional e por canal para 2027.',
    'Montar plano de cobertura e frequência para as regionais com menos pedidos por PDV.',
    'Medir positivação sobre a base cadastrada ativa e definir cronograma de transição.',
  ];
  const bloco = (x, tit, arr, cor) => {
    s.addText(tit, { x, y: 1.7, w: 5.85, h: 0.4, fontSize: 16, bold: true, fontFace: 'Cambria', color: cor, margin: 0, isTextBox: true });
    s.addText(arr.map((t, i) => ({ text: t, options: { bullet: tit.startsWith('Próximos') ? { type: 'number' } : true, breakLine: i < arr.length - 1, paraSpaceAfter: 8 } })), { x, y: 2.2, w: 5.85, h: 4.5, fontSize: 12.5, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  };
  bloco(0.6, 'Premissas', prem, H.navy);
  bloco(6.85, 'Próximos passos', prox, H.red);
}

function encerramento(p, secao, txt) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: secao });
  s.addText('Decisões para a diretoria', { placeholder: 'title' });
  s.addText(txt, { placeholder: 'body' });
}

// ---------- seções por unidade ----------
function secaoRegional(p, r) {
  const u = D.R[r], nome = NOME_R[r], sec = nome, curto = nome.replace('Regional ', '');
  p.addSection({ title: sec });
  divisor(p, sec, nome, SUB_R[r], u);
  origem(p, sec, r);
  canais(p, sec, curto, u);
  produtividade(p, sec, curto, u);
  topClientes(p, sec, curto, u);
  const og = u.origemG.slice().sort((a, b) => b.t - a.t);
  const extra = og.length > 1 ? ['Transição', `Carteira montada a partir de ${og.map(o => NOME_G(o.G).replace('Gerência ', '')).join(', ')}. Clientes mudam de gestor: priorizar a passagem dos 10 maiores.`, true] : ['Transição', `Carteira já gerida pela ${NOME_G(og[0].G)}; a mudança é de escopo e de nomenclatura, com baixo risco de ruptura.`, false];
  atencao(p, sec, curto, u, extra);
}

function secaoGerencia(p, g) {
  const u = D.G[g], nome = NOME_G(g), sec = nome;
  p.addSection({ title: sec });
  divisor(p, sec, nome, 'Estrutura atual  |  ' + u.equipes.length + ' equipes', u);
  equipes(p, sec, g);
  canais(p, sec, g, u);
  produtividade(p, sec, g, u);
  topClientes(p, sec, g, u);
  destino(p, sec, g);
  const ds = u.destino.filter(d => d.t > 0.5);
  const extra = ds.length > 1 ? ['Transição', `A gerência se divide entre ${ds.map(d => d.R).join(', ')}. Definir quem assume cada equipe e cada grande cliente antes da virada.`, true] : ['Transição', `A carteira segue inteira para a ${NOME_R[ds[0].R]}; a transição é de escopo.`, false];
  atencao(p, sec, g, u, extra);
}

const ENC = 'Validar a política de Key Accounts Nacionais em SPC, aprovar metas por regional e canal, e definir o cronograma de transição das carteiras.';

async function salvar(p, arq) {
  await p.writeFile({ fileName: arq });
  await applyTheme(arq, THEME);
  console.log('ok', arq);
}

async function main() {
  // Book estrutura nova
  let p = novo('Book Estrutura Nova');
  p.addSection({ title: 'Abertura' });
  capa(p, 'Book da Estrutura Nova', 'Seis regionais territoriais: antes e depois da mudança, canais, produtividade e principais clientes', 'Abertura');
  sumario(p, 'Abertura');
  p.addSection({ title: 'Visão geral' });
  organograma(p, 'Visão geral', 'nova');
  antesDepois(p, 'Visão geral');
  matriz(p, 'Visão geral');
  comparativo(p, 'Visão geral', 'nova');
  RK.forEach(r => secaoRegional(p, r));
  p.addSection({ title: 'Encerramento' });
  premissas(p, 'Encerramento');
  encerramento(p, 'Encerramento', ENC);
  await salvar(p, path.join(OUT, 'Book_Estrutura_Nova_Regionais.pptx'));

  // Book estrutura atual
  p = novo('Book Estrutura Atual');
  p.addSection({ title: 'Abertura' });
  capa(p, 'Book da Estrutura Atual', 'Seis gerências como estão hoje: equipes, canais, produtividade, principais clientes e para onde vai cada carteira', 'Abertura');
  sumario(p, 'Abertura');
  p.addSection({ title: 'Visão geral' });
  organograma(p, 'Visão geral', 'atual');
  antesDepois(p, 'Visão geral');
  matriz(p, 'Visão geral');
  comparativo(p, 'Visão geral', 'atual');
  GK.forEach(g => secaoGerencia(p, g));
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
    await salvar(p, path.join(OUT, 'gerencias', slug(NOME_G(g)) + '.pptx'));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
