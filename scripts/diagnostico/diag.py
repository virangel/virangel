# Diagnóstico comercial: cálculo de todas as tabelas a partir das bases da conversa
import pandas as pd, numpy as np, json, unicodedata, pickle
import math
def spearmanr(a, b, nan_policy=None):
    x = pd.DataFrame({'a': pd.Series(np.asarray(a, float)), 'b': pd.Series(np.asarray(b, float))}).replace([np.inf, -np.inf], np.nan).dropna()
    n = len(x); rho = x.a.rank().corr(x.b.rank())
    t = rho * math.sqrt((n - 2) / max(1e-12, 1 - rho ** 2)); p = math.erfc(abs(t) / math.sqrt(2))
    return rho, p

v = pd.read_pickle('data/vm.pkl')
nf = pd.read_pickle('nf/nf.pkl')
r = pd.read_pickle('data/r.pkl'); r = r[r.Volume.notna()].copy()
so = pd.read_pickle('so/so2.pkl')

GN = {'GERENTE LESTE': 'Leste', 'GERENTE SUL': 'Sul', 'GERENTE SP': 'SP', 'GERENTE KEY ACCOUNT': 'Key Account',
      'GERENTE CENO': 'CENO', 'GERENTE NE': 'NE', 'GERENTE FOOD BRASIL': 'Food Brasil'}
