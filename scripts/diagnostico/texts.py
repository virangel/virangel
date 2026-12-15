# Textos do diagnóstico: riscos, matriz de gestão, memória de cálculo e números para o deck
import pickle, json, pandas as pd, numpy as np
D = pickle.load(open('data/diag.pkl', 'rb')); T, K = D['T'], D['K']

def nf(x, d=0):
    s = f'{x:,.{d}f}'; return s.replace(',', 'X').replace('.', ',').replace('X', '.')
P = lambda x, d=1: nf(x * 100, d) + '%'
MI = lambda x: 'R$ ' + nf(x / 1e6, 1) + ' mi'
k, tg, din, fx, cc = K['emp'], T['tend'], K['din'], K['fase'], T['conc']
cc = cc[~cc.index.duplicated()]
ka = T['canal'].loc[('Varejo', 'KEY ACCOUNT')]
# Nomes: as contas são escolhidas pelos dados; o nome de exibição vem de data/nomes_exibicao.csv
# (fora do repositório). Sem linha no arquivo, usa o nome da base.
NX = pd.read_csv('data/nomes_exibicao.csv', sep=';', dtype=str, keep_default_na=False).set_index('nome_base')
def rede(n): return NX.loc[n, 'rede'] if n in NX.index else n
def praca(n): return NX.loc[n, 'praca'] if n in NX.index else ''
def nome(n): return (rede(n) + ' ' + praca(n)).strip()
def junta(l): return l[0] if len(l) == 1 else ', '.join(l[:-1]) + ' e ' + l[-1]
def por_rede(ns):  # ex.: 'Rede A (SP, NE e RJ) e Rede B SP'
    gr = {}
    for n in ns: gr.setdefault(rede(n), []).append(praca(n))
    return junta([r + (' ' + p[0] if len(p) == 1 else ' (' + junta(p) + ')') for r, p in gr.items()])
top, top10 = T['top'], T['top'].head(10)
atac_g = top10[top10.canal == 'CASH NACIONAL'].index.tolist()  # contas de atacarejo nacional entre os 10 maiores grupos
atac = top.loc[atac_g, 'rs'].sum()
wm = top10.pmc.idxmin()  # conta de menor margem entre os 10 maiores grupos
kag = top[top.G == 'Key Account'].head(4)
kag = kag.assign(o=(kag.canal != 'KEY ACCOUNT').astype(int)).sort_values(['o', 'rs'], ascending=[True, False])
ka_redes = list(dict.fromkeys(rede(n) for n in kag.index))  # 4 maiores grupos da Key Account, redes antes de cash
sul1, exp1 = cc.loc['Sul', 'top1'], T['exp_cli'].index[0]
nomes = dict(atac_txt=por_rede(atac_g), atac_redes=junta(list(dict.fromkeys(rede(n) for n in atac_g))), atac_rs=float(atac),
             wm=nome(wm), wm_rs=float(top.loc[wm, 'rs']), wm_pmc=float(top.loc[wm, 'pmc']), ka_redes=', '.join(ka_redes),
             ka_grupos=int(cc.loc['Key Account', 'grupos']), sul1=nome(sul1), exp1=nome(exp1), exp1_rede=rede(exp1), n_atac=len(atac_g))
dfx = T['desc_faixa']; dg = T['din_g']; gtm = T['gtm']; cob = T['cob']; yo = K['yoy_out']
dist_sk1 = K['so']['dist_sk'][1]

