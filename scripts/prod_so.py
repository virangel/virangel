import pandas as pd, json
s=pd.read_pickle('so/so2.pkl')
AM=s.groupby('Agente').m.agg(lambda x:frozenset(x)).to_dict()  # meses que cada distribuidor informou

SEGT={'Varejo':'Total varejo','Food':'Total food','Outros':'Total outros'}
# PDV x mês agregando distribuidores (um PDV pode comprar de dois no mesmo mês)
def met(d):
    pm=d.groupby(['PDV','m']).agg(SK=('SKUs','max'),KG=('KG','sum')).reset_index()
    ok=d[d.rsok].groupby(['PDV','m']).RS.sum()
    base=d.PDV.nunique(); pos=pm.groupby('m').PDV.nunique().reindex(range(11),fill_value=0)
    # meses possíveis do PDV: meses em que algum dos seus distribuidores informou sell out
    pa=d.groupby('PDV').Agente.agg(lambda x:len(frozenset().union(*[AM[a] for a in set(x)])))
    poss=float(pa.sum()); ativ=float(len(pm))
    return dict(base=int(base),pos=[int(x) for x in pos],posm=float(pos.mean()),tx=float(pos.mean()/base) if base else 0,txi=ativ/poss if poss else 0,mpos=float(pa.mean()),
        ipm=float(pm.SK.mean()),mes=float(pm.groupby('PDV').m.nunique().mean()),
        kgpm=float(pm.KG.sum()/len(pm)),rspm=float(ok.sum()/len(ok)) if len(ok) else 0,
        t=float(d.KG.sum()/1000),rs=float(d[d.rsok].RS.sum()),dist=int(d.Agente.nunique()))
out={}; RS=['Todas']+sorted(s.R.dropna().unique())
segs=s.groupby('segn').KG.sum().sort_values(ascending=False).index.tolist()
for r in RS:
    d=s if r=='Todas' else s[s.R==r]
    if not len(d): continue
    out[r+'|Todos']=met(d)
    for k,l in SEGT.items():
        x=d[d.tipo==k]
        if len(x): out[r+'|'+l]=met(x)
    for g in segs:
        x=d[d.segn==g]
        if len(x): out[r+'|'+g]=met(x)
tip={g:s[s.segn==g].tipo.iat[0] for g in segs}
ch=[]
for k,l in SEGT.items(): ch.append(l); ch+= [g for g in segs if tip[g]==k]
json.dump({'d':out,'ch':ch},open('data/prod_so.json','w'),ensure_ascii=False)
for k in ['Todas|Todos','Todas|Total varejo','Todas|Total food','SPC|Todos','Food Service|Todos']:
    o=out[k];print(k,o['base'],round(o['tx'],3),round(o['ipm'],1),round(o['mes'],1),round(o['kgpm'],1),round(o['rspm']),round(o['t']),o['dist'])
print(ch)
# quantos PDV-mês compram de 2+ distribuidores
g=s.groupby(['PDV','m']).Agente.nunique();print('multi',(g>1).mean())
