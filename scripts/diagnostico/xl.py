# Excel do diagnóstico comercial: 22 abas, fórmulas abertas onde o cálculo é direto
import pickle, pandas as pd, numpy as np, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L

D = pickle.load(open('data/diag.pkl', 'rb')); T, K = D['T'], D['K']
v = pd.read_pickle('data/vm.pkl')
OUT = sys.argv[1]
NAVY, CREAM, RED = '7C2529', 'F9F1E4', 'CE0E2D'
HF = Font(bold=True, color='FFFFFF'); HFILL = PatternFill('solid', fgColor=NAVY)
TF = Font(bold=True, size=14, color=NAVY); NF_ = Font(italic=True, size=9, color='7D6B63')
INP = PatternFill('solid', fgColor='FFF2CC'); thin = Side(style='thin', color='EADFD3')
F_RS, F_T, F_P, F_N, F_D2 = '#,##0', '#,##0.0', '0.0%', '#,##0', '#,##0.00'
wb = Workbook(); wb.remove(wb.active)

def sheet(name, title, note=None):
    ws = wb.create_sheet(name); ws['A1'] = title; ws['A1'].font = TF
    if note: ws['A2'] = note; ws['A2'].font = NF_
    ws.sheet_view.showGridLines = False
    return ws

def put(ws, df, r0, fmts=None, index=True, title=None, widths=True):
    """escreve df a partir da linha r0; devolve (linha do cabeçalho, última linha, mapa coluna->letra)"""
    if title: ws.cell(r0, 1, title).font = Font(bold=True, color=NAVY, size=11); r0 += 1
    d = df.reset_index() if index else df.copy()
    cols = list(d.columns)
    for j, c in enumerate(cols, 1):
        x = ws.cell(r0, j, str(c)); x.font = HF; x.fill = HFILL; x.alignment = Alignment(wrap_text=True, vertical='center')
    for i, row in enumerate(d.itertuples(index=False), r0 + 1):
        for j, val in enumerate(row, 1):
            if isinstance(val, (np.floating, float)) and (np.isnan(val) or np.isinf(val)): val = None
            elif isinstance(val, np.integer): val = int(val)
            elif isinstance(val, np.floating): val = float(val)
            elif isinstance(val, pd.Timestamp): val = val.to_pydatetime()
            x = ws.cell(i, j, val); x.border = Border(bottom=thin)
            f = (fmts or {}).get(cols[j - 1])
            if f: x.number_format = f
    if widths:
        for j, c in enumerate(cols, 1):
            ws.column_dimensions[L(j)].width = max(ws.column_dimensions[L(j)].width or 0, min(48, max(11, len(str(c)) + 2)))
    ws.freeze_panes = ws.cell(r0 + 1, 2)
    return r0, r0 + len(d), {c: L(j) for j, c in enumerate(cols, 1)}

def ren(df, m): return df.rename(columns=m)
G7 = ['Food Brasil', 'SP', 'Key Account', 'Leste', 'Sul', 'NE', 'CENO']
k = K['emp']

# 00 README e mapa das bases
ws = sheet('00_README', 'Diagnóstico comercial Catupiry: leia antes de usar',
           'Base principal: notas fiscais de jan a nov/2026. Valores em R$, volumes em kg e toneladas, números no padrão brasileiro.')
txt = [
    ('Objetivo', 'Radiografia da operação comercial para um gerente que assume a operação: estrutura, resultado, clientes, mix, comportamento de compra, descontos, exportação, riscos e oportunidades.'),
    ('Escopo', 'Sete gerências comerciais (Food Brasil, SP, Key Account, Leste, Sul, NE, CENO). Exportação analisada à parte. Diversos (R$ %.1f mi; %.0f t) fora do escopo.' % (K['bases']['diversos_rs'] / 1e6, K['bases']['diversos_t'])),
    ('Período', 'Jan a nov/2026. Não há 2024 nem 2025 nas bases: a comparação anual só existe para outubro (resultados por gerência, % contra o ano anterior). As tendências do ano comparam jan a abr com ago a nov.'),
    ('Superintendências', 'Não existe o campo nas bases. Usado: Varejo = seis gerências de varejo; Food Service = Gerência Food Brasil.'),
    ('Cliente', 'Código do cliente (PDV faturado). Para concentração, usa-se o grupo econômico (Grp Cliente) quando existe.'),
    ('Pedido', 'Nº do pedido; quando vazio, o número da nota fiscal.'),
    ('Margem', 'Estimada: R$/kg de margem de contribuição de outubro (resultados por gerência), por carteira e produto, aplicado ao volume de cada nota. Cobertura: %.0f%% do volume com taxa da própria carteira e produto.' % (K['bases']['mc_fonte'].get('carteira+produto', 0) * 100)),
    ('Descontos', 'Só existem em resultados por gerência, outubro, por carteira e produto. As notas fiscais não trazem desconto por item; não é possível medir desconto por pedido nem por cliente.'),
    ('Potencial de PDVs', 'Não há base de potencial (Nielsen, IBGE de estabelecimentos ou censo de PDVs). Proxy usada: municípios com venda (direta ou sell out) sobre o total de municípios do IBGE.'),
    ('Termos', 'Perda de clientes: cliente que comprava e parou. Modelo de atendimento: forma de levar o produto ao PDV (direto, distribuidor, televendas, atacado). Venda complementar: vender mais categorias ao mesmo cliente.'),
    ('Células amarelas', 'Premissas editáveis. Os resultados ligados a elas são fórmulas.'),
]
for i, (a, b) in enumerate(txt, 4):
    ws.cell(i, 1, a).font = Font(bold=True); ws.cell(i, 2, b).alignment = Alignment(wrap_text=True, vertical='top')