riscos = pd.DataFrame([
    [1, f'Concentração em {["uma","duas","três","quatro","cinco","seis"][len(atac_g)-1]} contas de atacarejo', f'{nomes["atac_txt"]} somam {MI(atac)}, {P(atac / k["fat_liq"])} do faturamento. Na Key Account, os 10 maiores grupos são {P(cc.loc["Key Account", "p10"])} da gerência.',
     'Uma negociação perdida tira de 2% a 3% da receita da empresa de uma vez', 'Part. dos 4 maiores grupos; Top 10 por gerência (mensal)'],
    [2, 'Margem baixa nas contas nacionais', f'Subcanal Key Account: {P(ka.pmc)} de margem ({nf(ka.mckg, 2)} R$/kg) sobre {MI(ka.rs)}. {nomes["wm"]}: {P(nomes["wm_pmc"])} de margem em {MI(nomes["wm_rs"])}.',
     'Crescer nessas contas reduz a margem média; cada 1 p.p. na Key Account vale cerca de R$ 1,8 mi no ano', '% MC e MC R$/kg por conta (mensal)'],
    [3, 'Faturamento concentrado no fim do mês', f'{P(fx["ult7"])} do faturamento sai nos últimos 7 dias do mês, que são cerca de 23% dos dias. Key Account: {P(T["ult7_g"]["Key Account"])}; Sul: {P(T["ult7_g"]["Sul"])}. Semana 1: {P(fx["s1"])}.',
     'Pressão logística, risco de não faturar o que foi vendido e desconto para fechar o mês', '% do faturamento nos últimos 7 dias (semanal)'],
    [4, 'Perda de clientes no Food Service e em SP', f'De jun a ago para set a nov, {din["perdidos"]} clientes pararam de comprar ({P(din["tx_perda"])} da base). Food Brasil: {int(dg.loc["Food Brasil", "Perdido (inativado)"])}; SP: {int(dg.loc["SP", "Perdido (inativado)"])} ({P(dg.loc["SP", "tx_perda"])} da base da gerência).',
     f'Saldo líquido de {din["saldo"]} clientes no trimestre; {MI(din["rs_perd"] * 4)} por ano se não voltarem', 'Clientes perdidos, novos e reativados (mensal)'],
    [5, 'Mix raso no Food Service direto e no televendas', f'Televendas: {nf(T["mix_modelo"].loc["Televendas (TLV)", "skus_ped"], 2)} SKUs por pedido e {nf(T["mix_modelo"].loc["Televendas (TLV)", "skus_pdv_ano"], 1)} SKUs por cliente no ano. {P(K["mix"]["baixo"])} dos clientes compram até 3 SKUs.',
     'Receita por cliente baixa e alto custo de atender: o cliente com até 3 SKUs fatura em média R$ 45 mil por ano', 'SKUs por PDV e por pedido (mensal)'],
    [6, 'Retração em Leste, Key Account e NE', f'Volume de ago a nov contra jan a abr: Leste {P(tg.loc["Leste", "var_t"])}, Key Account {P(tg.loc["Key Account", "var_t"])}, NE {P(tg.loc["NE", "var_t"])}. Em outubro, contra o ano anterior: Key Account {P(T["yoy_g"].loc["Key Account", "var_vol"])} e Sul {P(T["yoy_g"].loc["Sul", "var_vol"])} em volume.',
     'Três gerências que somam 36% do volume perdendo participação', 'Volume mensal contra ano anterior por gerência'],
    [7, 'Dependência de poucos distribuidores', f'{int(gtm.loc["Distribuidores", "clientes"])} distribuidores respondem por {P(gtm.loc["Distribuidores", "part"])} do faturamento. No Sul, a {nomes["sul1"]} sozinha é {P(cc.loc["Sul", "p1"])} da gerência.',
     'A saída de um distribuidor regional derruba a cobertura indireta de uma vez', 'Part. dos 3 maiores distribuidores por gerência; sell out mensal'],
    [8, 'Descontos altos sem retorno em volume', f'Em outubro, as combinações carteira e produto com desconto acima de 15% venderam {P(dfx.loc["Acima de 15%", "var_vol"])} de volume contra o ano anterior, com margem de {P(dfx.loc["Acima de 15%", "pmc"])}. Contas estratégicas: {P(T["desc_atu"].loc["CONTAS ESTRATÉGICAS", "pd"])} de desconto.',
     f'{MI(K["desc"]["improd"] * 12)} por ano em desconto acima de 10% sem crescimento de volume', '% desconto por carteira x variação de volume (mensal)'],
    [9, 'Exportação dependente de um cliente', f'{MI(K["exp"]["rs"])} no ano ({P(K["exp"]["part_rs"], 2)} do faturamento), {P(K["exp"]["top1"])} com a {nomes["exp1"]}. Em outubro, volume {P(T["yoy_g"].loc["Exportacao", "var_vol"])} contra o ano anterior.',
     'Sem esse cliente a exportação praticamente deixa de existir', 'Faturamento de exportação por cliente (mensal)'],
    [10, 'Cobertura direta baixa fora do Sudeste e do Sul', f'Venda direta em {K["cob"]["direto"]} dos {nf(K["cob"]["ibge"])} municípios ({P(K["cob"]["direto"] / K["cob"]["ibge"])}); com sell out, {nf(K["cob"]["atend"])} ({P(K["cob"]["cob"])}). MG: {P(cob.loc["MG", "cobertura"])} dos municípios; RS: {P(cob.loc["RS", "cobertura"])}.',
     'Crescimento depende de distribuidores que a Catupiry não controla', 'Municípios e PDVs com compra por UF (trimestral)'],
], columns=['Nº', 'Risco', 'Evidência', 'Impacto potencial', 'Indicador de monitoramento'])

