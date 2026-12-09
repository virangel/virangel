# base única a partir das notas fiscais, no formato de vm.pkl, com Food Brasil e DNA Food em Food Service
import pandas as pd, numpy as np, unicodedata
d=pd.read_pickle('nf/nf.pkl'); old=pd.read_pickle('data/vm_old.pkl'); r=pd.read_pickle('data/r.pkl')
GN=['GERENTE LESTE','GERENTE SUL','GERENTE SP','GERENTE KEY ACCOUNT','GERENTE CENO','GERENTE NE','GERENTE FOOD BRASIL']
d=d[d['Gerente - CARTEIRA'].isin(GN)].copy()
norm=lambda s: unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().upper().replace('-',' ').strip()
exec(open('model.py').read().split('RMSP=')[1].split('\n')[0].join(['RMSP=','']))
RMSP=set(RMSP)
def reg(uf,mun):
    if uf in('RJ','ES'): return 'Regional Rio de Janeiro'
    if uf in('PR','SC','RS'): return 'Regional Sul'
    if uf=='SP': return 'Regional SPC' if mun in RMSP else 'Regional SPI'
    if uf in('GO','MT','MS','DF','MG'): return 'Regional Centro Oeste + MG'
    return 'Regional NONE'
d['mun']=d['Município'].map(norm)
k=d[['UF','mun']].drop_duplicates(); k['RegT']=[reg(a,b) for a,b in zip(k.UF,k.mun)]; d=d.merge(k,on=['UF','mun'],how='left')
fb=d['Gerente - CARTEIRA'].eq('GERENTE FOOD BRASIL')
d.loc[fb,'RegT']='Food Service'
CH={'REGIONAL KEY ACCOUNT':'RKA','DISTRIBUIDOR':'Distribuidores','DISTRIBUIDOR FOOD':'Distribuidores','DISTRIBUIDOR ATACADISTA':'Distribuidores','CASH NACIONAL':'Cash & Carry Nacional','CASH REGIONAL':'Cash & Carry Regional','KEY ACCOUNT':'Key Accounts Nacionais','ATACADO':'Atacado','VAREJO':'Varejo','MEDIO VAREJO':'Médio Varejo','HONEST MARKET':'Honest Market','ROTA FS':'Rota Food Service','B2B':'B2B','GLOBAIS FS':'Contas Food Service','CLIENTES ESPECIAIS FS':'Contas Food Service'}
d['CanalNovo']=d['Sub Canal'].map(CH).fillna('Sem subcanal')
o=old.drop_duplicates('Código').set_index('Código')
d['Grp Cliente']=d['Cód Cliente'].map(o['Grp Cliente']).fillna('-')
d['Nome Fantasia']=d['Cód Cliente'].map(o['Nome Fantasia']).fillna(d['Razão Social'])
d['cod']=pd.to_numeric(d['Cód'],errors='coerce').fillna(0).astype(int)
seg=old.drop_duplicates('Cód. Prod.').set_index('Cód. Prod.').Segmento
d['Segmento']=d.cod.map(seg)
d['Segmento']=d.Segmento.where(d.Segmento.notna()&d.Segmento.ne('-'),np.where(d.Linha.astype(str).str.contains('PROFISSIO'),'FOOD','VAREJO'))
MO=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
d['Mês']=d['Emissão'].dt.month.map(lambda m:MO[m-1])
# margem (mesma regra de model.py)
r=r[r.Volume.notna()].copy(); r['cod']=pd.to_numeric(r['Produto'].str.split(' - ').str[0],errors='coerce')
atu=r.groupby('Carteira')['Atuação'].first().to_dict(); atu.setdefault('EXTERNO RIO GRANDE DO SUL','VENDAS DIRETAS')
d['Atu']=d['Equipe - CARTEIRA'].map(atu)
def rate(keys,nm):
    g=r.groupby(keys)[['MC','Volume']].sum(); g=g[g.Volume>50]; return (g.MC/g.Volume).rename(nm)
d=d.join(rate(['Carteira','cod'],'k1'),on=['Equipe - CARTEIRA','cod']).join(rate(['Atuação','cod'],'k2'),on=['Atu','cod']).join(rate(['cod'],'k3'),on='cod').join(rate(['Linha de Produto'],'k4'),on='Linha')
d['mckg']=d.k1.fillna(d.k2).fillna(d.k3).fillna(d.k4).fillna(r.MC.sum()/r.Volume.sum())
d['fonte']=np.select([d.k1.notna(),d.k2.notna(),d.k3.notna(),d.k4.notna()],['carteira+produto','atuação+produto','produto','linha'],'média geral')
d['MC']=d.mckg*d.Peso
# DNA Distribuidor: indiretos das seis gerências de varejo, por cliente, >=80% do R$ em FOOD
d['Cliente']=d['Grp Cliente'].where(d['Grp Cliente']!='-',d['Nome Fantasia'])
ind=d[d.CANAL.eq('INDIRETO')&~fb]
c=ind.assign(f=np.where(ind.Segmento.eq('FOOD'),ind.Valor,0)).groupby('Cliente').agg(rs=('Valor','sum'),f=('f','sum'))
dna=pd.Series(np.where((c.rs>0)&(c.f/c.rs.where(c.rs>0)>=0.8),'DNA Food','DNA Varejo'),index=c.index)
d['dna']=np.where(d.CANAL.eq('INDIRETO')&~fb,d.Cliente.map(dna),None)
d['Regional']=np.where(d.dna=='DNA Food','Food Service',d.RegT)
v=pd.DataFrame({'Ano':2026,'Mês':d['Mês'],'Gerente - CARTEIRA':d['Gerente - CARTEIRA'],'Equipe - CARTEIRA':d['Equipe - CARTEIRA'],'Vendedor - CARTEIRA':d['Vendedor - CARTEIRA'],
 'Grp Cliente':d['Grp Cliente'],'Código':d['Cód Cliente'],'Nome Fantasia':d['Nome Fantasia'],'Razão Social':d['Razão Social'],'UF':d.UF,'Município':d['Município'],
 'Cód. Prod.':d.cod,'Descr. Prod.':d['Descrição Produto'],'Segmento':d.Segmento,'Categoria':d.Categoria,'Linha':d.Linha,'Canal':d.CANAL,'Sub Canal':d['Sub Canal'],'Ramo':d.RAMO,
 'R$':d.Valor,'Peso':d.Peso,'DOCUMENTO':pd.to_numeric(d['Nº N.Fiscal'],errors='coerce').fillna(0).astype(int),'ped':d['Nº Pedido'],'dia':d['Emissão'],'cad':d['Dt Cadastro'],
 'mun':d.mun,'Regional':d.Regional,'RegT':d.RegT,'CanalNovo':d.CanalNovo,'cod':d.cod,'mckg':d.mckg,'fonte':d.fonte,'MC':d.MC,'dna':d.dna})
v.to_pickle('data/vm.pkl')
print(v.groupby('Gerente - CARTEIRA').agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')).assign(t=lambda x:(x.t/1000).round(0),p=lambda x:(x.mc/x.rs).round(3)))
print(v.groupby('Regional').agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')).assign(t=lambda x:(x.t/1000).round(0),p=lambda x:(x.mc/x.rs).round(3)))
print(v.groupby('fonte').Peso.sum()/v.Peso.sum()); print(v.groupby('dna').Peso.sum()/1000)
print(v.groupby('Regional').CanalNovo.value_counts().loc['Food Service'])