ws.column_dimensions['A'].width = 22; ws.column_dimensions['B'].width = 120
mapa = pd.DataFrame([
    ['Auditoria Dados NF (8/dez/2026)', 'Planilha 1', K['bases']['nf_linhas'], 'jan a nov/2026', 'Item de nota fiscal', 'Emissão, Nº N.Fiscal, Nº Pedido, Cód Cliente, UF, Município, Gerente, Equipe, Vendedor, Canal, Sub Canal, Cód produto, Valor, Peso, Dt Cadastro',
     'Base transacional principal: receita, volume, clientes, pedidos, mix, frequência, faseamento, exportação'],
    ['Resultados por Gerência v1', 'Planilha 1', K['bases']['r_linhas'], 'out/2026', 'Gerência x carteira x produto', 'Volume, % vs Budget, % vs PY, Receita Bruta, Preço Médio, Descontos, MC, R$/kg MC, % MC',
     'Margem (taxa R$/kg), descontos, comparação com o ano anterior (só outubro)'],
    ['Varejo_Anoi + varejo2sem', 'Planilha 1', 495845, 'jan a nov/2026', 'Item de venda do varejo', 'Mesmos campos das notas, com Tabela de Preço', 'Cadastro de clientes antigos (grupo, nome fantasia) e segmento de produto'],
    ['Histórico de SellOut26', 'Planilha 1', K['bases']['so_linhas'], 'jan a nov/2026', 'Distribuidor x PDV x mês', 'Agente, PDV (CNPJ), UF, Cidade, Segmento, R$, KG, SKUs', 'PDVs alcançados por distribuidores, cobertura indireta, mix no PDV'],
], columns=['Base', 'Aba', 'Nº linhas', 'Período', 'Granularidade', 'Principais campos', 'Utilização'])
r0 = 4 + len(txt) + 2
put(ws, mapa, r0, {'Nº linhas': F_N}, index=False, title='Mapa das bases', widths=False)
qa = [('Base transacional principal', 'Notas fiscais'), ('Base de clientes', 'Não há cadastro completo; clientes vêm das notas (só quem comprou)'),
      ('Base de produtos', 'Notas fiscais (código, descrição, categoria, linha); segmento vem da base de varejo'),
      ('Canal', 'Notas fiscais (Canal, Sub Canal, Ramo)'), ('Vendedor, equipe e gerente', 'Notas fiscais (carteira)'),
      ('Região', 'UF e município das notas; superintendência não existe'), ('Descontos', 'Resultados por gerência, só outubro'),
      ('Margem', 'Resultados por gerência, só outubro'), ('Exportação', 'Notas fiscais, Gerente Exportação (UF = EX)'),
      ('Potencial de mercado', 'Nenhuma base'), ('Cruzamentos', 'Notas x resultados: carteira (Equipe) + código do produto. Notas x sell out: código do cliente distribuidor. Notas x varejo: código do cliente e do produto'),
      ('Divergências', '%d linhas de devolução (valor negativo) nas notas; %.1f%% das linhas sem nº de pedido; %d linhas sem canal; nenhuma linha duplicada por completo' % (K['bases']['nf_dev'], K['bases']['ped_vazio'] * 100, K['bases']['canal_vazio']))]
r1 = r0 + len(mapa) + 3
ws.cell(r1, 1, 'Perguntas do mapa').font = Font(bold=True, color=NAVY)
for i, (a, b) in enumerate(qa, r1 + 1): ws.cell(i, 1, a).font = Font(bold=True); ws.cell(i, 2, b)

# 01 dicionário
ws = sheet('01_DICIONARIO_DADOS', 'Dicionário de dados')
dic = pd.DataFrame([
    ['Emissão', 'Notas', 'Data de emissão da nota', 'Data', 'Mês, semana do mês, faseamento'],
    ['Nº N.Fiscal', 'Notas', 'Número da nota', 'Texto', 'Pedido quando o nº do pedido está vazio'],
    ['Nº Pedido', 'Notas', 'Número do pedido', 'Texto', 'Pedidos, ticket, frequência, SKUs por pedido'],
    ['Cód Cliente', 'Notas', 'Código do cliente (PDV faturado)', 'Texto', 'Clientes, positivação, perda, mix'],
    ['Grp Cliente', 'Varejo', 'Grupo econômico', 'Texto', 'Concentração Top 10 e Top 20'],
    ['Dt Cadastro', 'Notas', 'Data de cadastro do cliente', 'Data', 'Clientes novos no ano'],
    ['UF / Município', 'Notas', 'Local de entrega', 'Texto', 'Região, cobertura de municípios'],
    ['Gerente / Equipe / Vendedor - CARTEIRA', 'Notas', 'Estrutura comercial dona da carteira', 'Texto', 'Performance por gerência, equipe e vendedor'],
    ['CANAL / Sub Canal / RAMO', 'Notas', 'Canal comercial', 'Texto', 'Canal, modelo de atendimento'],
    ['Cód / Descrição Produto / Categoria / Linha', 'Notas', 'Produto (SKU)', 'Texto', 'Mix, SKUs por PDV e por pedido'],
    ['Valor', 'Notas', 'Valor do item na nota (negativo em devolução)', 'R$', 'Faturamento bruto, devoluções, líquido'],
    ['Peso', 'Notas', 'Peso líquido em kg', 'kg', 'Volume'],
    ['Receita Bruta', 'Resultados', 'Receita bruta de outubro', 'R$', 'Desconto %'],
    ['Descontos', 'Resultados', 'Descontos e verbas de outubro', 'R$', 'Gestão de descontos'],
    ['% vs PY', 'Resultados', 'Variação de volume contra out. do ano anterior', '%', 'Volume do ano anterior, comparação anual'],
    ['Δ R$/KG vs PY', 'Resultados', 'Variação de preço contra out. do ano anterior', 'R$/kg', 'Efeito preço'],
    ['MC / R$/KG MC', 'Resultados', 'Margem de contribuição', 'R$', 'Taxa de margem aplicada às notas'],
    ['PDV / Agente', 'Sell out', 'PDV atendido pelo distribuidor', 'Texto', 'PDVs indiretos, cobertura'],
    ['SKUs / KG / R$', 'Sell out', 'Mix, volume e valor no PDV', 'Número', 'Mix e produtividade no indireto'],
], columns=['Campo', 'Base', 'Descrição', 'Tipo', 'Utilização no KPI'])
put(ws, dic, 3, index=False)
for c, w in zip('ABCDE', [38, 12, 50, 10, 50]): ws.column_dimensions[c].width = w

# 02 base tratada (cliente x mês)
ws = sheet('02_BASE_TRATADA', 'Base tratada: cliente x mês (jan a nov/2026)', 'Agregada da base de notas; a base item a item tem 675 mil linhas e fica fora do Excel.')
v['m'] = v.dia.dt.month
G = {'GERENTE LESTE': 'Leste', 'GERENTE SUL': 'Sul', 'GERENTE SP': 'SP', 'GERENTE KEY ACCOUNT': 'Key Account', 'GERENTE CENO': 'CENO', 'GERENTE NE': 'NE', 'GERENTE FOOD BRASIL': 'Food Brasil'}
v['G'] = v['Gerente - CARTEIRA'].map(G)
v['pedk'] = np.where(v.ped.astype(str).str.strip().isin(['', '-']), 'NF' + v.DOCUMENTO.astype(str), v.ped.astype(str))
bt = v.groupby(['Código', 'm']).agg(Cliente=('Nome Fantasia', 'first'), Grupo=('Grp Cliente', 'first'), Gerência=('G', 'first'), Equipe=('Equipe - CARTEIRA', 'first'),
                                     Vendedor=('Vendedor - CARTEIRA', 'first'), UF=('UF', 'first'), Município=('Município', 'first'), SubCanal=('Sub Canal', 'first'),
                                     Faturamento=('R$', 'sum'), kg=('Peso', 'sum'), MC=('MC', 'sum'), Pedidos=('pedk', 'nunique'), SKUs=('Cód. Prod.', 'nunique')).reset_index()
