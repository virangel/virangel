// ================= Diagnóstico comercial Catupiry =================
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/diag.json'), 'utf8'));
const NM = J.nomes;
const K = J.K, E = K.emp;
const g = (tb, i, c) => (J[tb].d[i] || {})[c];
const G7 = ['Food Brasil', 'SP', 'Key Account', 'Leste', 'Sul', 'NE', 'CENO'];
const MO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov'];
const fV = (v, d = 1) => (v > 0.0005 ? '+' : v < -0.0005 ? '-' : '') + nf(Math.abs(v) * 100, d) + '%';
const fR = v => 'R$ ' + nf(v, 0);
const red = t => ({ text: t, options: { color: H.red, bold: true } });
const bold = t => ({ text: t, options: { bold: true } });
function nota(s, t, y = 6.62) { s.addText(t, { x: 0.6, y, w: 12.1, h: 0.36, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true, valign: 'top' }); }
function sub(s, t, x, y, w) { s.addText(t, { x, y, w, h: 0.3, fontSize: 12, bold: true, color: H.navy, margin: 0, isTextBox: true }); }
function bullets(s, L, x, y, w, h, fs = 12) {
  s.addText(L.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < L.length - 1, paraSpaceAfter: 6 } })), { x, y, w, h, fontSize: fs, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
}
function linhas(p, s, series, labels, x, y, w, h, opt = {}) {
  s.addChart(p.ChartType.line, series.map(se => ({ name: se.name, labels, values: se.values })), {
    x, y, w, h, chartColors: opt.colors || [H.navy, H.gold, H.red, H.steel], lineSize: 2.25, lineDataSymbol: 'circle', lineDataSymbolSize: 6,
    showValue: !!opt.values, dataLabelPosition: 't', dataLabelFormatCode: opt.fmt || '#,##0', dataLabelFontSize: 9, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', valAxisLabelFontSize: 9, valAxisLabelColor: H.mute, valAxisLabelFontFace: '+mn-lt',
    valAxisLabelFormatCode: opt.fmt || '#,##0', valAxisMinVal: opt.min, valAxisMaxVal: opt.max, valGridLine: { color: 'EADFD3', size: 0.5 }, catGridLine: { style: 'none' },
    showLegend: series.length > 1, legendPos: 't', legendFontSize: 10, legendFontFace: '+mn-lt', legendColor: H.ink,
    showTitle: !!opt.title, title: opt.title, titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: opt.objectName || 'grafico de linha',
  });
}
function colunas(p, s, series, labels, x, y, w, h, opt = {}) {
  s.addChart(p.ChartType.bar, series.map(se => ({ name: se.name, labels, values: se.values })), {
    x, y, w, h, barDir: opt.dir || 'col', barGrouping: opt.grouping || 'clustered', barGapWidthPct: opt.gap || 50, overlap: opt.grouping === 'percentStacked' || opt.grouping === 'stacked' ? 100 : undefined,
    chartColors: opt.colors || [H.navy, H.gold, H.red, H.steel, H.wine], showValue: opt.values !== false, dataLabelPosition: opt.grouping ? 'ctr' : 'outEnd',
    dataLabelFormatCode: opt.fmt || '#,##0', dataLabelFontSize: opt.dfs || 9, dataLabelColor: opt.grouping ? 'FFFFFF' : H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: opt.dir === 'bar' ? 'maxMin' : 'minMax', catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    showLegend: series.length > 1, legendPos: 't', legendFontSize: 10, legendFontFace: '+mn-lt', legendColor: H.ink,
    showTitle: !!opt.title, title: opt.title, titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: opt.objectName || 'grafico de colunas',
  });
}
// faixa de destaque com a leitura do slide
function leitura(p, s, t, y = 5.95, h = 0.62) {
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y, w: 12.1, h, rectRadius: 0.06, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'faixa de leitura' });
  s.addText(t, { x: 0.8, y, w: 11.7, h, fontSize: 11.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
}

const tot = J.perf.d.Total, tg = J.tend.d, din = K.din, fx = K.fase;
const conc = J.conc.d;
const ka = g('canal', 'Varejo | KEY ACCOUNT', 'pmc');
const SUBN = { 'DISTRIBUIDOR': 'Distribuidor', 'REGIONAL KEY ACCOUNT': 'Regional Key Account', 'ROTA FS': 'Rota Food Service', 'CASH NACIONAL': 'Cash nacional', 'DISTRIBUIDOR FOOD': 'Distribuidor food', 'CASH REGIONAL': 'Cash regional', 'KEY ACCOUNT': 'Key Account', 'ATACADO': 'Atacado', 'B2B': 'B2B', 'DISTRIBUIDOR ATACADISTA': 'Distribuidor atacadista', 'VAREJO': 'Varejo', 'MEDIO VAREJO': 'Médio varejo' };
const subN = c => SUBN[c] || (c.charAt(0) + c.slice(1).toLowerCase());
const CATN = { 'REQUEIJAO FS': 'Requeijão food service', 'REQUEIJAO': 'Requeijão varejo', 'CREAM CHEESE FS': 'Cream cheese food service', 'PAO DE QUEIJO': 'Pão de queijo' };
const fMa0 = v => Math.abs(v) < 500 ? 'R$ 0' : fMa(v);
const SEC = ['Abertura', 'Estrutura e performance', 'Clientes e distribuição', 'Mix e comportamento de compra', 'Preço, exportação e carteira', 'Riscos e oportunidades', 'Gestão'];

// 1 capa
function capa(p) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: SEC[0] });
  const C = p.SchemeColor;
  s.addText('DIRETORIA COMERCIAL  |  DIAGNÓSTICO', { x: 0.8, y: 2.7, w: 7.4, h: 0.35, fontSize: 11, bold: true, color: H.gold, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('Book comercial Catupiry', { placeholder: 'title' });
  s.addText('Radiografia da operação: resultado, clientes, mix, compra, descontos, riscos e oportunidades', { placeholder: 'body' });
  [[fMi(E.fat_liq), 'faturamento líquido'], [fT(E.t), 'volume'], [fMa(E.mc), 'margem de contribuição'], [fP(E.pmc), 'margem (%)'], [nf(E.clientes), 'clientes']].forEach((k, j) => {
    const x = 0.8 + j * 1.6;
    s.addText(k[0], { x, y: 5.5, w: 1.5, h: 0.45, fit: 'shrink', fontSize: 14, bold: true, fontFace: 'Montserrat', color: C.background1, margin: 0, isTextBox: true });
    s.addText(k[1], { x, y: 5.95, w: 1.5, h: 0.3, fontSize: 9, color: C.accent3, margin: 0, isTextBox: true });
  });
  s.addText('Base: notas fiscais de janeiro a novembro de 2026  |  Margem e descontos: resultados por gerência, outubro de 2026  |  Sell out de 62 distribuidores', { x: 0.8, y: 6.75, w: 7.4, h: 0.45, fontSize: 9, color: H.gold, margin: 0, isTextBox: true });
}

// 2 sumário executivo
function sumario(p) {
  const s = conteudo(p, SEC[0], 'Sumário executivo', 'O volume está parado no varejo; o crescimento do ano vem do Food Service, e a margem depende de poucas redes que crescem menos');
  const it = [
    ['O que acontece', `${fT(E.t)} e ${fMi(E.fat_liq)} de jan a nov. De jan a abr para ago a nov, o volume sobe ${fV(tg.Total.var_t)}: Food Service ${fV(tg['Food Brasil'].var_t)}, varejo ${fV(tg.Varejo.var_t)}.`],
    ['Onde', `Leste (${fV(tg.Leste.var_t)}), Key Account (${fV(tg['Key Account'].var_t)}) e NE (${fV(tg.NE.var_t)}) recuam; CENO (${fV(tg.CENO.var_t)}) e SP (${fV(tg.SP.var_t)}) crescem.`],
    ['Impacto', `Margem de ${fP(E.pmc)} (${fMa(E.mc)}). Key Account opera a ${fP(g('perf', 'Key Account', 'pmc'))}; o subcanal Key Account, a ${fP(ka)}.`],
    ['O que explica', `${fP(fx.ult7)} do faturamento nos últimos 7 dias do mês; mediana de ${nf(K.mix.mediana)} SKUs por cliente; ${din.perdidos} clientes parados no último trimestre.`],
    ['Riscos', `Quatro contas de atacarejo somam ${fP(128.65e6 / E.fat_liq)} do faturamento; exportação depende de um cliente (${fP(K.exp.top1)}).`],
    ['Oportunidades', `Mix na venda direta, regularidade de compra e reativação: até ${fMi(J.op.d['0'].Ganho_rs + J.op.d['1'].Ganho_rs + J.op.d['2'].Ganho_rs)} com as capturas assumidas, com sobreposição.`],
    ['O que acompanhar', 'Positivação, perda de clientes, SKUs por PDV, faturamento nos últimos 7 dias, desconto por carteira e margem por conta nacional.'],
  ];
  it.forEach((x, i) => {
    const y = 1.6 + i * 0.72;
    s.addShape(p.ShapeType.ellipse, { x: 0.6, y: y + 0.08, w: 0.42, h: 0.42, fill: { color: i === 4 ? H.red : H.navy }, line: { color: i === 4 ? H.red : H.navy }, objectName: 'marcador ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.6, y: y + 0.08, w: 0.42, h: 0.42, align: 'center', valign: 'middle', fontSize: 13, bold: true, color: 'FFFFFF', fontFace: 'Montserrat', margin: 0, isTextBox: true });
    s.addText(x[0], { x: 1.2, y, w: 2.3, h: 0.6, fontSize: 13, bold: true, color: H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(x[1], { x: 3.5, y, w: 9.2, h: 0.6, fontSize: 11.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
  });
  s.addNotes('Base sem 2024 e 2025: as tendências comparam períodos dentro de 2026. A comparação anual existe só para outubro, pelos resultados por gerência.');
}

// 3 performance
function performance(p) {
  const s = conteudo(p, SEC[1], 'Performance comercial', `Food Brasil é ${fP(g('perf', 'Food Brasil', 'part_rs'), 0)} do faturamento e ${fP(g('perf', 'Food Brasil', 'part_mc'), 0)} da margem; Key Account tem ${fP(g('perf', 'Key Account', 'part_t'), 0)} do volume e ${fP(g('perf', 'Key Account', 'part_mc'), 0)} da margem`);
  const rows = ['Total', 'Varejo', ...G7].map(u => {
    const d = J.perf.d[u], t = tg[u];
    const r = [u === 'Total' ? 'Total' : u, fMi(d.fat_liq), nf(d.t), fP(d.part_rs), fMa(d.mc), fP(d.pmc), fK(d.mckg), nf(d.clientes), fR(d.ticket), fP(d.posit, 0), fV(t.var_t)];
    const o = u === 'Total' || u === 'Varejo' ? { bold: true } : {};
    return r.map((c, i) => ({ text: c, options: Object.assign({}, o, i === 10 && t.var_t < -0.05 ? { color: H.red, bold: true } : {}) }));
  });
  tabela(p, s, ['Unidade', 'Faturamento', 'Volume (t)', 'Part.', 'MC (R$)', '% MC', 'MC R$/kg', 'Clientes', 'Ticket', 'Positivação', 'Volume ago a nov x jan a abr'], rows, 0.6, 1.65, 12.1, [1.4, 1.2, 1.0, 0.8, 1.1, 0.8, 1.1, 0.9, 1.0, 1.0, 1.7], { fs: 10.5, rowH: 0.36 });
  leitura(p, s, [bold('Leitura: '), { text: `a Key Account fatura ${fR(g('perf', 'Key Account', 'ticket'))} por pedido, o maior ticket, mas gera ${fK(g('perf', 'Key Account', 'mckg'))} de margem, pouco mais da metade da Food Brasil (${fK(g('perf', 'Food Brasil', 'mckg'))}). Leste perde ${fV(-tg.Leste.var_t)} de volume no ano e ${nf(-tg.Leste.dpart * 100, 1)} p.p. de participação.` }]);
  nota(s, 'Varejo = seis gerências de varejo. Food Service = Gerência Food Brasil. Sem 2025 na base: a tendência compara jan a abr com ago a nov de 2026. Vermelho: queda acima de 5%.');
}

// 4 evolução
function evolucao(p) {
  const m = J.mensal.d;
  const s = conteudo(p, SEC[1], 'Evolução de receita e volume', `Volume mensal oscila entre ${nf(Math.min(...MO.map(x => m[x].t)))} e ${nf(Math.max(...MO.map(x => m[x].t)))} t sem tendência clara; o preço médio fica entre R$ 32 e R$ 33/kg`);
  colunas(p, s, [{ name: 'Volume (t)', values: MO.map(x => Math.round(m[x].t)) }], MO, 0.5, 1.6, 6.3, 4.2, { title: 'Volume mensal (t)', colors: [H.navy] });
  linhas(p, s, G7.map(u => ({ name: u, values: MO.map(x => Math.round(J.mensal_g.d[u][x])) })), MO, 6.9, 1.6, 5.9, 4.2, { title: 'Volume mensal por gerência (t)', colors: [H.navy, H.red, H.gold, H.steel, H.wine, '7D6B63', 'FF7752'] });
  const yo = K.yoy_out;
  leitura(p, s, [bold('Comparação anual (só outubro): '), { text: `receita comparável ${fV(yo.rec / yo.rec_py - 1)}, com efeito volume de ${fDMa(0, yo.efeito_vol)} e efeito preço de ${fDMa(0, yo.efeito_preco)}. Key Account ${fV(g('yoy_g', 'Key Account', 'var_vol'))} e Sul ${fV(g('yoy_g', 'Sul', 'var_vol'))} em volume; NE ${fV(g('yoy_g', 'NE', 'var_vol'))}.` }]);
  nota(s, `Comparação anual pelos resultados por gerência de outubro. ${fMi(yo.novos)} de outubro vêm de produtos sem venda no ano anterior e ficam fora da conta.`);
}

// 5 estrutura
function estrutura(p) {
  const s = conteudo(p, SEC[1], 'Estrutura comercial', `Varejo responde por ${fP(g('perf', 'Varejo', 'part_rs'), 0)} da receita com ${nf(g('perf', 'Varejo', 'clientes'))} clientes; Food Service atende ${nf(g('perf', 'Food Service', 'clientes'))} clientes com ticket de ${fR(g('perf', 'Food Service', 'ticket'))}`);
  [['Varejo', 0.6], ['Food Service', 3.7]].forEach(([u, x]) => {
    const d = J.perf.d[u];
    card(p, s, x, 1.65, 2.95, 1.25, fP(d.part_rs, 0), `${u}: part. no faturamento`, `${fMi(d.fat_liq)} | ${fT(d.t)}`, { dark: u === 'Varejo' });
    card(p, s, x, 3.05, 2.95, 1.25, fP(d.part_mc, 0), 'Part. na margem', `${fMa(d.mc)} | ${fP(d.pmc)} | ${fK(d.mckg)}`);
    card(p, s, x, 4.45, 2.95, 1.25, fP(d.part_cli, 0), 'Part. nos clientes', `${nf(d.clientes)} clientes | ${nf(d.skus_pdv, 1)} SKUs por cliente`);
  });
  const sc = J.canal.idx.slice(0, 11).map(i => { const d = J.canal.d[i]; const [sup, c] = i.split(' | '); return [subN(c), sup, fMi(d.rs), fP(d.part), fP(d.pmc), nf(d.mckg, 2), nf(d.cli)]; });
  tabela(p, s, ['Subcanal', 'Unidade', 'Receita', 'Part.', '% MC', 'MC R$/kg', 'Clientes'], sc, 6.95, 1.65, 5.75, [1.45, 0.95, 0.95, 0.55, 0.55, 0.65, 0.65], { fs: 8.5, rowH: 0.33, left: [1] });
  nota(s, 'Superintendência não existe nas bases: Varejo = seis gerências de varejo; Food Service = Gerência Food Brasil. Subcanais com maior faturamento.');
}

// 6 malha
function malha(p) {
  const s = conteudo(p, SEC[2], 'Malha de distribuição', `Distribuidores levam a Catupiry a ${nf(K.so.pdvs)} PDVs informados no sell out; a venda direta chega a ${nf(E.clientes)} clientes`);
  const MOD = ['Distribuidores', 'Atacado e atacarejo', 'Redes (venda direta)', 'Televendas (TLV)', 'Food Service direto', 'Varejo direto e outros'];
  const rows = G7.map(u => [u, ...MOD.map(mo => { const v = (J.malha.d[u + ' | ' + mo] || {}).t; return v ? nf(v) : '0'; }), nf(g('perf', u, 't'))]);
  rows.push(['Total', ...MOD.map(mo => nf(J.gtm.d[mo].t)), nf(E.t)].map(t => ({ text: t, options: { bold: true } })));
  sub(s, 'Volume por gerência e modelo de atendimento (t)', 0.6, 1.6, 8);
  tabela(p, s, ['Gerência', 'Distribuidores', 'Atacado e atacarejo', 'Redes', 'Televendas', 'Food Service direto', 'Varejo direto e outros', 'Total'], rows, 0.6, 1.95, 8.1, [1.2, 1.1, 1.05, 0.85, 1.0, 1.0, 1.05, 0.85], { fs: 9.5, rowH: 0.36 });
  leitura(p, s, [bold('Leitura: '), { text: `a Food Brasil vende ${fP(J.malha.d['Food Brasil | Distribuidores'].t / g('perf', 'Food Brasil', 't'), 0)} do seu volume por distribuidores e ${fP(J.malha.d['Food Brasil | Televendas (TLV)'].t / g('perf', 'Food Brasil', 't'), 0)} por televendas; a Key Account vende ${fP(J.malha.d['Key Account | Atacado e atacarejo'].t / g('perf', 'Key Account', 't'), 0)} para atacado e atacarejo. Cada gerência tem uma malha diferente, e isso pede metas e indicadores diferentes.` }], 5.95, 0.62);
  card(p, s, 8.95, 1.6, 3.75, 1.3, nf(K.so.pdvs), 'PDVs no sell out', `${K.so.dist} distribuidores | ${fT(K.so.t)} no período`, { dark: true });
  card(p, s, 8.95, 3.05, 3.75, 1.3, fP(K.so.dist_sk['1'], 0), 'PDVs do sell out com 1 SKU no mês', `Média de ${nf(K.so.skus, 1)} SKUs por PDV ao mês`);
  card(p, s, 8.95, 4.5, 3.75, 1.3, fP(J.gtm.d.Distribuidores.part, 0), 'Faturamento via distribuidores', `${nf(J.gtm.d.Distribuidores.clientes)} distribuidores | ${fK(J.gtm.d.Distribuidores.mckg)} de margem`);
  nota(s, 'Modelo de atendimento: Televendas = equipe TLV Interno; Distribuidores = canal indireto exceto atacado; Atacado e atacarejo = atacado indireto e cash; Redes = Key Account e Regional Key Account. Sell out só dos distribuidores que informam.');
}

// 7 modelo de atendimento
function gtmS(p) {
  const d = J.gtm.d;
  const s = conteudo(p, SEC[2], 'Modelos de atendimento ao mercado', `Distribuidores entregam ${fK(d.Distribuidores.mckg)} de margem e crescem ${fV(d.Distribuidores.var_t)}; redes diretas entregam ${fK(d['Redes (venda direta)'].mckg)}`);
  const rows = J.gtm.idx.map(m => { const x = d[m]; return [m, nf(x.clientes), nf(x.t), fMi(x.rs), fP(x.part, 0), { text: fV(x.var_t), options: x.var_t < -0.02 ? { color: H.red, bold: true } : {} }, nf(x.skus_pdv, 1), nf(x.skus_ped, 1), fR(x.ticket), nf(x.freq, 1), fP(x.pmc), fK(x.mckg)]; });
  tabela(p, s, ['Modelo', 'Clientes', 'Volume (t)', 'Receita', 'Part.', 'Crescimento', 'SKUs/PDV', 'SKUs/pedido', 'Ticket', 'Pedidos/mês', '% MC', 'MC R$/kg'], rows, 0.6, 1.65, 12.1, [2.0, 0.85, 0.95, 1.1, 0.65, 1.05, 0.9, 1.0, 1.0, 0.95, 0.75, 0.9], { fs: 10, rowH: 0.42 });
  leitura(p, s, [bold('Diferença de produtividade: '), { text: `o televendas atende ${nf(d['Televendas (TLV)'].clientes)} clientes com ${nf(d['Televendas (TLV)'].skus_ped, 1)} SKU por pedido e ticket de ${fR(d['Televendas (TLV)'].ticket)}; um distribuidor compra ${nf(d.Distribuidores.skus_pdv, 0)} SKUs no ano e ${fR(d.Distribuidores.ticket)} por pedido. O modelo define o custo de atender, e as bases não trazem esse custo.` }], 5.0, 0.8);
  nota(s, 'Crescimento: volume de ago a nov contra jan a abr de 2026. PDVs só existem para distribuidores com sell out (slide anterior).');
}

// 8 cobertura
function cobertura(p) {
  const c = J.cob.d;
  const s = conteudo(p, SEC[2], 'Cobertura', `A venda direta chega a ${nf(K.cob.direto)} municípios; com o sell out, a ${nf(K.cob.atend)} dos ${nf(K.cob.ibge)} do país (${fP(K.cob.cob, 0)})`);
  const top = J.cob.idx.slice(0, 10);
  colunas(p, s, [{ name: 'Municípios atendidos', values: top.map(u => c[u].mun_total) }, { name: 'Municípios sem venda', values: top.map(u => c[u].gap) }], top, 0.5, 1.6, 7.2, 4.3,
    { grouping: 'stacked', colors: [H.navy, H.gold], title: 'UFs com maior número de municípios sem venda', gap: 40 });
  card(p, s, 8.0, 1.6, 4.7, 1.25, fP(K.cob.direto / K.cob.ibge), 'Municípios com venda direta', `${nf(K.cob.direto)} de ${nf(K.cob.ibge)}`, { dark: true });
  card(p, s, 8.0, 3.0, 4.7, 1.25, fP(K.cob.cob), 'Com venda direta ou sell out', `Gap de ${nf(K.cob.ibge - K.cob.atend)} municípios`);
  card(p, s, 8.0, 4.4, 4.7, 1.25, fP(c.MG.cobertura, 0), 'Minas Gerais', `${nf(c.MG.mun_total)} de ${nf(c.MG.municipios_ibge)} municípios; ${fMi(c.MG.rs)} de faturamento`);
  leitura(p, s, [bold('Limite: '), { text: 'sem base de potencial de PDVs (Nielsen, censo de PDVs ou IBGE de estabelecimentos), a cobertura é medida em municípios. Isso mostra onde a marca não chega, mas não quanto do potencial de cada cidade é capturado.' }]);
  nota(s, 'Total de municípios do IBGE por UF. Município casado pelo nome, sem acento; diferenças de grafia podem reduzir a contagem do sell out.');
}

// 9 positivação
function positivacao(p) {
  const pm = J.posit_m.d;
  const s = conteudo(p, SEC[2], 'Positivação', `Em média, ${fP(E.posit, 0)} dos clientes ativos no ano compram a cada mês; na Food Brasil, ${fP(g('perf', 'Food Brasil', 'posit'), 0)}`);
  colunas(p, s, [{ name: 'Positivação mensal', values: G7.map(u => g('perf', u, 'posit')) }], G7, 0.5, 1.6, 6.0, 4.2, { title: 'Positivação mensal média por gerência', fmt: '0%', colors: [H.navy] });
  linhas(p, s, [{ name: 'Clientes com compra', values: MO.map(m => pm[m].clientes) }], MO, 6.7, 1.6, 6.0, 2.6, { title: 'Clientes com compra no mês', values: true, min: 6000, max: 7000 });
  colunas(p, s, [{ name: 'Novos por cadastro', values: MO.map(m => pm[m].novos_cad) }], MO, 6.7, 4.25, 6.0, 1.65, { title: 'Clientes cadastrados em 2026: mês da 1ª compra', colors: [H.gold] });
  leitura(p, s, [bold('Leitura: '), { text: `${nf(K.posit.novos_cad)} clientes cadastrados em 2026 compraram ${fMi(K.posit.rs_novos)} no ano. A base de positivação é de quem comprou: clientes cadastrados que nunca compraram não aparecem, então a taxa real é menor.` }]);
  nota(s, 'Positivação = clientes com compra no mês / clientes com compra em algum mês do ano. Falta o cadastro completo de clientes para a taxa sobre a base cadastrada.');
}

// 10 dinâmica da carteira
function dinamica(p) {
  const d = J.din.d, sg = J.sinais.d;
  const s = conteudo(p, SEC[2], 'Dinâmica da carteira', `${din.perdidos} clientes pararam de comprar no último trimestre (${fP(din.tx_perda)} da base) e ${din.novos + din.reativ} entraram ou voltaram: saldo de ${din.saldo}`);
  const ST = ['Retido', 'Novo', 'Reativado', 'Perdido (inativado)'];
  tabela(p, s, ['Status', 'Clientes', '% base', 'Receita jun a ago', 'Receita set a nov', 'Volume set a nov (t)'],
    ST.map(x => [x, nf(d[x].clientes), fP(d[x].pct_base), fMa0(d[x].rs_ant), fMa0(d[x].rs_atual), nf(d[x].t_atual)]), 0.6, 1.6, 6.6, [1.6, 0.8, 0.8, 1.2, 1.2, 1.0], { fs: 9.5, rowH: 0.32 });
  const dg = J.din_g.d;
  tabela(p, s, ['Gerência', 'Perdidos', 'Taxa de perda', 'Receita trimestral perdida'], G7.map(u => [u, nf(dg[u]['Perdido (inativado)']), { text: fP(dg[u].tx_perda), options: dg[u].tx_perda > 0.08 ? { color: H.red, bold: true } : {} }, fMa(dg[u].rs_perd)]),
    0.6, 3.4, 6.6, [1.6, 1.3, 1.6, 2.1], { fs: 9, rowH: 0.27 });
  sub(s, 'Antes de parar (jun a ago): perdidos x retidos', 7.5, 1.65, 5.2);
  const P_ = sg['Perdido (inativado)'], R_ = sg.Retido;
  tabela(p, s, ['Sinal', 'Perdidos', 'Retidos'], [
    ['Receita mediana no trimestre', fR(P_.rs_med), fR(R_.rs_med)], ['Pedidos no trimestre (mediana)', nf(P_.ped_med), nf(R_.ped_med)], ['SKUs (mediana)', nf(P_.skus_med), nf(R_.skus_med)],
    ['Meses com compra (média)', nf(P_.meses_med, 1), nf(R_.meses_med, 1)], ['Preço mediano (R$/kg)', nf(P_.preco_med, 2), nf(R_.preco_med, 2)],
    ['Frequência caiu mais de 30%', fP(P_.queda_freq, 0), fP(R_.queda_freq, 0)], ['Mix caiu mais de 30%', fP(P_.queda_mix, 0), fP(R_.queda_mix, 0)]], 7.5, 2.0, 5.2, [2.6, 1.3, 1.3], { fs: 10, rowH: 0.36 });
  leitura(p, s, [bold('Correlação, não causa: '), { text: `quem parou já comprava menos (mediana de ${fR(P_.rs_med)} contra ${fR(R_.rs_med)}), com menos itens e ${fP(P_.queda_freq, 0)} vinham reduzindo a frequência. O preço pago é o mesmo, então preço não aparece como motivo.` }], 5.95, 0.62);
  nota(s, 'Retido: comprou em jun a ago e em set a nov. Perdido: comprou em jun a ago e não em set a nov. Novo: primeira compra do ano em set a nov. Reativado: comprou em jan a mai, parou em jun a ago e voltou.');
}

// 11 mix
function mix(p) {
  const f = J.mix_faixa.d, FX = J.mix_faixa.idx;
  const s = conteudo(p, SEC[3], 'Mix e SKUs', `${fP(K.mix.baixo, 0)} dos clientes compram até 3 SKUs no ano e somam ${fP(K.mix.rs_baixo, 0)} da receita; quem compra mais de 10 SKUs é ${fP(f['Mais de 10 SKUs'].pct_cli, 0)} da base e ${fP(f['Mais de 10 SKUs'].pct_rs, 0)} da receita`);
  colunas(p, s, [{ name: '% dos clientes', values: FX.map(x => f[x].pct_cli) }, { name: '% da receita', values: FX.map(x => f[x].pct_rs) }], FX, 0.5, 1.6, 6.6, 4.3, { title: 'Clientes e receita por faixa de SKUs no ano', fmt: '0%', colors: [H.gold, H.navy] });
  const mg = J.mix_g.d;
  tabela(p, s, ['Gerência', 'SKUs/PDV no ano', 'SKUs/PDV no mês', 'SKUs/pedido'], G7.map(u => [u, nf(mg[u].skus_pdv_ano, 1), nf(mg[u].skus_pdv_mes, 1), nf(mg[u].skus_ped, 1)]), 7.4, 1.65, 5.3, [1.5, 1.3, 1.3, 1.2], { fs: 10, rowH: 0.34 });
  sub(s, 'Penetração das categorias na base', 7.4, 4.5, 5.3);
  const cat = J.cat.idx.slice(0, 4);
  s.addText(cat.map((c, i) => ({ text: `${CATN[c] || c}: ${fP(J.cat.d[c].penetr, 0)} dos clientes`, options: { bullet: true, breakLine: i < cat.length - 1 } })), { x: 7.4, y: 4.85, w: 5.3, h: 1.05, fontSize: 10.5, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  leitura(p, s, [bold('Correlação: '), { text: `SKUs e faturamento do cliente andam juntos (Spearman ${nf(J.cor.d['0'].rho, 2)}); clientes com mais SKUs também compram em mais meses (${nf(J.cor.d['1'].rho, 2)}). Média de ${nf(K.mix.media, 1)} e mediana de ${nf(K.mix.mediana)} SKUs: metade da base compra pouco.` }]);
  nota(s, `Percentis de SKUs por cliente no ano: 25% até ${nf(K.mix.p25)}; 75% até ${nf(K.mix.p75)}; 90% até ${nf(K.mix.p90)}.`);
}

// 12 densidade
function densidade(p) {
  const dm = J.dens_m.d, mm = J.mix_modelo.d;
  const s = conteudo(p, SEC[3], 'Densidade do pedido', `O pedido médio tem ${nf(E.skus_ped, 1)} SKUs e ${nf(E.kg_ped)} kg; no televendas e no Food Service direto, menos de 1,6 SKU por pedido`);
  const M = J.mix_modelo.idx.slice().sort((a, b) => mm[b].skus_ped - mm[a].skus_ped);
  colunas(p, s, [{ name: 'SKUs por pedido', values: M.map(m => mm[m].skus_ped) }], M, 0.5, 1.6, 6.3, 4.3, { title: 'SKUs por pedido, por modelo de atendimento', fmt: '0.0', dir: 'bar', colors: [H.navy] });
  linhas(p, s, [{ name: 'SKUs por pedido', values: MO.map(m => dm[m].skus_ped) }], MO, 7.0, 1.6, 5.7, 2.3, { title: 'SKUs por pedido no mês', values: true, fmt: '0.00', min: 2.6, max: 3.2 });
  card(p, s, 7.0, 4.05, 2.75, 1.75, fP(K.ped_peq.pct, 0), 'Pedidos abaixo de 30 kg', `${fP(K.ped_peq.pct_rs, 1)} da receita`, { dark: true });
  card(p, s, 9.95, 4.05, 2.75, 1.75, fP(J.ped_peq_g.d['Food Brasil'].v, 0), 'Na Food Brasil', `SP: ${fP(J.ped_peq_g.d.SP.v, 0)}; Key Account: ${fP(J.ped_peq_g.d['Key Account'].v, 0)}`);
  leitura(p, s, [bold('Leitura: '), { text: `${nf(K.ped_peq.n)} pedidos de menos de 30 kg somam ${fMi(K.ped_peq.rs)}. Sem o custo de entrega por pedido nas bases, não dá para dizer quanto custam; a hipótese a testar é pedido mínimo ou agrupamento de entregas.` }]);
  nota(s, 'SKUs por pedido = média de SKUs distintos em cada pedido. Pedido = nº do pedido, ou a nota quando o pedido está vazio.');
}

// 13 frequência e ticket
function freqTicket(p) {
  const fg = J.ft_g.d, fq = J.freq_meses.d, FQ = J.freq_meses.idx;
  const s = conteudo(p, SEC[3], 'Frequência e ticket', `${fP(fq['10 a 11 meses'].pct_cli, 0)} dos clientes compram em 10 ou 11 meses e fazem ${fP(fq['10 a 11 meses'].pct_rs, 0)} da receita; ${nf(fq['1 a 3 meses'].clientes + fq['4 a 6 meses'].clientes)} clientes compram em 6 meses ou menos`);
  colunas(p, s, [{ name: '% dos clientes', values: FQ.map(x => fq[x].pct_cli) }, { name: '% da receita', values: FQ.map(x => fq[x].pct_rs) }], FQ, 0.5, 1.6, 5.6, 4.3, { title: 'Meses com compra no ano', fmt: '0%', colors: [H.gold, H.navy] });
  tabela(p, s, ['Gerência', 'Pedidos por cliente/mês', 'Ticket por pedido', 'Receita por cliente/mês', 'Receita por cliente/ano'], G7.map(u => [u, nf(fg[u].freq, 1), fR(fg[u].ticket), fR(fg[u].rs_cli_mes), fMa(fg[u].rs_cli_ano)]), 6.4, 1.65, 6.3, [1.3, 1.25, 1.2, 1.3, 1.25], { fs: 10, rowH: 0.36 });
  const ff = J.freq_faixa.d;
  s.addText([bold('Pedidos por mês com compra: '), { text: `1 pedido: ${fP(ff['1 pedido/mês'].pct_cli, 0)} dos clientes; 2: ${fP(ff['2 pedidos/mês'].pct_cli, 0)}; 3 a 4: ${fP(ff['3 a 4 pedidos/mês'].pct_cli, 0)}; 5 a 8: ${fP(ff['5 a 8 pedidos/mês'].pct_cli, 0)}; mais de 8: ${fP(ff['Mais de 8 pedidos/mês'].pct_cli, 0)} dos clientes e ${fP(ff['Mais de 8 pedidos/mês'].pct_rs, 0)} da receita.` }], { x: 6.4, y: 4.75, w: 6.3, h: 1.1, fontSize: 10.5, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
  leitura(p, s, [bold('Ticket não é receita por cliente: '), { text: `CENO tem ticket de ${fR(fg.CENO.ticket)} e ${nf(fg.CENO.freq, 1)} pedidos por mês; SP tem ticket de ${fR(fg.SP.ticket)} e ${nf(fg.SP.freq, 1)} pedidos. Pedidos por mês e frequência andam juntos com o ticket (Spearman ${nf(J.cor.d['2'].rho, 2)}).` }]);
  nota(s, 'Frequência = pedidos / clientes com compra no mês. Ticket = faturamento / pedidos. Receita por cliente = faturamento / clientes com compra.');
}

// 14 faseamento
function faseamento(p) {
  const f = J.fase.d, W = ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4', 'Semana 5'];
  const s = conteudo(p, SEC[3], 'Faseamento mensal', `${fP(fx.ult7, 0)} do faturamento sai nos últimos 7 dias do mês; a primeira semana fatura ${fP(fx.s1, 0)}, e caiu de ${fP(f.Jan['Semana 1'], 0)} em janeiro para ${fP(f.Nov['Semana 1'], 0)} em novembro`);
  colunas(p, s, W.map(w => ({ name: w, values: MO.map(m => f[m][w]) })), MO, 0.5, 1.6, 7.4, 4.3, { grouping: 'percentStacked', fmt: '0%', dfs: 8, colors: [H.gold, H.steel, H.red, H.navy, '2B1A1A'], title: 'Faturamento por semana do mês', gap: 35 });
  const u = J.ult7_g.d;
  colunas(p, s, [{ name: 'Últimos 7 dias', values: G7.map(x => u[x].v) }], G7, 8.1, 1.6, 4.6, 4.3, { title: '% nos últimos 7 dias, por gerência', fmt: '0%', dir: 'bar', colors: [H.red] });
  leitura(p, s, [bold('Leitura: '), { text: `os últimos 7 dias são cerca de 23% dos dias do mês e concentram ${fP(fx.ult7, 0)} do faturamento. Key Account (${fP(u['Key Account'].v, 0)}) e Sul (${fP(u.Sul.v, 0)}) dependem mais do fechamento, o que pressiona a logística e favorece desconto para fechar o mês.` }]);
  nota(s, 'Semana 1 = dias 1 a 7; 2 = 8 a 14; 3 = 15 a 21; 4 = 22 a 28; 5 = 29 a 31. Só 2026: sem 2025 não há comparação anual do faseamento.');
}

// 15 descontos
function descontos(p) {
  const d = J.desc_faixa.d, FX = J.desc_faixa.idx;
  const s = conteudo(p, SEC[4], 'Gestão de descontos', `Desconto de ${fP(K.desc.pd)} da receita bruta em outubro; acima de 15%, o volume caiu ${fP(-d['Acima de 15%'].var_vol, 0)} contra o ano anterior, com margem de ${fP(d['Acima de 15%'].pmc)}`);
  tabela(p, s, ['Faixa de desconto', 'Linhas', 'Receita bruta', 'Desconto', 'Volume (t)', 'Volume x ano anterior', '% MC'], FX.map(x => [x, nf(d[x].linhas), fMi(d[x].rb), d[x].desc <= 0 ? 'R$ 0' : fMa(d[x].desc), nf(d[x].vol), { text: fV(d[x].var_vol), options: d[x].var_vol < 0 ? { color: H.red, bold: true } : {} }, fP(d[x].pmc)]),
    0.6, 1.65, 7.4, [1.5, 0.7, 1.2, 1.0, 0.9, 1.2, 0.9], { fs: 10, rowH: 0.38 });
  const dg = J.desc_g.d;
  const GG = G7.slice().sort((a, b) => dg[b].pd - dg[a].pd);
  colunas(p, s, [{ name: '% desconto', values: GG.map(x => dg[x].pd) }], GG, 8.2, 1.6, 4.5, 3.4, { title: 'Desconto sobre a receita bruta, outubro', fmt: '0.0%', dir: 'bar', colors: [H.navy] });
  bullets(s, [`Correlação entre desconto e variação de volume: Spearman ${nf(K.desc.rho, 2)} (${K.desc.n} combinações). Fraca: desconto maior não veio com mais volume.`,
    `${K.desc.improd_n} combinações com desconto acima de 10% e volume igual ou menor que o do ano anterior: ${fMa(K.desc.improd)} no mês.`,
    `Contas estratégicas: ${fP(J.desc_atu.d['CONTAS ESTRATÉGICAS'].pd)} de desconto e ${fP(J.desc_atu.d['CONTAS ESTRATÉGICAS'].pmc)} de margem.`], 0.6, 4.15, 7.4, 1.7, 10.5);
  leitura(p, s, [bold('Elasticidade não calculada: '), { text: 'com um mês de desconto por carteira e produto, qualquer número seria frágil. Para medir é preciso o desconto mensal por cliente e produto de 2025 e 2026.' }], 5.95, 0.55);
  nota(s, 'Fonte: resultados por gerência de outubro/2026. As notas fiscais não trazem desconto por item, então não há análise por pedido, cliente ou vendedor.');
}

// 16 concentração
function concentracao(p) {
  const s = conteudo(p, SEC[4], 'Concentração da carteira', `Os 10 maiores grupos são ${fP(conc.Total.p10, 0)} do faturamento da empresa, mas ${fP(conc['Key Account'].p10, 0)} da Key Account, ${fP(conc.Sul.p10, 0)} do Sul e ${fP(conc.Leste.p10, 0)} do Leste`);
  linhas(p, s, [{ name: '% do faturamento', values: J.pareto.map(x => x[1]) }], J.pareto.map(x => fP(x[0], 0)), 0.5, 1.6, 5.4, 4.2, { title: 'Curva de Pareto: % dos grupos x % do faturamento', fmt: '0%', values: true, min: 0, max: 1 });
  const U = ['Total', 'Varejo', 'Food Service', 'SP', 'Key Account', 'Leste', 'Sul', 'NE', 'CENO'];
  tabela(p, s, ['Unidade', 'Receita', '% Top 10', '% Top 20', 'Grupos para 80%', 'Maior cliente'], U.map(u => { const c = conc[u]; return [u, fMi(c.fat), { text: fP(c.p10, 0), options: c.p10 > 0.6 ? { color: H.red, bold: true } : {} }, fP(c.p20, 0), nf(c.n80), `${clean(c.top1).slice(0, 24)} (${fP(c.p1, 0)})`]; }),
    6.1, 1.65, 6.6, [1.1, 1.15, 0.75, 0.75, 0.8, 2.05], { fs: 9, rowH: 0.36, left: [5] });
  leitura(p, s, [bold('Risco: '), { text: `${NM.atac_txt} somam ${fMi(NM.atac_rs)}, ${fP(NM.atac_rs / E.fat_liq)} da empresa. Na Key Account, ${NM.ka_grupos} grupos fazem 100% da gerência.` }]);
  nota(s, 'Grupo = grupo econômico quando existe; senão, o nome do cliente. Vermelho: Top 10 acima de 60% do faturamento da unidade.');
}

// 17 exportação
function exportacao(p) {
  const em = J.exp_m.d;
  const s = conteudo(p, SEC[4], 'Exportação', `Exportação fatura ${fMi(K.exp.rs)} no ano (${fP(K.exp.part_rs, 1)} da receita) e ${fP(K.exp.top1, 0)} vem de um cliente nos Estados Unidos`);
  colunas(p, s, [{ name: 'Faturamento (R$ mil)', values: MO.map(m => Math.round(em[m].rs / 1e3)) }], MO, 0.5, 1.6, 7.0, 4.2, { title: 'Faturamento mensal de exportação (R$ mil)', colors: [H.navy] });
  const ec = J.exp_cli.d;
  tabela(p, s, ['Cliente', 'Faturamento', 'Part.', 'Meses'], J.exp_cli.idx.map(c => [clean(c), fMa(ec[c].rs), fP(ec[c].part), nf(ec[c].meses)]), 7.8, 1.65, 4.9, [2.5, 1.0, 0.7, 0.7], { fs: 9.5, rowH: 0.36 });
  card(p, s, 7.8, 3.3, 2.35, 1.3, fV(g('yoy_g', 'Exportacao', 'var_vol'), 0), 'Volume em outubro', 'contra out. do ano anterior', { dark: true });
  card(p, s, 10.35, 3.3, 2.35, 1.3, nf(K.exp.t), 'Toneladas no ano', `${J.exp_prod.idx.length} produtos exportados`);
  leitura(p, s, [bold('Leitura: '), { text: `não há país na base; o mercado vem do nome do cliente. Não há como medir mercados novos ou perdidos. Sem a ${NM.exp1_rede}, a exportação praticamente deixa de existir.` }]);
  nota(s, 'Fonte: notas da Gerência Exportação (UF = EX). Comparação anual pelos resultados por gerência de outubro.');
}

// 18 rentabilidade
function rentabilidade(p) {
  const ed = K.exp.out_dom, ee = K.exp.out_exp;
  const s = conteudo(p, SEC[4], 'Rentabilidade', `Margem vai de ${fK(g('canal', 'Varejo | KEY ACCOUNT', 'mckg'))} no subcanal Key Account a ${fK(g('canal', 'Varejo | DISTRIBUIDOR FOOD', 'mckg'))} no distribuidor food do varejo`);
  const C = J.canal.idx.filter(i => J.canal.d[i].rs > 30e6).sort((a, b) => J.canal.d[a].mckg - J.canal.d[b].mckg);
  colunas(p, s, [{ name: 'MC R$/kg', values: C.map(i => J.canal.d[i].mckg) }], C.map(i => { const [u, c] = i.split(' | '); return subN(c) + (u === 'Food Service' ? ' (FS)' : ''); }), 0.5, 1.6, 7.0, 4.3, { title: 'Margem por kg, subcanais acima de R$ 30 mi', fmt: '0.00', dir: 'bar', colors: [H.navy] });
  sub(s, 'Exportação x mercado doméstico, outubro', 7.8, 1.65, 4.9);
  tabela(p, s, ['Indicador', 'Doméstico', 'Exportação'], [['Receita líquida', fMi(ed.rl), fMa(ee.rl)], ['Preço líquido (R$/kg)', nf(ed.preco, 2), nf(ee.preco, 2)], ['% MC', fP(ed.pmc), fP(ee.pmc)], ['MC R$/kg', nf(ed.mckg, 2), nf(ee.mckg, 2)], ['Desconto', fP(ed.pd), fP(ee.pd)]],
    7.8, 2.0, 4.9, [2.1, 1.4, 1.4], { fs: 10, rowH: 0.36 });
  bullets(s, [`Margem da exportação de ${fP(ee.pmc, 0)} em um único mês e um cliente: validar com a controladoria antes de usar.`, `${NM.wm}: ${fMi(NM.wm_rs)} de faturamento e ${fP(NM.wm_pmc)} de margem.`], 7.8, 4.3, 4.9, 1.5, 10.5);
  leitura(p, s, [bold('Limite: '), { text: 'a margem das notas é estimada com a taxa de outubro por carteira e produto. Margem bruta e líquida não existem nas bases; a margem é de contribuição.' }]);
  nota(s, 'FS = Food Service. Subcanais com faturamento acima de R$ 30 mi no ano.');
}

// 19 riscos
function riscos(p) {
  const s = conteudo(p, SEC[5], 'Principais riscos', 'Concentração em atacarejo, margem baixa nas contas nacionais e faturamento no fim do mês são os três riscos com mais receita exposta');
  const gt = J.gtm.d, ft = J.desc_faixa.d;
  const EV = [`${NM.atac_redes}: ${fP(NM.atac_rs / E.fat_liq)} da receita`, `Subcanal Key Account: ${fP(ka)} de margem; ${NM.wm}: ${fP(NM.wm_pmc)}`, `${fP(fx.ult7, 0)} do faturamento nos últimos 7 dias`,
    `${din.perdidos} clientes parados no trimestre; SP: ${fP(J.din_g.d.SP.tx_perda)}`, `Televendas: ${nf(J.mix_modelo.d['Televendas (TLV)'].skus_ped, 1)} SKU por pedido`, `Leste ${fV(tg.Leste.var_t)}; Key Account ${fV(tg['Key Account'].var_t)}; NE ${fV(tg.NE.var_t)}`,
    `${nf(gt.Distribuidores.clientes)} distribuidores: ${fP(gt.Distribuidores.part, 0)} da receita`, `Desconto acima de 15%: volume ${fV(ft['Acima de 15%'].var_vol, 0)}`, `${fP(K.exp.top1, 0)} em um cliente`, `Venda direta em ${fP(K.cob.direto / K.cob.ibge)} dos municípios`];
  const rows = J.riscos.map((r, i) => [String(r[0]), r[1], EV[i], r[4]]);
  tabela(p, s, ['Nº', 'Risco', 'Evidência', 'Indicador de monitoramento'], rows, 0.6, 1.6, 12.1, [0.45, 3.75, 3.85, 4.05], { fs: 9.5, rowH: 0.45, left: [1, 2, 3] });
  nota(s, 'Evidência completa e impacto potencial de cada risco na aba 20_RISCOS do Excel.', 6.65);
}

// 20 oportunidades
function oportunidades(p) {
  const O = J.op.idx.map(i => J.op.d[i]);
  const s = conteudo(p, SEC[5], 'Principais oportunidades', `Mix na venda direta é a maior alavanca: ${fMi(O[0].Ganho_rs)} com captura de ${fP(O[0].Captura, 0)} sobre um teto de ${fMi(O[0].Pot_rs)}`);
  tabela(p, s, ['Oportunidade', 'Clientes', 'Teto (R$)', 'Captura', 'Ganho (R$)', 'Impacto', 'Complexidade'], O.map(o => [o.Oportunidade, nf(o.Clientes), fMi(o.Pot_rs), fP(o.Captura, 0), fMi(o.Ganho_rs), o.Impacto, o.Complexidade]),
    0.6, 1.6, 12.1, [5.4, 0.9, 1.2, 0.85, 1.2, 1.15, 1.4], { fs: 10, rowH: 0.5, left: [0] });
  leitura(p, s, [bold('Não somar: '), { text: 'um mesmo cliente pode entrar em mix, frequência e queda. Captura é premissa editável no Excel (aba 19); o teto usa a receita do próprio cliente. A oportunidade de sell out é receita do distribuidor, não da Catupiry.' }], 5.3, 0.7);
  nota(s, 'Cobertura geográfica e exportação não entram no ranking: sem base de potencial, o número seria inventado.', 6.2);
}

// 21 árvore
function arvore(p) {
  const a = J.arvore.d;
  const s = conteudo(p, SEC[5], 'Árvore de crescimento  |  receita mensal, jan a mar x set a nov', `Varejo cai ${nf(-a.Varejo.var * 100, 1)}% por menos clientes e pedidos; Food Service sobe ${nf(a['Food Service'].var * 100, 1)}% com mais pedidos e itens`);
  const lab = { cli_mes: 'Clientes', freq: 'Pedidos por cliente', skus_ped: 'SKUs por pedido', kg_sku: 'kg por SKU', preco: 'Preço' };
  [['Varejo', 0.5], ['Food Service', 6.75]].forEach(([u, x]) => {
    const d = a[u];
    const it = [{ k: 'ini', v: d.rs_a / 1e6, lab: 'Jan a mar' }];
    Object.keys(lab).forEach(k => { const e = d['ef_' + k] / 1e6; it.push({ k: e >= 0 ? 'pos' : 'neg', v: Math.abs(e), lab: lab[k] }); });
    it.push({ k: 'fim', v: d.rs_b / 1e6, lab: 'Set a nov' });
    sub(s, `${u}: receita mensal (R$ mi)`, x, 1.6, 6);
    // ponte com base cortada para mostrar os efeitos
    const base = Math.min(d.rs_a, d.rs_b) / 1e6 * 0.9;
    const it2 = it.map(o => o.k === 'ini' || o.k === 'fim' ? { ...o, v: o.v - base, real: o.v } : o);
    ponteR(p, s, it2, x, 2.0, 6.0, 3.7, base);
  });
  leitura(p, s, [bold('Fórmula: '), { text: 'receita = clientes com compra no mês x pedidos por cliente x SKUs por pedido x kg por SKU x preço. Peso de cada fator por decomposição logarítmica; a soma fecha a variação.' }]);
  nota(s, 'Barras de início e fim com eixo cortado para mostrar os efeitos. Sem 2025: a árvore compara trimestres de 2026.');
}
function ponteR(p, s, itens, x, y, w, h, base) {
  const n = itens.length, cw = w / n, bw = Math.min(0.62, cw * 0.62);
  const top = y + 0.35, bs = y + h - 0.6, alt = bs - top;
  let run = 0, mx = 0;
  const seg = itens.map(it => { let a, b; if (it.k === 'ini') { a = 0; b = it.v; run = it.v; } else if (it.k === 'neg') { a = run - it.v; b = run; run = a; } else if (it.k === 'pos') { a = run; b = run + it.v; run = b; } else { a = 0; b = it.v; } mx = Math.max(mx, b); return { ...it, a, b }; });
  const Y = v => bs - (v / mx) * alt;
  const cor = { ini: H.steel, neg: H.red, pos: H.gold, fim: H.navy };
  s.addShape(p.ShapeType.line, { x, y: bs, w, h: 0, line: { color: H.grid, width: 1 } });
  seg.forEach((it, i) => {
    const cx = x + i * cw + (cw - bw) / 2, y1 = Y(it.b), hh = Math.max(0.03, Y(it.a) - Y(it.b));
    s.addShape(p.ShapeType.rect, { x: cx, y: y1, w: bw, h: hh, fill: { color: cor[it.k] }, line: { color: cor[it.k], width: 0 }, objectName: 'arvore ' + it.lab });
    const val = it.real !== undefined ? nf(it.real, 1) : (it.k === 'neg' ? '-' : '+') + nf(it.v, 2);
    s.addText(val, { x: x + i * cw, y: y1 - 0.3, w: cw, h: 0.28, align: 'center', valign: 'bottom', fontSize: it.real !== undefined ? 11 : 9.5, bold: true, color: it.k === 'neg' ? H.red : H.ink, margin: 0, isTextBox: true });
    s.addText(it.lab, { x: x + i * cw, y: bs + 0.05, w: cw, h: 0.5, align: 'center', valign: 'top', fontSize: 8.5, color: H.ink, margin: 0, isTextBox: true, fit: 'shrink' });
  });
}

// 22 plano de ação
function plano(p) {
  const s = conteudo(p, SEC[6], 'Plano de ação', 'Primeiros 90 dias: proteger a base, corrigir o fim do mês e dar meta de mix por cliente');
  const rows = [
    ['30 dias', 'Lista semanal de clientes sem compra há 45 dias, por vendedor, com contato registrado', 'Gerentes e supervisores', 'Perda de clientes; reativação'],
    ['30 dias', 'Aprovação de desconto acima de 10% condicionada a meta de volume por carteira e produto', 'Diretor comercial e preço', '% desconto; volume x ano anterior'],
    ['30 dias', 'Meta semanal de faturamento por gerência (semana 1 com pelo menos 18%)', 'Gerentes', '% nos últimos 7 dias'],
    ['60 dias', 'Sugestão de pedido com 2 SKUs a mais para clientes abaixo da mediana do subcanal, começando por televendas e Food Service direto', 'Gerente Food Brasil e televendas', 'SKUs por pedido e por PDV'],
    ['60 dias', `Meta de margem por conta nacional (${NM.ka_redes}) e revisão do sortimento`, 'Gerente Key Account', '% MC e MC R$/kg por conta'],
    ['60 dias', 'Plano de recuperação dos 42 grupos com queda acima de 30%', 'Gerentes das contas', 'Receita mensal do grupo'],
    ['90 dias', 'Plano de cobertura por UF com distribuidores (MG, RS, CE como prioridade)', 'Gerentes regionais e trade', 'Municípios e PDVs com compra'],
    ['90 dias', 'Pedido mínimo ou agrupamento de entregas para pedidos abaixo de 30 kg', 'Comercial e logística', '% pedidos abaixo de 30 kg'],
    ['90 dias', 'Segundo cliente de exportação e base com país de destino', 'Gerente de exportação', 'Clientes e países ativos'],
  ];
  tabela(p, s, ['Prazo', 'Ação', 'Responsável', 'Indicador'], rows, 0.6, 1.55, 12.1, [0.9, 6.6, 2.4, 2.2], { fs: 9.5, rowH: 0.44, left: [1, 2, 3] });
  nota(s, 'Responsáveis por função: as bases não trazem metas nem nomes de responsáveis por indicador.', 6.72);
}

// 23 painel de indicadores
function painel(p) {
  const s = conteudo(p, SEC[6], 'Painel de indicadores', 'Quinze indicadores para a rotina do gerente: cinco estratégicos, cinco táticos e cinco operacionais');
  const G = J.gestao, cls = ['Estratégico', 'Tático', 'Operacional'];
  const cor = { 'Crítico': H.red, 'Atenção': H.gold, 'Estável': '6A8D73', 'Acompanhar': '7D6B63' };
  cls.forEach((c, ci) => {
    const it = G.filter(r => r[0] === c);
    const x = 0.6 + ci * 4.1;
    s.addText(c + 's', { x, y: 1.55, w: 3.9, h: 0.32, fontSize: 13, bold: true, color: H.navy, margin: 0, isTextBox: true });
    it.forEach((r, i) => {
      const y = 1.95 + i * 0.9;
      s.addShape(p.ShapeType.roundRect, { x, y, w: 3.9, h: 0.8, rectRadius: 0.06, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'indicador ' + r[1] });
      s.addShape(p.ShapeType.rect, { x, y, w: 0.09, h: 0.8, fill: { color: cor[r[6]] || H.mute }, line: { color: cor[r[6]] || H.mute, width: 0 } });
      s.addText(r[1], { x: x + 0.2, y: y + 0.06, w: 2.45, h: 0.36, fontSize: 9.5, bold: true, color: H.ink, margin: 0, isTextBox: true, fit: 'shrink' });
      s.addText(`${r[8]} | ref.: ${r[3]}`, { x: x + 0.2, y: y + 0.44, w: 2.45, h: 0.3, fontSize: 8, color: H.mute, margin: 0, isTextBox: true, fit: 'shrink' });
      s.addText(r[2], { x: x + 2.65, y: y + 0.06, w: 1.15, h: 0.68, fontSize: 13, bold: true, fontFace: 'Montserrat', color: H.navy, align: 'right', valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
    });
  });
  [['Crítico', H.red], ['Atenção', H.gold], ['Estável', '6A8D73'], ['Acompanhar', '7D6B63']].forEach((l, i) => {
    s.addShape(p.ShapeType.rect, { x: 0.6 + i * 1.6, y: 6.55, w: 0.16, h: 0.16, fill: { color: l[1] }, line: { color: l[1], width: 0 } });
    s.addText(l[0], { x: 0.82 + i * 1.6, y: 6.48, w: 1.3, h: 0.3, fontSize: 9.5, color: H.mute, margin: 0, isTextBox: true });
  });
  s.addText('Referências sugeridas, não metas: as bases não trazem orçamento. Frequência de cada indicador e ação na aba 20_RISCOS.', { x: 7.0, y: 6.48, w: 5.7, h: 0.3, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

// 24 conclusão
function conclusao(p) {
  const s = conteudo(p, SEC[6], 'Conclusão executiva', 'A operação não tem problema de base de clientes; tem problema de profundidade: pouco mix, compra irregular e fechamento concentrado');
  bullets(s, [
    `O volume de 2026 está estável (${fV(tg.Total.var_t)} entre o início e o fim do ano) e o Food Service puxa o crescimento. O varejo depende de poucas redes que crescem menos e deixam menos margem.`,
    `A base é grande (${nf(E.clientes)} clientes) e recorrente (${fP(E.posit, 0)} de positivação), mas metade compra até ${nf(K.mix.mediana)} SKUs. A maior alavanca é vender mais itens para quem já compra.`,
    `${fP(fx.ult7, 0)} do faturamento nos últimos 7 dias é um problema de gestão, não de mercado: meta semanal e acompanhamento diário resolvem sem custo.`,
    'Descontos acima de 15% não trouxeram volume em outubro. Antes de ampliar desconto, medir o retorno por carteira.',
  ], 0.6, 1.65, 7.4, 4.2, 12.5);
  sub(s, 'Para completar o diagnóstico', 8.3, 1.65, 4.4);
  bullets(s, ['Notas fiscais de 2024 e 2025 (comparação anual e triênio)', 'Cadastro completo de clientes, com ativos sem compra', 'Potencial de PDVs por município e canal', 'Desconto por nota ou pedido', 'Margem mensal por carteira e produto', 'País de destino da exportação', 'Metas e orçamento por gerência'], 8.3, 2.0, 4.4, 3.9, 11);
  leitura(p, s, [bold('Próximo passo: '), { text: 'com as bases ao lado, refazer comparação anual, perda de clientes contra 2025, cobertura sobre potencial e elasticidade do desconto.' }]);
}

async function main() {
  const p = novo('Book comercial Catupiry');
  p.addSection({ title: SEC[0] }); capa(p); sumario(p);
  p.addSection({ title: SEC[1] }); performance(p); evolucao(p); estrutura(p);
  p.addSection({ title: SEC[2] }); malha(p); gtmS(p); cobertura(p); positivacao(p); dinamica(p);
  p.addSection({ title: SEC[3] }); mix(p); densidade(p); freqTicket(p); faseamento(p);
  p.addSection({ title: SEC[4] }); descontos(p); concentracao(p); exportacao(p); rentabilidade(p);
  p.addSection({ title: SEC[5] }); riscos(p); oportunidades(p); arvore(p);
  p.addSection({ title: SEC[6] }); plano(p); painel(p); conclusao(p);
  const arq = path.join(OUT, 'Book_Comercial_Diagnostico_Catupiry.pptx');
  await p.writeFile({ fileName: arq });
  await applyTheme(arq, THEME);
  console.log('ok', arq);
}
main().catch(e => { console.error(e); process.exit(1); });
