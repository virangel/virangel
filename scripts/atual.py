import pandas as pd, json, re
v=pd.read_pickle('data/vm.pkl')
v=v[~((v.Peso.abs()<1e-9)&(v['R$'].abs()<1e-9))]
v['Cliente']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia'])
v=v.rename(columns={'Gerente - CARTEIRA':'G','Equipe - CARTEIRA':'E'})
C=['RKA','Distribuidores','Cash & Carry Nacional','Cash & Carry Regional','Key Accounts Nacionais']
RS={'Regional Rio de Janeiro':'Rio de Janeiro','Regional Sul':'Sul','Regional SPC':'SPC','Regional SPI':'SPI','Regional Centro Oeste + MG':'Centro Oeste + MG','Regional NONE':'NONE','Food Service':'Food Service'}
v['RP']=v.Regional.map(RS)
r1=lambda x:round(float(x),1)
s=[]
for (g,e),d in v.groupby(['G','E']):
    mix=[r1(d.loc[d.CanalNovo==c,'Peso'].sum()/1000) for c in C]+[r1(d.loc[~d.CanalNovo.isin(C),'Peso'].sum()/1000)]
    s.append([g,e,r1(d.Peso.sum()/1000),r1(d['R$'].sum()),r1(d.MC.sum()),int(d['Código'].nunique()),int(d.Cliente.nunique()),mix])
c=[]
for (g,e,ch,cl),d in v.groupby(['G','E','CanalNovo','Cliente']):
    if abs(d.Peso.sum())<50 and abs(d['R$'].sum())<1000: continue
    c.append([g,e,ch,cl,r1(d.Peso.sum()/1000),r1(d['R$'].sum()),r1(d.MC.sum()),int(d['Código'].nunique()),', '.join(sorted(set(d.UF))),', '.join(sorted(set(d.RP)))])
m=v.groupby(['G','RP']).agg(t=('Peso','sum'),mc=('MC','sum')).reset_index()
mig=[[a,b,r1(t/1000),r1(mc)] for a,b,t,mc in m.values.tolist()]
gc=[x for x in [[g,ch,r1(d.Peso.sum()/1000),r1(d['R$'].sum()),r1(d.MC.sum()),int(d['Código'].nunique()),int(d.Cliente.nunique())] for (g,ch),d in v.groupby(['G','CanalNovo'])] if not (abs(x[2])<0.05 and abs(x[3])<1000)]
prop=[]
for rp,d in v.groupby('RP'): prop.append([rp,r1(d.Peso.sum()/1000),r1(d['R$'].sum()),r1(d.MC.sum()),int(d['Código'].nunique())])
D=json.dumps({'s':s,'c':c,'m':mig,'p':prop,'gc':gc},ensure_ascii=False,separators=(',',':'))
print(len(c),len(D)//1024,'KB')
open('data/atual.json','w').write(D)
# Excel
def agg(keys):
    g=v.groupby(keys).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum'),pdv=('Código','nunique')).reset_index()
    g['t']/=1000; g['%MC']=g.mc/g.rs; g['MC R$/kg']=g.mc/(g.t*1000); g['% volume total']=g.t/g.t.sum()
    return g.rename(columns={'G':'Gerência atual','E':'Equipe atual','CanalNovo':'Canal','RP':'Regional proposta','t':'Volume (t)','rs':'Faturamento (R$)','mc':'Margem de contribuição estimada (R$)','pdv':'Pontos de entrega'})
with pd.ExcelWriter('/home/user/virangel/Estrutura_Atual_Dimensionamento.xlsx') as w:
    agg(['G']).to_excel(w,sheet_name='Resumo Gerência',index=False)
    agg(['G','E']).to_excel(w,sheet_name='Gerência x Equipe',index=False)
    agg(['G','CanalNovo']).to_excel(w,sheet_name='Gerência x Canal',index=False)
    agg(['G','E','CanalNovo']).to_excel(w,sheet_name='Equipe x Canal',index=False)
    cc=agg(['G','E','CanalNovo','Cliente']).sort_values(['Gerência atual','Equipe atual','Volume (t)'],ascending=[True,True,False]); cc.to_excel(w,sheet_name='Clientes por Equipe',index=False)
    mm=v.pivot_table(index='G',columns='RP',values='Peso',aggfunc='sum').div(1000).round(1).fillna(0); mm['Total']=mm.sum(axis=1); mm.loc['Total']=mm.sum(); mm.index.name='Gerência atual'; mm.to_excel(w,sheet_name='Migração (t)')
    pd.DataFrame({'Premissa':['Base de notas fiscais de janeiro a novembro de 2026 (auditoria de 8/12), sete gerências, com a mesma regra de margem da estrutura proposta (MC/kg de outubro por carteira e produto).','Estrutura atual = campos Gerente - CARTEIRA e Equipe - CARTEIRA das bases de vendas.','Canal = mesmo de-para de subcanais usado na proposta, para permitir a comparação.','Migração: volume de cada gerência atual redistribuído pela unidade proposta, conforme UF e município de entrega; Food Brasil e indiretos DNA Food vão para Food Service.']}).to_excel(w,sheet_name='Premissas',index=False)
