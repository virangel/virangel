import pandas as pd, numpy as np, json
exec(open('prod.py').read().split("out={}")[0])   # loads v (positive sales) + metr
v_pos=v.copy()
va=pd.read_pickle('data/vm.pkl'); va['Cliente']=va['Grp Cliente'].where(va['Grp Cliente']!='-',va['Nome Fantasia'])
va['R']=va.Regional.map(RS)
GN={'GERENTE LESTE':'Leste','GERENTE SUL':'Sul','GERENTE SP':'SP','GERENTE KEY ACCOUNT':'Key Account','GERENTE CENO':'CENO','GERENTE NE':'NE','GERENTE FOOD BRASIL':'Food Brasil'}
va['G']=va['Gerente - CARTEIRA'].map(GN); va['E']=va['Equipe - CARTEIRA']
v_pos['G']=v_pos['Gerente - CARTEIRA'].map(GN)
CH=['RKA','Distribuidores','Cash & Carry Nacional','Cash & Carry Regional','Key Accounts Nacionais','Atacado','Varejo','Médio Varejo','Honest Market','Rota Food Service','B2B','Contas Food Service','Sem subcanal']
def agg(d,keys):
    g=d.groupby(keys).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum'),pdv=('Código','nunique'),cli=('Cliente','nunique')).reset_index()
    g['t']/=1000; return g
def rows(g,cols): return [{k:(round(float(r[k]),4) if isinstance(r[k],(float,np.floating)) else (int(r[k]) if isinstance(r[k],(np.integer,)) else r[k])) for k in cols} for _,r in g.iterrows()]
T=dict(t=va.Peso.sum()/1000,rs=va['R$'].sum(),mc=va.MC.sum(),pdv=int(va['Código'].nunique()))
out={'tot':T,'prodTot':metr(v_pos),'R':{},'G':{}}
def unit(d,dp,key):
    g=agg(d,[]) if False else None
    o={'t':d.Peso.sum()/1000,'rs':d['R$'].sum(),'mc':d.MC.sum(),'pdv':int(d['Código'].nunique()),'cli':int(d.Cliente.nunique()),'ufs':sorted(d.UF.unique().tolist())}
    ch=agg(d,['CanalNovo']); ch['o']=ch.CanalNovo.map(CH.index); ch=ch.sort_values('o'); ch=ch[(ch.t.abs()>=0.05)]
    o['canais']=rows(ch,['CanalNovo','t','rs','mc','pdv','cli'])
    tc=agg(d,['Cliente','CanalNovo']).sort_values('t',ascending=False).head(10)
    tc['ufs']=[', '.join(sorted(d[(d.Cliente==a)&(d.CanalNovo==b)].UF.unique())) for a,b in zip(tc.Cliente,tc.CanalNovo)]
    o['top']=rows(tc,['Cliente','CanalNovo','t','rs','mc','pdv','ufs'])
    o['top10share']=float(agg(d,['Cliente']).t.nlargest(10).sum()/(d.Peso.sum()/1000))
    p=metr(dp); o['prod']={k:(float(x) if isinstance(x,(float,np.floating)) else x) for k,x in p.items()}
    return o
for r in RS.values():
    d=va[va.R==r]; o=unit(d,v_pos[v_pos.R==r],r)
    og=agg(d,['G']).sort_values('t',ascending=False); o['origemG']=rows(og,['G','t','rs','mc'])
    oe=agg(d,['G','E']).sort_values('t',ascending=False); o['origemE']=rows(oe[oe.t>=1],['G','E','t','rs','mc'])
    out['R'][r]=o
for g in GN.values():
    d=va[va.G==g]; o=unit(d,v_pos[v_pos.G==g],g)
    eq=agg(d,['E']).sort_values('t',ascending=False); o['equipes']=rows(eq,['E','t','rs','mc','pdv','cli'])
    de=agg(d,['R']).sort_values('t',ascending=False); o['destino']=rows(de[de.t>=1],['R','t','rs','mc'])
    out['G'][g]=o
json.dump(out,open('data/book.json','w'),ensure_ascii=False,default=float)
print(json.dumps(out['R']['SPC']['origemG'],ensure_ascii=False)); print(out['G']['SP']['destino']); print(out['R']['Sul']['prod'])