bt = bt.rename(columns={'m': 'Mês', 'Código': 'Cód Cliente'})
put(ws, bt, 3, {'Faturamento': F_RS, 'kg': F_RS, 'MC': F_RS}, index=False)

# 03 KPI executivo com fórmulas
ws = sheet('03_KPI_EXECUTIVO', 'Indicadores executivos, jan a nov/2026', 'Coluna B: valores apurados (amarelo). Coluna C em diante: fórmulas.')
cm = v[v['R$'] > 0].groupby(['Código', 'm']).size()
base = [('Faturamento bruto das notas (R$)', k['fat_bruto'], F_RS), ('Devoluções (R$)', k['devol'], F_RS), ('Volume (kg)', k['t'] * 1000, F_RS),
        ('Margem de contribuição estimada (R$)', k['mc'], F_RS), ('Clientes positivados no ano', k['clientes'], F_N), ('Pedidos', k['pedidos'], F_N),
        ('Clientes x meses com compra', len(cm), F_N), ('Meses no período', 11, F_N), ('SKUs ativos', k['skus_ativos'], F_N),
        ('Municípios com venda (direta ou sell out)', K['cob']['atend'], F_N), ('Municípios IBGE', K['cob']['ibge'], F_N),
        ('Clientes perdidos (jun a ago sem compra em set a nov)', K['din']['perdidos'], F_N), ('Base de clientes jun a ago', K['din']['baseA'], F_N),
        ('Clientes novos (set a nov)', K['din']['novos'], F_N), ('Clientes reativados (set a nov)', K['din']['reativ'], F_N),
        ('Faturamento Top 10 grupos (R$)', T['conc'].loc['Total', 'top10'].iloc[0] if isinstance(T['conc'].loc['Total', 'top10'], pd.Series) else T['conc'].loc['Total', 'top10'], F_RS),
        ('Faturamento Top 20 grupos (R$)', T['conc'].loc['Total', 'top20'].iloc[0] if isinstance(T['conc'].loc['Total', 'top20'], pd.Series) else T['conc'].loc['Total', 'top20'], F_RS),
        ('Faturamento na última semana do mês, 7 dias (R$)', K['fase']['ult7'] * k['fat_liq'], F_RS)]
ws['A3'] = 'Valor apurado'; ws['A3'].font = Font(bold=True, color=NAVY)
for i, (a, b, f) in enumerate(base, 4):
    ws.cell(i, 1, a); c = ws.cell(i, 2, float(b)); c.number_format = f; c.fill = INP
R = {a: f'B{i}' for i, (a, _, _) in enumerate(base, 4)}
r = 4 + len(base) + 1
ws.cell(r, 1, 'Indicador').font = HF; ws.cell(r, 1).fill = HFILL
for j, h in enumerate(['Resultado', 'Fórmula', 'Grupo'], 2): ws.cell(r, j, h).font = HF; ws.cell(r, j).fill = HFILL
fb, dv, kg, mc, cli, ped, cmn, mes = [R[x[0]] for x in base[:8]]
kpi = [('Faturamento líquido (R$)', f'={fb}-{dv}', F_RS, 'Receita'), ('Devoluções sobre o bruto (%)', f'={dv}/{fb}', F_P, 'Receita'),
       ('Volume (t)', f'={kg}/1000', F_T, 'Volume'), ('Volume por cliente (kg)', f'={kg}/{cli}', F_RS, 'Volume'), ('Volume por pedido (kg)', f'={kg}/{ped}', F_T, 'Volume'),
       ('Preço médio (R$/kg)', f'=({fb}-{dv})/{kg}', F_D2, 'Receita'), ('Margem de contribuição (%)', f'={mc}/({fb}-{dv})', F_P, 'Rentabilidade'),
       ('Margem por kg (R$/kg)', f'={mc}/{kg}', F_D2, 'Rentabilidade'), ('Positivação mensal média (%)', f'={cmn}/({cli}*{mes})', F_P, 'Clientes'),
       ('Ticket médio por pedido (R$)', f'=({fb}-{dv})/{ped}', F_RS, 'Comportamento de compra'), ('Receita por cliente por mês com compra (R$)', f'=({fb}-{dv})/{cmn}', F_RS, 'Comportamento de compra'),
       ('Pedidos por cliente por mês com compra', f'={ped}/{cmn}', F_D2, 'Comportamento de compra'),
       ('Cobertura de municípios (%)', f'={R[base[9][0]]}/{R[base[10][0]]}', F_P, 'Distribuição'), ('Gap de municípios', f'={R[base[10][0]]}-{R[base[9][0]]}', F_N, 'Distribuição'),
       ('Taxa de perda de clientes (trimestre)', f'={R[base[11][0]]}/{R[base[12][0]]}', F_P, 'Clientes'), ('Taxa de retenção (trimestre)', f'=1-{R[base[11][0]]}/{R[base[12][0]]}', F_P, 'Clientes'),
       ('Taxa de aquisição (trimestre)', f'={R[base[13][0]]}/{R[base[12][0]]}', F_P, 'Clientes'), ('Taxa de reativação (trimestre)', f'={R[base[14][0]]}/{R[base[12][0]]}', F_P, 'Clientes'),
       ('Saldo líquido de clientes (trimestre)', f'={R[base[13][0]]}+{R[base[14][0]]}-{R[base[11][0]]}', F_N, 'Clientes'),
       ('Concentração Top 10 (%)', f'={R[base[15][0]]}/({fb}-{dv})', F_P, 'Carteira'), ('Concentração Top 20 (%)', f'={R[base[16][0]]}/({fb}-{dv})', F_P, 'Carteira'),
       ('Faturamento nos últimos 7 dias do mês (%)', f'={R[base[17][0]]}/({fb}-{dv})', F_P, 'Faseamento')]
for i, (a, f, fm, g) in enumerate(kpi, r + 1):
    ws.cell(i, 1, a); c = ws.cell(i, 2, f); c.number_format = fm; ws.cell(i, 3, f.replace('=', '')); ws.cell(i, 4, g)
r = r + len(kpi) + 2
ws.cell(r, 1, 'Calculados fora do Excel (precisam da base item a item)').font = Font(bold=True, color=NAVY)
for i, (a, b, f) in enumerate([('SKUs por PDV no ano, média', k['skus_pdv'], F_D2), ('SKUs por PDV no ano, mediana', k['skus_pdv_med'], F_D2),
                               ('SKUs por pedido, média', k['skus_ped'], F_D2), ('Grupos de clientes', k['grupos'], F_N),
                               ('PDVs alcançados pelos distribuidores com sell out', K['so']['pdvs'], F_N), ('SKUs por PDV no sell out (média mensal)', K['so']['skus'], F_D2),
                               ('Desconto sobre receita bruta, outubro (%)', K['desc']['pd'], F_P), ('Exportação: faturamento (R$)', K['exp']['rs'], F_RS),
                               ('Exportação: participação no faturamento (%)', K['exp']['part_rs'], F_P)], r + 1):
    ws.cell(i, 1, a); c = ws.cell(i, 2, float(b)); c.number_format = f
