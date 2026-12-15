import pandas as pd, numpy as np, json, re, unicodedata
v=pd.read_pickle('data/vm.pkl'); so=pd.read_pickle('so/so.pkl')
# De-para agente do sell out -> código do cliente nas notas, e grupo (filiais somadas).
# Fica em arquivo de dados, fora do repositório, junto com as bases.
DP=pd.read_csv('so/de_para_distribuidores.csv',sep=';',dtype=str,keep_default_na=False)
MAP=dict(zip(DP.agente_sell_out,DP.codigo_cliente_nf))
GRP={re.sub(r'\s+',' ',a).strip():g for a,g in zip(DP.agente_sell_out,DP.grupo)}
miss=set(so.Agente)-set(MAP); assert not miss, miss
GN={'GERENTE LESTE':'Leste','GERENTE SUL':'Sul','GERENTE SP':'SP','GERENTE KEY ACCOUNT':'Key Account','GERENTE CENO':'CENO','GERENTE NE':'NE','GERENTE FOOD BRASIL':'Food Brasil'}
RS={'Regional Rio de Janeiro':'Rio de Janeiro','Regional Sul':'Sul','Regional SPC':'SPC','Regional SPI':'SPI','Regional Centro Oeste + MG':'Centro Oeste + MG','Regional NONE':'NONE','Food Service':'Food Service'}
codes=set(MAP.values())
vi=v[v['Código'].isin(codes)]
ci=vi.groupby('Código').agg(R=('Regional',lambda x:x.mode().iat[0]),G=('Gerente - CARTEIRA',lambda x:x.mode().iat[0]),dna=('dna','first'),nome=('Razão Social','first'),t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum'),food=('R$',lambda x:0))
fr=vi[vi.Segmento=='FOOD'].groupby('Código')['R$'].sum(); ci['food']=(fr/ci.rs).fillna(0)
ci['t']/=1000; ci['R']=ci.R.map(RS); ci['G']=ci.G.map(GN)
print(ci[['R','G','dna','t']].isna().sum().to_dict())
so['cod']=so.Agente.map(MAP)
for k in ['R','G','dna']: so[k]=so.cod.map(ci[k])
MES=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV']
so['m']=so.AnoMes.str[-3:].map(MES.index)
FOODSEG={'RESTAURANTES','PADARIA E CONFEITARIA','LANCHONETES','PIZZARIA','BAR','HOTEIS E MOTEIS','HAMBURGUERIA','CAFETERIAS /CATERING','FOOD TRUCKS','TEMAKARIAS','INSTITUICAO DE ENSINO','HOSPITAIS','QUIOSQUES'}
VARSEG={'AUTOSSERVIÇO  AS 01 A 04 CHECKOUT','AUTOSSERVIÇO  AS 05 A 09 CHECKOUT','AUTOSSERVIÇO AS +10 CHECKOUT','TRADICIONAL','LOJA DE CONVENIENCIA','CASH E CARRY','FARMACIA E DROGARIA'}
so['tipo']=np.where(so.Seg.isin(FOODSEG),'Food',np.where(so.Seg.isin(VARSEG),'Varejo','Outros'))
SEGN={'AUTOSSERVIÇO  AS 01 A 04 CHECKOUT':'Autosserviço 1 a 4 check-outs','AUTOSSERVIÇO  AS 05 A 09 CHECKOUT':'Autosserviço 5 a 9 check-outs','AUTOSSERVIÇO AS +10 CHECKOUT':'Autosserviço 10 ou mais check-outs','TRADICIONAL':'Tradicional','LOJA DE CONVENIENCIA':'Conveniência','CASH E CARRY':'Cash & Carry','FARMACIA E DROGARIA':'Farmácia'}
SEGN.update({'RESTAURANTES':'Restaurantes','PADARIA E CONFEITARIA':'Padaria e confeitaria','LANCHONETES':'Lanchonetes','PIZZARIA':'Pizzaria','BAR':'Bar','HOTEIS E MOTEIS':'Hotéis e motéis','HAMBURGUERIA':'Hamburgueria','CAFETERIAS /CATERING':'Cafeterias e catering','FOOD TRUCKS':'Food trucks','TEMAKARIAS':'Temakerias','INSTITUICAO DE ENSINO':'Instituição de ensino','HOSPITAIS':'Hospitais','QUIOSQUES':'Quiosques','OUTROS':'Outros','CONSUMIDOR FINAL - CPF':'Consumidor final (CPF)','DISTRIBUIDOR E INDUSTRIA':'Distribuidor e indústria','NC':'Não classificado','-':'Não classificado'})
so['segn']=so.Seg.map(SEGN).fillna('Não classificado')
# distribuidores que não informam R$ no sell out (soma zero no ano) ficam fora das contas em reais
rs_ag=so.groupby('Agente').RS.sum(); so['rsok']=so.Agente.map(rs_ag.ne(0))
so.to_pickle('so/so2.pkl'); ci.to_pickle('so/ci.pkl')
si_m=vi.assign(m=vi['Mês'].map({'Jan':0,'Fev':1,'Mar':2,'Abr':3,'Mai':4,'Jun':5,'Jul':6,'Ago':7,'Set':8,'Out':9,'Nov':10})).groupby('m').Peso.sum()/1000
print(si_m.round(0).tolist())
def met(d, keyfilter=None):
    pdv=d.PDV.nunique(); pm=d.groupby('m').PDV.nunique().reindex(range(11),fill_value=0)
    ok=d[d.rsok]
    tip=d.groupby('tipo').KG.sum()/1000
    return dict(t=float(d.KG.sum()/1000), rs=float(ok.RS.sum()), tok=float(ok.KG.sum()/1000), pdv=int(pdv), dist=int(d.Agente.nunique()),
        pos=[int(x) for x in pm], posm=float(pm.mean()), tx=float(pm.mean()/pdv) if pdv else 0,
        kgpdv=float(d.KG.sum()/pm.sum()) if pm.sum() else 0,  # kg por PDV ativo no mês
        sku=float(d.SKUs.mean()), meses=float(d.groupby('PDV').m.nunique().mean()),
        food=float(tip.get('Food',0)), varejo=float(tip.get('Varejo',0)), outros=float(tip.get('Outros',0)),
        mes=[float(x) for x in (d.groupby('m').KG.sum()/1000).reindex(range(11),fill_value=0)])
out={'tot':met(so),'R':{},'G':{},'dna':{},'seg':[],'dist':[],'mes_si':[float(x) for x in si_m.reindex(range(11),fill_value=0)]}
for r in RS.values():
    d=so[so.R==r]
    if len(d): o=met(d); o['si']=float(ci[ci.R==r].t.sum()); o['sirs']=float(ci[ci.R==r].rs.sum()); o['simc']=float(ci[ci.R==r].mc.sum()); out['R'][r]=o
for g in GN.values():
    d=so[so.G==g]
    if len(d): o=met(d); o['si']=float(ci[ci.G==g].t.sum()); o['sirs']=float(ci[ci.G==g].rs.sum()); o['simc']=float(ci[ci.G==g].mc.sum()); out['G'][g]=o
for k in ['DNA Food','DNA Varejo']:
    d=so[so.dna==k]; o=met(d); o['si']=float(ci[ci.dna==k].t.sum()); o['sirs']=float(ci[ci.dna==k].rs.sum()); o['simc']=float(ci[ci.dna==k].mc.sum()); out['dna'][k]=o
sg=so.groupby(['tipo','segn']).agg(t=('KG','sum'),pdv=('PDV','nunique')).reset_index().sort_values('t',ascending=False)
out['seg']=[dict(tipo=a,seg=b,t=float(c/1000),pdv=int(e)) for a,b,c,e in sg.itertuples(index=False)]
for a,d in so.groupby('Agente'):
    c=MAP[a]; x=ci.loc[c]; tip=d.groupby('tipo').KG.sum()
    out['dist'].append(dict(a=re.sub(r'\s+',' ',a).strip(),cod=c,R=x.R,G=x.G,dna=x.dna,t=float(d.KG.sum()/1000),pdv=int(d.PDV.nunique()),
       fpdv=float(tip.get('Food',0)/d.KG.sum()) if d.KG.sum() else 0, fprod=float(x.food),
       ufs=', '.join(sorted(set(d.UF)-{'XX','-'}))[:40], sku=float(d.SKUs.mean())))
# sell-in por código pode ser compartilhado por mais de um agente: reparte proporcional
si=ci.t.to_dict(); tag={}
for x in out['dist']: tag.setdefault(x['cod'],[]).append(x)
for c,l in tag.items():
    s=sum(y['t'] for y in l)
    for y in l:
        w=(y['t']/s if s else 0); y['si']=si[c]*w; y['sirs']=float(ci.loc[c,'rs'])*w; y['simc']=float(ci.loc[c,'mc'])*w
out['dist'].sort(key=lambda x:-x['t'])
out['si_tot']=float(ci.t.sum()); out['sirs_tot']=float(ci.rs.sum()); out['simc_tot']=float(ci.mc.sum())
json.dump(out,open('data/so.json','w'),ensure_ascii=False)
T=out['tot'];print('SO',round(T['t']),'SI',round(out['si_tot']),'PDV',T['pdv'],'tx',round(T['tx'],3),'food',round(T['food']),'var',round(T['varejo']),'out',round(T['outros']))
for k,o in out['R'].items(): print(k,round(o['t']),round(o['si']),o['pdv'],o['dist'],round(o['tx'],2),round(o['food']/o['t'],2),round(o['kgpdv'],1),round(o['sku'],1),round(o['meses'],1))
for k,o in out['G'].items(): print(k,round(o['t']),round(o['si']),o['pdv'],o['dist'])
for k,o in out['dna'].items(): print(k,round(o['t']),round(o['si']),o['pdv'],o['dist'],round(o['food']/o['t'],2))
# ---- grupos de distribuidores (filiais somadas) para o giro
def grp(a): return GRP[a]
G={}
for x in out['dist']:
    k=grp(x['a']); g=G.setdefault(k,dict(a=k,R={},G={},dna=x['dna'],t=0,si=0,pdv=0,ff=0,fp=0,n=0,sirs=0,simc=0))
    g['t']+=x['t']; g['si']+=x['si']; g['sirs']+=x['sirs']; g['simc']+=x['simc']; g['pdv']+=x['pdv']; g['ff']+=x['fpdv']*x['t']; g['fp']+=x['fprod']*x['si']; g['n']+=1
    g['R'][x['R']]=g['R'].get(x['R'],0)+x['t']; g['G'][x['G']]=g['G'].get(x['G'],0)+x['t']
gl=[]
for g in G.values():
    gl.append(dict(a=g['a'],R=max(g['R'],key=g['R'].get),G=max(g['G'],key=g['G'].get),dna=g['dna'],t=g['t'],si=g['si'],pdv=g['pdv'],sirs=g['sirs'],simc=g['simc'],fpdv=g['ff']/g['t'] if g['t'] else 0,fprod=g['fp']/g['si'] if g['si'] else 0,n=g['n']))
gl.sort(key=lambda x:-x['t']); out['grp']=gl
# PDVs diretos (sell in) por unidade, da produtividade
import os
if os.path.exists('data/prod.json'):  # opcional: PDVs diretos da produtividade do painel
    P=json.load(open('data/prod.json'))
    out['dir']={r:P[r+'|Todos']['base'] for r in RS.values() if r+'|Todos' in P}; out['dir']['Todas']=P['Todas|Todos']['base']
    out['dirtx']={r:P[r+'|Todos']['tx'] for r in RS.values() if r+'|Todos' in P}; out['dirtx']['Todas']=P['Todas|Todos']['tx']
json.dump(out,open('data/so.json','w'),ensure_ascii=False)
print(len(gl)); [print(g['a'],g['R'],g['dna'],round(g['t']),round(g['si']),round(g['fpdv'],2),round(g['fprod'],2)) for g in gl[:15]]
print(out.get('dir'))
