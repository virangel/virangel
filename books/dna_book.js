// Seção DNA Distribuidor para os books
const DX = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/dna.json'), 'utf8'));
function secaoDNA(p) {
  const sec = 'DNA Distribuidor';
  const F = DX.dna['DNA Food'], V = DX.dna['DNA Varejo'], I = DX.ind;
  const fr = DX.cli.filter(c => c[9] >= 0.6 && c[9] < 0.8), frt = fr.reduce((a, c) => a + c[5], 0);
  p.addSection({ title: sec });
  const s0 = p.addSlide({ masterName: 'SECAO', sectionTitle: sec });
  s0.addText('DNA Distribuidor', { placeholder: 'title' });
  s0.addText('Indiretos com 80% ou mais do faturamento em Food vão para Food Service; os demais ficam na regional', { placeholder: 'body' });
  [[fT(I.t), 'indiretos', nf(I.cli) + ' clientes'], [fT(F.t), 'DNA Food', nf(F.cli) + ' clientes, vão para FS'], [fP(pmc(F)), 'margem DNA Food', fK(rkg(F))], [fT(V.t), 'DNA Varejo', nf(V.cli) + ' clientes, ficam'], [fP(pmc(V)), 'margem DNA Varejo', fK(rkg(V))]].forEach((c, i) => {
    const x = 0.8 + (i % 3) * 2.5, y = i < 3 ? 3.1 : 4.45;
    s0.addText(c[0], { x, y, w: 2.35, h: 0.6, fontSize: 22, bold: true, fontFace: 'Montserrat', color: 'FFFFFF', margin: 0, isTextBox: true, fit: 'shrink' });
    s0.addText(c[1], { x, y: y + 0.6, w: 2.35, h: 0.3, fontSize: 12, bold: true, color: H.cream, margin: 0, isTextBox: true });
    s0.addText(c[2], { x, y: y + 0.88, w: 2.35, h: 0.3, fontSize: 10, color: H.gold, margin: 0, isTextBox: true });
  });

  // 1. classificação
  let s = conteudo(p, sec, 'DNA Distribuidor  |  Classificação', `${nf(F.cli)} indiretos são DNA Food: ${fT(F.t)} com margem de ${fK(rkg(F))}, contra ${fK(rkg(V))} do DNA Varejo`);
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
    const r = L.map(x => { const d = rkg(x.depois) - rkg(x.antes); return [{ text: x.u, options: { bold: true } }, nf(x.antes.t), fP(pmc(x.antes)), nf(rkg(x.antes), 2), nf(x.varejo.t), { text: nf(x.food.t), options: { bold: true, color: H.red } }, fP(x.food.t / x.antes.t), nf(x.depois.t), fP(pmc(x.depois)), nf(rkg(x.depois), 2), { text: (d >= 0 ? '+' : '') + nf(d, 2), options: { color: d < -0.1 ? H.red : H.ink } }]; });
    r.push([{ text: 'Food Service', options: { bold: true, color: H.red } }, '', '', '', '', { text: nf(F.t), options: { bold: true, color: H.red } }, '', { text: nf(F.t), options: { bold: true } }, { text: fP(pmc(F)), options: { bold: true } }, { text: nf(rkg(F), 2), options: { bold: true } }, '']);
    tabela(p, ss, [nm, 'Antes (t)', '% MC antes', 'R$/kg antes', 'Varejo fica (t)', 'Food sai (t)', '% sai', 'Depois (t)', '% MC depois', 'R$/kg depois', 'Var. R$/kg'], r, 0.6, 1.75, 12.1, [2.0, 1.0, 1.05, 1.05, 1.15, 1.0, 0.8, 1.0, 1.1, 1.1, 0.85], { fs: 11, rowH: 0.45 });
    ss.addText('Antes: unidade com todos os clientes. Depois: sem os indiretos DNA Food, que passam para Food Service. Volume em toneladas, janeiro a novembro de 2026.', { x: 0.6, y: 1.85 + (r.length + 1) * 0.45 + 0.1, w: 12.1, h: 0.4, fontSize: 10, italic: true, color: H.mute, margin: 0, isTextBox: true });
  };
  const sul = DX.R.find(x => x.u === 'Sul');
  mig(DX.R, 'Regional', `Sul perde ${fP(sul.food.t / sul.antes.t, 0)} do volume para Food Service e a margem cai de ${fK(rkg(sul.antes))} para ${fK(rkg(sul.depois))}`, 'DNA Distribuidor  |  Antes e depois nas regionais');
  const gsul = DX.G.slice().sort((a, b) => b.food.t / b.antes.t - a.food.t / a.antes.t);
  mig(DX.G, 'Gerência', `Na estrutura atual, Sul, NE e CENO são as gerências que mais cedem volume para Food Service`, 'DNA Distribuidor  |  Antes e depois nas gerências');

  // 4. matriz com FS
  s = conteudo(p, sec, 'DNA Distribuidor  |  Migração de regionais', 'Com o DNA, a estrutura passa a ter sete unidades; a distância entre a maior e a menor vai a ' + nf(Math.max(...DX.dep.slice(0, 6).map(d => d.t)) / Math.min(...DX.dep.slice(0, 6).map(d => d.t)), 1) + 'x');
  const D7 = ['SPC', 'NONE', 'SPI', 'Rio de Janeiro', 'Sul', 'Centro Oeste + MG', 'Food Service'];
  const G6 = Object.keys(DX.mat);
  const mx = Math.max(...G6.flatMap(g => D7.map(r => (DX.mat[g][r] || {}).t || 0)));
  const sh = (v, fs) => { const a = v / mx; if (v < 0.5) return ['FFFFFF', H.mute]; if (fs) return a > 0.25 ? [H.red, 'FFFFFF'] : ['F6D3D6', H.ink]; if (a > 0.6) return [H.navy, 'FFFFFF']; if (a > 0.25) return [H.steel, 'FFFFFF']; return ['F1E3D0', H.ink]; };
  const mr = G6.map(g => { let tt = 0; return [{ text: NOME_G(g), options: { bold: true } }, ...D7.map(r => { const v = (DX.mat[g][r] || {}).t || 0; tt += v; const [f, c] = sh(v, r === 'Food Service'); return { text: v >= 0.5 ? nf(v) : '', options: { fill: { color: f }, color: c, align: 'center' } }; }), { text: nf(tt), options: { bold: true } }]; });
  mr.push([{ text: 'Total depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: nf(d.t), options: { bold: true, align: 'center' } })), { text: nf(TOT.t), options: { bold: true } }]);
  mr.push([{ text: '% MC depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: fP(pmc(d)), options: { align: 'center', color: pmc(d) < TOT_MC ? H.red : H.ink } })), fP(TOT_MC)]);
  mr.push([{ text: 'R$/kg depois', options: { bold: true } }, ...DX.dep.map(d => ({ text: nf(rkg(d), 2), options: { align: 'center' } })), nf(TOT_KG, 2)]);
  tabela(p, s, ['Gerência atual', 'SPC', 'NONE', 'SPI', 'Rio de Janeiro', 'Sul', 'CO + MG', 'Food Service', 'Total'], mr, 0.6, 1.75, 12.1, [2.2, 1.15, 1.15, 1.15, 1.35, 1.15, 1.15, 1.4, 1.4], { fs: 11.5, rowH: 0.43 });
  s.addText('Volume em toneladas. Cada linha mostra para onde vai o volume de uma gerência atual, já com os indiretos DNA Food em Food Service.', { x: 0.6, y: 6.5, w: 12.1, h: 0.3, fontSize: 10, italic: true, color: H.mute, margin: 0, isTextBox: true });

  // 5. Food Service recebe
  s = conteudo(p, sec, 'DNA Distribuidor  |  Food Service', `Food Service recebe ${fT(F.t)} e ${fMi(F.rs)}, com a maior margem da estrutura: ${fP(pmc(F))} (${fK(rkg(F))})`);
  const pr = DX.FS.porR.slice().sort((a, b) => b.t - a.t);
  barras(p, s, pr.map(x => x.u), pr.map(x => Math.round(x.t)), 0.4, 1.65, 4.6, 4.6, { colors: [H.red], title: 'Origem por regional (t)', objectName: 'food service por regional' });
  const top = DX.cli.filter(c => c[11] === 'DNA Food').slice(0, 10);
  const tr = top.map((c, i) => [{ text: `${i + 1}. ${clean(c[0])}`, options: { bold: i < 3 } }, { text: c[1].charAt(0) + c[1].slice(1).toLowerCase(), options: { align: 'left' } }, { text: c[2], options: { align: 'left' } }, nf(c[5]), fP(c[6] ? c[7] / c[6] : 0), nf(c[5] ? c[7] / (c[5] * 1000) : 0, 2), fP(c[9], 0)]);
  tabela(p, s, ['Maiores clientes DNA Food', 'Subcanal', 'Regional', 'Volume (t)', '% MC', 'R$/kg', '% Food'], tr, 5.2, 1.75, 7.55, [2.5, 1.35, 1.1, 0.75, 0.65, 0.6, 0.6], { fs: 10, rowH: 0.39, left: [1, 2] });

  // 6. pontos de atenção
  const brd = DX.cli.filter(c => c[9] >= 0.7 && c[9] < 0.8).sort((a, b) => b[5] - a[5]).slice(0, 2);
  const dfv = gs('DISTRIBUIDOR FOOD', 'DNA Varejo');
  const pts = [
    ['Regional Sul', `Perde ${fT(sul.food.t)} (${fP(sul.food.t / sul.antes.t, 0)} do volume) e cai para a menor regional depois de Centro Oeste + MG. A estrutura de campo precisa ser redimensionada.`, true],
    ['Fronteira de 80%', `${brd.map(c => clean(c[0]) + ' (' + fP(c[9], 0) + ')').join(' e ')} estão logo abaixo do corte. Definir se a regra é rígida ou se há revisão caso a caso.`, true],
    ['Distribuidor Food', `${nf(dfv.cli)} clientes cadastrados como Distribuidor Food (${fT(dfv.t)}) ficam como DNA Varejo pelo mix. O cadastro de subcanal não reflete o DNA real.`, true],
    ['Margem', `Food Service sai com ${fK(rkg(F))}. As regionais perdem margem média: o total sem FS vai de ${fK(TOT_KG)} para ${fK((TOT.mc - F.mc) / ((TOT.t - F.t) * 1000))}. Metas de 2027 precisam refletir isso.`, false],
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