ws.column_dimensions['A'].width = 58; ws.column_dimensions['B'].width = 20; ws.column_dimensions['C'].width = 40; ws.column_dimensions['D'].width = 24

# 04 performance
ws = sheet('04_PERFORMANCE', 'Performance por superintendência e gerência', 'Superintendência: Varejo (seis gerências) e Food Service (Food Brasil). Participações em fórmula.')
p = T['perf'][['fat_bruto', 'devol', 'fat_liq', 't', 'mc', 'pmc', 'mckg', 'preco', 'clientes', 'pedidos', 'ticket', 'freq', 'posit', 'skus_pdv', 'skus_ped']].drop(index='Food Service')
p = ren(p, dict(fat_bruto='Faturamento bruto', devol='Devoluções', fat_liq='Faturamento líquido', t='Volume (t)', mc='MC (R$)', pmc='% MC', mckg='MC R$/kg', preco='Preço R$/kg',
                clientes='Clientes positivados', pedidos='Pedidos', ticket='Ticket por pedido', freq='Pedidos por cliente/mês', posit='Positivação mensal', skus_pdv='SKUs por PDV', skus_ped='SKUs por pedido'))
fm = {'Faturamento bruto': F_RS, 'Devoluções': F_RS, 'Faturamento líquido': F_RS, 'Volume (t)': F_T, 'MC (R$)': F_RS, '% MC': F_P, 'MC R$/kg': F_D2, 'Preço R$/kg': F_D2,
      'Clientes positivados': F_N, 'Pedidos': F_N, 'Ticket por pedido': F_RS, 'Pedidos por cliente/mês': F_D2, 'Positivação mensal': F_P, 'SKUs por PDV': F_D2, 'SKUs por pedido': F_D2}
h, last, cl = put(ws, p, 3, fm)
n = len(p.columns) + 2
for j, (nm, col) in enumerate([('Part. faturamento', 'Faturamento líquido'), ('Part. volume', 'Volume (t)'), ('Part. margem', 'MC (R$)'), ('Part. clientes', 'Clientes positivados')]):
    c = ws.cell(h, n + j, nm); c.font = HF; c.fill = HFILL
    for i in range(h + 1, last + 1):
        x = ws.cell(i, n + j, f'={cl[col]}{i}/{cl[col]}${h + 1}'); x.number_format = F_P
tg = T['tend'][['rs_a', 'rs_b', 'var_rs', 't_a', 't_b', 'var_t', 'part_a', 'part_b', 'dpart', 'class']].drop(index='Food Service')
tg = ren(tg, dict(rs_a='Faturamento jan a abr', rs_b='Faturamento ago a nov', var_rs='Var. faturamento', t_a='Volume jan a abr (t)', t_b='Volume ago a nov (t)', var_t='Var. volume',
                  part_a='Part. volume jan a abr', part_b='Part. volume ago a nov', dpart='Ganho/perda de part. (p.p.)', **{'class': 'Classificação'}))
put(ws, tg, last + 3, {'Faturamento jan a abr': F_RS, 'Faturamento ago a nov': F_RS, 'Var. faturamento': F_P, 'Volume jan a abr (t)': F_T, 'Volume ago a nov (t)': F_T, 'Var. volume': F_P,
                        'Part. volume jan a abr': F_P, 'Part. volume ago a nov': F_P, 'Ganho/perda de part. (p.p.)': F_P}, title='Tendência no ano: jan a abr contra ago a nov (sem histórico de 2025)')
r = last + 3 + len(tg) + 4
yg = ren(T['yoy_g'][['vol_py', 'vol', 'var_vol', 'preco_py', 'preco', 'var_preco', 'rec_py', 'rec', 'var_rec']],
         dict(vol_py='Volume out/ano anterior (kg)', vol='Volume out/2026 (kg)', var_vol='Var. volume', preco_py='Preço ano anterior', preco='Preço 2026', var_preco='Var. preço',
              rec_py='Receita ano anterior', rec='Receita 2026', var_rec='Var. receita'))
put(ws, yg, r, {c: (F_P if 'Var' in c else F_D2 if 'Preço' in c else F_RS) for c in yg.columns}, title='Comparação anual, só outubro (resultados por gerência; produtos sem venda no ano anterior ficam fora)')
r += len(yg) + 4
mm = T['mensal'][['rs', 't', 'mc', 'cli', 'ped', 'preco', 'ticket', 'freq', 'posit', 'skus_ped', 'skus_pdv', 'rs_ac', 't_ac', 'du', 't_du']]
mm = ren(mm, dict(rs='Faturamento', t='Volume (t)', mc='MC', cli='Clientes', ped='Pedidos', preco='Preço R$/kg', ticket='Ticket', freq='Pedidos/cliente', posit='Positivação',
                  skus_ped='SKUs/pedido', skus_pdv='SKUs/PDV no mês', rs_ac='Faturamento acumulado', t_ac='Volume acumulado (t)', du='Dias com faturamento', t_du='t por dia faturado'))
put(ws, mm, r, {c: F_RS for c in ['Faturamento', 'MC', 'Ticket', 'Faturamento acumulado']} | {c: F_T for c in ['Volume (t)', 'Volume acumulado (t)', 't por dia faturado']} |
    {c: F_D2 for c in ['Preço R$/kg', 'Pedidos/cliente', 'SKUs/pedido', 'SKUs/PDV no mês']} | {'Positivação': F_P}, title='Evolução mensal e acumulada')
r += len(mm) + 4
put(ws, T['mensal_g'], r, {c: F_T for c in T['mensal_g'].columns}, title='Volume mensal por gerência (t)')
r += 12
seg = lambda d: ren(d[['rs', 't', 'mc', 'pmc', 'mckg', 'preco', 'cli', 'ped', 'ticket', 'part']], dict(rs='Faturamento', t='Volume (t)', mc='MC', pmc='% MC', mckg='MC R$/kg', preco='Preço R$/kg', cli='Clientes', ped='Pedidos', ticket='Ticket', part='Part. faturamento'))
SF = {'Faturamento': F_RS, 'Volume (t)': F_T, 'MC': F_RS, '% MC': F_P, 'MC R$/kg': F_D2, 'Preço R$/kg': F_D2, 'Clientes': F_N, 'Pedidos': F_N, 'Ticket': F_RS, 'Part. faturamento': F_P}
for nm, key in [('Por canal e subcanal', 'canal'), ('Por macrorregião', 'macro'), ('Por estado', 'uf'), ('Por equipe', 'equipe'), ('Por regional da estrutura nova', 'reg_nova'), ('Por vendedor', 'vend')]:
    put(ws, seg(T[key]), r, SF, title=nm); r += len(T[key]) + 4