def g(x): return x
mtx = [
    ['Estratégico', 'Volume (t)', nf(k['t']) + ' t', 'Definir no orçamento', 'n.d.', P(tg.loc['Total', 'var_t']) + ' (ago a nov x jan a abr)', 'Estável', 'Diretor comercial', 'Mensal', 'Acompanhar contra orçamento e ano anterior por gerência'],
    ['Estratégico', 'Faturamento líquido', 'R$ ' + nf(k['fat_liq'] / 1e6) + ' mi', 'Definir no orçamento', 'n.d.', P(tg.loc['Total', 'var_rs']), 'Estável', 'Diretor comercial', 'Mensal', 'Separar efeito volume, preço e mix'],
    ['Estratégico', '% margem de contribuição', P(k['pmc']), '18,5% (manter)', '0', 'Estável', 'Atenção', 'Diretor comercial', 'Mensal', 'Meta de margem por conta nacional'],
    ['Estratégico', 'Concentração Top 10 grupos', P(cc.loc['Total', 'p10']), 'Até 20%', P(cc.loc['Total', 'p10'] - 0.20), 'n.d.', 'Atenção', 'Diretor comercial', 'Trimestral', 'Plano de crescimento fora das redes'],
    ['Estratégico', 'Cobertura de municípios (direta + sell out)', P(K['cob']['cob']), 'Definir por UF', 'n.d.', 'n.d.', 'Atenção', 'Gerente de trade e distribuidores', 'Trimestral', 'Plano por UF com distribuidor'],
    ['Tático', 'Positivação mensal', P(k['posit']), '80% (média das gerências de varejo)', P(k['posit'] - 0.80), 'Estável', 'Atenção', 'Gerentes', 'Mensal', 'Lista de clientes sem compra no mês'],
    ['Tático', 'Taxa de perda de clientes (trimestre)', P(din['tx_perda']), 'Até 5%', P(din['tx_perda'] - 0.05), 'n.d.', 'Crítico', 'Gerentes', 'Mensal', 'Contato com clientes 45 dias sem compra'],
    ['Tático', 'SKUs por PDV no ano (mediana)', nf(K['mix']['mediana']), '6', nf(K['mix']['mediana'] - 6), 'n.d.', 'Atenção', 'Gerentes e supervisores', 'Mensal', 'Lista de produtos sugeridos por cliente'],
    ['Tático', '% desconto sobre a receita bruta', P(K['desc']['pd']), 'Até 5% e com contrapartida', P(K['desc']['pd'] - 0.05), 'n.d.', 'Atenção', 'Gerentes e preço', 'Mensal', 'Aprovação de desconto acima de 10% com meta de volume'],
    ['Tático', 'Faturamento nos últimos 7 dias do mês', P(fx['ult7']), 'Até 30%', P(fx['ult7'] - 0.30), 'Estável', 'Crítico', 'Gerentes', 'Semanal', 'Meta semanal de faturamento'],
    ['Operacional', 'Pedidos por cliente por mês', nf(k['freq'], 2), 'Por canal', 'n.d.', 'Estável', 'Acompanhar', 'Supervisores', 'Semanal', 'Roteiro e agenda de visitas'],
    ['Operacional', 'Ticket médio por pedido', 'R$ ' + nf(k['ticket']), 'Por canal', 'n.d.', 'Estável', 'Acompanhar', 'Supervisores', 'Semanal', 'Pedido mínimo por canal'],
    ['Operacional', 'SKUs por pedido', nf(k['skus_ped'], 2), '3,0', nf(k['skus_ped'] - 3, 2), 'Leve queda', 'Atenção', 'Vendedores e televendas', 'Diário', 'Sugestão de pedido'],
    ['Operacional', 'Pedidos abaixo de 30 kg', P(K['ped_peq']['pct']), 'Até 25%', P(K['ped_peq']['pct'] - 0.25), 'n.d.', 'Atenção', 'Supervisores', 'Semanal', 'Pedido mínimo e agrupamento de entregas'],
    ['Operacional', 'Clientes sem compra há 45 dias', 'Na rotina', 'Zero sem contato', 'n.d.', 'n.d.', 'Acompanhar', 'Vendedores', 'Diário', 'Lista diária de reativação'],
]
gestao = pd.DataFrame(mtx, columns=['Classe', 'Indicador', 'Resultado atual', 'Referência sugerida', 'Gap', 'Tendência', 'Status', 'Responsável', 'Frequência', 'Ação'])

