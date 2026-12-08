import pandas as pd, numpy as np, json, re
v=pd.read_pickle('data/vm.pkl')
v['Cliente']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia'])
MO=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov']
v['m']=v['Mês'].map({m:i for i,m in enumerate(MO)})
RS={'Regional Rio de Janeiro':'Rio de Janeiro','Regional Sul':'Sul','Regional SPC':'SPC','Regional SPI':'SPI','Regional Centro Oeste + MG':'Centro Oeste + MG','Regional NONE':'NONE'}
GN={'GERENTE LESTE':'Leste','GERENTE SUL':'Sul','GERENTE SP':'SP','GERENTE KEY ACCOUNT':'Key Account','GERENTE CENO':'CENO','GERENTE NE':'NE'}
v['R']=v.Regional.map(RS); v['G']=v['Gerente - CARTEIRA'].map(GN)
dx=json.load(open('data/dna.json')); dna={c[0]:c[11] for c in dx['cli']}
v['dna']=np.where(v.Canal.eq('INDIRETO'),v.Cliente.map(dna),None)
v['Rd']=np.where(v.dna=='DNA Food','Food Service',v.R)
v['sku']=v['Cód. Prod.'].astype(str); v['prod']=v['Descr. Prod.']
def fam(cat,desc):
    d=str(desc).upper()
    if re.search('MUSS|MUÇ|MUCAR',d): return 'Muçarela'
    c=str(cat).upper()
    for k,f in [('REQUEIJAO','Requeijão'),('CREAM CHEESE','Cream cheese'),('PAO DE QUEIJO','Pão de queijo'),('MANTEIGA','Manteiga'),('QUEIJO','Outros queijos'),('FONDUE','Outros queijos'),('SALGADOS','Salgados'),('LANCHES','Salgados'),('CONGELADOS','Salgados'),('PIZZA','Salgados'),('MOLHO','Molhos'),('RECHEIOS','Recheios doces'),('PAO DE ALHO','Salgados')]:
        if k in c: return f
    return 'Outros'
fm={k:fam(*k) for k in v[['Categoria','prod']].drop_duplicates().itertuples(index=False,name=None)}
v['fam']=[fm[k] for k in zip(v.Categoria,v['prod'])]
A=[5,6,7]; B=[8,9,10]
# P&L outubro
r=pd.read_pickle('data/r.pkl'); r=r[r.Volume.notna()&r.Regional.isin(GN)].copy()
r['G']=r.Regional.map(GN); r['cod']=pd.to_numeric(r.Produto.str.split(' - ').str[0],errors='coerce')
r['v1']=r.Volume; r['p1']=np.where(r.Volume>0,r['Receita Bruta']/r.Volume,0)
r['v0']=np.where(r['% vs PY']>-1,r.Volume/(1+r['% vs PY']),0); r['p0']=np.where(r['% vs PY']>-1,r.p1-r['Δ R$/KG vs PY'],0)
r['rs0']=r.v0*r.p0; r['rb_']=r['Receita Bruta']
# rateio outubro por (carteira, produto) para unidades novas
vo=v[(v.m==9)&(v.Peso>0)].copy(); vo['cod']=pd.to_numeric(vo['Cód. Prod.'],errors='coerce')
sh=vo.groupby(['Equipe - CARTEIRA','cod','Rd']).Peso.sum(); sh=sh/sh.groupby(level=[0,1]).transform('sum')
sh2=vo.groupby(['Equipe - CARTEIRA','Rd']).Peso.sum(); sh2=sh2/sh2.groupby(level=0).transform('sum')
rows=[]
for x in r.itertuples():
    try: s=sh.loc[(x.Carteira,x.cod)]
    except KeyError:
        try: s=sh2.loc[x.Carteira]
        except KeyError: s=pd.Series({'?':1.0})
    for u,w in s.items(): rows.append(dict(Rd=u,cod=x.cod,prod=x.Produto,w=w,v1=x.v1*w,p1=x.p1,v0=x.v0*w,p0=x.p0,desc=x.Descontos*w,rb=x.rb_*w,mc=x.MC*w))