# 05 clientes
ws = sheet('05_CLIENTES', 'Clientes: base, tamanho e concentração por gerência')
cl = T['perf'][['clientes', 'grupos', 'rs_cli_mes', 'kg_cli', 'part_cli']].drop(index='Food Service')
put(ws, ren(cl, dict(clientes='Clientes (códigos)', grupos='Grupos', rs_cli_mes='Receita por cliente/mês', kg_cli='kg por cliente no ano', part_cli='Part. clientes')), 3,
    {'Clientes (códigos)': F_N, 'Grupos': F_N, 'Receita por cliente/mês': F_RS, 'kg por cliente no ano': F_RS, 'Part. clientes': F_P})
tp = T['top'][['G', 'canal', 'rs', 't', 'mc', 'pmc', 'part', 'acum']]
put(ws, ren(tp, dict(G='Gerência', canal='Subcanal', rs='Faturamento', t='Volume (t)', mc='MC', pmc='% MC', part='Part.', acum='Part. acumulada')), 16,
    {'Faturamento': F_RS, 'Volume (t)': F_T, 'MC': F_RS, '% MC': F_P, 'Part.': F_P, 'Part. acumulada': F_P}, title='30 maiores grupos de clientes')

# 06 positivação
ws = sheet('06_POSITIVACAO', 'Positivação', 'Cliente positivado = cliente com faturamento no mês. Base = clientes com compra em algum mês do ano (não há cadastro completo).')
pm = ren(T['posit_m'], dict(clientes='Clientes positivados', posit='Positivação', novos_cad='Novos (cadastro em 2026, 1ª compra no mês)', primeira_compra_ano='1ª compra do ano no mês', ultima_compra='Última compra do ano no mês'))
put(ws, pm, 3, {'Positivação': F_P})
pg = T['posit_g'].copy()
put(ws, pg, 3 + len(pm) + 3, {c: F_P for c in pg.columns}, title='Positivação mensal por gerência (clientes da gerência)')

# 07 perda de clientes
ws = sheet('07_PERDA_CLIENTES', 'Dinâmica da carteira (perda de clientes)', 'Trimestre anterior = jun a ago; trimestre atual = set a nov. Reativado = sem compra em jun a ago, com compra em jan a mai e em set a nov.')
dn = ren(T['din'], dict(clientes='Clientes', rs_ant='Receita jun a ago', rs_atual='Receita set a nov', t_ant='Volume jun a ago (t)', t_atual='Volume set a nov (t)', pct_base='% da base jun a ago'))
put(ws, dn, 3, {'Receita jun a ago': F_RS, 'Receita set a nov': F_RS, 'Volume jun a ago (t)': F_T, 'Volume set a nov (t)': F_T, '% da base jun a ago': F_P})
dg = ren(T['din_g'], {'tx_perda': 'Taxa de perda', 'tx_ret': 'Taxa de retenção', 'rs_perd': 'Receita perdida (jun a ago)', 'base': 'Base jun a ago'})
put(ws, dg, 12, {'Taxa de perda': F_P, 'Taxa de retenção': F_P, 'Receita perdida (jun a ago)': F_RS}, title='Por gerência')
sg = ren(T['sinais'], dict(clientes='Clientes', rs_med='Receita mediana jun a ago', kg_med='kg mediano', ped_med='Pedidos medianos', skus_med='SKUs medianos', meses_med='Meses com compra (média)',
                            preco_med='Preço mediano R$/kg', queda_freq='% com queda de frequência >30%', queda_mix='% com queda de mix >30%'))
put(ws, sg, 23, {'Receita mediana jun a ago': F_RS, 'kg mediano': F_RS, 'Preço mediano R$/kg': F_D2, 'Meses com compra (média)': F_D2, '% com queda de frequência >30%': F_P, '% com queda de mix >30%': F_P},
    title='Sinais antes da perda: perdidos x retidos em jun a ago (correlação, não causa)')
put(ws, T['op_rea_cli'].rename(columns=dict(nome='Cliente', grupo='Grupo', G='Gerência', Sub='Subcanal', rsA='Receita jun a ago', tA='kg jun a ago', pot='Receita anualizada')), 29,
    {'Receita jun a ago': F_RS, 'kg jun a ago': F_RS, 'Receita anualizada': F_RS}, title='50 maiores clientes perdidos')

# 08 frequência
ws = sheet('08_FREQUENCIA', 'Frequência de compra', 'Frequência = pedidos / clientes com compra no mês.')
put(ws, ren(T['freq_faixa'], dict(clientes='Clientes', rs='Faturamento', pct_cli='% clientes', pct_rs='% faturamento')), 3, {'Faturamento': F_RS, '% clientes': F_P, '% faturamento': F_P}, title='Pedidos por mês com compra')
put(ws, ren(T['freq_meses'], dict(clientes='Clientes', rs='Faturamento', pct_cli='% clientes', pct_rs='% faturamento')), 12, {'Faturamento': F_RS, '% clientes': F_P, '% faturamento': F_P}, title='Meses com compra no ano')
FT = lambda d: ren(d[['pedidos', 'clientes', 'cli_mes', 'freq', 'ticket', 'rs_cli_mes', 'rs_cli_ano']], dict(pedidos='Pedidos', clientes='Clientes', cli_mes='Clientes x mês', freq='Pedidos/cliente/mês', ticket='Ticket por pedido', rs_cli_mes='Receita/cliente/mês', rs_cli_ano='Receita/cliente/ano'))
FF = {'Pedidos': F_N, 'Clientes': F_N, 'Clientes x mês': F_N, 'Pedidos/cliente/mês': F_D2, 'Ticket por pedido': F_RS, 'Receita/cliente/mês': F_RS, 'Receita/cliente/ano': F_RS}
r = 20
for nm, key in [('Por gerência', 'ft_g'), ('Por modelo de atendimento', 'ft_modelo'), ('Por subcanal', 'ft_canal'), ('Por estado', 'ft_uf'), ('Por vendedor', 'ft_vend')]:
    put(ws, FT(T[key]), r, FF, title=nm); r += len(T[key]) + 4

