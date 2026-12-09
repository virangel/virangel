import pandas as pd, numpy as np, json
v=pd.read_pickle('data/vm.pkl')
v['Cliente']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia'])
MO=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov']
v['m']=v['Mês'].map({m:i for i,m in enumerate(MO)})
v=v[v['R$']>0].copy()   # vendas positivas para produtividade
v['sku']=v['Cód. Prod.'].astype(str)
RS={'Regional Rio de Janeiro':'Rio de Janeiro','Regional Sul':'Sul','Regional SPC':'SPC','Regional SPI':'SPI','Regional Centro Oeste + MG':'Centro Oeste + MG','Regional NONE':'NONE','Food Service':'Food Service'}
v['R']=v.Regional.map(RS); v['C']=v.CanalNovo
def metr(d):
    pm=d.groupby(['Código','m']).agg(sk=('sku','nunique'),ped=('DOCUMENTO','nunique'))
    pos=d.groupby('m')['Código'].nunique().reindex(range(11),fill_value=0)
    base=d['Código'].nunique()
    lin=d.groupby(['DOCUMENTO','Código','sku']).agg(kg=('Peso','sum'),rs=('R$','sum'))
    rede=d.groupby('Cliente')['sku'].nunique()
    meses=d.groupby('Código')['m'].nunique()
    return dict(base=int(base),pos=[int(x) for x in pos],posm=float(pos.mean()),tx=float(pos.mean()/base) if base else 0,
        ipm=float(pm.sk.mean()),ipp=float(d.groupby('Código')['sku'].nunique().mean()),
        redes=int(d.Cliente.nunique()),ir=float(rede.mean()),
        freq=float(pm.ped.mean()),mes=float(meses.mean()),
        lin=int(len(lin)),vkg=float(lin.kg.mean()),vrs=float(lin.rs.mean()),
        t=float(d.Peso.sum()/1000),rs=float(d['R$'].sum()),skus=int(d.sku.nunique()))
out={}
Rs=['Todas']+list(RS.values()); Cs=['Todos']+sorted(v.C.unique())
for r in Rs:
    for c in Cs:
        d=v[((v.R==r)|(r=='Todas'))&((v.C==c)|(c=='Todos'))]
        if len(d)==0: continue
        out[r+'|'+c]={k:(round(x,3) if isinstance(x,float) else x) for k,x in metr(d).items()}
json.dump(out,open('data/prod.json','w'),ensure_ascii=False,separators=(',',':'))
print(len(out)); print(json.dumps(out['Todas|Todos'],ensure_ascii=False)); 
for r in RS.values(): o=out[r+'|Todos'];print(r,o['base'],round(o['posm']),round(o['tx'],2),o['ipm'],o['ir'],o['freq'],o['mes'],o['vkg'],o['vrs'])
for c in Cs[1:]: o=out['Todas|'+c];print(c,o['base'],round(o['tx'],2),o['ipm'],o['ir'],o['freq'],o['vkg'],o['vrs'])
# clientes: extras
cl=v.groupby(['Regional','CanalNovo','Cliente']).agg(skus=('sku','nunique'),meses=('m','nunique'),ped=('DOCUMENTO','nunique'))
cl.reset_index().to_pickle('data/clx.pkl')