rn=pd.DataFrame(rows)
r2=r.assign(w=1,desc=r.Descontos,rb=r['Receita Bruta'],mc=r.MC,prod=r.Produto)
def pvm(df,v0,v1,r0,r1,key):
    g=df.groupby(key).agg(v0=(v0,'sum'),v1=(v1,'sum'),r0=(r0,'sum'),r1=(r1,'sum'))
    V0,V1,R0,R1=g.v0.sum(),g.v1.sum(),g.r0.sum(),g.r1.sum()
    if V0<=0: return None
    both=g[(g.v0>0)&(g.v1>0)]
    pr=float((both.v1*(both.r1/both.v1-both.r0/both.v0)).sum()); vol=float((V1-V0)*R0/V0); mix=float(R1-R0-vol-pr)
    return dict(v0=float(V0),v1=float(V1),r0=float(R0),r1=float(R1),vol=vol,pr=pr,mix=mix,p0=float(R0/V0),p1=float(R1/V1) if V1 else 0)
def plpy(df):
    if len(df)==0: return None
    d=df.assign(r1=df.v1*df.p1,r0=df.v0*df.p0)
    o=pvm(d,'v0','v1','r0','r1','prod')
    if o: o.update(desc=float(d.desc.sum()),rb=float(d.rb.sum()),mc=float(d.mc.sum()))
    return o
def rnd(o):
    if isinstance(o,dict): return {k:rnd(x) for k,x in o.items()}
    if isinstance(o,list): return [rnd(x) for x in o]
    if isinstance(o,(float,np.floating)): return round(float(o),4) if abs(o)<100 else round(float(o),1)
    if isinstance(o,np.integer): return int(o)
    return o