# 09 ticket
ws = sheet('09_TICKET', 'Ticket médio', 'Ticket por pedido = faturamento / pedidos. Receita por cliente = faturamento / clientes com compra. Não são a mesma medida.')
mt = T['mensal'][['rs', 'ped', 'cli']].copy(); mt = ren(mt, dict(rs='Faturamento', ped='Pedidos', cli='Clientes'))
h, last, cl = put(ws, mt, 3, {'Faturamento': F_RS, 'Pedidos': F_N, 'Clientes': F_N}, title='Mensal, com fórmulas')
for j, (nm, f) in enumerate([('Ticket por pedido', lambda i: f'={cl["Faturamento"]}{i}/{cl["Pedidos"]}{i}'), ('Receita por cliente', lambda i: f'={cl["Faturamento"]}{i}/{cl["Clientes"]}{i}')], 5):
    c = ws.cell(h, j, nm); c.font = HF; c.fill = HFILL
    for i in range(h + 1, last + 1): ws.cell(i, j, f(i)).number_format = F_RS
r = last + 3
for nm, key in [('Por gerência', 'ft_g'), ('Por modelo de atendimento', 'ft_modelo'), ('Por subcanal', 'ft_canal')]:
    put(ws, FT(T[key]), r, FF, title=nm); r += len(T[key]) + 4
pq = pd.DataFrame({'Pedidos abaixo de 30 kg (%)': T['ped_peq_g']}); put(ws, pq, r, {'Pedidos abaixo de 30 kg (%)': F_P}, title='Pedidos pequenos por gerência')

# 10 mix
ws = sheet('10_MIX_SKUS', 'Dispersão de SKUs', 'SKUs por PDV = SKUs distintos faturados no ano por cliente.')
mf = ren(T['mix_faixa'], dict(clientes='Clientes', rs='Faturamento', pct_cli='% clientes', pct_rs='% faturamento', rs_cli='Faturamento por cliente'))
put(ws, mf, 3, {'Faturamento': F_RS, '% clientes': F_P, '% faturamento': F_P, 'Faturamento por cliente': F_RS}, title='Faixas de SKUs por PDV')
st = pd.DataFrame({'Valor': [K['mix']['media'], K['mix']['mediana'], K['mix']['p25'], K['mix']['p75'], K['mix']['p90']]}, index=['Média', 'Mediana', 'Percentil 25', 'Percentil 75', 'Percentil 90'])
put(ws, st, 12, {'Valor': F_D2}, title='Distribuição')
MX = lambda d: ren(d, dict(skus_pdv_ano='SKUs/PDV no ano', skus_pdv_mes='SKUs/PDV no mês', skus_ped='SKUs/pedido', skus_ativos='SKUs ativos', pedidos='Pedidos', kg_ped='kg por pedido'))
MF = {'SKUs/PDV no ano': F_D2, 'SKUs/PDV no mês': F_D2, 'SKUs/pedido': F_D2, 'SKUs ativos': F_N, 'Pedidos': F_N, 'kg por pedido': F_T}
r = 21
for nm, key in [('Por gerência', 'mix_g'), ('Por modelo de atendimento', 'mix_modelo'), ('Por subcanal', 'mix_canal'), ('Por estado', 'mix_uf')]:
    put(ws, MX(T[key]), r, MF, title=nm); r += len(T[key]) + 4
put(ws, ren(T['cat'], dict(clientes='Clientes que compram', rs='Faturamento', t='Volume (t)', penetr='Penetração na base')), r, {'Faturamento': F_RS, 'Volume (t)': F_T, 'Penetração na base': F_P}, title='Penetração de categorias (venda complementar)')
r += len(T['cat']) + 4
mo = T['op_mix_cli'][['G', 'Sub', 'UF', 'rs', 'skus', 'med_sub', 'gap_sku', 'pot']]
put(ws, ren(mo, dict(G='Gerência', Sub='Subcanal', rs='Faturamento', skus='SKUs', med_sub='Mediana do subcanal', gap_sku='SKUs a ganhar', pot='Potencial bruto')), r,
    {'Faturamento': F_RS, 'Potencial bruto': F_RS}, title='50 clientes de venda direta com maior potencial de mix')

# 11 densidade
ws = sheet('11_DENSIDADE_PEDIDO', 'Densidade do pedido', 'SKUs por pedido = média de SKUs distintos em cada pedido.')
put(ws, ren(T['dens_m'], dict(skus_ped='SKUs por pedido', kg_ped='kg por pedido')), 3, {'SKUs por pedido': F_D2, 'kg por pedido': F_T}, title='Mensal')
put(ws, MX(T['mix_g']), 18, MF, title='Por gerência')
dv_ = ren(T['dens_vend'], dict(ped='Pedidos', rs='Faturamento', skus_ped='SKUs por pedido'))
put(ws, dv_, 30, {'Pedidos': F_N, 'Faturamento': F_RS, 'SKUs por pedido': F_D2}, title='Por vendedor (200 pedidos ou mais), do menor para o maior')

# 12 cobertura
ws = sheet('12_COBERTURA_PDV', 'Cobertura', 'Sem base de potencial de PDVs. Proxy: municípios com venda direta ou sell out / municípios do IBGE. PDVs do sell out indicam o alcance indireto.')
cv = T['cob'][['macro', 'municipios_ibge', 'mun_direto', 'mun_sellout_extra', 'mun_total', 'clientes', 'pdvs_sellout', 'rs', 't']]
cv = ren(cv, dict(macro='Macrorregião', municipios_ibge='Municípios IBGE', mun_direto='Municípios com venda direta', mun_sellout_extra='Municípios só no sell out', mun_total='Municípios atendidos',
                  clientes='Clientes diretos', pdvs_sellout='PDVs no sell out', rs='Faturamento', t='Volume (t)'))
h, last, cl = put(ws, cv, 3, {'Faturamento': F_RS, 'Volume (t)': F_T})
for j, (nm, f, fm_) in enumerate([('Cobertura', lambda i: f'={cl["Municípios atendidos"]}{i}/{cl["Municípios IBGE"]}{i}', F_P),
                                  ('Gap de municípios', lambda i: f'={cl["Municípios IBGE"]}{i}-{cl["Municípios atendidos"]}{i}', F_N),
                                  ('Gap %', lambda i: f'=1-{cl["Municípios atendidos"]}{i}/{cl["Municípios IBGE"]}{i}', F_P)], len(cv.columns) + 2):
    c = ws.cell(h, j, nm); c.font = HF; c.fill = HFILL
    for i in range(h + 1, last + 1): ws.cell(i, j, f(i)).number_format = fm_
i = last + 1; ws.cell(i, 1, 'Total').font = Font(bold=True)
for c in ['Municípios IBGE', 'Municípios com venda direta', 'Municípios só no sell out', 'Municípios atendidos', 'Clientes diretos', 'PDVs no sell out', 'Faturamento', 'Volume (t)']:
    x = ws.cell(i, ord(cl[c]) - 64, f'=SUM({cl[c]}{h + 1}:{cl[c]}{last})'); x.font = Font(bold=True)
ws.cell(i, len(cv.columns) + 2, f'={cl["Municípios atendidos"]}{i}/{cl["Municípios IBGE"]}{i}').number_format = F_P

