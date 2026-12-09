import pandas as pd, numpy as np, unicodedata, json
d=pd.read_pickle('nf/nf.pkl'); v=pd.read_pickle('data/vm.pkl'); r=pd.read_pickle('data/r.pkl')
norm=lambda s: unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().upper().replace('-',' ').strip()
exec(open('model.py').read().split("v['mun']")[0].split('RMSP=')[1].join(['RMSP=','']) if False else '')
RMSP=set(['ARUJA','BARUERI','BIRITIBA MIRIM','CAIEIRAS','CAJAMAR','CARAPICUIBA','COTIA','DIADEMA','EMBU','EMBU DAS ARTES','EMBU GUACU','FERRAZ DE VASCONCELOS','FRANCISCO MORATO','FRANCO DA ROCHA','GUARAREMA','GUARULHOS','ITAPECERICA DA SERRA','ITAPEVI','ITAQUAQUECETUBA','JANDIRA','JUQUITIBA','MAIRIPORA','MAUA','MOGI DAS CRUZES','OSASCO','PIRAPORA DO BOM JESUS','POA','RIBEIRAO PIRES','RIO GRANDE DA SERRA','SALESOPOLIS','SANTA ISABEL','SANTANA DE PARNAIBA','SANTO ANDRE','SAO BERNARDO DO CAMPO','SAO CAETANO DO SUL','SAO LOURENCO DA SERRA','SAO PAULO','SUZANO','TABOAO DA SERRA','VARGEM GRANDE PAULISTA'])
def reg(uf,mun):
    if uf in('RJ','ES'): return 'Rio de Janeiro'
    if uf in('PR','SC','RS'): return 'Sul'
    if uf=='SP': return 'SPC' if mun in RMSP else 'SPI'
    if uf in('GO','MT','MS','DF','MG'): return 'Centro Oeste + MG'
    return 'NONE'
m=pd.DataFrame({'UF':d.UF,'mun':d['Município'].map(norm)})
key=m.drop_duplicates(); key['R']=[reg(a,b) for a,b in zip(key.UF,key.mun)]
d=d.merge(key,on=['UF'],how='left',suffixes=('',''))  if False else d
d['mun']=m.mun; d=d.merge(key,on=['UF','mun'],how='left')
GN={'GERENTE LESTE':'Leste','GERENTE SUL':'Sul','GERENTE SP':'SP','GERENTE KEY ACCOUNT':'Key Account','GERENTE CENO':'CENO','GERENTE NE':'NE','GERENTE FOOD BRASIL':'Food Brasil'}
d['G']=d['Gerente - CARTEIRA'].map(GN)
CH={'REGIONAL KEY ACCOUNT':'RKA','DISTRIBUIDOR':'Distribuidores','DISTRIBUIDOR FOOD':'Distribuidores','DISTRIBUIDOR ATACADISTA':'Distribuidores','CASH NACIONAL':'Cash & Carry Nacional','CASH REGIONAL':'Cash & Carry Regional','KEY ACCOUNT':'Key Accounts Nacionais','ATACADO':'Atacado','VAREJO':'Varejo','MEDIO VAREJO':'Médio Varejo','HONEST MARKET':'Honest Market','ROTA FS':'Rota Food Service','B2B':'B2B','GLOBAIS FS':'Contas Food Service','CLIENTES ESPECIAIS FS':'Contas Food Service'}
d['CanalNovo']=d['Sub Canal'].map(CH).fillna('Sem subcanal')
v['Cli0']=v['Grp Cliente'].where(v['Grp Cliente']!='-',v['Nome Fantasia']); grp=v.drop_duplicates('Código').set_index('Código')['Cli0']
d['Cliente']=d['Cód Cliente'].map(grp)
d['Cliente']=d.Cliente.where(d.Cliente.notna()&(d.Cliente!='-'),d['Razão Social'])
# margem
r=r[r.Volume.notna()].copy(); r['cod']=pd.to_numeric(r['Produto'].str.split(' - ').str[0],errors='coerce')
d['cod']=pd.to_numeric(d['Cód'],errors='coerce')
atu=r.groupby('Carteira')['Atuação'].first().to_dict(); atu.setdefault('EXTERNO RIO GRANDE DO SUL','VENDAS DIRETAS')
d['Atu']=d['Equipe - CARTEIRA'].map(atu)
def rate(keys,nm):
    g=r.groupby(keys)[['MC','Volume']].sum(); g=g[g.Volume>50]; return (g.MC/g.Volume).rename(nm)
d=d.join(rate(['Carteira','cod'],'a'),on=['Equipe - CARTEIRA','cod']).join(rate(['Atuação','cod'],'b'),on=['Atu','cod']).join(rate(['cod'],'c'),on='cod').join(rate(['Linha de Produto'],'e'),on='Linha')
d['mckg']=d.a.fillna(d.b).fillna(d.c).fillna(d.e).fillna(r.MC.sum()/r.Volume.sum()); d['MC']=d.mckg*d.Peso
# dna dos indiretos das 6 gerências (classificação já feita)
dx=json.load(open('data/dna.json')); dna={c[0]:c[11] for c in dx['cli']}
six=d.G.isin(['Leste','Sul','SP','Key Account','CENO','NE'])
d['dna']=np.where(six&d.CANAL.eq('INDIRETO'),d.Cliente.map(dna),None)
d['Rd']=np.where(d.G.eq('Food Brasil')|d.dna.eq('DNA Food'),'Food Service',np.where(d.G.isna(),None,d.R))
d['m']=d['Emissão'].dt.month-1
out=pd.DataFrame({'Cliente':d.Cliente,'Código':d['Cód Cliente'],'m':d.m,'dia':d['Emissão'],'cad':d['Dt Cadastro'],'Peso':d.Peso,'R$':d.Valor,'MC':d.MC,
 'sku':d['Cód'],'prod':d['Descrição Produto'],'Categoria':d.Categoria,'CanalNovo':d.CanalNovo,'Canal':d.CANAL,'Sub Canal':d['Sub Canal'],'Ramo':d.RAMO,
 'DOCUMENTO':d['Nº N.Fiscal'],'ped':d['Nº Pedido'],'G':d.G,'R':d.R,'Rd':d.Rd,'Equipe - CARTEIRA':d['Equipe - CARTEIRA'],'dna':d.dna,'cod':d.cod})
out.to_pickle('data/nfm.pkl')
print(out.groupby('G',dropna=False).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')).assign(t=lambda x:x.t/1000,p=lambda x:x.mc/x.rs))
print(out.groupby('Rd',dropna=False).agg(t=('Peso','sum'),rs=('R$','sum'),mc=('MC','sum')).assign(t=lambda x:x.t/1000,p=lambda x:x.mc/x.rs))