def unit(d,pl,sub):
    p=d[d['R$']>0]; n=d[d['R$']<0]; o={}
    # 1
    mt=d.groupby('m').agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')).reindex(range(11),fill_value=0)
    o['mes']=dict(t=(mt.t/1000).tolist(),rs=mt.rs.tolist(),mc=mt.mc.tolist())
    o['ytd']=dict(t=d.Peso.sum()/1000,rs=d['R$'].sum(),mc=d.MC.sum())
    da=d[d.m.isin(A)].assign(per=0); db=d[d.m.isin(B)].assign(per=1)
    g=pd.concat([da,db]).groupby(['sku','per']).agg(kg=('Peso','sum'),rs=('R$','sum')).unstack(fill_value=0)
    g.columns=['v0','v1','r0','r1']; g=g.reset_index(); g.loc[g.v0<=0,['v0','r0']]=0; g.loc[g.v1<=0,['v1','r1']]=0
    o['pvm3']=pvm(g,'v0','v1','r0','r1','sku')
    o['out']=plpy(pl)
    # 2
    def tab(k,top=None):
        t=d.groupby(k).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')); t.t/=1000; t=t[(t.t.abs()>0.5)|(t.rs.abs()>1e4)]
        t=t.sort_values('mc',ascending=False)
        if top: t=t.head(top)
        return [[i]+[float(x) for x in r] for i,r in zip(t.index,t.values)]
    o['canal']=tab('CanalNovo'); o['fam']=tab('fam'); o['cli']=tab('Cliente',15); o['sub']=tab(sub)
    ct=d.groupby('Cliente').agg(t=('Peso','sum'),mc=('MC','sum'),rs=('R$','sum')); T,M=ct.t.sum(),ct.mc.sum()
    ct['gap']=ct.t/T-ct.mc/M; w=ct[ct.t>0].sort_values('gap',ascending=False).head(10)
    o['kgsemmc']=[[i,float(r.t/1000),float(r.rs),float(r.mc),float(r.gap)] for i,r in w.iterrows()]
    # 3 preço por sku x canal
    top=p.groupby(['sku','prod']).Peso.sum().sort_values(ascending=False).head(8)
    pc=p[p.sku.isin(top.index.get_level_values(0))].groupby(['sku','CanalNovo']).agg(kg=('Peso','sum'),rs=('R$','sum'))
    pc=pc[pc.kg>=500]
    o['preco']=[dict(sku=s,prod=pn,kg=float(k),c={c:[float(x.rs/x.kg),float(x.kg)] for c,x in pc.loc[s].iterrows()} if s in pc.index.get_level_values(0) else {}) for (s,pn),k in top.items()]
    s1=top.index[0][0]; pcl=p[p.sku==s1].groupby('Cliente').agg(kg=('Peso','sum'),rs=('R$','sum')); pcl=pcl[pcl.kg>=300].sort_values('kg',ascending=False).head(12)
    o['precocli']=dict(prod=top.index[0][1],L=[[i,float(x.rs/x.kg),float(x.kg)] for i,x in pcl.iterrows()])
    # 4 clientes e recorrência (PDV)
    pm_=p.groupby(['Código','m']).agg(kg=('Peso','sum')).reset_index()
    act=pm_.groupby('m')['Código'].nunique().reindex(range(11),fill_value=0)
    st=pm_.groupby('Código').agg(f=('m','min'),l=('m','max'),n=('m','nunique'),kg=('kg','sum'))
    gap=pm_.sort_values('m').groupby('Código').m.apply(lambda s: float(np.median(np.diff(s))) if len(s)>1 else np.nan)
    st['ciclo']=gap; st['lim']=np.where(st.ciclo.notna(),np.maximum(2*st.ciclo,2),3); st['atr']=10-st.l
    st['perd']=st.atr>st.lim; st['novo']=st.f>=3; st['kgm']=st.kg/(st.l-st.f+1)
    nov=st[st.novo&~st.perd]; per=st[st.perd&~st.novo]
    o['cli4']=dict(base=int(len(st)),rec=int((st.n>=2).sum()),ativosB=int(pm_[pm_.m.isin(B)]['Código'].nunique()),dentro=int((~st.perd).sum()),perd=int(st.perd.sum()),novos=int(st.novo.sum()),
        kgnov=float(nov.kgm.sum()/1000),kgper=float(per.kgm.sum()/1000),ciclo=float(st.ciclo.median()) if st.ciclo.notna().any() else 0,
        act=act.tolist(),nm=st[st.novo].groupby('f').size().reindex(range(11),fill_value=0).tolist(),pm=st[st.perd].groupby('l').size().reindex(range(11),fill_value=0).tolist())
    nm_=p.drop_duplicates('Código').set_index('Código').Cliente
    lp=per.sort_values('kgm',ascending=False).head(8); o['perdidos']=[[nm_.get(i,i),i,MO[int(x.l)],float(x.kgm/1000),float(x.ciclo) if x.ciclo==x.ciclo else None] for i,x in lp.iterrows()]
    # 5 frequência e kg por pedido
    fq=p.groupby('m').agg(ped=('DOCUMENTO','nunique'),cli=('Código','nunique'),kg=('Peso','sum')).reindex(range(11),fill_value=0)
    o['freq']=dict(ped=fq.ped.tolist(),cli=fq.cli.tolist(),kg=(fq.kg/1000).tolist())
    def per3(ms):
        x=p[p.m.isin(ms)]; mc_=x.groupby('m')['Código'].nunique().mean(); pd_=x.DOCUMENTO.nunique()/3; kg=x.Peso.sum()/3
        return dict(cli=float(mc_),fr=float(pd_/mc_) if mc_ else 0,kp=float(kg/pd_) if pd_ else 0,kg=float(kg))
    a,b=per3(A),per3(B); o['dec5']=dict(a=a,b=b)
    if a['kg']>0 and b['kg']>0:
        L=[np.log(b['cli']/a['cli']),np.log(b['fr']/a['fr']),np.log(b['kp']/a['kp'])]; tl=sum(L); dk=(b['kg']-a['kg'])/1000
        o['dec5']['ef']=[float(dk*x/tl) if tl else 0 for x in L]
    # 6 penetração ramo x família (PDV)
    rp=p.groupby(['Ramo','fam'])['Código'].nunique().unstack(fill_value=0); nr=p.groupby('Ramo')['Código'].nunique()
    rp=rp[nr.reindex(rp.index)>=5]; nr=nr.reindex(rp.index)
    o['pen']=dict(ramos=[[i,int(nr[i])] for i in rp.index],fams=rp.columns.tolist(),M=(rp.div(nr,axis=0)).round(3).values.tolist())
    kgb=p.groupby(['Ramo','fam','Código']).Peso.sum().groupby(level=[0,1]).median()/11
    ws=[]
    for ra in rp.index:
        for f in rp.columns:
            pen=rp.loc[ra,f]/nr[ra]
            if 0.25<=pen<0.9 and nr[ra]-rp.loc[ra,f]>=2: ws.append([ra,f,float(pen),int(nr[ra]-rp.loc[ra,f]),float((nr[ra]-rp.loc[ra,f])*kgb.get((ra,f),0)/1000)])
    o['ws']=sorted(ws,key=lambda x:-x[4])[:12]
    pz=p[p.Ramo=='PIZZARIA'].groupby('Código').fam.apply(set)
    o['pizza']=dict(n=int(len(pz)),req=int(sum('Requeijão' in s for s in pz)),mu=int(sum('Muçarela' in s for s in pz)),ambos=int(sum({'Requeijão','Muçarela'}<=s for s in pz)))
    # 7 concentração e crescimento
    cc=d.groupby('Cliente').agg(rs=('R$','sum'),mc=('MC','sum')).sort_values('rs',ascending=False)
    o['conc']={str(k):[float(cc.rs.head(k).sum()/cc.rs.sum()),float(cc.sort_values('mc',ascending=False).mc.head(k).sum()/cc.mc.sum())] for k in [1,5,10,20,50]}
    o['conc']['n']=int(len(cc))
    gr=pd.concat([da,db]).groupby(['Cliente','per']).Peso.sum().unstack(fill_value=0)/3000; gr['d']=gr.get(1,0)-gr.get(0,0)
    o['cres']=dict(tot=float(gr.d.sum()),up=[[i,float(x.d),float(x.get(0,0)),float(x.get(1,0))] for i,x in gr.sort_values('d',ascending=False).head(8).iterrows()],dn=[[i,float(x.d),float(x.get(0,0)),float(x.get(1,0))] for i,x in gr.sort_values('d').head(8).iterrows()])
    gs=pd.concat([da,db]).groupby([sub,'per']).Peso.sum().unstack(fill_value=0)/3000; gs['d']=gs.get(1,0)-gs.get(0,0)
    o['cressub']=[[i,float(x.d),float(x.get(0,0)),float(x.get(1,0))] for i,x in gs.sort_values('d').iterrows()]
    # 8 devoluções
    dm=n.groupby('m').agg(kg=('Peso','sum'),rs=('R$','sum')).reindex(range(11),fill_value=0)
    o['dev']=dict(kg=(-dm.kg/1000).tolist(),rs=(-dm.rs).tolist(),fat=float(p['R$'].sum()),fkg=float(p.Peso.sum()/1000),
        top=[[i,float(-x.rs),float(-x.kg/1000)] for i,x in n.groupby('Cliente').agg(rs=('R$','sum'),kg=('Peso','sum')).sort_values('rs').head(8).iterrows()])
    return rnd(o)
out={'atual':{},'nova':{}}
out['atual']['Total']=unit(v,r2,'G')
for g in ['SP','Key Account','Leste','Sul','NE','CENO']:
    out['atual'][g]=unit(v[v.G==g],r2[r2.G==g],'Equipe - CARTEIRA'); print(g)
out['nova']['Total']=unit(v,r2,'Rd')
for u in ['SPC','NONE','SPI','Rio de Janeiro','Sul','Centro Oeste + MG','Food Service']:
    out['nova'][u]=unit(v[v.Rd==u],rn[rn.Rd==u],'CanalNovo'); print(u)
out['meses']=MO
json.dump(out,open('data/an.json','w'),ensure_ascii=False,separators=(',',':'),allow_nan=False)
T=out['atual']['Total']; print(json.dumps({k:T[k] for k in ['ytd','pvm3','out','cli4','dec5','conc','pizza']},ensure_ascii=False)[:3000])