# 13 malha
ws = sheet('13_MALHA_DISTRIBUICAO', 'Malha de distribuição: gerência > modelo de atendimento > UF')
put(ws, ren(T['malha'], dict(clientes='Clientes', rs='Faturamento', t='Volume (t)')), 3, {'Faturamento': F_RS, 'Volume (t)': F_T})
put(ws, ren(T['so_dist'], dict(pdvs='PDVs', rs='Sell out R$', kg='Sell out kg', ufs='UFs', meses='Meses informados')), 3 + len(T['malha']) + 4,
    {'Sell out R$': F_RS, 'Sell out kg': F_RS}, title='Distribuidores com sell out: alcance em PDVs')

# 14 modelo de atendimento
ws = sheet('14_MODELO_ATENDIMENTO', 'Modelos de atendimento ao mercado', 'Televendas = equipe TLV Interno. Distribuidores = canal indireto exceto atacado. Atacado e atacarejo = atacado indireto e cash. Redes = Key Account e Regional Key Account.')
gt = T['gtm'][['clientes', 'rs', 't', 'mc', 'pmc', 'mckg', 'ped', 'ticket', 'freq', 'skus_pdv', 'skus_ped', 'posit', 'rs_cli', 'var_t', 'part']]
gt = ren(gt, dict(clientes='Clientes', rs='Faturamento', t='Volume (t)', mc='MC', pmc='% MC', mckg='MC R$/kg', ped='Pedidos', ticket='Ticket', freq='Pedidos/cliente/mês', skus_pdv='SKUs/PDV',
                  skus_ped='SKUs/pedido', posit='Positivação', rs_cli='Receita/cliente/ano', var_t='Var. volume (ago a nov x jan a abr)', part='Part. faturamento'))
put(ws, gt, 3, {'Faturamento': F_RS, 'Volume (t)': F_T, 'MC': F_RS, '% MC': F_P, 'MC R$/kg': F_D2, 'Pedidos': F_N, 'Ticket': F_RS, 'Pedidos/cliente/mês': F_D2, 'SKUs/PDV': F_D2, 'SKUs/pedido': F_D2,
                'Positivação': F_P, 'Receita/cliente/ano': F_RS, 'Var. volume (ago a nov x jan a abr)': F_P, 'Part. faturamento': F_P})
ws.cell(12, 1, 'PDVs alcançados por distribuidores com sell out: %s em %d distribuidores' % (f"{K['so']['pdvs']:,}".replace(',', '.'), K['so']['dist']))

# 15 descontos
ws = sheet('15_DESCONTOS', 'Gestão de descontos (resultados por gerência, outubro/2026)', 'Não há desconto nas notas: sem análise por pedido, cliente ou vendedor. Correlação não é causa.')
DS = lambda d: ren(d, dict(rb='Receita bruta', desc='Descontos', vol='Volume (t)', mc='MC', pd='% desconto', pmc='% MC'))
DF = {'Receita bruta': F_RS, 'Descontos': F_RS, 'Volume (t)': F_T, 'MC': F_RS, '% desconto': F_P, '% MC': F_P}
r = 3
for nm, key in [('Por gerência', 'desc_g'), ('Por atuação (canal)', 'desc_atu'), ('Por linha de produto', 'desc_linha'), ('Por carteira', 'desc_cart')]:
    put(ws, DS(T[key]), r, DF, title=nm); r += len(T[key]) + 4
dfx = T['desc_faixa'].copy(); dfx['vol_py'] /= 1e3; dfx['vol_ok'] /= 1e3
dfx = ren(dfx, dict(linhas='Carteira x produto', rb='Receita bruta', desc='Descontos', vol='Volume (t)', vol_py='Volume ano anterior, comparável (t)', vol_ok='Volume 2026, comparável (t)', var_vol='Var. volume', mc='MC', pmc='% MC'))
put(ws, dfx, r, {'Receita bruta': F_RS, 'Descontos': F_RS, 'Volume (t)': F_T, 'Volume ano anterior, comparável (t)': F_T, 'Volume 2026, comparável (t)': F_T, 'Var. volume': F_P, 'MC': F_RS, '% MC': F_P}, title='Faixas de desconto x volume contra o ano anterior')
r += len(dfx) + 4
rho_s = ('%.2f' % K['desc']['rho']).replace('.', ',')
ws.cell(r, 1, f"Correlação de Spearman entre o desconto e a variação de volume (carteira x produto, volume > 500 kg): rho = {rho_s}, n = {K['desc']['n']}. Relação fraca e negativa.")
r += 2
di = T['desc_improd'].copy()
put(ws, ren(di, {'vol_py': 'Volume ano anterior (kg)', 'pd': '% desconto', 'Volume': 'Volume (kg)'}), r, {'Volume (kg)': F_RS, 'Volume ano anterior (kg)': F_RS, 'Receita Bruta': F_RS, 'Descontos': F_RS, '% desconto': F_P, 'MC': F_RS, '% vs PY': F_P},
    index=False, title='Descontos acima de 10% sem crescimento de volume')

# 16 exportação
ws = sheet('16_EXPORTACAO', 'Exportação', 'Notas da Gerência Exportação (UF = EX). País não existe na base; os clientes indicam Estados Unidos no principal.')
em = T['exp_m'].rename(columns=dict(rs='Faturamento', t='Volume (t)'))
h, last, cl = put(ws, em, 3, {'Faturamento': F_RS, 'Volume (t)': F_T})
c = ws.cell(h, 4, 'Acumulado'); c.font = HF; c.fill = HFILL
for i in range(h + 1, last + 1): ws.cell(i, 4, f'=SUM({cl["Faturamento"]}${h + 1}:{cl["Faturamento"]}{i})').number_format = F_RS
put(ws, T['exp_cli'].rename(columns=dict(rs='Faturamento', t='Volume (t)', notas='Notas', meses='Meses', part='Part.')), 18, {'Faturamento': F_RS, 'Volume (t)': F_T, 'Part.': F_P}, title='Clientes')
put(ws, T['exp_prod'].rename(columns=dict(rs='Faturamento', t='Volume (t)')), 25, {'Faturamento': F_RS, 'Volume (t)': F_T}, title='Produtos')
ed, eo = K['exp']['out_dom'], K['exp']['out_exp']
rt = pd.DataFrame([['Receita líquida (R$)', ed['rl'], eo['rl']], ['Volume (kg)', ed['vol'], eo['vol']], ['Margem de contribuição (R$)', ed['mc'], eo['mc']],
                   ['Desconto (% da bruta)', ed['pd'], eo['pd']]], columns=['Indicador', 'Doméstico', 'Exportação'])
