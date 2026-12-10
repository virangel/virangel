// ================= Relatório executivo: síntese do painel =================
const DXR = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/dna.json'), 'utf8'));
const SEC = 'Relatório';
const ST = SO.tot, SGIRO = ST.t / SO.si_tot;
const lista = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0];
const RKV = RK.filter(k => !EHFOOD(k));

function rCapa(p) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: SEC });
  s.addText('DIRETORIA COMERCIAL  |  RELATÓRIO EXECUTIVO', { x: 0.8, y: 2.7, w: 7.4, h: 0.35, fontSize: 11, bold: true, color: H.gold, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('Estrutura comercial: síntese para decisão', { placeholder: 'title' });
  s.addText('Estrutura atual e proposta, DNA Distribuidor, clientes, produtividade, sell out e leitura comercial em uma página por tema', { placeholder: 'body' });
  [[fT(TOT.t), 'volume no período'], [fMi(TOT.rs), 'receita líquida'], [fMi(TOT.mc), 'margem de contribuição'], [fP(TOT_MC) + '  |  ' + fK(TOT_KG).replace('/kg', ''), 'margem em % e por kg']].forEach((k, i) => {
    const x = 0.8 + i * 1.9;
    s.addText(k[0], { x, y: 5.5, w: 1.85, h: 0.45, fit: 'shrink', fontSize: 15, bold: true, fontFace: 'Montserrat', color: 'FFFFFF', margin: 0, isTextBox: true });
    s.addText(k[1], { x, y: 5.95, w: 1.8, h: 0.3, fontSize: 10, color: H.gold, margin: 0, isTextBox: true });
  });
  s.addText('Base: notas fiscais de janeiro a novembro de 2026  |  Margem: resultados por gerência, outubro de 2026', { x: 0.8, y: 6.75, w: 7.4, h: 0.45, fontSize: 9, color: H.gold, margin: 0, isTextBox: true });
}

function rResumo(p) {
  const ka = mov('Key Account', 'SPC'), sul = mov('Sul', 'Sul'), fs_ = mov('Food Brasil', 'Food Service');
  const s = conteudo(p, SEC, 'Resumo executivo', 'A proposta organiza a carteira por território e por DNA, sem mudar o volume; o ganho depende de execução');
  const itens = [
    ['Estrutura', `Sete gerências e 26 equipes passam a seis regionais territoriais e um Food Service. A base é a mesma: ${fT(TOT.t)}, ${fMi(TOT.rs)} e ${fP(TOT_MC)} de margem (${fMa(TOT.mc)}).`],
    ['Food Service', `Soma a Food Brasil (${fT(fs_.a.t)}) e ${fT(fs_.tEnt)} de indiretos DNA Food: ${fT(fs_.d.t)}, ${fP(fs_.d.t / TOT.t, 0)} do volume, com ${fK(rkg(fs_.d))}, a maior margem por quilo, e ${fMa(fs_.d.mc)} de margem (antes, ${fMa(fs_.a.mc)}).`],
    ['Ponto crítico', `SPC fica com a maior carteira do varejo (${fT(ka.d.t)}) e a menor margem (${fP(pmc(ka.d))}, ${fMa(ka.d.mc)}), porque recebe as Key Accounts Nacionais entregues nos centros de distribuição de São Paulo.`],
    ['Equilíbrio', `Entre as unidades de varejo, a distância entre a maior e a menor passa de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x. Sul cede ${fP(sul.tSai / sul.a.t, 0)} da carteira ao Food Service.`],
    ['Sell out', `Os distribuidores venderam ${fT(ST.t)} a ${nf(ST.pdv)} PDVs, ${nf(ST.pdv / SO.dir.Todas, 0)} vezes a base direta, com giro de ${fP(SGIRO, 0)}. A positivação desses PDVs é de ${fP(ST.tx, 0)}, contra ${fP(SO.dirtx.Todas, 0)} na venda direta.`],
    ['Mercado', 'Volume de outubro 15,6% acima de outubro de 2025, mas set a nov caiu 1,5% contra jun a ago. Os PDVs perdidos (324 t por mês) superam os novos (201 t por mês).'],
  ];
  itens.forEach((it, i) => {
    const y = 1.6 + i * 0.86;
    s.addShape(p.ShapeType.rect, { x: 0.6, y, w: 0.09, h: 0.74, fill: { color: i === 2 ? H.red : H.navy }, line: { color: i === 2 ? H.red : H.navy, width: 0 }, objectName: 'marca ' + it[0] });
    s.addText(it[0], { x: 0.85, y, w: 2.3, h: 0.74, fontSize: 14.5, bold: true, fontFace: 'Montserrat', color: i === 2 ? H.red : H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: 3.2, y, w: 9.5, h: 0.74, fontSize: 12.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addNotes('Uma frase por tema. O detalhe de cada tema está nas páginas seguintes e no painel.');
}

function rOrganograma(p) {
  const s = conteudo(p, SEC, 'Estrutura antes e depois', 'Cada gerência de hoje e a unidade nova que herda a maior parte da sua carteira');
  const bloco = (keys, U, nomeF, y, rot, cor) => {
    s.addText(rot, { x: 0.6, y, w: 12, h: 0.32, fontSize: 12, bold: true, color: cor, margin: 0, isTextBox: true });
    const gap = 0.08, cw = (12.1 - 6 * gap) / 7;
    keys.forEach((k, i) => {
      const u = U(k), x = 0.6 + i * (cw + gap), food = EHFOOD(k);
      s.addShape(p.ShapeType.roundRect, { x, y: y + 0.4, w: cw, h: 1.45, rectRadius: 0.06, fill: { color: food ? H.navy : H.cream }, line: { color: H.navy, width: 1 }, objectName: rot + ' ' + k });
      s.addText([
        { text: nomeF(k), options: { bold: true, fontSize: 11, color: food ? 'FFFFFF' : H.navy, breakLine: true, fontFace: 'Montserrat' } },
        { text: fT(u.t), options: { bold: true, fontSize: 11.5, color: food ? 'FFFFFF' : H.ink, breakLine: true } },
        { text: 'MC ' + fMa(u.mc), options: { fontSize: 9.5, bold: true, color: food ? H.gold : H.ink, breakLine: true } },
        { text: fP(pmc(u)) + '  |  ' + fK(rkg(u)), options: { fontSize: 9, color: food ? H.gold : H.mute } },
      ], { x: x + 0.05, y: y + 0.45, w: cw - 0.1, h: 1.35, align: 'center', valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
    });
  };
  bloco(PAR.map(x => x[0]), k => D.G[k], k => k, 1.55, 'HOJE  |  7 gerências, 26 equipes', H.steel);
  bloco(PAR.map(x => x[1]), k => D.R[k], CURTO, 3.95, 'PROPOSTA  |  6 regionais e Food Service', H.navy);
  PAR.forEach((x, i) => {
    const cw = (12.1 - 6 * 0.08) / 7, cx = 0.6 + i * (cw + 0.08) + cw / 2;
    s.addShape(p.ShapeType.line, { x: cx, y: 3.45, w: 0, h: 0.45, line: { color: H.gold, width: 1.5, endArrowType: 'triangle' } });
  });
  s.addText('SP e Key Account se dividem entre SPC e SPI; o pareamento segue o maior destino da carteira. Em destaque, as unidades de Food.', { x: 0.6, y: 6.45, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function rPorEquipe(p) {
  const dm = PAR.map(([g, r]) => ({ r, v: pmc(D.R[r]) - pmc(D.G[g]) }));
  const cai = dm.filter(x => x.v < -0.01).sort((a, b) => a.v - b.v).map(x => CURTO(x.r));
  const s = conteudo(p, SEC, 'Antes e depois por equipe', `${lista(cai)} perdem mais de 1 ponto de margem ao ceder ao Food Service os clientes de margem alta`);
  const rows = PAR.map(([g, r]) => {
    const m = mov(g, r), a = m.a, d = m.d, pior = pmc(d) < pmc(a) - 0.0005;
    return [{ text: `${g} para ${CURTO(r)}`, options: { bold: true } }, nf(a.t), nf(m.tSai), nf(m.tEnt), { text: nf(d.t), options: { bold: true } }, fVar(a.t, d.t), nf(a.mc / 1e6, 1), { text: nf(d.mc / 1e6, 1), options: { bold: true } }, fP(pmc(a)), { text: fP(pmc(d)), options: { bold: true, color: pmc(d) < TOT_MC ? H.red : H.navy } }, { text: fPP(pmc(a), pmc(d)), options: { color: pior ? H.red : H.ink } }, nf(rkg(a), 2), { text: nf(rkg(d), 2), options: { bold: true } }];
  });
  rows.push(['Empresa', nf(TOT.t), '', '', nf(TOT.t), '0%', nf(TOT.mc / 1e6, 1), nf(TOT.mc / 1e6, 1), fP(TOT_MC), fP(TOT_MC), '0,0 p.p.', nf(TOT_KG, 2), nf(TOT_KG, 2)].map((c, i) => ({ text: c, options: { bold: true, color: i ? H.ink : H.navy, fill: { color: H.cream } } })));
  tabela(p, s, ['Equipe', 'Antes (t)', 'Sai (t)', 'Entra (t)', 'Depois (t)', 'Var. vol.', 'MC antes (R$ mi)', 'MC depois (R$ mi)', '% MC antes', '% MC depois', 'Var. MC', 'R$/kg antes', 'R$/kg depois'], rows, 0.6, 1.65, 12.1, [2.1, 0.85, 0.75, 0.75, 0.85, 0.75, 0.9, 0.9, 0.85, 0.85, 0.8, 0.85, 0.9], { fs: 10, rowH: 0.47 });
  s.addText('Sai: volume que vai para outras unidades. Entra: volume que chega de outras gerências. MC: margem de contribuição em reais e em % da receita. Em vermelho: margem abaixo da média da empresa ou em queda.', { x: 0.6, y: 6.15, w: 12.1, h: 0.4, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function rMatriz(p) {
  const s = conteudo(p, SEC, 'Migração de volume', 'Food Brasil vai inteira para o Food Service; SP e Key Account se dividem entre SPC e SPI');
  const cols = RK;
  const max = Math.max(...GK.flatMap(g => cols.map(r => (MAT[g][r] || {}).t || 0)));
  const rows = GK.map(g => [{ text: NOME_G(g), options: { bold: true } }, ...cols.map(r => {
    const v = (MAT[g][r] || {}).t || 0; if (v < 1) return { text: '', options: {} };
    const f = v / max; const fill = f > 0.5 ? H.navy : f > 0.2 ? H.steel : f > 0.05 ? 'EBD3B5' : H.soft;
    return { text: nf(v), options: { fill: { color: fill }, color: f > 0.2 ? 'FFFFFF' : H.ink, bold: f > 0.2 } };
  }), { text: nf(D.G[g].t), options: { bold: true } }]);
  rows.push([{ text: 'Total', options: { bold: true, color: H.navy } }, ...cols.map(r => ({ text: nf(D.R[r].t), options: { bold: true } })), { text: nf(TOT.t), options: { bold: true } }].map(c => ({ text: c.text, options: Object.assign({ fill: { color: H.cream } }, c.options) })));
  rows.push([{ text: 'MC depois (R$ mi)', options: { bold: true, color: H.navy } }, ...cols.map(r => ({ text: nf(D.R[r].mc / 1e6, 1), options: { bold: true } })), { text: nf(TOT.mc / 1e6, 1), options: { bold: true } }]);
  rows.push([{ text: '% MC depois', options: { bold: true, color: H.navy } }, ...cols.map(r => ({ text: fP(pmc(D.R[r])), options: { color: pmc(D.R[r]) < TOT_MC ? H.red : H.ink, bold: true } })), { text: fP(TOT_MC), options: { bold: true } }]);
  tabela(p, s, ['Gerência atual', ...cols.map(r => CURTO(r).replace('Centro Oeste + MG', 'CO + MG')), 'Total'], rows, 0.6, 1.65, 12.1, [2.3, ...cols.map(() => 1.2), 1.4], { fs: 11, rowH: 0.42 });
  s.addText('Volume em toneladas, janeiro a novembro de 2026. Quanto mais escura a célula, maior o volume que migra.', { x: 0.6, y: 6.3, w: 12.1, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function rDNA(p) {
  const T = DXR.dna, df = T['DNA Food'], dv = T['DNA Varejo'];
  const ind = { t: df.t + dv.t };
  const s = conteudo(p, SEC, 'DNA Distribuidor', `${fT(df.t)} de indiretos DNA Food passam ao Food Service com ${fK(rkg(df))}; o DNA Varejo fica nas regionais`);
  const cards = [
    [fT(ind.t), 'Indiretos', `${fP(ind.t / TOT.t, 0)} do volume da empresa`],
    [fT(df.t), 'DNA Food', `${fMa(df.mc)} de MC, ${fP(pmc(df))}, ${fK(rkg(df))}`],
    [fT(dv.t), 'DNA Varejo', `${fMa(dv.mc)} de MC, ${fP(pmc(dv))}, ${fK(rkg(dv))}`],
    ['2.393 t', 'Fronteira de 60% a 80%', '23 clientes para revisar'],
  ];
  cards.forEach((c, i) => card(p, s, 0.6 + i * 3.06, 1.65, 2.9, 1.35, c[0], c[1], c[2], { size: 22, dark: i === 1 }));
  s.addText('Regra: o cliente indireto com pelo menos 80% do faturamento em produtos Food é DNA Food e passa ao Food Service.', { x: 0.6, y: 3.15, w: 12.1, h: 0.3, fontSize: 11, color: H.ink, margin: 0, isTextBox: true });
  const C = [
    ['Hoje: 7 gerências', 12773, 7.21, 6398, 3043, 2.1, 0.111],
    ['Proposta sem DNA', 12773, 7.21, 6126, 2321, 2.6, 0.110],
    ['Proposta com DNA', 15659, 7.45, 6077, 1938, 3.1, 0.109],
  ];
  const rows = C.map((c, i) => [{ text: c[0], options: { bold: true, color: i === 2 ? H.navy : H.ink } }, nf(c[1]), nf(c[1] * c[2] / 1000, 1), 'R$ ' + nf(c[2], 2), nf(c[3]), nf(c[4]), { text: nf(c[5], 1) + 'x', options: { bold: true, color: i === 2 ? H.red : H.ink } }, fP(c[6])]);
  tabela(p, s, ['Cenário', 'Food (t)', 'Food MC (R$ mi)', 'Food R$/kg', 'Maior varejo (t)', 'Menor varejo (t)', 'Maior / menor', 'Menor % MC'], rows, 0.6, 3.6, 12.1, [2.6, 1.1, 1.45, 1.3, 1.5, 1.5, 1.3, 1.35], { fs: 12, rowH: 0.45 });
  s.addText((() => { const su = mov('Sul', 'Sul'); return `Sul é a regional mais afetada: ${fT(1221)} (28% do volume) vão para o Food Service; a margem cai de R$ 6,47 para R$ 5,81 por kg e, em valor absoluto, de ${fMa(su.a.mc)} para ${fMa(su.d.mc)}.`; })(), { x: 0.6, y: 5.6, w: 12.1, h: 0.5, fontSize: 12, bold: true, color: H.red, margin: 0, isTextBox: true });
}

function rCanais(p) {
  const G = ['RKA', 'Distribuidores', 'Cash & Carry Nacional', 'Cash & Carry Regional', 'Key Accounts Nacionais', 'Rota Food Service'];
  const keys = RK;
  const val = (u, c) => (u.canais.find(x => x.CanalNovo === c) || { t: 0 }).t;
  const outros = u => u.canais.filter(c => !G.includes(c.CanalNovo)).reduce((s_, c) => s_ + c.t, 0);
  const series = G.map(c => ({ name: CANAL(c), labels: keys.map(CURTO), values: keys.map(k => Math.round(val(D.R[k], c))) }));
  series.push({ name: 'Outros', labels: keys.map(CURTO), values: keys.map(k => Math.round(outros(D.R[k]))) });
  const s = conteudo(p, SEC, 'Canais na estrutura proposta', 'Nas regionais pesam RKA, Distribuidores e Cash & Carry; no Food Service, Distribuidores e Rota Food Service');
  s.addChart(p.ChartType.bar, series, {
    x: 0.45, y: 1.55, w: 8.3, h: 5.0, barDir: 'bar', barGrouping: 'stacked', barGapWidthPct: 45,
    chartColors: [H.navy, H.steel, H.gold, 'E7C7B0', H.red, H.wine, 'BFB3AC'],
    showValue: false, catAxisLabelFontSize: 11, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', catAxisLineShow: false,
    valAxisLabelFontSize: 9, valAxisLabelColor: H.mute, valAxisLabelFormatCode: '#,##0', valGridLine: { color: H.grid, size: 0.5 }, catGridLine: { style: 'none' },
    showLegend: true, legendPos: 'b', legendFontSize: 10, legendFontFace: '+mn-lt', legendColor: H.ink,
    showTitle: true, title: 'Volume por canal (t)', titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: 'canais por unidade',
  });
  const kaT = RK.reduce((s_, r) => s_ + val(D.R[r], 'Key Accounts Nacionais'), 0), kaS = D.R.SPC.canais.find(c => c.CanalNovo === 'Key Accounts Nacionais');
  const outR = RKV.reduce((s_, k) => s_ + outros(D.R[k]) + val(D.R[k], 'Rota Food Service'), 0), totR = RKV.reduce((s_, k) => s_ + D.R[k].t, 0);
  const notas = [
    ['Key Accounts Nacionais', `${fP(kaS.t / kaT, 0)} do volume do canal cai em SPC, com margem de ${fP(pmc(kaS))} (${fMa(kaS.mc)}) nessa carteira.`],
    ['Fora dos cinco canais', `${fT(outR)} nas regionais (${fP(outR / totR, 1)}). O Atacado é a maior parte: decidir se vira canal ou entra em Distribuidores.`],
    ['Food Service', `Distribuidores (${fT(val(D.R['Food Service'], 'Distribuidores'))}) e Rota Food Service (${fT(val(D.R['Food Service'], 'Rota Food Service'))}): outra lógica de canal e metas próprias.`],
  ];
  notas.forEach((n, i) => {
    const y = 1.65 + i * 1.6;
    s.addShape(p.ShapeType.roundRect, { x: 9.0, y, w: 3.75, h: 1.45, rectRadius: 0.07, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'nota ' + n[0] });
    s.addText([{ text: n[0], options: { bold: true, color: H.navy, breakLine: true, fontSize: 12 } }, { text: n[1], options: { fontSize: 11, color: H.ink } }], { x: 9.15, y: y + 0.08, w: 3.45, h: 1.3, valign: 'top', margin: 0, isTextBox: true, fit: 'shrink' });
  });
}

function rClientes(p) {
  const kc = RK.slice().sort((a, b) => D.R[b].top10share - D.R[a].top10share);
  const s = conteudo(p, SEC, 'Clientes e concentração', `Os 20 maiores clientes somam 30,9% do volume; em ${CURTO(kc[0])} e ${CURTO(kc[1])}, os 10 maiores passam de ${fP(D.R[kc[1]].top10share, 0)}`);
  [['6.020', 'Clientes (redes)'], ['8.852', 'Pontos de entrega'], ['30,9%', 'Volume dos 20 maiores'], ['21%', 'Receita nos 10 maiores']].forEach((c, i) => card(p, s, 0.6 + i * 3.06, 1.6, 2.9, 1.15, c[0], c[1], null, { size: 24 }));
  const keys = RK.slice().sort((a, b) => D.R[b].top10share - D.R[a].top10share);
  s.addChart(p.ChartType.bar, [{ name: 'Peso dos 10 maiores', labels: keys.map(CURTO), values: keys.map(k => +(D.R[k].top10share * 100).toFixed(1)) }], {
    x: 0.45, y: 2.95, w: 6.4, h: 3.7, barDir: 'bar', barGapWidthPct: 45, chartColors: [H.navy],
    showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0"%"', dataLabelFontSize: 10, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10.5, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' }, showLegend: false,
    showTitle: true, title: 'Volume dos 10 maiores clientes de cada unidade', titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: 'concentracao por unidade',
  });
  const rows = RK.map(k => { const u = D.R[k]; return [{ text: CURTO(k), options: { bold: true } }, nf(u.cli), nf(u.pdv), nf(u.t / u.cli, 1), { text: clean(u.top[0].Cliente).slice(0, 26), options: { align: 'left' } }]; });
  tabela(p, s, ['Unidade', 'Clientes', 'PDVs', 't por cliente', 'Maior cliente'], rows, 7.05, 3.0, 5.7, [1.45, 0.8, 0.75, 0.9, 1.8], { fs: 10, rowH: 0.42, left: [4] });
}

function rProdutividade(p) {
  const keys = RK;
  const s = conteudo(p, SEC, 'Produtividade', `Empresa com ${fP(PT.tx, 0)} de positivação e ${nf(PT.freq, 1)} pedidos por PDV ao mês; os pedidos ficaram maiores e menos frequentes`);
  const ind = [['Positivação', u => u.tx, v => fP(v, 0)], ['Pedidos por PDV ao mês', u => u.freq, v => nf(v, 1)], ['Itens por PDV ao mês', u => u.ipm, v => nf(v, 1)], ['Meses com compra', u => u.mes, v => nf(v, 1)], ['kg por item', u => u.vkg, v => nf(v, 0)], ['R$ por item', u => u.vrs, v => nf(v, 0)]];
  const rows = keys.map(k => { const pr = D.R[k].prod; return [{ text: CURTO(k), options: { bold: true } }, ...ind.map(([, f, fm]) => { const v = f(pr), t = f(PT); return { text: fm(v), options: { color: v < t * 0.95 ? H.red : H.ink, bold: v < t * 0.95 } }; })]; });
  rows.push([{ text: 'Empresa', options: { bold: true, color: H.navy } }, ...ind.map(([, f, fm]) => ({ text: fm(f(PT)), options: { bold: true } }))].map(c => ({ text: c.text, options: Object.assign({ fill: { color: H.cream } }, c.options) })));
  tabela(p, s, ['Unidade', ...ind.map(x => x[0])], rows, 0.6, 1.65, 7.9, [2.0, 1.0, 1.05, 1.05, 0.95, 0.85, 1.0], { fs: 10.5, rowH: 0.45 });
  s.addText('Em vermelho: mais de 5% abaixo da média da empresa.', { x: 0.6, y: 5.8, w: 7.9, h: 0.3, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
  [['3,05 › 2,87', 'Pedidos por PDV ao mês', 'jun a ago contra set a nov: -5,9%'], ['190 › 203 kg', 'Quilos por pedido', 'mesmo período: +6,5%'], ['-123 t/mês', 'Saldo de PDVs', 'novos 201 t contra perdidos 324 t']].forEach((c, i) => card(p, s, 8.85, 1.65 + i * 1.55, 3.9, 1.4, c[0], c[1], c[2], { size: 22, dark: i === 2 }));
}

function rLeitura(p) {
  const s = conteudo(p, SEC, 'Leitura comercial', 'Oito perguntas do negócio: duas não têm resposta com as bases atuais (meta e atendimento)');
  const L = [
    ['Receita e volume', 'Out/26 contra out/25: volume +15,6% e receita bruta +19,3%. Set a nov contra jun a ago: volume -1,5%. Sem orçamento na base, não há leitura contra meta.', 1],
    ['Margem', 'Distribuidores gera R$ 101,8 mi de margem (41%). Maior descompasso: WM (WMART-SAMS) Sudeste, 1.162 t a R$ 0,57/kg, cerca de R$ 0,7 mi de margem.'],
    ['Preço por kg', 'De R$ 33,20 para R$ 32,86/kg: metade preço no mesmo SKU, metade mix. Descontos de 5,1% da receita bruta em outubro.'],
    ['Clientes ativos', '9.055 PDVs compraram no ano e 1.633 estão fora do ciclo habitual. Os novos (201 t/mês) não compensam os perdidos (324 t/mês).'],
    ['Frequência', 'Pedidos por PDV ao mês caíram 5,9% e o pedido cresceu 6,5% em quilos. O tema é negociação e mix por pedido.'],
    ['Penetração', 'Muçarela em pizzaria: 1.062 pizzarias clientes não compram, potencial de 25,2 t por mês.'],
    ['Concentração', 'Os 10 maiores clientes têm 21% da receita e 20% da margem, entre 6.247 clientes.'],
    ['Atendimento', 'Não mensurável: a base só traz o faturado. Devoluções de 1.182 t e R$ 41,0 mi (2,9% do faturamento).', 1],
  ];
  L.forEach((it, i) => {
    const c = i % 4, rr = Math.floor(i / 4), x = 0.6 + c * 3.06, y = 1.6 + rr * 2.5, w = 2.92, h = 2.35, gap = !!it[2];
    s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.07, fill: { color: gap ? 'FFFFFF' : H.cream }, line: { color: gap ? H.red : H.cream, width: 1 }, objectName: 'leitura ' + it[0] });
    s.addText(String(i + 1), { x: x + 0.18, y: y + 0.15, w: 0.45, h: 0.45, fontSize: 20, bold: true, fontFace: 'Montserrat', color: gap ? H.red : H.steel, margin: 0, isTextBox: true });
    s.addText(it[0], { x: x + 0.6, y: y + 0.15, w: w - 0.75, h: 0.45, fontSize: 12.5, bold: true, fontFace: 'Montserrat', color: H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: x + 0.18, y: y + 0.7, w: w - 0.36, h: h - 0.85, fontSize: 12, color: H.ink, valign: 'top', margin: 0, isTextBox: true, fit: 'shrink' });
  });
  s.addText('Contorno vermelho: pergunta sem resposta completa por falta de dado (orçamento e carteira de pedidos).', { x: 0.6, y: 6.62, w: 12.1, h: 0.28, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function rAtencao(p) {
  const s = conteudo(p, SEC, 'Pontos de atenção', 'Quatro riscos para tratar antes de fechar o desenho');
  const ka = D.R.SPC.canais.find(c => c.CanalNovo === 'Key Accounts Nacionais');
  const L = [
    ['Key Accounts Nacionais por endereço', `SPC recebe ${fT(ka.t)} de contas que ela não negocia, entregues nos centros de distribuição de São Paulo. Alternativa: gestor de contas nacional e execução em loja pela regional.`],
    ['Regionais desequilibradas', `SPC com ${fT(D.R.SPC.t)} e Centro Oeste + MG com ${fT(D.R['Centro Oeste + MG'].t)} (${nf(RAT_R, 1)}x). Sem as Key Accounts Nacionais, SPC cai para 4.447 t, perto de SPI e Rio de Janeiro.`],
    ['Atacado sem canal definido', '352 t de Atacado ficam nas regionais, com margem de R$ 5,15/kg, R$ 1,8 mi no período. Decidir se vira um sexto canal ou entra em Distribuidores ou Cash & Carry Regional.'],
    ['Margem é estimativa', 'A base de resultados cobre só outubro de 2026; o R$/kg de outubro foi aplicado a todos os meses. Variações de preço, desconto e custo no ano não estão capturadas.'],
  ];
  L.forEach((it, i) => {
    const y = 1.6 + i * 1.22;
    s.addShape(p.ShapeType.roundRect, { x: 0.6, y, w: 12.1, h: 1.08, rectRadius: 0.06, fill: { color: i === 0 ? H.navy : H.cream }, line: { color: i === 0 ? H.navy : H.cream }, objectName: 'risco ' + (i + 1) });
    s.addText(it[0], { x: 0.85, y, w: 3.4, h: 1.08, fontSize: 14, bold: true, fontFace: 'Montserrat', color: i === 0 ? 'FFFFFF' : H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: 4.4, y, w: 8.1, h: 1.08, fontSize: 12, color: i === 0 ? H.cream : H.ink, valign: 'middle', margin: 0, isTextBox: true });
  });
}

function rDecisoes(p) {
  const s = conteudo(p, SEC, 'Decisões e próximos passos', 'O que precisa ser aprovado para a virada da estrutura');
  const fs_ = mov('Food Brasil', 'Food Service');
  const L = [
    ['Contas nacionais', 'Manter Key Accounts Nacionais e Cash & Carry Nacional com gestão nacional, ou deixar em SPC com meta de margem.'],
    ['DNA Food', `Aprovar a passagem de ${fT(fs_.tEnt)} de indiretos ao Food Service, revisando pelo sell out a fronteira de 60% a 80% e os grupos que vendem mais para food do que o DNA indica.`],
    ['Metas', 'Recalibrar metas por regional e canal sobre a nova base, antes da virada, para Sul e Centro Oeste + MG.'],
    ['Dados', 'Carregar orçamento e carteira de pedidos para medir meta e atendimento, e a margem de todos os meses.'],
    ['Transição', 'Data de corte das carteiras, comunicação aos clientes que mudam de atendimento e acompanhamento lado a lado.'],
  ];
  L.forEach((it, i) => {
    const x = 0.6 + i * 2.45, w = 2.3;
    s.addShape(p.ShapeType.roundRect, { x, y: 1.65, w, h: 4.6, rectRadius: 0.08, fill: { color: i === 0 ? H.navy : H.cream }, line: { color: i === 0 ? H.navy : H.cream }, objectName: 'decisao ' + (i + 1) });
    s.addText(String(i + 1).padStart(2, '0'), { x: x + 0.2, y: 1.85, w: 1.2, h: 0.65, fontSize: 30, bold: true, fontFace: 'Montserrat', color: i === 0 ? H.gold : H.red, margin: 0, isTextBox: true });
    s.addText(it[0], { x: x + 0.2, y: 2.6, w: w - 0.4, h: 0.5, fontSize: 15, bold: true, fontFace: 'Montserrat', color: i === 0 ? 'FFFFFF' : H.navy, margin: 0, isTextBox: true });
    s.addText(it[1], { x: x + 0.2, y: 3.2, w: w - 0.4, h: 2.85, fontSize: 12, color: i === 0 ? H.cream : H.ink, valign: 'top', margin: 0, isTextBox: true });
  });
  s.addText('Premissas: notas fiscais de janeiro a novembro de 2026, sem Diversos e Exportação; margem pelo R$/kg de outubro por carteira e produto; cliente é o grupo econômico.', { x: 0.6, y: 6.4, w: 12.1, h: 0.4, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}


function rSellOut(p) {
  const L = ['SPC', 'SPI', 'NONE', 'Rio de Janeiro', 'Sul', 'Centro Oeste + MG'];
  const tv = L.reduce((o, k) => ({ pdv: o.pdv + SO.R[k].pdv, dir: o.dir + SO.dir[k], t: o.t + SO.R[k].t, v: o.v + SO.R[k].varejo }), { pdv: 0, dir: 0, t: 0, v: 0 });
  const s = conteudo(p, SEC, 'Varejo indireto: sell out dos distribuidores', `Os distribuidores levam a Catupiry a ${nf(tv.pdv)} PDVs nas regionais, ${nf(tv.pdv / tv.dir, 0)} vezes a base direta, mas só ${fP(ST.tx, 0)} compram em cada mês`);
  [[fT(ST.t), 'Sell out, jan a nov', `${nf(ST.dist)} distribuidores`], [nf(ST.pdv), 'PDVs atendidos', `${fP(ST.varejo / ST.t, 0)} do volume em varejo`], [fP(SGIRO, 0), 'Giro', `sell in de ${fT(SO.si_tot)}`], [fP(ST.tx, 0), 'Positivação mensal', `venda direta: ${fP(SO.dirtx.Todas, 0)}`]].forEach((c, i) => card(p, s, 0.6 + i * 3.06, 1.6, 2.9, 1.25, c[0], c[1], c[2], { size: 22, dark: i === 3 }));
  const rows = L.map(k => { const o = SO.R[k], d = SO.dir[k]; return [{ text: CURTO(k), options: { bold: true } }, nf(d), nf(o.pdv), { text: nf(o.pdv / d, 1) + 'x', options: { bold: true, color: H.navy } }, fP(SO.dirtx[k], 0), { text: fP(o.tx, 0), options: { color: o.tx < ST.tx * 0.95 ? H.red : H.ink, bold: o.tx < ST.tx * 0.95 } }, nf(o.kgpdv, 1), nf(o.sku, 1), nf(o.t), fP(o.t / o.si, 0), fP(o.varejo / o.t, 0)]; });
  const F = SO.R['Food Service'];
  rows.push([{ text: 'Food Service', options: { bold: true } }, nf(SO.dir['Food Service']), nf(F.pdv), nf(F.pdv / SO.dir['Food Service'], 1) + 'x', fP(SO.dirtx['Food Service'], 0), { text: fP(F.tx, 0), options: { color: H.red, bold: true } }, nf(F.kgpdv, 1), nf(F.sku, 1), nf(F.t), fP(F.t / F.si, 0), fP(F.varejo / F.t, 0)].map(c => typeof c === 'object' ? { text: c.text, options: Object.assign({ fill: { color: H.cream } }, c.options) } : { text: c, options: { fill: { color: H.cream } } }));
  tabela(p, s, ['Unidade', 'PDVs diretos', 'PDVs via distrib.', 'Indireto / direto', 'Positiv. direta', 'Positiv. via distrib.', 'kg por PDV no mês', 'SKUs por PDV', 'Sell out (t)', 'Giro', '% varejo'], rows, 0.6, 3.05, 12.1, [1.9, 1.0, 1.1, 1.1, 1.0, 1.15, 1.1, 0.95, 1.0, 0.8, 1.0], { fs: 10.5, rowH: 0.4 });
  s.addText('Giro: sell out sobre sell in dos mesmos distribuidores. Positivação: PDVs com compra no mês sobre os PDVs com compra no período. Sem valor em reais para os grupos Segalas.', { x: 0.6, y: 6.45, w: 12.1, h: 0.35, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function rDNASellOut(p) {
  const F = SO.dna['DNA Food'], V = SO.dna['DNA Varejo'];
  const dv = SO.grp.filter(g => (g.dna === 'DNA Varejo' && g.fpdv >= 0.5) || (g.dna === 'DNA Food' && g.fpdv < 0.5 && g.t >= 5));
  const s = conteudo(p, SEC, 'DNA conferido pelo sell out', `O sell out confirma o critério: DNA Food vende ${fP(F.food / F.t, 0)} a PDVs de food service, DNA Varejo ${fP(V.food / V.t, 0)}; ${dv.length} grupos divergem`);
  [[fP(F.food / F.t, 0), 'DNA Food em PDV food', `${nf(F.dist)} distribuidores, ${fT(F.t)} de sell out`], [fP(V.food / V.t, 0), 'DNA Varejo em PDV food', `${nf(V.dist)} distribuidores, ${fT(V.t)} de sell out`]].forEach((c, i) => card(p, s, 0.6, 1.6 + i * 1.55, 3.6, 1.4, c[0], c[1], c[2], { size: 28, dark: i === 0 }));
  const rows = dv.map(g => [{ text: g.a + (g.n > 1 ? ` (${g.n} filiais)` : ''), options: { bold: true } }, { text: g.R, options: { align: 'left' } }, { text: g.dna, options: { align: 'left' } }, fP(g.fprod, 0), { text: fP(g.fpdv, 0), options: { bold: true, color: H.red } }, nf(g.t), { text: g.dna === 'DNA Varejo' ? 'Avaliar passagem ao Food Service' : 'Avaliar permanência no Food Service', options: { align: 'left' } }]);
  tabela(p, s, ['Grupo', 'Unidade', 'DNA', '% food no produto', '% food no PDV', 'Sell out (t)', 'Sugestão'], rows, 4.45, 1.6, 8.3, [1.85, 1.0, 0.95, 0.95, 0.95, 0.85, 1.75], { fs: 10, rowH: 0.48, left: [1, 2, 6] });
  s.addText('% food no produto: participação de produtos Food no que o distribuidor compra da Catupiry (critério do DNA). % food no PDV: participação de restaurantes, padarias, lanchonetes, pizzarias e demais PDVs de food service no que ele vende.', { x: 4.45, y: 4.9, w: 8.3, h: 0.6, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y: 5.7, w: 12.1, h: 0.75, rectRadius: 0.06, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'leitura dna sell out' });
  const cp = SO.grp.find(g => g.a === 'COPAL');
  s.addText(`O caso que pesa é a COPAL: ${fT(cp.t)} de sell out, ${fP(cp.fpdv, 0)} em food service e ${fP(cp.fprod, 0)} de food no produto, logo abaixo do corte de 80%. Usar o sell out como segundo critério muda a decisão para esse grupo.`, { x: 0.8, y: 5.72, w: 11.7, h: 0.7, fontSize: 11.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
}

async function mainRel() {
  const p = novo('Relatório executivo: estrutura comercial');
  p.addSection({ title: SEC });
  rCapa(p); rResumo(p); rOrganograma(p); rPorEquipe(p); rMatriz(p); rDNA(p); rCanais(p); rClientes(p); rProdutividade(p); rSellOut(p); rDNASellOut(p); rLeitura(p); rAtencao(p); rDecisoes(p);
  p.addSlide({ masterName: 'FIM', sectionTitle: SEC });
  const arq = path.join(OUT, 'Relatorio_Executivo_Estrutura_Comercial.pptx');
  await p.writeFile({ fileName: arq });
  await applyTheme(arq, THEME);
  console.log('ok', arq);
}
mainRel().catch(e => { console.error(e); process.exit(1); });