M = []
def m(kpi, f, base, filt, per, res, interp, lim=''):
    M.append([kpi, f, base, filt, per, res, interp, lim])
B, R, S = 'Notas fiscais', 'Resultados por gerência', 'Sell out'
F7 = 'Sete gerências; Diversos e Exportação fora'
m('Faturamento bruto', 'Soma de Valor > 0', B, F7, 'jan a nov/2026', MI(k['fat_bruto']), 'Venda faturada antes de devoluções', 'Valor da nota já líquido do desconto em nota; descontos fora da nota não aparecem')
m('Devoluções', 'Soma de Valor < 0 (sinal invertido)', B, F7, 'jan a nov/2026', MI(k['devol']), f'{P(k["devol"] / k["fat_bruto"])} do bruto')
m('Faturamento líquido', 'Bruto menos devoluções', B, F7, 'jan a nov/2026', MI(k['fat_liq']), 'Base de todas as participações')
m('Volume', 'Soma de Peso / 1.000', B, F7, 'jan a nov/2026', nf(k['t']) + ' t', '')
m('Margem de contribuição', 'Peso x R$/kg de MC da carteira e produto em outubro', B + ' + ' + R, F7, 'jan a nov/2026 (taxa de out.)', MI(k['mc']) + ' | ' + P(k['pmc']), 'Margem estimada', 'Usa só a taxa de outubro; sazonalidade de custo não captada')
m('Preço médio', 'Faturamento líquido / kg', B, F7, 'jan a nov/2026', 'R$ ' + nf(k['preco'], 2) + '/kg', '')
m('Clientes positivados', 'Códigos de cliente distintos com Valor > 0', B, F7, 'jan a nov/2026', nf(k['clientes']), 'Base de positivação', 'Sem cadastro: não há clientes cadastrados sem compra')
m('Positivação mensal', 'Clientes com compra no mês / clientes com compra no ano', B, F7, 'Média dos 11 meses', P(k['posit']), 'Recorrência da base ativa', 'Superestima a positivação real: a base só tem quem comprou')
m('Pedidos', 'Nº Pedido distinto (ou nota quando vazio)', B, F7 + '; Valor > 0', 'jan a nov/2026', nf(k['pedidos']), '', f'{P(K["bases"]["ped_vazio"])} das linhas sem nº de pedido')
m('Ticket médio por pedido', 'Faturamento líquido / pedidos', B, F7, 'jan a nov/2026', 'R$ ' + nf(k['ticket']), '')
m('Receita por cliente por mês', 'Faturamento líquido / (clientes x meses com compra)', B, F7, 'jan a nov/2026', 'R$ ' + nf(k['rs_cli_mes']), 'Diferente do ticket')
m('Frequência', 'Pedidos / (clientes x meses com compra)', B, F7, 'jan a nov/2026', nf(k['freq'], 2), 'Pedidos por cliente em cada mês com compra')
m('SKUs por PDV', 'SKUs distintos por cliente no ano; média e mediana', B, F7, 'jan a nov/2026', nf(k['skus_pdv'], 1) + ' (mediana ' + nf(K['mix']['mediana']) + ')', 'Média puxada por distribuidores')
m('SKUs por pedido', 'Média de SKUs distintos por pedido', B, F7, 'jan a nov/2026', nf(k['skus_ped'], 2), 'Densidade do pedido')
m('Faseamento', 'Faturamento por semana do mês (1 a 7, 8 a 14, 15 a 21, 22 a 28, 29 a 31) / faturamento do mês', B, F7, 'jan a nov/2026', P(fx['ult7']) + ' nos últimos 7 dias', '', 'Só 2026; sem comparação com 2025')
m('Taxa de perda de clientes', 'Clientes de jun a ago sem compra em set a nov / clientes de jun a ago', B, F7, 'jun a nov/2026', P(din['tx_perda']), '', 'Janela de 3 meses; parte é sazonal e volta depois')
m('Taxa de retenção', '1 menos taxa de perda', B, F7, 'jun a nov/2026', P(din['tx_ret']), '')
m('Taxa de aquisição', 'Clientes sem compra de jan a ago com compra em set a nov / base de jun a ago', B, F7, 'jan a nov/2026', P(din['tx_aq']), '', 'Sem 2025: um cliente que comprou em 2025 aparece como novo')
m('Taxa de reativação', 'Clientes com compra em jan a mai e em set a nov, sem compra em jun a ago / base de jun a ago', B, F7, 'jan a nov/2026', P(din['tx_reat']), '')
m('Clientes novos por cadastro', 'Clientes com Dt Cadastro em 2026 e compra no ano', B, F7, '2026', nf(K['posit']['novos_cad']) + ' | ' + MI(K['posit']['rs_novos']), 'Melhor proxy de cliente novo')
m('Concentração Top 10 e Top 20', 'Faturamento dos 10 ou 20 maiores grupos / faturamento total', B, F7, 'jan a nov/2026', P(cc.loc['Total', 'p10']) + ' | ' + P(cc.loc['Total', 'p20']), '')
m('Cobertura de municípios', 'Municípios com venda direta ou sell out / municípios do IBGE', B + ' + ' + S + ' + IBGE', 'Todas as UFs', 'jan a nov/2026', P(K['cob']['cob']), 'Proxy de cobertura', 'Não é cobertura de PDVs: falta base de potencial; nomes de município podem não casar')
m('Desconto %', 'Descontos / receita bruta', R, 'Todas as carteiras', 'out/2026', P(K['desc']['pd']), '', 'Um mês só; sem desconto por pedido ou cliente')
m('Correlação desconto x volume', 'Spearman entre % desconto e % vs PY por carteira e produto (> 500 kg)', R, 'Linhas com ano anterior', 'out/2026', 'rho ' + nf(K['desc']['rho'], 2), 'Fraca e negativa', 'Correlação; não mede efeito do desconto')
m('Elasticidade aproximada', 'Variação de volume / variação de desconto entre faixas', R, 'Faixas de desconto', 'out/2026', 'Não calculada', 'Sem série de desconto no tempo não há elasticidade confiável', 'Precisa de desconto mensal por cliente e produto em 2025 e 2026')
m('Comparação anual de outubro', 'Volume / (1 + % vs PY); preço ano anterior = preço menos Δ R$/kg vs PY', R, 'Produtos com venda no ano anterior', 'out/2026 x out/2025', f'Receita comparável {P(yo["rec"] / yo["rec_py"] - 1)}; efeito volume {MI(yo["efeito_vol"])}; efeito preço {MI(yo["efeito_preco"])}', '', f'{MI(yo["novos"])} de outubro vem de produtos sem venda no ano anterior e fica fora')
m('Árvore de crescimento', 'Receita mensal = clientes/mês x pedidos/cliente x SKUs/pedido x kg/SKU x R$/kg; pesos por decomposição logarítmica', B, F7, 'jan a mar x set a nov/2026', P(T['arvore'].loc['Total', 'var']), '', 'Dentro do ano; sem 2025')
m('Exportação', 'Soma de Valor e Peso da Gerência Exportação', B, 'UF = EX', 'jan a nov/2026', MI(K['exp']['rs']) + ' | ' + nf(K['exp']['t']) + ' t', '', 'País não informado')
m('Rentabilidade exportação x doméstico', 'MC / receita líquida; MC / kg', R, 'Exportação x sete gerências', 'out/2026', P(K['exp']['out_exp']['pmc']) + ' x ' + P(K['exp']['out_dom']['pmc']), '', 'Um mês, um cliente; confirmar com controladoria')
m('Potenciais de oportunidade', 'Ver memória na aba 19', B + ' + ' + R + ' + ' + S, 'Por oportunidade', 'jan a nov/2026', 'Ver aba 19', 'Teto x captura', 'Premissas de captura são minhas; oportunidades se sobrepõem')
memoria = pd.DataFrame(M, columns=['KPI', 'Fórmula', 'Base', 'Filtros', 'Período', 'Resultado', 'Interpretação', 'Limitações'])
pickle.dump(dict(riscos=riscos, gestao=gestao, memoria=memoria, nomes=nomes), open('data/riscos.pkl', 'wb'))
print('ok')