ORD_G = ['Food Brasil', 'SP', 'Key Account', 'Leste', 'Sul', 'NE', 'CENO']
v['G'] = v['Gerente - CARTEIRA'].map(GN)
v['Sup'] = np.where(v.G.eq('Food Brasil'), 'Food Service', 'Varejo')
v['m'] = v.dia.dt.month
v['Cliente'] = v['Grp Cliente'].where(v['Grp Cliente'] != '-', v['Nome Fantasia'])
v['pedk'] = np.where(v.ped.astype(str).str.strip().isin(['', '-']), 'NF' + v.DOCUMENTO.astype(str), v.ped.astype(str))
# modelo de atendimento
sc = v['Sub Canal']
v['Modelo'] = np.select([
    v['Equipe - CARTEIRA'].eq('TLV - INTERNO'),
    v.Canal.eq('INDIRETO') & sc.ne('ATACADO'),
    sc.isin(['ATACADO', 'CASH NACIONAL', 'CASH REGIONAL']),
    sc.isin(['KEY ACCOUNT', 'REGIONAL KEY ACCOUNT']),
    sc.isin(['ROTA FS', 'GLOBAIS FS', 'CLIENTES ESPECIAIS FS']),
], ['Televendas (TLV)', 'Distribuidores', 'Atacado e atacarejo', 'Redes (venda direta)', 'Food Service direto'], 'Varejo direto e outros')
v['sem'] = np.minimum((v.dia.dt.day - 1) // 7 + 1, 5)
MO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov']
pos = v[v['R$'] > 0]
T, K, MEM = {}, {}, []

def mem(kpi, formula, base, filtro, periodo, res, interp, obs='', lim=''):
    MEM.append(dict(KPI=kpi, Fórmula=formula, Base=base, Filtros=filtro, Período=periodo, Resultado=res,
                    Interpretação=interp, Observações=obs, Limitações=lim))

# ---------------- KPIs gerais ----------------
def kpis(d, dp=None):
    dp = d[d['R$'] > 0] if dp is None else dp
    bruto = dp['R$'].sum(); liq = d['R$'].sum(); dev = bruto - liq
    cli = dp['Código'].nunique(); ped = dp.pedk.nunique()
    cm = dp.groupby(['Código', 'm']).size()
    nmes = d.m.nunique()
    sk_pdv = dp.groupby('Código')['Cód. Prod.'].nunique()
    sk_ped = dp.groupby('pedk')['Cód. Prod.'].nunique()
    return dict(fat_bruto=bruto, devol=dev, fat_liq=liq, t=d.Peso.sum() / 1e3, mc=d.MC.sum(), pmc=d.MC.sum() / liq,
                mckg=d.MC.sum() / d.Peso.sum(), preco=liq / d.Peso.sum(), clientes=cli, pedidos=ped,
                ticket=liq / ped, rs_cli_mes=liq / len(cm), freq=ped / len(cm), posit=len(cm) / (cli * nmes),
                skus_pdv=sk_pdv.mean(), skus_pdv_med=sk_pdv.median(), skus_ped=sk_ped.mean(),
                kg_ped=d.Peso.sum() / ped, kg_cli=d.Peso.sum() / cli, skus_ativos=dp['Cód. Prod.'].nunique(),
                grupos=dp.Cliente.nunique())

K['emp'] = kpis(v)
LAB = dict(fat_bruto='Faturamento bruto das notas (R$)', devol='Devoluções (R$)', fat_liq='Faturamento líquido de devoluções (R$)',
           t='Volume (t)', mc='Margem de contribuição estimada (R$)', pmc='Margem de contribuição (%)', mckg='Margem por kg (R$/kg)',
           preco='Preço médio (R$/kg)', clientes='Clientes positivados no ano (códigos)', grupos='Grupos de clientes positivados',
           pedidos='Pedidos', ticket='Ticket médio por pedido (R$)', rs_cli_mes='Receita média por cliente por mês (R$)',
           freq='Pedidos por cliente por mês com compra', posit='Positivação mensal média (%)', skus_pdv='SKUs por PDV no ano (média)',
           skus_pdv_med='SKUs por PDV no ano (mediana)', skus_ped='SKUs por pedido (média)', kg_ped='Volume por pedido (kg)',
           kg_cli='Volume por cliente no ano (kg)', skus_ativos='SKUs ativos')

rows = []
for nm, d in [('Total', v)] + [(s, v[v.Sup == s]) for s in ['Varejo', 'Food Service']] + [(g, v[v.G == g]) for g in ORD_G]:
    k = kpis(d); k['Unidade'] = nm; rows.append(k)
perf = pd.DataFrame(rows).set_index('Unidade')
perf['part_rs'] = perf.fat_liq / perf.loc['Total', 'fat_liq']; perf['part_t'] = perf.t / perf.loc['Total', 't']
perf['part_mc'] = perf.mc / perf.loc['Total', 'mc']; perf['part_cli'] = perf.clientes / perf.loc['Total', 'clientes']
T['perf'] = perf

# tendência: 1º quadrimestre x último quadrimestre (Jan-Abr x Ago-Nov), sem histórico de 2025
def tend(d):
    a = d[d.m.between(1, 4)]; b = d[d.m.between(8, 11)]
    return pd.Series(dict(rs_a=a['R$'].sum(), rs_b=b['R$'].sum(), t_a=a.Peso.sum() / 1e3, t_b=b.Peso.sum() / 1e3))
tg = pd.DataFrame({nm: tend(d) for nm, d in [('Total', v)] + [(s, v[v.Sup == s]) for s in ['Varejo', 'Food Service']] + [(g, v[v.G == g]) for g in ORD_G]}).T
tg['var_rs'] = tg.rs_b / tg.rs_a - 1; tg['var_t'] = tg.t_b / tg.t_a - 1
tg['part_a'] = tg.t_a / tg.loc['Total', 't_a']; tg['part_b'] = tg.t_b / tg.loc['Total', 't_b']
tg['dpart'] = tg.part_b - tg.part_a
tg['class'] = np.select([tg.var_t > 0.05, tg.var_t < -0.05], ['Crescimento', 'Retração'], 'Estabilidade')
T['tend'] = tg

# mensal
mm = v.groupby('m').agg(rs=('R$', 'sum'), t=('Peso', 'sum'), mc=('MC', 'sum'))
mp = pos.groupby('m').agg(cli=('Código', 'nunique'), ped=('pedk', 'nunique'))
mm = mm.join(mp); mm['t'] /= 1e3; mm['preco'] = mm.rs / (mm.t * 1e3); mm['ticket'] = mm.rs / mm.ped
mm['freq'] = mm.ped / mm.cli; mm['posit'] = mm.cli / K['emp']['clientes']
mm['skus_ped'] = pos.groupby(['m', 'pedk'])['Cód. Prod.'].nunique().groupby('m').mean()
mm['skus_pdv'] = pos.groupby(['m', 'Código'])['Cód. Prod.'].nunique().groupby('m').mean()
mm['rs_ac'] = mm.rs.cumsum(); mm['t_ac'] = mm.t.cumsum(); mm['du'] = v.groupby('m').dia.nunique()
mm['t_du'] = mm.t / mm.du
mm.index = [MO[i - 1] for i in mm.index]
T['mensal'] = mm
mg = v.groupby(['G', 'm']).Peso.sum().unstack().div(1e3).reindex(ORD_G); mg.columns = MO; T['mensal_g'] = mg

# ---------------- segmentações ----------------
def seg(keys, d=v):
    g = d.groupby(keys).agg(rs=('R$', 'sum'), t=('Peso', 'sum'), mc=('MC', 'sum'))
    p = d[d['R$'] > 0].groupby(keys).agg(cli=('Código', 'nunique'), ped=('pedk', 'nunique'))
    g = g.join(p); g['t'] /= 1e3; g['pmc'] = g.mc / g.rs; g['mckg'] = g.mc / (g.t * 1e3); g['preco'] = g.rs / (g.t * 1e3)
    g['ticket'] = g.rs / g.ped; g['part'] = g.rs / v['R$'].sum()
    return g.sort_values('rs', ascending=False)
T['canal'] = seg(['Sup', 'Sub Canal']); T['uf'] = seg(['UF']); T['vend'] = seg(['G', 'Equipe - CARTEIRA', 'Vendedor - CARTEIRA'])
T['equipe'] = seg(['G', 'Equipe - CARTEIRA']); T['reg_nova'] = seg(['Regional'])
reg5 = {'SP': 'Sudeste', 'RJ': 'Sudeste', 'MG': 'Sudeste', 'ES': 'Sudeste', 'PR': 'Sul', 'SC': 'Sul', 'RS': 'Sul',
        'GO': 'Centro-Oeste', 'MT': 'Centro-Oeste', 'MS': 'Centro-Oeste', 'DF': 'Centro-Oeste'}
v['Macro'] = v.UF.map(reg5).fillna(v.UF.map(lambda u: 'Norte' if u in ('AM', 'PA', 'AC', 'RO', 'RR', 'AP', 'TO') else 'Nordeste'))
T['macro'] = seg(['Macro'])

# ---------------- modelo de atendimento ----------------
def gtm(d):
    rows = []
    for mo, x in d.groupby('Modelo'):
        xp = x[x['R$'] > 0]; cm = xp.groupby(['Código', 'm']).size()
        a = x[x.m.between(1, 4)].Peso.sum(); b = x[x.m.between(8, 11)].Peso.sum()
        rows.append(dict(Modelo=mo, clientes=xp['Código'].nunique(), rs=x['R$'].sum(), t=x.Peso.sum() / 1e3, mc=x.MC.sum(),
                         ped=xp.pedk.nunique(), ticket=x['R$'].sum() / xp.pedk.nunique(), freq=xp.pedk.nunique() / len(cm),
                         skus_pdv=xp.groupby('Código')['Cód. Prod.'].nunique().mean(),
                         skus_ped=xp.groupby('pedk')['Cód. Prod.'].nunique().mean(), posit=len(cm) / (xp['Código'].nunique() * 11),
                         rs_cli=x['R$'].sum() / xp['Código'].nunique(), var_t=b / a - 1))
    g = pd.DataFrame(rows).set_index('Modelo'); g['part'] = g.rs / g.rs.sum(); g['pmc'] = g.mc / g.rs; g['mckg'] = g.mc / (g.t * 1e3)
    return g.sort_values('rs', ascending=False)
T['gtm'] = gtm(v)
# PDVs alcançados pelos distribuidores (sell out)
sok = so[so.rsok] if 'rsok' in so else so
T['so_dist'] = sok.groupby('Agente').agg(pdvs=('PDV', 'nunique'), rs=('RS', 'sum'), kg=('KG', 'sum'), ufs=('UF', 'nunique'),
                                         meses=('m', 'nunique')).sort_values('pdvs', ascending=False)
K['so'] = dict(pdvs=int(sok.PDV.nunique()), dist=int(sok.Agente.nunique()), rs=float(sok.RS.sum()), t=float(sok.KG.sum() / 1e3),
               skus=float(sok.groupby(['PDV', 'm']).SKUs.max().mean()))

# ---------------- malha e cobertura ----------------
norm = lambda s: unicodedata.normalize('NFKD', str(s)).encode('ascii', 'ignore').decode().upper().replace('-', ' ').strip()
IBGE = dict(AC=22, AL=102, AP=16, AM=62, BA=417, CE=184, DF=1, ES=78, GO=246, MA=217, MT=142, MS=79, MG=853, PA=144, PB=223,
            PR=399, PE=185, PI=224, RJ=92, RN=167, RS=497, RO=52, RR=15, SC=295, SP=645, SE=75, TO=139)
md = set(zip(pos.UF, pos.mun)); ms = set(zip(sok.UF, sok.Cidade.map(norm)))
cov = []
for uf, tot in IBGE.items():
    a = {m for u, m in md if u == uf}; b = {m for u, m in ms if u == uf}
    x = v[v.UF == uf]
    cov.append(dict(UF=uf, municipios_ibge=tot, mun_direto=len(a), mun_sellout_extra=len(b - a), mun_total=min(len(a | b), tot),
                    rs=x['R$'].sum(), t=x.Peso.sum() / 1e3, clientes=x['Código'].nunique(),
                    pdvs_sellout=sok[sok.UF == uf].PDV.nunique(), macro=reg5.get(uf, 'Norte' if uf in ('AM', 'PA', 'AC', 'RO', 'RR', 'AP', 'TO') else 'Nordeste')))
cov = pd.DataFrame(cov).set_index('UF'); cov['cobertura'] = cov.mun_total / cov.municipios_ibge; cov['gap'] = cov.municipios_ibge - cov.mun_total
cov['rs_mun'] = cov.rs / cov.mun_total.replace(0, np.nan)
T['cob'] = cov.sort_values('gap', ascending=False)
K['cob'] = dict(ibge=int(cov.municipios_ibge.sum()), atend=int(cov.mun_total.sum()), direto=int(cov.mun_direto.sum()),
                cob=float(cov.mun_total.sum() / cov.municipios_ibge.sum()))
T['malha'] = v.groupby(['G', 'Modelo', 'UF']).agg(clientes=('Código', 'nunique'), rs=('R$', 'sum'), t=('Peso', 'sum')).assign(t=lambda x: x.t / 1e3).sort_values('rs', ascending=False)

# ---------------- positivação e dinâmica da carteira ----------------
cm = pos.groupby(['Código', 'm']).agg(rs=('R$', 'sum')).reset_index()
act = cm.pivot_table(index='Código', columns='m', values='rs', aggfunc='sum').reindex(columns=range(1, 12)).notna()
info = pos.groupby('Código').agg(G=('G', lambda s: s.mode().iat[0]), Sup=('Sup', 'first'), cad=('cad', 'first'),
                                 Modelo=('Modelo', lambda s: s.mode().iat[0]), Sub=('Sub Canal', lambda s: s.mode().iat[0]),
                                 UF=('UF', 'first'), nome=('Nome Fantasia', 'first'), grupo=('Cliente', 'first'))
info['meses'] = act.sum(axis=1)
info['novo_cad'] = info.cad >= '2026-01-01'
pm = pd.DataFrame({'clientes': act.sum(axis=0).values}, index=MO)
pm['posit'] = pm.clientes / len(act)
first = act.idxmax(axis=1); pm['novos_cad'] = [((first == i + 1) & info.novo_cad).sum() for i in range(11)]
pm['primeira_compra_ano'] = [(first == i + 1).sum() for i in range(11)]
# saída: comprou no mês m e não comprou de m+1 até nov (só até ago, para ter 3 meses de observação)
last = act.iloc[:, ::-1].idxmax(axis=1)
pm['ultima_compra'] = [(last == i + 1).sum() for i in range(11)]
T['posit_m'] = pm
pg = pd.DataFrame({g: act[info.G.eq(g)].mean(axis=0).values for g in ORD_G}, index=MO).T; T['posit_g'] = pg
K['posit'] = dict(base=len(act), media=float(act.values.mean()), novos_cad=int(info.novo_cad.sum()),
                  rs_novos=float(pos[pos['Código'].isin(info.index[info.novo_cad])]['R$'].sum()))
# matriz: Jun-Ago (anterior) x Set-Nov (atual)
A = act[[6, 7, 8]].any(axis=1); B = act[[9, 10, 11]].any(axis=1); E = act[[1, 2, 3, 4, 5]].any(axis=1)
st = pd.Series('Sem compra nos dois trimestres', index=act.index)
st[A & B] = 'Retido'; st[A & ~B] = 'Perdido (inativado)'; st[~A & B & E] = 'Reativado'; st[~A & B & ~E] = 'Novo'
rsA = pos[pos.m.between(6, 8)].groupby('Código')['R$'].sum(); rsB = pos[pos.m.between(9, 11)].groupby('Código')['R$'].sum()
tA = pos[pos.m.between(6, 8)].groupby('Código').Peso.sum(); tB = pos[pos.m.between(9, 11)].groupby('Código').Peso.sum()
din = pd.DataFrame({'status': st, 'rsA': rsA, 'rsB': rsB, 'tA': tA, 'tB': tB}).fillna(0).join(info)
mat = din.groupby('status').agg(clientes=('rsA', 'size'), rs_ant=('rsA', 'sum'), rs_atual=('rsB', 'sum'), t_ant=('tA', 'sum'), t_atual=('tB', 'sum'))
mat = mat.reindex(['Retido', 'Novo', 'Reativado', 'Perdido (inativado)', 'Sem compra nos dois trimestres'])
mat['t_ant'] /= 1e3; mat['t_atual'] /= 1e3; baseA = A.sum(); mat['pct_base'] = mat.clientes / baseA
T['din'] = mat
nP = (st == 'Perdido (inativado)').sum(); nN = (st == 'Novo').sum(); nR = (st == 'Reativado').sum(); nRt = (st == 'Retido').sum()
K['din'] = dict(baseA=int(baseA), baseB=int(B.sum()), perdidos=int(nP), novos=int(nN), reativ=int(nR), retidos=int(nRt),
                saldo=int(nN + nR - nP), tx_perda=float(nP / baseA), tx_ret=float(nRt / baseA), tx_aq=float(nN / baseA),
                tx_reat=float(nR / baseA), rs_perd=float(mat.loc['Perdido (inativado)', 'rs_ant']),
                rs_perd_pct=float(mat.loc['Perdido (inativado)', 'rs_ant'] / rsA.sum()))
dg = din[din.status.isin(['Retido', 'Perdido (inativado)', 'Novo', 'Reativado'])].groupby(['G', 'status']).size().unstack().reindex(ORD_G).fillna(0)
dg['base'] = dg['Retido'] + dg['Perdido (inativado)']; dg['tx_perda'] = dg['Perdido (inativado)'] / dg.base; dg['tx_ret'] = dg['Retido'] / dg.base
dg['rs_perd'] = din[din.status.eq('Perdido (inativado)')].groupby('G').rsA.sum()
T['din_g'] = dg
# sinais antes da perda (Jun-Ago): perdidos x retidos
pa = pos[pos.m.between(6, 8)]
ca = pa.groupby('Código').agg(rs=('R$', 'sum'), kg=('Peso', 'sum'), ped=('pedk', 'nunique'), skus=('Cód. Prod.', 'nunique'), meses=('m', 'nunique'))
ca['preco'] = ca.rs / ca.kg; ca = ca.join(st.rename('status'))
# tendência dentro do ano: Jan-Mai x Jun-Ago, só para quem comprou nos dois períodos
c1 = pos[pos.m.between(1, 5)].groupby('Código').agg(rs1=('R$', 'sum'), ped1=('pedk', 'nunique'), sk1=('Cód. Prod.', 'nunique'))
ca = ca.join(c1)
ca['dfreq'] = (ca.ped / 3) / (ca.ped1 / 5) - 1; ca['dmix'] = ca.skus / ca.sk1 - 1
sig = ca[ca.status.isin(['Retido', 'Perdido (inativado)'])].groupby('status').agg(
    clientes=('rs', 'size'), rs_med=('rs', 'median'), kg_med=('kg', 'median'), ped_med=('ped', 'median'), skus_med=('skus', 'median'),
    meses_med=('meses', 'mean'), preco_med=('preco', 'median'), queda_freq=('dfreq', lambda s: (s.dropna() < -0.3).mean()),
    queda_mix=('dmix', lambda s: (s.dropna() < -0.3).mean()))
T['sinais'] = sig

# ---------------- mix ----------------
sk = pos.groupby('Código')['Cód. Prod.'].nunique()
fx = pd.cut(sk, [0, 1, 3, 5, 10, 999], labels=['1 SKU', '2 a 3 SKUs', '4 a 5 SKUs', '6 a 10 SKUs', 'Mais de 10 SKUs'])
rs_cli = pos.groupby('Código')['R$'].sum()
mix = pd.DataFrame({'clientes': fx.value_counts().sort_index(), 'rs': rs_cli.groupby(fx).sum()}); mix['pct_cli'] = mix.clientes / mix.clientes.sum(); mix['pct_rs'] = mix.rs / mix.rs.sum()
mix['rs_cli'] = mix.rs / mix.clientes
T['mix_faixa'] = mix
K['mix'] = dict(media=float(sk.mean()), mediana=float(sk.median()), p25=float(sk.quantile(.25)), p75=float(sk.quantile(.75)),
                p90=float(sk.quantile(.9)), baixo=float((sk <= 3).mean()), rs_baixo=float(rs_cli[sk <= 3].sum() / rs_cli.sum()))
skm = pos.groupby(['Código', 'm'])['Cód. Prod.'].nunique()
def mixby(col):
    g = pos.groupby(col)
    out = pd.DataFrame({'skus_pdv_ano': pos.groupby([col, 'Código'])['Cód. Prod.'].nunique().groupby(col).mean(),
                        'skus_pdv_mes': pos.groupby([col, 'Código', 'm'])['Cód. Prod.'].nunique().groupby(col).mean(),
                        'skus_ped': pos.groupby([col, 'pedk'])['Cód. Prod.'].nunique().groupby(col).mean(),
                        'skus_ativos': g['Cód. Prod.'].nunique(), 'pedidos': g.pedk.nunique(),
                        'kg_ped': g.Peso.sum() / g.pedk.nunique()})
    return out
T['mix_g'] = mixby('G').reindex(ORD_G); T['mix_canal'] = mixby('Sub Canal').sort_values('skus_pdv_ano', ascending=False)
T['mix_modelo'] = mixby('Modelo'); T['mix_uf'] = mixby('UF')
T['dens_m'] = pd.DataFrame({'skus_ped': pos.groupby(['m', 'pedk'])['Cód. Prod.'].nunique().groupby('m').mean(),
                            'kg_ped': pos.groupby('m').Peso.sum() / pos.groupby('m').pedk.nunique()}, index=range(1, 12)).set_axis(MO)
T['dens_vend'] = pos.groupby(['G', 'Vendedor - CARTEIRA']).agg(ped=('pedk', 'nunique'), rs=('R$', 'sum')).join(
    pos.groupby(['G', 'Vendedor - CARTEIRA', 'pedk'])['Cód. Prod.'].nunique().groupby(['G', 'Vendedor - CARTEIRA']).mean().rename('skus_ped'))
T['dens_vend'] = T['dens_vend'][T['dens_vend'].ped >= 200].sort_values('skus_ped')
# produtos: quantos clientes compram cada categoria (venda complementar)
cat = pos.groupby('Categoria').agg(clientes=('Código', 'nunique'), rs=('R$', 'sum'), t=('Peso', 'sum')).sort_values('rs', ascending=False)
cat['penetr'] = cat.clientes / pos['Código'].nunique(); cat['t'] /= 1e3; T['cat'] = cat

# ---------------- frequência e ticket ----------------
fr = pos.groupby(['Código', 'm']).pedk.nunique().groupby('Código').mean()
ff = pd.cut(fr, [0, 1, 2, 4, 8, 999], labels=['1 pedido/mês', '2 pedidos/mês', '3 a 4 pedidos/mês', '5 a 8 pedidos/mês', 'Mais de 8 pedidos/mês'])
fq = pd.DataFrame({'clientes': ff.value_counts().sort_index(), 'rs': rs_cli.groupby(ff).sum()}); fq['pct_cli'] = fq.clientes / fq.clientes.sum(); fq['pct_rs'] = fq.rs / fq.rs.sum()
T['freq_faixa'] = fq
ms_ = act.sum(axis=1); fm = pd.cut(ms_, [0, 3, 6, 9, 11], labels=['1 a 3 meses', '4 a 6 meses', '7 a 9 meses', '10 a 11 meses'])
fqm = pd.DataFrame({'clientes': fm.value_counts().sort_index(), 'rs': rs_cli.groupby(fm).sum()}); fqm['pct_cli'] = fqm.clientes / fqm.clientes.sum(); fqm['pct_rs'] = fqm.rs / fqm.rs.sum()
T['freq_meses'] = fqm
def ft(col):
    x = pos.groupby(col); cmx = pos.groupby([col, 'Código', 'm']).size().groupby(col).size()
    o = pd.DataFrame({'pedidos': x.pedk.nunique(), 'clientes': x['Código'].nunique(), 'rs': v.groupby(col)['R$'].sum(), 'cli_mes': cmx})
    o['ticket'] = o.rs / o.pedidos; o['freq'] = o.pedidos / o.cli_mes; o['rs_cli_mes'] = o.rs / o.cli_mes; o['rs_cli_ano'] = o.rs / o.clientes
    return o.sort_values('rs', ascending=False)
T['ft_g'] = ft('G').reindex(ORD_G); T['ft_canal'] = ft('Sub Canal'); T['ft_modelo'] = ft('Modelo'); T['ft_uf'] = ft('UF')
T['ft_vend'] = ft('Vendedor - CARTEIRA')

# ---------------- faseamento ----------------
fs = v.pivot_table(index='m', columns='sem', values='R$', aggfunc='sum').fillna(0)
fsp = fs.div(fs.sum(axis=1), axis=0); fsp.index = MO; fsp.columns = ['Semana 1', 'Semana 2', 'Semana 3', 'Semana 4', 'Semana 5']
T['fase'] = fsp
fg = v.pivot_table(index='G', columns='sem', values='R$', aggfunc='sum').fillna(0); fg = fg.div(fg.sum(axis=1), axis=0).reindex(ORD_G)
fg.columns = fsp.columns; T['fase_g'] = fg
# última semana útil: últimos 7 dias corridos do mês
v['ult7'] = v.dia.dt.day > v.dia.dt.days_in_month - 7
u7 = v.groupby('m').apply(lambda x: x.loc[x.ult7, 'R$'].sum() / x['R$'].sum()); u7.index = MO
T['ult7'] = u7
u7g = v.groupby('G').apply(lambda x: x.loc[x.ult7, 'R$'].sum() / x['R$'].sum()).reindex(ORD_G); T['ult7_g'] = u7g
K['fase'] = dict(ult7=float(v.loc[v.ult7, 'R$'].sum() / v['R$'].sum()), s1=float(fsp['Semana 1'].mean()),
                 s4e5=float((fsp['Semana 4'] + fsp['Semana 5']).mean()), dias_ult7=7 / 30.4)

# ---------------- descontos (resultados de outubro) ----------------
r['G'] = r.Regional.map(GN).fillna(r.Regional.str.replace('GERENTE ', '').str.title())
r['pd'] = r.Descontos / r['Receita Bruta']
pvy = r['% vs PY']
r['vol_py'] = np.where(pvy > -1, r.Volume / (1 + pvy), np.nan)
r['preco_py'] = r['Preço Médio'] - r['Δ R$/KG vs PY']
r.loc[r.vol_py.isna(), 'preco_py'] = np.nan
def dsc(keys):
    g = r.groupby(keys).agg(rb=('Receita Bruta', 'sum'), desc=('Descontos', 'sum'), vol=('Volume', 'sum'), mc=('MC', 'sum'))
    g['pd'] = g.desc / g.rb; g['vol'] /= 1e3; g['pmc'] = g.mc / (g.rb - g.desc); return g.sort_values('desc', ascending=False)
T['desc_g'] = dsc('G'); T['desc_cart'] = dsc(['G', 'Carteira']); T['desc_linha'] = dsc('Linha de Produto'); T['desc_atu'] = dsc('Atuação')
fxd = pd.cut(r.pd, [-1, 0, 0.05, 0.10, 0.15, 9], labels=['0%', 'Até 5%', '5% a 10%', '10% a 15%', 'Acima de 15%'])
ok = r.vol_py.notna() & (r.vol_py > 0)
dfx = r.groupby(fxd).agg(linhas=('Volume', 'size'), rb=('Receita Bruta', 'sum'), desc=('Descontos', 'sum'), vol=('Volume', 'sum'))
dfx['vol_py'] = r[ok].groupby(fxd[ok]).vol_py.sum(); dfx['vol_ok'] = r[ok].groupby(fxd[ok]).Volume.sum()
dfx['var_vol'] = dfx.vol_ok / dfx.vol_py - 1; dfx['mc'] = r.groupby(fxd).MC.sum(); dfx['pmc'] = dfx.mc / (dfx.rb - dfx.desc)
dfx['vol'] /= 1e3; T['desc_faixa'] = dfx
rr = r[ok & (r.Volume > 500)]
rho, pv = spearmanr(rr.pd, rr['% vs PY'])
K['desc'] = dict(rb=float(r['Receita Bruta'].sum()), desc=float(r.Descontos.sum()), pd=float(r.Descontos.sum() / r['Receita Bruta'].sum()),
                 rho=float(rho), p=float(pv), n=int(len(rr)), vol=float(r.Volume.sum() / 1e3), vol_py=float(r[ok].vol_py.sum() / 1e3),
                 vol_ok=float(r[ok].Volume.sum() / 1e3), mc=float(r.MC.sum()))
# elasticidade aproximada por linha de produto: compara carteiras com e sem desconto
# descontos altos sem crescimento: carteira x produto com desconto > 10% e volume <= ano anterior
imp = r[ok & (r.pd > 0.10) & (r['% vs PY'] <= 0)].sort_values('Descontos', ascending=False)
T['desc_improd'] = imp[['G', 'Carteira', 'Produto', 'Volume', 'vol_py', '% vs PY', 'Receita Bruta', 'Descontos', 'pd', 'MC']]
K['desc']['improd'] = float(imp.Descontos.sum()); K['desc']['improd_n'] = int(len(imp))
# preço x volume (outubro vs outubro do ano anterior) e decomposição
rv = r[ok].copy(); rv['rec_py'] = rv.vol_py * rv.preco_py; rv['rec'] = rv['Receita Bruta']
dec = dict(rec_py=rv.rec_py.sum(), rec=rv.rec.sum(), efeito_vol=((rv.Volume - rv.vol_py) * rv.preco_py).sum(),
           efeito_preco=((rv['Preço Médio'] - rv.preco_py) * rv.Volume).sum())
dec['novos'] = r[~ok]['Receita Bruta'].sum()
K['yoy_out'] = {k: float(x) for k, x in dec.items()}
yg = rv.groupby('G').agg(vol=('Volume', 'sum'), vol_py=('vol_py', 'sum'), rec=('rec', 'sum'), rec_py=('rec_py', 'sum'))
yg['var_vol'] = yg.vol / yg.vol_py - 1; yg['var_rec'] = yg.rec / yg.rec_py - 1; yg['preco'] = yg.rec / yg.vol; yg['preco_py'] = yg.rec_py / yg.vol_py
yg['var_preco'] = yg.preco / yg.preco_py - 1; T['yoy_g'] = yg

# ---------------- exportação ----------------
ex = nf[nf['Gerente - CARTEIRA'].eq('GERENTE EXPORTACAO')].copy(); ex['m'] = ex['Emissão'].dt.month
T['exp_m'] = ex.groupby('m').agg(rs=('Valor', 'sum'), t=('Peso', 'sum')).reindex(range(1, 12)).fillna(0).set_axis(MO).assign(t=lambda x: x.t / 1e3)
T['exp_cli'] = ex.groupby('Razão Social').agg(rs=('Valor', 'sum'), t=('Peso', 'sum'), notas=('Nº N.Fiscal', 'nunique'), meses=('m', 'nunique')).sort_values('rs', ascending=False).assign(t=lambda x: x.t / 1e3)
T['exp_cli']['part'] = T['exp_cli'].rs / T['exp_cli'].rs.sum()
re_ = r[r.Regional.eq('GERENTE EXPORTACAO')]; rd = r[r.Regional.isin(GN.keys())]
def rent(x):
    rl = x['Receita Bruta'].sum() - x.Descontos.sum()
    return dict(rb=x['Receita Bruta'].sum(), rl=rl, vol=x.Volume.sum(), mc=x.MC.sum(), pmc=x.MC.sum() / rl, mckg=x.MC.sum() / x.Volume.sum(), preco=rl / x.Volume.sum(), pd=x.Descontos.sum() / x['Receita Bruta'].sum())
K['exp'] = dict(rs=float(ex.Valor.sum()), t=float(ex.Peso.sum() / 1e3), part_rs=float(ex.Valor.sum() / (v['R$'].sum() + ex.Valor.sum())),
                part_t=float(ex.Peso.sum() / (v.Peso.sum() + ex.Peso.sum())), clientes=int(ex['Razão Social'].nunique()),
                top1=float(T['exp_cli'].part.iat[0]), out_exp=rent(re_), out_dom=rent(rd))
T['exp_prod'] = ex.groupby('Descrição Produto').agg(rs=('Valor', 'sum'), t=('Peso', 'sum')).sort_values('rs', ascending=False).assign(t=lambda x: x.t / 1e3)

# ---------------- concentração ----------------
def conc(d, nm):
    g = d.groupby('Cliente')['R$'].sum().sort_values(ascending=False); tot = g.sum()
    c = g.cumsum() / tot; n80 = int((c < 0.8).sum() + 1)
    return dict(Unidade=nm, fat=tot, top10=g.head(10).sum(), p10=g.head(10).sum() / tot, top20=g.head(20).sum(), p20=g.head(20).sum() / tot,
                grupos=len(g), n80=n80, p80=n80 / len(g), top1=g.index[0], p1=g.iat[0] / tot)
cc = [conc(v, 'Total'), conc(v[v.Sup == 'Varejo'], 'Varejo'), conc(v[v.Sup == 'Food Service'], 'Food Service')]
cc += [conc(v[v.G == g], g) for g in ORD_G] + [conc(v[v.Regional == g], g) for g in sorted(v.Regional.unique())]
T['conc'] = pd.DataFrame(cc).set_index('Unidade')
top = v.groupby('Cliente').agg(rs=('R$', 'sum'), t=('Peso', 'sum'), mc=('MC', 'sum'), G=('G', lambda s: s.mode().iat[0]),
                               canal=('Sub Canal', lambda s: s.mode().iat[0])).sort_values('rs', ascending=False)
top['part'] = top.rs / top.rs.sum(); top['acum'] = top.part.cumsum(); top['pmc'] = top.mc / top.rs; top['t'] /= 1e3
T['top'] = top.head(30)
par = top.rs.cumsum() / top.rs.sum(); T['pareto'] = pd.DataFrame({'pct_grupos': np.arange(1, len(par) + 1) / len(par), 'pct_rs': par.values})

# ---------------- árvore de crescimento: Jan-Mar x Set-Nov ----------------
def comp(d):
    dp = d[d['R$'] > 0]; cmx = dp.groupby(['Código', 'm']).size()
    return dict(rs=d['R$'].sum(), cli_mes=len(cmx) / d.m.nunique(), freq=dp.pedk.nunique() / len(cmx),
                skus_ped=dp.groupby('pedk')['Cód. Prod.'].nunique().mean(), kg_sku=d.Peso.sum() / dp.groupby('pedk')['Cód. Prod.'].nunique().sum(),
                preco=d['R$'].sum() / d.Peso.sum(), meses=d.m.nunique())
arv = {}
for nm, d in [('Total', v), ('Varejo', v[v.Sup == 'Varejo']), ('Food Service', v[v.Sup == 'Food Service'])] + [(g, v[v.G == g]) for g in ORD_G]:
    a = comp(d[d.m.between(1, 3)]); b = comp(d[d.m.between(9, 11)])
    # receita mensal = clientes/mês x pedidos/cliente x SKUs/pedido x kg/SKU x R$/kg
    ra, rb = a['rs'] / 3, b['rs'] / 3
    lr = np.log(rb / ra); eff = {}
    for k in ['cli_mes', 'freq', 'skus_ped', 'kg_sku', 'preco']:
        eff[k] = np.log(b[k] / a[k]) / lr * (rb - ra) if lr != 0 else 0
    arv[nm] = dict(rs_a=ra, rs_b=rb, var=rb / ra - 1, **{f'{k}_a': a[k] for k in eff}, **{f'{k}_b': b[k] for k in eff}, **{f'ef_{k}': e for k, e in eff.items()})
T['arvore'] = pd.DataFrame(arv).T

# ---------------- correlações (por cliente, venda direta e indireta) ----------------
cl = pos.groupby('Código').agg(rs=('R$', 'sum'), kg=('Peso', 'sum'), ped=('pedk', 'nunique'), skus=('Cód. Prod.', 'nunique'), meses=('m', 'nunique'))
cl['ticket'] = cl.rs / cl.ped; cl['freq'] = cl.ped / cl.meses; cl['preco'] = cl.rs / cl.kg
mcc = v.groupby('Código').MC.sum(); cl['pmc'] = mcc / cl.rs
cl = cl[(cl.kg > 0) & (cl.rs > 0)]
cor = []
def addc(a, b, x, y, d, tipo):
    rho, p = spearmanr(d[x], d[y], nan_policy='omit'); cor.append(dict(Relação=f'{a} x {b}', rho=rho, p=p, n=len(d), Classificação=tipo))
addc('SKUs por cliente', 'faturamento do cliente', 'skus', 'rs', cl, 'Correlação')
addc('SKUs por cliente', 'meses com compra', 'skus', 'meses', cl, 'Correlação')
addc('Pedidos por mês', 'ticket médio', 'freq', 'ticket', cl, 'Correlação')
addc('Preço médio do cliente', 'volume do cliente', 'preco', 'kg', cl, 'Correlação')
addc('Preço médio do cliente', 'margem % do cliente', 'preco', 'pmc', cl, 'Correlação')
addc('% de desconto (carteira x produto, out.)', 'variação de volume contra out. do ano anterior', 'pd', '% vs PY', rr, 'Correlação')
cv = cov[cov.mun_total > 0]; addc('Cobertura de municípios (UF)', 'faturamento da UF', 'cobertura', 'rs', cv, 'Correlação')
tgu = v.groupby('UF').apply(lambda x: x[x.m.between(8, 11)].Peso.sum() / max(x[x.m.between(1, 4)].Peso.sum(), 1) - 1)
cv2 = cv.join(tgu.rename('cres')); addc('Cobertura de municípios (UF)', 'crescimento da UF no ano', 'cobertura', 'cres', cv2[cv2.rs > 5e6], 'Correlação')
T['cor'] = pd.DataFrame(cor)
T['canal_mg'] = T['canal'][['rs', 't', 'pmc', 'mckg', 'ticket']]

# ---------------- oportunidades (premissas editáveis no Excel) ----------------
# 1 mix: clientes de venda direta com SKUs abaixo da mediana do seu subcanal
cl2 = cl.join(info[['Sub', 'G', 'Modelo', 'UF']])
cl2['med_sub'] = cl2.groupby('Sub').skus.transform('median')
mixop = cl2[(cl2.skus < cl2.med_sub) & (cl2.Modelo != 'Distribuidores')].copy()
mixop['rs_sku'] = mixop.rs / mixop.skus; mixop['gap_sku'] = mixop.med_sub - mixop.skus; mixop['pot'] = mixop.rs_sku * mixop.gap_sku
mixop['kg_pot'] = mixop.kg / mixop.skus * mixop.gap_sku
# 2 frequência: clientes que compraram em 4 a 8 meses (intermitentes): meses faltantes x receita por mês ativo
fqop = cl2[(cl2.meses >= 4) & (cl2.meses <= 8)].copy(); fqop['rs_mes'] = fqop.rs / fqop.meses; fqop['gap_m'] = 11 - fqop.meses
fqop['pot'] = fqop.rs_mes * fqop.gap_m; fqop['kg_pot'] = fqop.kg / fqop.meses * fqop.gap_m
# 3 reativação: perdidos, receita trimestral Jun-Ago anualizada
rea = din[din.status.eq('Perdido (inativado)')].copy(); rea['pot'] = rea.rsA * 4; rea['kg_pot'] = rea.tA * 4
# 4 descontos improdutivos: outubro x 12
# 5 ticket: pedidos abaixo de 30 kg em subcanais de venda direta (frete e visita)
pk = pos.groupby(['pedk']).agg(kg=('Peso', 'sum'), rs=('R$', 'sum'), Modelo=('Modelo', 'first'), G=('G', 'first'))
peq = pk[(pk.kg < 30)]
K['ped_peq'] = dict(n=int(len(peq)), pct=float(len(peq) / len(pk)), rs=float(peq.rs.sum()), pct_rs=float(peq.rs.sum() / pk.rs.sum()))
T['ped_peq_g'] = peq.groupby('G').size().div(pk.groupby('G').size()).reindex(ORD_G)
# 6 queda de clientes relevantes: Set-Nov < 70% de Jan-Mar em clientes com R$ 300 mil+ em Jan-Mar
q1 = pos[pos.m.between(1, 3)].groupby('Cliente')['R$'].sum(); q4 = pos[pos.m.between(9, 11)].groupby('Cliente')['R$'].sum()
qq = pd.DataFrame({'q1': q1, 'q4': q4}).fillna(0); qq = qq[qq.q1 > 300000]; qq['var'] = qq.q4 / qq.q1 - 1
queda = qq[qq['var'] < -0.3].sort_values('q1', ascending=False); queda['pot'] = (queda.q1 - queda.q4) * 4
T['queda'] = queda
# 7 sell out: PDVs de distribuidores com 1 a 2 SKUs
sp = sok.groupby('PDV').agg(sk=('SKUs', 'max'), rs=('RS', 'sum'), kg=('KG', 'sum'), meses=('m', 'nunique'))
med_so = 2; sob = sp[sp.sk < med_so].copy(); sob['pot'] = sob.rs / sob.sk * (med_so - sob.sk)
K['so']['dist_sk'] = sp.sk.clip(upper=6).value_counts(normalize=True).sort_index().to_dict()
K['so']['med_sk'] = float(med_so); K['so']['pdv_baixo'] = int(len(sob)); K['so']['pot'] = float(sob.pot.sum())

OP = pd.DataFrame([
    dict(Oportunidade='Ampliar o mix nos clientes de venda direta abaixo da mediana de SKUs do subcanal', Região='Todas', Canal='Venda direta',
         Clientes=len(mixop), Pot_t=mixop.kg_pot.sum() / 1e3, Pot_rs=mixop.pot.sum(), Captura=0.25, Impacto='Alto', Complexidade='Média',
         Base='Receita por SKU do próprio cliente x SKUs que faltam para a mediana do subcanal'),
    dict(Oportunidade='Regularizar a compra de clientes intermitentes (4 a 8 meses com compra no ano)', Região='Todas', Canal='Todos',
         Clientes=len(fqop), Pot_t=fqop.kg_pot.sum() / 1e3, Pot_rs=fqop.pot.sum(), Captura=0.20, Impacto='Alto', Complexidade='Média',
         Base='Receita média por mês com compra x meses sem compra'),
    dict(Oportunidade='Reativar clientes que compraram em jun a ago e pararam em set a nov', Região='Todas', Canal='Todos',
         Clientes=len(rea), Pot_t=rea.kg_pot.sum() / 1e3, Pot_rs=rea.pot.sum(), Captura=0.30, Impacto='Médio', Complexidade='Baixa',
         Base='Receita de jun a ago x 4 (ano)'),
    dict(Oportunidade='Recuperar clientes relevantes em queda (set a nov 30% abaixo de jan a mar)', Região='Todas', Canal='Todos',
         Clientes=len(queda), Pot_t=np.nan, Pot_rs=queda.pot.sum(), Captura=0.30, Impacto='Alto', Complexidade='Média',
         Base='Diferença trimestral x 4'),
    dict(Oportunidade='Rever descontos acima de 10% sem crescimento de volume', Região='Todas', Canal='Todos',
         Clientes=K['desc']['improd_n'], Pot_t=0, Pot_rs=K['desc']['improd'] * 12, Captura=0.50, Impacto='Médio', Complexidade='Baixa',
         Base='Desconto de outubro x 12; ganho direto em margem'),
    dict(Oportunidade='Levar a 2 SKUs os PDVs de distribuidores que compram 1 SKU (sell out)', Região='Distribuidores com sell out', Canal='Distribuidores',
         Clientes=len(sob), Pot_t=np.nan, Pot_rs=sob.pot.sum(), Captura=0.15, Impacto='Médio', Complexidade='Alta',
         Base='Receita de sell out por SKU x SKUs até a mediana; receita do distribuidor, não da Catupiry'),
])
OP['Ganho_rs'] = OP.Pot_rs * OP.Captura
OP['Prioridade'] = OP.Ganho_rs.rank(ascending=False).astype(int)
T['op'] = OP.sort_values('Prioridade')
T['op_mix_g'] = mixop.groupby('G').agg(clientes=('rs', 'size'), pot=('pot', 'sum')).reindex(ORD_G)
T['op_fq_g'] = fqop.groupby('G').agg(clientes=('rs', 'size'), pot=('pot', 'sum')).reindex(ORD_G)
T['op_rea_g'] = rea.groupby('G').agg(clientes=('rsA', 'size'), pot=('pot', 'sum')).reindex(ORD_G)
T['op_mix_cli'] = mixop.sort_values('pot', ascending=False).head(50)
T['op_rea_cli'] = rea.sort_values('pot', ascending=False).head(50)[['nome', 'grupo', 'G', 'Sub', 'UF', 'rsA', 'tA', 'pot']]
T['ft_vend'] = T['ft_vend']

# ---------------- dicionário e mapa ----------------
K['bases'] = dict(nf_linhas=int(len(nf)), vm_linhas=int(len(v)), r_linhas=int(len(r)), so_linhas=int(len(so)),
                  nf_dev=int((nf.Valor < 0).sum()), clientes=int(v['Código'].nunique()), skus=int(v['Cód. Prod.'].nunique()),
                  vend=int(v['Vendedor - CARTEIRA'].nunique()), equipes=int(v['Equipe - CARTEIRA'].nunique()),
                  diversos_rs=float(nf[nf['Gerente - CARTEIRA'].eq('DIVERSOS')].Valor.sum()),
                  diversos_t=float(nf[nf['Gerente - CARTEIRA'].eq('DIVERSOS')].Peso.sum() / 1e3),
                  dup=int(nf.duplicated().sum()), ped_vazio=float((nf['Nº Pedido'].str.strip() == '').mean()),
                  canal_vazio=int((nf.CANAL == '-').sum()), filial_vazio=int((nf.Filial == '-').sum()),
                  mc_fonte=v.groupby('fonte').Peso.sum().div(v.Peso.sum()).to_dict())
pickle.dump(dict(T=T, K=K, MEM=MEM), open('data/diag.pkl', 'wb'))
print('ok')
