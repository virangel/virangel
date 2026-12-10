// ================= Deck executivo: antes e depois por equipe =================
// Cada equipe é comparada com ela mesma: a gerência atual contra a unidade nova
// que herda a maior parte da sua carteira.
const SO = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/so.json'), 'utf8'));
const SOu = (t, k) => SO[t][k] || { t: 0, pdv: 0 };
const PAR = [
  ['Food Brasil', 'Food Service'],
  ['Key Account', 'SPC'],
  ['SP', 'SPI'],
  ['Leste', 'Rio de Janeiro'],
  ['NE', 'NONE'],
  ['Sul', 'Sul'],
  ['CENO', 'Centro Oeste + MG'],
];
const CURTO = r => r === 'Centro Oeste + MG' ? 'Centro Oeste + MG' : r;
const NR = r => NOME_R[r];
const pct = (a, b) => b ? a / b - 1 : 0;
const sg = v => (v > 0 ? '+' : v < 0 ? '-' : '') ;
const fVar = (a, b) => { const d = pct(b, a); return Math.abs(d) < 0.005 ? '0%' : sg(d) + nf(Math.abs(d) * 100, 0) + '%'; };
const fPP = (a, b) => { const d = (b - a) * 100; return Math.abs(d) < 0.05 ? '0,0 p.p.' : sg(d) + nf(Math.abs(d), 1) + ' p.p.'; };
const fRK = (a, b) => { const d = b - a; return Math.abs(d) < 0.005 ? 'R$ 0,00' : sg(d) + 'R$ ' + nf(Math.abs(d), 2); };
const fDif = (a, b, dd = 0) => { const d = b - a; return Math.abs(d) < Math.pow(10, -dd) / 2 ? '0' : sg(d) + nf(Math.abs(d), dd); };
const CANAL = c => clean(c).replace('Key Accounts Nacionais', 'KA Nacionais').replace('Cash & Carry', 'C&C');

