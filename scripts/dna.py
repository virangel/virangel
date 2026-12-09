import pandas as pd, numpy as np, json
v=pd.read_pickle('data/vm.pkl')
v['Cliente']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia'])
RS={'Regional Rio de Janeiro':'Rio de Janeiro','Regional Sul':'Sul','Regional SPC':'SPC','Regional SPI':'SPI','Regional Centro Oeste + MG':'Centro Oeste + MG','Regional NONE':'NONE','Food Service':'Food Service'}
GN={'GERENTE LESTE':'Leste','GERENTE SUL':'Sul','GERENTE SP':'SP','GERENTE KEY ACCOUNT':'Key Account','GERENTE CENO':'CENO','GERENTE NE':'NE','GERENTE FOOD BRASIL':'Food Brasil'}
v['R']=v.RegT.map(RS).fillna(v.RegT); v=v.drop(columns=['dna']); v['G']=v['Gerente - CARTEIRA'].map(GN).fillna(v['Gerente - CARTEIRA']); v['E']=v['Equipe - CARTEIRA']
v['food']=v.Segmento.eq('FOOD')
ind=v[v.Canal.eq('INDIRETO')&v.G.ne('Food Brasil')].copy()
c=ind.groupby('Cliente').apply(lambda d: pd.Series(dict(
    rs=d['R$'].sum(), t=d.Peso.sum()/1000, mc=d.MC.sum(),
    frs=d.loc[d.food,'R$'].sum(), fkg=d.loc[d.food,'Peso'].sum()/1000,
    pdv=d['Código'].nunique(), sub=d['Sub Canal'].value_counts().index[0],
    R=', '.join(sorted(d.R.dropna().unique())), G=', '.join(sorted(d.G.unique())),
    ufs=', '.join(sorted(d.UF.unique())))), include_groups=False).reset_index()
c['sfr']=np.where(c.rs>0,c.frs/c.rs,0); c['sfk']=np.where(c.t>0,c.fkg/c.t,0)
c['dna']=np.where(c.sfr>=0.8,'DNA Food','DNA Varejo')
c['dnak']=np.where(c.sfk>=0.8,'DNA Food','DNA Varejo')
ind=ind.merge(c[['Cliente','dna']],on='Cliente')
v=v.merge(c[['Cliente','dna']],on='Cliente',how='left')
v.loc[~v.Canal.eq('INDIRETO')|v.G.eq('Food Brasil'),'dna']=None
v['Rd']=np.where(v.dna.eq('DNA Food'),'Food Service',v.R)
def ag(d): return dict(t=d.Peso.sum()/1000,rs=d['R$'].sum(),mc=d.MC.sum(),pdv=int(d['Código'].nunique()),cli=int(d.Cliente.nunique()))
R6=['SPC','NONE','SPI','Rio de Janeiro','Sul','Centro Oeste + MG']
G6=['SP','Key Account','Leste','Sul','NE','CENO']
out={'tot':ag(v),'ind':ag(ind),'dna':{k:ag(ind[ind.dna==k]) for k in ['DNA Food','DNA Varejo']}}
out['dna_kg']={k:dict(cli=int((c.dnak==k).sum()),t=float(c.loc[c.dnak==k,'t'].sum())) for k in ['DNA Food','DNA Varejo']}
out['troca']=int((c.dna!=c.dnak).sum())
# sub canal x dna
out['sub']=[dict(sub=s,dna=k,**ag(d)) for (s,k),d in ind.groupby(['Sub Canal','dna'])]
# faixas de participação food
bins=[0,.2,.4,.6,.7,.8,.9,1.0001]; lab=['0 a 20%','20 a 40%','40 a 60%','60 a 70%','70 a 80%','80 a 90%','90 a 100%']
c['fx']=pd.cut(c.sfr.clip(0,1),bins,labels=lab,right=False)
out['faixas']=[dict(fx=l,cli=int((c.fx==l).sum()),t=float(c.loc[c.fx==l,'t'].sum()),rs=float(c.loc[c.fx==l,'rs'].sum())) for l in lab]
def unid(col,keys,dest):
    res=[]
    for k in keys:
        d=v[v[col]==k]; di=d[d.Canal.eq('INDIRETO')]
        res.append(dict(u=k,antes=ag(d),ind=ag(di),food=ag(di[di.dna=='DNA Food']),varejo=ag(di[di.dna=='DNA Varejo']),depois=ag(d[d.dna.ne('DNA Food')])))
    return res
out['R']=unid('R',R6,None); out['G']=unid('G',G6,None)
fs=ind[ind.dna=='DNA Food']
out['FS']=dict(tot=ag(fs),porR=[dict(u=k,**ag(d)) for k,d in fs.groupby('R')],porG=[dict(u=k,**ag(d)) for k,d in fs.groupby('G')],
  porSub=[dict(u=k,**ag(d)) for k,d in fs.groupby('Sub Canal')],
  linhas=[dict(u=k,t=float(d.Peso.sum()/1000),rs=float(d['R$'].sum()),mc=float(d.MC.sum())) for k,d in fs.groupby('Linha')])
out['FS']['linhas']=sorted(out['FS']['linhas'],key=lambda x:-x['t'])[:8]
# matriz gerência atual x destino (6 regionais + FS)
D7=R6+['Food Service']
out['mat']={g:{r:dict(t=float(d.Peso.sum()/1000),mc=float(d.MC.sum()),rs=float(d['R$'].sum())) for r,d in v[v.G==g].groupby('Rd')} for g in G6+['Food Brasil']}
out['dep']=[dict(u=r,**ag(v[v.Rd==r])) for r in D7]
cl=c.sort_values('t',ascending=False)
out['cli']=[[r.Cliente,r.sub,r.R,r.G,r.ufs,round(r.t,2),round(r.rs,0),round(r.mc,0),int(r.pdv),round(r.sfr,4),round(r.sfk,4),r.dna] for r in cl.itertuples() if abs(r.t)>=0.05 or abs(r.rs)>=1000]
json.dump(out,open('data/dna.json','w'),ensure_ascii=False,default=float,separators=(',',':'))
print(json.dumps({k:out[k] for k in ['ind','dna','dna_kg','troca']},default=float,indent=0)[:1500])
for f in out['faixas']: print(f)
for x in out['R']: print(x['u'],round(x['antes']['t']),round(x['food']['t']),round(x['varejo']['t']),round(x['depois']['t']))
for x in out['G']: print(x['u'],round(x['antes']['t']),round(x['food']['t']),round(x['depois']['t']))
for x in out['dep']: print(x['u'],round(x['t']),round(x['mc']/x['rs']*100,1))
print(cl[cl.dna=='DNA Food'].head(12)[['Cliente','sub','R','t','sfr']])
print(cl[(cl.sfr>0.6)&(cl.sfr<0.8)][['Cliente','sub','R','t','sfr']])
print(pd.crosstab(c['sub'],c.dna,values=c.t,aggfunc='sum').round(0))
