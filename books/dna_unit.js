function dnaUnidade(p, sec, nome, x, filtro) {
  const F = x.food, Vr = x.varejo;
  const s = conteudo(p, sec, nome + '  |  DNA Distribuidor', F.t >= 0.5
    ? `${fT(F.t)} de indiretos DNA Food (${fP(F.t / x.antes.t, 0)} do volume) saem para Food Service; a margem vai de ${fK(rkg(x.antes))} para ${fK(rkg(x.depois))}`
    : 'A unidade não tem indiretos DNA Food: nada sai para Food Service');
  const ks = [[fT(x.antes.t), 'Volume antes', `${fP(pmc(x.antes))}  |  ${fK(rkg(x.antes))}`], [fT(Vr.t), 'DNA Varejo fica', `${nf(Vr.cli)} clientes  |  ${fK(rkg(Vr))}`], [fT(F.t), 'DNA Food vai para FS', `${nf(F.cli)} clientes  |  ${fK(rkg(F))}`], [fT(x.depois.t), 'Volume depois', `${fP(pmc(x.depois))}  |  ${fK(rkg(x.depois))}`]];
  ks.forEach((k, i) => card(p, s, 0.6 + i * 3.06, 1.7, 2.9, 1.45, k[0], k[1], k[2], { size: 24, dark: i === 2 }));
  const L = DX.cli.filter(filtro).filter(c => c[11] === 'DNA Food').slice(0, 8);
  const B = DX.cli.filter(filtro).filter(c => c[11] === 'DNA Varejo' && c[9] >= 0.6).slice(0, 8);
  const tb = (arr, tit, xx) => {
    s.addText(tit, { x: xx, y: 3.4, w: 5.9, h: 0.35, fontSize: 13, bold: true, fontFace: 'Cambria', color: H.navy, margin: 0, isTextBox: true });
    if (!arr.length) { s.addText('Nenhum cliente nesta condição.', { x: xx, y: 3.85, w: 5.9, h: 0.4, fontSize: 11, italic: true, color: H.mute, margin: 0, isTextBox: true }); return; }
    tabela(p, s, ['Cliente', 'Subcanal', 'Volume (t)', 'R$/kg', '% Food'], arr.map(c => [clean(c[0]), { text: c[1].charAt(0) + c[1].slice(1).toLowerCase(), options: { align: 'left' } }, nf(c[5]), nf(c[5] ? c[7] / (c[5] * 1000) : 0, 2), fP(c[9], 0)]), xx, 3.8, 5.9, [2.4, 1.5, 0.75, 0.6, 0.65], { fs: 10, rowH: 0.32, left: [1] });
  };
  tb(L, 'Principais clientes DNA Food (vão para Food Service)', 0.6);
  tb(B, 'DNA Varejo na fronteira, de 60% a 80% de Food (ficam)', 6.8);
}
