import pandas as pd, json
v=pd.read_pickle('data/vm.pkl')
v=v[~((v.Peso.abs()<1e-9)&(v['R$'].abs()<1e-9))]
v['Cliente']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia'])
REG=['Regional Rio de Janeiro','Regional Sul','Regional SPC','Regional SPI','Regional Centro Oeste + MG','Regional NONE']
CH=['RKA','Distribuidores','Cash & Carry Nacional','Cash & Carry Regional','Key Accounts Nacionais','Fora dos 5 canais']
def agg(keys):
    g=v.groupby(keys).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum'),pdv=('Código','nunique')).reset_index()
    g['t']/=1000; return g
s=agg(['Regional','CanalNovo']); s['cli']=v.groupby(['Regional','CanalNovo'])['Cliente'].nunique().values
c=agg(['Regional','CanalNovo','Cliente']).sort_values(['Regional','CanalNovo','t'],ascending=[True,True,False])
s=s[~((s.t.abs()<0.05)&(s.rs.abs()<1000))]
c=c[~((c.t.abs()<0.05)&(c.rs.abs()<1000))]
c['ufs']=v.groupby(['Regional','CanalNovo','Cliente'])['UF'].agg(lambda x:', '.join(sorted(set(x)))).reindex(pd.MultiIndex.from_frame(c[['Regional','CanalNovo','Cliente']])).values
x=pd.read_pickle('data/clx.pkl').rename(columns={'CanalNovo':'CanalNovo'})
c=c.merge(x,on=['Regional','CanalNovo','Cliente'],how='left').fillna({'skus':0,'meses':0,'ped':0})
for k in ['skus','meses','ped']: c[k]=c[k].astype(int)
r=lambda d:[[x if not isinstance(x,float) else round(x,1) for x in row] for row in d.values.tolist()]
json.dump({'s':r(s[['Regional','CanalNovo','t','rs','mc','pdv','cli']]),'c':r(c[['Regional','CanalNovo','Cliente','t','rs','mc','pdv','ufs','skus','meses','ped']])},open('data/d.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(c), round(len(open('data/d.json').read())/1024),'KB')
# Excel
with pd.ExcelWriter('/home/user/virangel/Organograma_Regionais_Dimensionamento.xlsx') as w:
    for name,keys in [('Resumo Regional',['Regional']),('Regional x Canal',['Regional','CanalNovo'])]:
        g=agg(keys); g['%MC']=g.mc/g.rs; g['MC R$/kg']=g.mc/(g.t*1000); g['% volume total']=g.t/g.t.sum()
        g.rename(columns={'CanalNovo':'Canal','t':'Volume (t)','rs':'Faturamento (R$)','mc':'Margem de contribuição estimada (R$)','pdv':'Pontos de entrega'}).to_excel(w,sheet_name=name,index=False)
    cc=c.copy(); cc['%MC']=cc.mc/cc.rs; cc['MC R$/kg']=cc.mc/(cc.t*1000)
    cc.rename(columns={'CanalNovo':'Canal','t':'Volume (t)','rs':'Faturamento (R$)','mc':'Margem de contribuição estimada (R$)','pdv':'Pontos de entrega','ufs':'UFs atendidas'}).to_excel(w,sheet_name='Clientes por Regional',index=False)
    m=v.groupby(['Sub Canal','CanalNovo']).Peso.sum().div(1000).round(1).reset_index().rename(columns={'CanalNovo':'Canal no novo desenho','Peso':'Volume (t)'}); m.to_excel(w,sheet_name='De-para Sub Canal',index=False)
    pd.DataFrame({'Premissa':[
     'Período de volume e faturamento: janeiro a novembro de 2026 (11 meses), base de notas fiscais (auditoria de 8/12), sete gerências: Leste, Sul, SP, Key Account, CENO, NE e Food Brasil.',
     'Volume = coluna Peso, em toneladas. Faturamento = coluna R$.',
     'Regional definida pela UF e município de entrega de cada cliente, não pela carteira atual. Food Service reúne a carteira da Gerência Food Brasil e os indiretos DNA Food (80% ou mais do faturamento em produtos Food).',
     'Regional Rio de Janeiro = RJ + ES. Regional Sul = PR, SC, RS. Centro Oeste + MG = GO, MT, MS, DF, MG. NONE = demais UFs do Norte e Nordeste (inclui TO).',
     'Regional SPC = município de São Paulo + 38 municípios da Região Metropolitana. SPI = demais municípios paulistas.',
     'Distribuidores agrega os subcanais DISTRIBUIDOR, DISTRIBUIDOR FOOD e DISTRIBUIDOR ATACADISTA.',
     'Outros canais pelo subcanal de origem: Atacado, Varejo, Médio Varejo, Honest Market, Rota Food Service, B2B, Contas Food Service (GLOBAIS FS e CLIENTES ESPECIAIS FS) e Sem subcanal.',
     'Margem de contribuição estimada: R$/kg de MC de outubro/2026 (base Resultados por Gerência) por carteira e produto, aplicado ao volume de cada linha de venda. Quando a combinação não existe, usa atuação e produto, depois produto, depois linha.',
     '90,5% do volume recebeu margem pelo nível carteira e produto; 5,1% por atuação e produto; 4,4% por produto, linha ou média geral.',
     'Cliente = Grupo de Cliente; quando o grupo é "-", usa o Nome Fantasia; clientes que não estavam nas bases de varejo usam a Razão Social. Pontos de entrega = códigos de cliente distintos.']}).to_excel(w,sheet_name='Premissas',index=False)