// movimento de cada par
function mov(g, r) {
  const a = D.G[g], d = D.R[r];
  const fica = (MAT[g][r] || { t: 0, rs: 0, mc: 0 });
  const sai = a.destino.filter(x => x.R !== r).sort((x, y) => y.t - x.t);
  const ent = d.origemG.filter(x => x.G !== g).sort((x, y) => y.t - x.t);
  return { a, d, fica, sai, ent, tSai: a.t - fica.t, tEnt: d.t - fica.t };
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

// legenda de cores da ponte
function legendaPonte(p, s, x, y) {
  [['Antes', H.steel], ['Sai para outra unidade', H.red], ['Entra de outra gerência', H.gold], ['Depois', H.navy]].forEach((l, i) => {
    const xx = x + [0, 0.95, 2.95, 5.1][i];
    s.addShape(p.ShapeType.rect, { x: xx, y: y + 0.07, w: 0.16, h: 0.16, fill: { color: l[1] }, line: { color: l[1], width: 0 } });
    s.addText(l[0], { x: xx + 0.22, y, w: 2.0, h: 0.3, fontSize: 9.5, color: H.mute, margin: 0, isTextBox: true });
  });
}

function capaAD(p) {
  const s = p.addSlide({ masterName: 'CAPA', sectionTitle: 'Abertura' });
  s.addText('DIRETORIA COMERCIAL  |  PROPOSTA DE ESTRUTURA', { x: 0.8, y: 2.7, w: 7.4, h: 0.35, fontSize: 11, bold: true, color: H.gold, charSpacing: 2, margin: 0, isTextBox: true });
  s.addText('Estrutura comercial: antes e depois', { placeholder: 'title' });
  s.addText('Cada equipe comparada com ela mesma: o que sai, o que entra e como ficam volume, margem, canais e produtividade', { placeholder: 'body' });
  const C = p.SchemeColor;
  [[fT(TOT.t), 'volume no período'], [fMi(TOT.rs), 'receita líquida'], [fMa(TOT.mc), 'margem absoluta'], [fP(TOT_MC), 'margem de contribuição'], [fK(TOT_KG), 'margem por quilo']].forEach((k, i) => {
    const x = 0.8 + i * 1.6;
    s.addText(k[0], { x, y: 5.5, w: 1.5, h: 0.45, fit: 'shrink', fontSize: 14, bold: true, fontFace: 'Montserrat', color: C.background1, margin: 0, isTextBox: true });
    s.addText(k[1], { x, y: 5.95, w: 1.5, h: 0.3, fontSize: 9, color: C.accent3, margin: 0, isTextBox: true });
  });
  s.addText('Base: notas fiscais de janeiro a novembro de 2026  |  Margem: resultados por gerência, outubro de 2026', { x: 0.8, y: 6.75, w: 7.4, h: 0.45, fontSize: 9, color: H.gold, margin: 0, isTextBox: true });
  s.addNotes('Deck de antes e depois. Cada gerência atual é comparada com a unidade nova que herda a maior parte da sua carteira. A base de clientes e vendas é a mesma nos dois lados: o que muda é quem atende cada carteira.');
}

function sumarioAD(p) {
  const M = Object.fromEntries(PAR.map(([g, r]) => [g, mov(g, r)]));
  const fs_ = M['Food Brasil'], sul = M['Sul'], ka = M['Key Account'];
  const s = conteudo(p, 'Abertura', 'Sumário executivo', 'A mudança não cria volume: redistribui a mesma carteira e muda a margem de cada equipe');
  const itens = [
    ['Mesma base', `${fT(TOT.t)} e ${fMi(TOT.rs)} antes e depois. Sete gerências dão lugar a seis regionais e ao Food Service; o resultado da empresa só muda se a nova estrutura vender mais.`],
    ['Food Service cresce', `Passa de ${fT(fs_.a.t)} na Food Brasil para ${fT(fs_.d.t)} (${fVar(fs_.a.t, fs_.d.t)}), recebendo os indiretos DNA Food de ${fs_.ent.length} gerências. A margem vai de ${fP(pmc(fs_.a))} (${fMa(fs_.a.mc)}) para ${fP(pmc(fs_.d))} (${fMa(fs_.d.mc)}).`],
    ['SPC é o ponto crítico', `Herda ${fT(ka.fica.t)} da Key Account, a parte de menor margem, e perde para SPI a de maior. A margem em reais sobe de ${fMa(ka.a.mc)} para ${fMa(ka.d.mc)} porque a carteira cresce ${fVar(ka.a.t, ka.d.t).replace('+','')}, mas a margem por quilo cai de R$ ${nf(rkg(ka.a),2)} para R$ ${nf(rkg(ka.d),2)} e o percentual, de ${fP(pmc(ka.a))} para ${fP(pmc(ka.d))}.`],
    ['Varejo menos equilibrado', `A distância entre a maior e a menor unidade de varejo passa de ${nf(RAT_G, 1)}x para ${nf(RAT_R, 1)}x. ${NR('Sul')} perde ${fT(sul.tSai)} (${fP(sul.tSai / sul.a.t, 0)} da carteira) para o Food Service.`],
  ];
  itens.forEach((it, i) => {
    const y = 1.7 + i * 1.25;
    s.addShape(p.ShapeType.ellipse, { x: 0.6, y: y + 0.12, w: 0.6, h: 0.6, fill: { color: i === 2 ? H.red : H.navy }, line: { color: i === 2 ? H.red : H.navy }, objectName: 'marcador ' + (i + 1) });
    s.addText(String(i + 1), { x: 0.6, y: y + 0.12, w: 0.6, h: 0.6, align: 'center', valign: 'middle', fontSize: 18, bold: true, color: 'FFFFFF', fontFace: 'Montserrat', margin: 0, isTextBox: true });
    s.addText(it[0], { x: 1.45, y, w: 3.0, h: 0.85, fontSize: 15, bold: true, color: H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: 4.5, y, w: 8.2, h: 0.85, fontSize: 13.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
  });
  s.addNotes('Mensagem central: a mudança organiza a carteira por território e por DNA, mas não altera o volume total. A atenção deve ir para SPC, que concentra o volume de baixa margem, e para o Sul, que encolhe ao ceder os indiretos DNA Food.');
}

function pareamento(p) {
  const s = conteudo(p, 'Abertura', 'Como ler os comparativos', 'Cada gerência é comparada com a unidade nova que herda a maior parte da sua carteira');
  const rows = PAR.map(([g, r]) => {
    const m = mov(g, r);
    return [{ text: NOME_G(g), options: { bold: true } }, { text: NR(r), options: { align: 'left', bold: true, color: H.navy } }, nf(m.a.t), fP(m.fica.t / m.a.t, 0), nf(m.tSai), nf(m.tEnt), nf(m.d.t), { text: fVar(m.a.t, m.d.t), options: { bold: true } }];
  });
  tabela(p, s, ['Equipe antes', 'Equipe depois', 'Antes (t)', 'Permanece', 'Sai (t)', 'Entra (t)', 'Depois (t)', 'Variação'], rows, 0.6, 1.75, 12.1, [2.4, 2.9, 1.15, 1.15, 1.05, 1.05, 1.2, 1.2], { fs: 12, rowH: 0.47, left: [1] });
  const y = 1.75 + 0.47 * 8 + 0.3;
  s.addShape(p.ShapeType.roundRect, { x: 0.6, y, w: 12.1, h: 1.05, rectRadius: 0.08, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'nota de leitura' });
  s.addText([
    { text: 'Leitura: ', options: { bold: true, color: H.navy } },
    { text: '"Permanece" é a parte da carteira da gerência que segue na unidade pareada. "Sai" vai para outras unidades novas; "Entra" chega de outras gerências. Os indicadores de cada página comparam sempre a mesma equipe antes e depois, nunca uma equipe com outra.' },
  ], { x: 0.85, y: y + 0.08, w: 11.6, h: 0.9, fontSize: 12, color: H.ink, valign: 'middle', margin: 0, isTextBox: true });
  s.addNotes('SP e Key Account se dividem entre SPC e SPI. O pareamento segue o maior destino: a Key Account entrega 72% da carteira para SPC e a SP entrega 59% para SPI.');
}

function visaoGeral(p) {
  const dm = PAR.map(([g, r]) => ({ g, r, v: pmc(D.R[r]) - pmc(D.G[g]) }));
  const sobe = dm.filter(x => x.v > 0.0005).map(x => CURTO(x.r)), cai = dm.filter(x => x.v < -0.01).sort((a, b) => a.v - b.v).map(x => CURTO(x.r));
  const lista = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1] : a[0];
  const s = conteudo(p, 'Abertura', 'Visão geral', `${lista(sobe)} ganham margem; ${lista(cai)} perdem mais de 1 p.p. ao ceder clientes de margem alta`);
  const rows = PAR.map(([g, r]) => {
    const m = mov(g, r), a = m.a, d = m.d;
    const pior = pmc(d) < pmc(a) - 0.0005;
    return [{ text: `${g} para ${CURTO(r)}`, options: { bold: true } }, fMi(a.rs).replace('R$ ', ''), fMi(d.rs).replace('R$ ', ''), nf(a.mc / 1e6, 1), { text: nf(d.mc / 1e6, 1), options: { bold: true } }, fP(pmc(a)), { text: fP(pmc(d)), options: { bold: true, color: pior ? H.red : H.navy } }, { text: fPP(pmc(a), pmc(d)), options: { color: pior ? H.red : H.ink } }, nf(rkg(a), 2), { text: nf(rkg(d), 2), options: { bold: true } }, nf(a.pdv), nf(d.pdv)];
  });
  rows.push([{ text: 'Total', options: { bold: true, color: H.navy } }, fMi(TOT.rs).replace('R$ ', ''), fMi(TOT.rs).replace('R$ ', ''), nf(TOT.mc / 1e6, 1), { text: nf(TOT.mc / 1e6, 1), options: { bold: true } }, fP(TOT_MC), { text: fP(TOT_MC), options: { bold: true } }, '0,0 p.p.', nf(TOT_KG, 2), { text: nf(TOT_KG, 2), options: { bold: true } }, nf(TOT.pdv), nf(TOT.pdv)].map(c => typeof c === 'object' ? { text: c.text, options: Object.assign({ fill: { color: H.cream } }, c.options) } : { text: c, options: { fill: { color: H.cream }, bold: true } }));
  tabela(p, s, ['Equipe', 'Receita antes (mi)', 'Receita depois (mi)', 'MC antes (R$ mi)', 'MC depois (R$ mi)', '% MC antes', '% MC depois', 'Variação MC', 'R$/kg antes', 'R$/kg depois', 'PDVs antes', 'PDVs depois'], rows, 0.6, 1.7, 12.1, [2.1, 0.95, 0.95, 0.95, 0.95, 0.85, 0.85, 0.95, 0.85, 0.85, 0.95, 0.95], { fs: 10, rowH: 0.47 });
  s.addText('Margem de contribuição: MC em reais (absoluta) e sobre a receita líquida (%). Em vermelho: queda de margem da equipe em relação ao antes. PDVs: códigos com compra no período.', { x: 0.6, y: 6.5, w: 12.1, h: 0.4, fontSize: 9.5, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function organogramas(p) {
  const um = (antes) => {
    const keys = PAR.map(x => antes ? x[0] : x[1]);
    const U = k => antes ? D.G[k] : D.R[k];
    const s = conteudo(p, 'Abertura', antes ? 'Organograma  |  Antes' : 'Organograma  |  Depois',
      antes ? 'Hoje: sete gerências que misturam território e tipo de cliente, com 26 equipes'
            : 'Proposta: seis regionais territoriais com os mesmos canais e um Food Service com canais próprios');
    const cor = antes ? H.steel : H.navy;
    s.addText(antes ? 'ANTES  |  7 gerências' : 'DEPOIS  |  6 regionais e Food Service', { x: 0.6, y: 1.55, w: 8, h: 0.3, fontSize: 12, bold: true, color: cor, margin: 0, isTextBox: true });
    const gap = 0.08, x0 = 0.6, W = 12.1, cw = (W - (keys.length - 1) * gap) / keys.length;
    keys.forEach((k, i) => {
      const u = U(k), x = x0 + i * (cw + gap), food = EHFOOD(k);
      const fill = food ? H.navy : H.cream;
      s.addShape(p.ShapeType.roundRect, { x, y: 1.95, w: cw, h: 1.2, rectRadius: 0.06, fill: { color: fill }, line: { color: H.navy, width: 1 }, objectName: 'unidade ' + k });
      s.addText([
        { text: antes ? k : CURTO(k), options: { bold: true, fontSize: 11, color: food ? 'FFFFFF' : H.navy, breakLine: true, fontFace: 'Montserrat' } },
        { text: fT(u.t), options: { bold: true, fontSize: 11, color: food ? 'FFFFFF' : H.ink, breakLine: true } },
        { text: 'MC ' + fMa(u.mc), options: { fontSize: 8.5, bold: true, color: food ? H.gold : H.ink, breakLine: true } },
        { text: fP(pmc(u)) + '  |  ' + fK(rkg(u)).replace('/kg', '') + '/kg', options: { fontSize: 8.5, color: food ? H.gold : H.mute, breakLine: true } },
        { text: nf(u.pdv) + ' PDVs', options: { fontSize: 8.5, color: food ? H.gold : H.mute } },
      ], { x: x + 0.05, y: 1.98, w: cw - 0.1, h: 1.14, align: 'center', valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
      s.addShape(p.ShapeType.line, { x: x + cw / 2, y: 3.15, w: 0, h: 0.15, line: { color: H.gold, width: 1.25 } });
      // subcanais da unidade, do maior para o menor volume
      const cs = u.canais.filter(c => c.t >= 1).sort((m, n) => n.t - m.t);
      const rh = 0.3, y0 = 3.32;
      s.addText('Subcanal', { x: x + 0.04, y: y0, w: cw - 0.6, h: 0.24, fontSize: 7.5, bold: true, color: H.mute, margin: 0, isTextBox: true });
      s.addText('t', { x: x + cw - 0.56, y: y0, w: 0.52, h: 0.24, fontSize: 7.5, bold: true, color: H.mute, align: 'right', margin: 0, isTextBox: true });
      cs.forEach((c, j) => {
        const y = y0 + 0.26 + j * rh, sh = c.t / u.t;
        s.addShape(p.ShapeType.rect, { x, y, w: cw, h: rh - 0.03, fill: { color: H.soft }, line: { color: H.soft, width: 0 }, objectName: 'linha ' + k + ' ' + c.CanalNovo });
        s.addShape(p.ShapeType.rect, { x, y, w: Math.max(0.03, cw * sh), h: rh - 0.03, fill: { color: food ? 'E7C7B0' : 'EBD3B5' }, line: { color: H.soft, width: 0 }, objectName: 'peso ' + k + ' ' + c.CanalNovo });
        s.addText(CANAL(c.CanalNovo), { x: x + 0.05, y, w: cw - 0.6, h: rh - 0.03, fontSize: 8, color: H.ink, valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
        s.addText(nf(c.t), { x: x + cw - 0.58, y, w: 0.53, h: rh - 0.03, fontSize: 8, bold: true, color: H.ink, align: 'right', valign: 'middle', margin: 0, isTextBox: true });
      });
    });
    s.addText('Subcanais com pelo menos 1 t no período, do maior para o menor volume. A faixa atrás de cada linha mostra o peso do subcanal na unidade. C&C: Cash & Carry; KA: Key Accounts.', { x: 0.6, y: 6.62, w: 12.1, h: 0.3, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
    s.addNotes(antes ? 'Estrutura atual: volume, margem e PDVs por gerência, com os subcanais de cada uma.' : 'Estrutura proposta, com o DNA Distribuidor aplicado: volume, margem e PDVs por unidade, com os subcanais de cada uma.');
  };
  um(true); um(false);
}

// --------- páginas por equipe ---------
function divisorEquipe(p, g, r, i) {
  const m = mov(g, r), sec = `${g} para ${CURTO(r)}`;
  p.addSection({ title: sec });
  const s = p.addSlide({ masterName: 'SECAO', sectionTitle: sec });
  s.addText(`${NOME_G(g)} para ${NR(r)}`, { placeholder: 'title' });
  s.addText(`Equipe ${i + 1} de ${PAR.length}  |  ${SUB_R[r]}`, { placeholder: 'body' });
  // quadro antes x depois: volume e margem em %, R$/kg e reais
  const sg = v => (v > 0.0049 ? '+' : v < -0.0049 ? '-' : '') ;
  const fKg = v => 'R$ ' + nf(v, 2) + '/kg';
  const dKg = (a, b) => sg(b - a) + 'R$ ' + nf(Math.abs(b - a), 2) + '/kg';
  const linhas = [
    ['Volume', fT(m.a.t), fT(m.d.t), fVar(m.a.t, m.d.t)],
    ['Margem (R$)', fMa(m.a.mc), fMa(m.d.mc), fDMa(m.a.mc, m.d.mc)],
    ['Margem (R$/kg)', fKg(rkg(m.a)), fKg(rkg(m.d)), dKg(rkg(m.a), rkg(m.d))],
    ['Margem (%)', fP(pmc(m.a)), fP(pmc(m.d)), fPP(pmc(m.a), pmc(m.d))],
  ];
  const X = [0.8, 2.75, 4.5, 6.25], W = [1.9, 1.7, 1.7, 1.7];
  ['', 'antes', 'depois', 'variação'].forEach((h, c) => { if (h) s.addText(h, { x: X[c], y: 3.05, w: W[c], h: 0.3, fontSize: 10, bold: true, color: H.gold, margin: 0, isTextBox: true }); });
  linhas.forEach((l, k) => {
    const y = 3.4 + k * 0.62;
    s.addShape(p.ShapeType.line, { x: 0.8, y, w: 7.15, h: 0, line: { color: H.gold, width: 0.5, transparency: 60 }, objectName: 'divisória ' + (k + 1) });
    l.forEach((v, c) => s.addText(v, { x: X[c], y: y + 0.08, w: W[c], h: 0.46, valign: 'middle', fit: 'shrink', fontSize: c ? 17 : 11, bold: c > 0, fontFace: c ? 'Montserrat' : undefined, color: c ? 'FFFFFF' : H.gold, margin: 0, isTextBox: true }));
  });
  return sec;
}

function paginaPonte(p, sec, g, r) {
  const m = mov(g, r), a = m.a, d = m.d;
  const lim = Math.max(5, a.t * 0.01);
  const itens = [{ k: 'ini', v: Math.round(a.t), lab: 'Antes: ' + NOME_G(g) }];
  const add = (lst, k, key, pref, extra) => {
    const big = lst.filter(x => x.t >= lim), rest = lst.filter(x => x.t < lim).reduce((s_, x) => s_ + x.t, 0) + (extra || 0);
    big.forEach(x => itens.push({ k, v: Math.round(x.t), lab: pref + (key === 'R' ? CURTO(x.R) : NOME_G(x.G)) }));
    if (Math.round(rest) >= 1) itens.push({ k, v: Math.round(rest), lab: key === 'R' ? 'Sai para outras' : 'Entra de outras' });
  };
  // o destino lista só movimentos de 1 t ou mais: o resíduo entra em "outras"
  add(m.sai, 'neg', 'R', 'Sai para ', Math.max(0, m.tSai - m.sai.reduce((s_, x) => s_ + x.t, 0)));
  add(m.ent, 'pos', 'G', 'Entra da ');
  itens.push({ k: 'fim', v: Math.round(d.t), lab: 'Depois: ' + NR(r) });
  // ajusta arredondamento para fechar a ponte
  const soma = itens.reduce((s_, it) => s_ + (it.k === 'ini' ? it.v : it.k === 'neg' ? -it.v : it.k === 'pos' ? it.v : 0), 0);

  const titulo = m.sai.length === 0 && m.ent.length === 0 ? `${NR(r)} herda a carteira da ${NOME_G(g)} sem alterações` :
    m.ent.length && m.tEnt > m.tSai ? `${NR(r)} cresce ${fVar(a.t, d.t).replace("+", "")} sobre a ${NOME_G(g)}: recebe ${fT(m.tEnt)}${Math.round(m.tSai) >= 1 ? ' e cede ' + fT(m.tSai) : ' sem ceder carteira'}` :
    `${NR(r)} fica com ${fP(m.fica.t / a.t, 0)} da carteira da ${NOME_G(g)}: cede ${fT(m.tSai)}${m.tEnt >= 1 ? ' e recebe ' + fT(m.tEnt) : ''}`;
  const s = conteudo(p, sec, `${g} para ${CURTO(r)}  |  Volume e margem`, titulo);
  s.addText('Ponte de volume, em toneladas', { x: 0.6, y: 1.6, w: 6.6, h: 0.3, fontSize: 12, bold: true, color: H.navy, margin: 0, isTextBox: true });
  ponte(p, s, itens, 0.6, 1.95, 6.6, 4.35);
  legendaPonte(p, s, 0.6, 6.35);

  const linha = (rot, va, vd, dv, opt = {}) => [{ text: rot, options: { bold: true } }, va, { text: vd, options: { bold: true, color: H.navy } }, { text: dv, options: { color: opt.ruim ? H.red : H.ink, bold: !!opt.ruim } }];
  const nCan = u => u.canais.filter(c => c.t >= 1).length;
  const rows = [
    linha('Volume (t)', nf(a.t), nf(d.t), fVar(a.t, d.t)),
    linha('Receita (R$ mi)', nf(a.rs / 1e6, 1), nf(d.rs / 1e6, 1), fVar(a.rs, d.rs)),
    linha('Margem (R$ mi)', nf(a.mc / 1e6, 1), nf(d.mc / 1e6, 1), fVar(a.mc, d.mc), { ruim: d.mc < a.mc - 500 }),
    linha('Margem (% MC)', fP(pmc(a)), fP(pmc(d)), fPP(pmc(a), pmc(d)), { ruim: pmc(d) < pmc(a) - 0.0005 }),
    linha('Margem por quilo', 'R$ ' + nf(rkg(a), 2), 'R$ ' + nf(rkg(d), 2), fRK(rkg(a), rkg(d)), { ruim: rkg(d) < rkg(a) - 0.005 }),
    linha('PDVs com compra', nf(a.pdv), nf(d.pdv), fVar(a.pdv, d.pdv)),
    linha('Clientes (grupos)', nf(a.cli), nf(d.cli), fVar(a.cli, d.cli)),
    linha('UFs atendidas', nf(a.ufs.length), nf(d.ufs.length), fDif(a.ufs.length, d.ufs.length)),
    linha('Canais com volume', nf(nCan(a)), nf(nCan(d)), fDif(nCan(a), nCan(d))),
    linha('Peso dos 10 maiores', fP(a.top10share, 0), fP(d.top10share, 0), fPP(a.top10share, d.top10share)),
    linha('Sell out distrib. (t)', nf(SOu('G', g).t), nf(SOu('R', r).t), SOu('G', g).t ? fVar(SOu('G', g).t, SOu('R', r).t) : 'novo'),
    linha('PDVs via distrib.', nf(SOu('G', g).pdv), nf(SOu('R', r).pdv), SOu('G', g).pdv ? fVar(SOu('G', g).pdv, SOu('R', r).pdv) : 'novo'),
  ];
  tabela(p, s, ['Indicador', 'Antes', 'Depois', 'Variação'], rows, 7.55, 1.6, 5.2, [2.15, 1.0, 1.0, 1.05], { fs: 10, rowH: 0.33 });
  // destaque de margem do que sai e do que entra
  const mS = m.sai.reduce((o, x) => ({ rs: o.rs + x.rs, mc: o.mc + x.mc }), { rs: 0, mc: 0 });
  const mE = m.ent.reduce((o, x) => ({ rs: o.rs + x.rs, mc: o.mc + x.mc }), { rs: 0, mc: 0 });
  const partes = [];
  if (m.tSai >= 1 && mS.rs) partes.push(`O que sai tem margem de ${fP(mS.mc / mS.rs)} (${fMa(mS.mc)})`);
  if (m.tEnt >= 1 && mE.rs) partes.push(`o que entra, ${fP(mE.mc / mE.rs)} (${fMa(mE.mc)})`);
  const txt = partes.length ? partes.join('; ') + `. A parte que permanece tem ${fP(pmc(m.fica))} (${fMa(m.fica.mc)}).` : `A carteira permanece inteira, com margem de ${fP(pmc(m.fica))} (${fMa(m.fica.mc)}).`;
  s.addShape(p.ShapeType.roundRect, { x: 7.55, y: 5.95, w: 5.2, h: 0.75, rectRadius: 0.06, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'margem do movimento' });
  s.addText(txt.charAt(0).toUpperCase() + txt.slice(1), { x: 7.7, y: 5.98, w: 4.95, h: 0.7, fontSize: 10.5, color: H.ink, valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
  s.addNotes(`${NOME_G(g)} antes: ${fT(a.t)}, ${fP(pmc(a))} de margem (${fMa(a.mc)}). ${NR(r)} depois: ${fT(d.t)}, ${fP(pmc(d))} (${fMa(d.mc)}). Saem ${fT(m.tSai)} e entram ${fT(m.tEnt)}.`);
}

function paginaCanais(p, sec, g, r) {
  const m = mov(g, r), a = m.a, d = m.d;
  const all = CH_ORD.filter(c => (a.canais.find(x => x.CanalNovo === c) || {}).t >= 1 || (d.canais.find(x => x.CanalNovo === c) || {}).t >= 1);
  const tv = (u, c) => Math.round((u.canais.find(x => x.CanalNovo === c) || { t: 0 }).t);
  const difs = all.map(c => ({ c, dv: tv(d, c) - tv(a, c) })).sort((x, y) => Math.abs(y.dv) - Math.abs(x.dv));
  const pa = a.prod, pd = d.prod;
  const big = difs[0];
  const titulo = big && Math.abs(big.dv) >= 1
    ? `${CANAL(big.c)} ${big.dv > 0 ? 'ganha' : 'perde'} ${fT(Math.abs(big.dv))}; frequência vai de ${nf(pa.freq, 1)} para ${nf(pd.freq, 1)} pedidos por PDV ao mês`
    : `Mix de canais se mantém; frequência vai de ${nf(pa.freq, 1)} para ${nf(pd.freq, 1)} pedidos por PDV ao mês`;
  const s = conteudo(p, sec, `${g} para ${CURTO(r)}  |  Canais e produtividade`, titulo);
  const lab = all.map(CANAL);
  s.addChart(p.ChartType.bar, [
    { name: 'Antes', labels: lab, values: all.map(c => tv(a, c)) },
    { name: 'Depois', labels: lab, values: all.map(c => tv(d, c)) },
  ], {
    x: 0.45, y: 1.6, w: 6.6, h: 5.0, barDir: 'bar', barGrouping: 'clustered', barGapWidthPct: 55, barOverlapPct: -10,
    chartColors: [H.gold, H.navy], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '#,##0', dataLabelFontSize: 9, dataLabelColor: H.ink, dataLabelFontFace: '+mn-lt',
    catAxisLabelFontSize: 10, catAxisLabelColor: H.ink, catAxisLabelFontFace: '+mn-lt', catAxisOrientation: 'maxMin', catAxisLineShow: false,
    valAxisHidden: true, valGridLine: { style: 'none' }, catGridLine: { style: 'none' },
    showLegend: true, legendPos: 't', legendFontSize: 10, legendFontFace: '+mn-lt', legendColor: H.ink,
    showTitle: true, title: 'Volume por canal (t)', titleFontSize: 12, titleColor: H.navy, titleFontFace: '+mj-lt', objectName: 'canais antes e depois',
  });
  const ks = [
    ['Positivação mensal', fP(pa.tx, 0), fP(pd.tx, 0), fPP(pa.tx, pd.tx), pd.tx < pa.tx - 0.005],
    ['Pedidos por PDV ao mês', nf(pa.freq, 1), nf(pd.freq, 1), fVar(pa.freq, pd.freq), pd.freq < pa.freq * 0.995],
    ['Itens por PDV ao mês', nf(pa.ipm, 1), nf(pd.ipm, 1), fVar(pa.ipm, pd.ipm), pd.ipm < pa.ipm * 0.995],
    ['Itens por rede', nf(pa.ir, 1), nf(pd.ir, 1), fVar(pa.ir, pd.ir), pd.ir < pa.ir * 0.995],
    ['Volume médio por item', nf(pa.vkg, 0) + ' kg', nf(pd.vkg, 0) + ' kg', fVar(pa.vkg, pd.vkg), pd.vkg < pa.vkg * 0.995],
    ['Meses com compra por PDV', nf(pa.mes, 1), nf(pd.mes, 1), fVar(pa.mes, pd.mes), pd.mes < pa.mes * 0.995],
  ];
  s.addText('Produtividade da carteira, antes e depois', { x: 7.35, y: 1.6, w: 5.4, h: 0.3, fontSize: 12, bold: true, color: H.navy, margin: 0, isTextBox: true });
  ks.forEach((k, i) => {
    const c = i % 2, rr = Math.floor(i / 2), x = 7.35 + c * 2.73, y = 2.0 + rr * 1.5, w = 2.6, h = 1.36;
    s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.07, fill: { color: H.cream }, line: { color: H.cream }, objectName: 'indicador ' + k[0] });
    s.addText(k[0], { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: 0.28, fontSize: 10, bold: true, color: H.ink, margin: 0, isTextBox: true });
    s.addText([
      { text: k[1], options: { color: H.steel, fontSize: 15 } },
      { text: '  ›  ', options: { color: H.mute, fontSize: 13 } },
      { text: k[2], options: { color: H.navy, fontSize: 19, bold: true } },
    ], { x: x + 0.15, y: y + 0.42, w: w - 0.3, h: 0.5, fontFace: 'Montserrat', valign: 'middle', margin: 0, isTextBox: true, fit: 'shrink' });
    s.addText(k[3] + ' contra o antes', { x: x + 0.15, y: y + 0.95, w: w - 0.3, h: 0.3, fontSize: 9.5, bold: k[4], color: k[4] ? H.red : H.mute, margin: 0, isTextBox: true });
  });
  s.addText('Positivação: PDVs com compra no mês sobre a base de PDVs da carteira. Volume médio por item: quilos por linha de nota.', { x: 7.35, y: 6.55, w: 5.4, h: 0.35, fontSize: 9, italic: true, color: H.mute, margin: 0, isTextBox: true });
}

function decisoes(p) {
  p.addSection({ title: 'Decisões' });
  const s = conteudo(p, 'Decisões', 'Pontos de decisão', 'Quatro decisões para aprovar a nova estrutura com segurança');
  const ka = mov('Key Account', 'SPC'), sul = mov('Sul', 'Sul'), fs_ = mov('Food Brasil', 'Food Service'), ceno = mov('CENO', 'Centro Oeste + MG');
  const itens = [
    ['Contas nacionais em SPC', `SPC fica com ${fP(pmc(ka.d))} de margem (${fMa(ka.d.mc)}), a menor entre as unidades. Definir se as Key Accounts Nacionais ficam em SPC ou ganham gestão própria com meta de margem.`],
    ['Transferência DNA Food', `Aprovar a passagem de ${fT(fs_.tEnt)} de indiretos DNA Food para o Food Service, com regra de revisão anual pelo critério de 80% da receita em FOOD.`],
    ['Metas das equipes que encolhem', `O Sul cede ${fP(sul.tSai / sul.a.t, 0)} da carteira e o Centro Oeste + MG fica com ${fP(ceno.d.t / ceno.a.t, 0)} do volume da CENO. Recalibrar metas por regional e canal antes da virada, para não cobrar a equipe por uma base que não é mais dela.`],
    ['Cronograma de transição', 'Definir data de corte das carteiras, comunicação aos clientes que mudam de atendimento e período de acompanhamento lado a lado dos indicadores.'],
  ];
  itens.forEach((it, i) => {
    const c = i % 2, rr = Math.floor(i / 2), x = 0.6 + c * 6.15, y = 1.7 + rr * 2.45, w = 5.95, h = 2.25;
    s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.08, fill: { color: i === 0 ? H.navy : H.cream }, line: { color: i === 0 ? H.navy : H.cream }, objectName: 'decisao ' + (i + 1) });
    s.addText(String(i + 1).padStart(2, '0'), { x: x + 0.25, y: y + 0.2, w: 0.8, h: 0.5, fontSize: 24, bold: true, fontFace: 'Montserrat', color: i === 0 ? H.gold : H.red, margin: 0, isTextBox: true });
    s.addText(it[0], { x: x + 1.05, y: y + 0.2, w: w - 1.3, h: 0.5, fontSize: 15, bold: true, fontFace: 'Montserrat', color: i === 0 ? 'FFFFFF' : H.navy, valign: 'middle', margin: 0, isTextBox: true });
    s.addText(it[1], { x: x + 0.25, y: y + 0.85, w: w - 0.5, h: h - 1.0, fontSize: 12.5, color: i === 0 ? H.cream : H.ink, valign: 'top', margin: 0, isTextBox: true });
  });
}

function premissasAD(p) {
  const s = conteudo(p, 'Decisões', 'Premissas', 'Como os números foram calculados');
  const L = [
    'Base: notas fiscais de janeiro a novembro de 2026, sem as gerências Diversos e Exportação.',
    'Margem de contribuição pelos resultados por gerência de outubro de 2026, aplicada por produto e linha.',
    'Antes: carteira de cada gerência atual. Depois: carteira da unidade nova, com o DNA Distribuidor já aplicado.',
    'Pareamento: cada gerência é comparada com a unidade que herda a maior parte do seu volume. SP e Key Account se dividem entre SPC e SPI.',
    'DNA Food: indiretos com pelo menos 80% da receita em FOOD passam para o Food Service; os demais ficam na regional.',
    'Cliente: grupo econômico, ou nome fantasia quando não há grupo. PDV: código de cliente com compra no período.',
    'Sell out: histórico de 64 distribuidores (jan a nov/2026), ligado à unidade e à gerência do distribuidor na base de notas fiscais.',
  ];
  s.addText(L.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < L.length - 1, paraSpaceAfter: 10 } })), { x: 0.6, y: 1.7, w: 12.1, h: 4.9, fontSize: 14, color: H.ink, valign: 'top', margin: 0, isTextBox: true });
}

const CH_ORD = ['RKA', 'Distribuidores', 'Cash & Carry Nacional', 'Cash & Carry Regional', 'Key Accounts Nacionais', 'Atacado', 'Varejo', 'Médio Varejo', 'Honest Market', 'Rota Food Service', 'B2B', 'Contas Food Service', 'Sem subcanal'];

async function mainAD() {
  const p = novo('Estrutura comercial: antes e depois');
  p.addSection({ title: 'Abertura' });
  capaAD(p);
  sumarioAD(p);
  organogramas(p);
  pareamento(p);
  visaoGeral(p);
  PAR.forEach(([g, r], i) => {
    const sec = divisorEquipe(p, g, r, i);
    paginaPonte(p, sec, g, r);
    paginaCanais(p, sec, g, r);
  });
  decisoes(p);
  premissasAD(p);
  p.addSlide({ masterName: 'FIM', sectionTitle: 'Decisões' });
  const arq = path.join(OUT, 'Antes_e_Depois_Estrutura_Comercial.pptx');
  await p.writeFile({ fileName: arq });
  await applyTheme(arq, THEME);
  console.log('ok', arq);
}
mainAD().catch(e => { console.error(e); process.exit(1); });