r = 25 + len(T['exp_prod']) + 4
h, last, cl = put(ws, rt, r, {'Doméstico': F_RS, 'Exportação': F_RS}, index=False, title='Rentabilidade, outubro/2026 (resultados por gerência)')
ws.cell(last, 2).number_format = F_P; ws.cell(last, 3).number_format = F_P
for nm, f, fm_ in [('% MC', lambda c: f'={c}{h + 3}/{c}{h + 1}', F_P), ('MC por kg (R$/kg)', lambda c: f'={c}{h + 3}/{c}{h + 2}', F_D2), ('Preço líquido (R$/kg)', lambda c: f'={c}{h + 1}/{c}{h + 2}', F_D2)]:
    last += 1; ws.cell(last, 1, nm)
    for c in 'BC': ws[f'{c}{last}'] = f(c); ws[f'{c}{last}'].number_format = fm_
    ws[f'D{last}'] = f'=C{last}-B{last}'; ws[f'D{last}'].number_format = fm_
ws.cell(h, 4, 'Diferença').font = HF; ws.cell(h, 4).fill = HFILL

# 17 concentração
ws = sheet('17_CONCENTRACAO', 'Concentração da carteira (grupos de clientes)', '% Top 10 e % Top 20 em fórmula.')
cc = T['conc'][['fat', 'top10', 'top20', 'grupos', 'n80', 'top1', 'p1']].copy()
cc = cc[~cc.index.duplicated()]
cc = ren(cc, dict(fat='Faturamento total', top10='Faturamento Top 10', top20='Faturamento Top 20', grupos='Grupos', n80='Grupos para 80% do faturamento', top1='Maior cliente', p1='Part. do maior'))
h, last, cl = put(ws, cc, 3, {'Faturamento total': F_RS, 'Faturamento Top 10': F_RS, 'Faturamento Top 20': F_RS, 'Part. do maior': F_P})
for j, (nm, col) in enumerate([('% Top 10', 'Faturamento Top 10'), ('% Top 20', 'Faturamento Top 20')], len(cc.columns) + 2):
    c = ws.cell(h, j, nm); c.font = HF; c.fill = HFILL
    for i in range(h + 1, last + 1): ws.cell(i, j, f'={cl[col]}{i}/{cl["Faturamento total"]}{i}').number_format = F_P
ws.cell(last + 2, 1, 'Nas linhas de regional da estrutura nova, "Food Service" inclui os indiretos DNA Food.').font = NF_

# 18 faseamento
ws = sheet('18_FASEAMENTO', 'Faseamento mensal do faturamento', 'Semana 1 = dias 1 a 7; semana 2 = 8 a 14; semana 3 = 15 a 21; semana 4 = 22 a 28; semana 5 = 29 a 31. Só 2026.')
put(ws, T['fase'], 3, {c: F_P for c in T['fase'].columns}, title='Por mês')
put(ws, T['fase_g'], 18, {c: F_P for c in T['fase_g'].columns}, title='Por gerência')
u = pd.DataFrame({'Últimos 7 dias do mês (% do faturamento)': T['ult7']}); put(ws, u, 29, {u.columns[0]: F_P}, title='Concentração nos últimos 7 dias, por mês')
u = pd.DataFrame({'Últimos 7 dias do mês (% do faturamento)': T['ult7_g']}); put(ws, u, 44, {u.columns[0]: F_P}, title='Por gerência')

# 19 oportunidades
ws = sheet('19_OPORTUNIDADES', 'Matriz de oportunidades', 'Potencial bruto = teto calculado. Captura (amarelo) é premissa editável; ganho = potencial x captura. As oportunidades se sobrepõem: não somar.')
op = T['op'][['Oportunidade', 'Região', 'Canal', 'Clientes', 'Pot_t', 'Pot_rs', 'Captura', 'Impacto', 'Complexidade', 'Base']].rename(columns={'Pot_t': 'Potencial volume (t)', 'Pot_rs': 'Potencial receita (R$)', 'Base': 'Memória'})
h, last, cl = put(ws, op, 3, {'Potencial volume (t)': F_T, 'Potencial receita (R$)': F_RS, 'Captura': F_P, 'Clientes': F_N}, index=False)
j = len(op.columns) + 1
for nm in ['Ganho estimado (R$)', 'Prioridade']:
    c = ws.cell(h, j, nm); c.font = HF; c.fill = HFILL; j += 1
for i in range(h + 1, last + 1):
    ws[f'{cl["Captura"]}{i}'].fill = INP
    ws.cell(i, len(op.columns) + 1, f'={cl["Potencial receita (R$)"]}{i}*{cl["Captura"]}{i}').number_format = F_RS
    g = L(len(op.columns) + 1)
    ws.cell(i, len(op.columns) + 2, f'=RANK({g}{i},${g}${h + 1}:${g}${last})')
ws.column_dimensions['A'].width = 70; ws.column_dimensions[cl['Memória']].width = 70
r = last + 3
for nm, key in [('Mix por gerência', 'op_mix_g'), ('Frequência por gerência', 'op_fq_g'), ('Reativação por gerência', 'op_rea_g')]:
    put(ws, T[key].rename(columns=dict(clientes='Clientes', pot='Potencial bruto (R$)')), r, {'Potencial bruto (R$)': F_RS}, title=nm, widths=False); r += 12
qd = T['queda'].rename(columns=dict(q1='Receita jan a mar', q4='Receita set a nov', var='Variação', pot='Potencial anual'))
put(ws, qd, r, {'Receita jan a mar': F_RS, 'Receita set a nov': F_RS, 'Variação': F_P, 'Potencial anual': F_RS}, title='Clientes relevantes em queda', widths=False)

# 20 riscos e 21 memória: preenchidos pelo texto do diagnóstico
RISCOS = pickle.load(open('data/riscos.pkl', 'rb'))
ws = sheet('20_RISCOS', 'Riscos e matriz de gestão')
put(ws, RISCOS['riscos'], 3, index=False, widths=False)
for c, w in zip('ABCDE', [6, 40, 70, 50, 45]): ws.column_dimensions[c].width = w
r = 3 + len(RISCOS['riscos']) + 4
put(ws, RISCOS['gestao'], r, index=False, title='Matriz de gestão', widths=False)
for c, w in zip('ABCDEFGHIJ', [6, 40, 18, 18, 16, 18, 14, 28, 14, 50]): ws.column_dimensions[c].width = max(ws.column_dimensions[c].width or 0, w)

ws = sheet('21_MEMORIA_CALCULO', 'Memória de cálculo')
put(ws, RISCOS['memoria'], 3, index=False, widths=False)
for c, w in zip('ABCDEFGHI', [34, 50, 22, 30, 16, 18, 50, 40, 50]): ws.column_dimensions[c].width = w
for row in ws.iter_rows(min_row=4):
    for c in row: c.alignment = Alignment(wrap_text=True, vertical='top')
wb.save(OUT); print('ok', OUT)
