import pandas as pd, numpy as np, unicodedata
v=pd.read_pickle('data/v.pkl'); r=pd.read_pickle('data/r.pkl')
norm=lambda s: unicodedata.normalize('NFKD',str(s)).encode('ascii','ignore').decode().upper().replace('-',' ').strip()
RMSP=['ARUJA','BARUERI','BIRITIBA MIRIM','CAIEIRAS','CAJAMAR','CARAPICUIBA','COTIA','DIADEMA','EMBU','EMBU DAS ARTES','EMBU GUACU','FERRAZ DE VASCONCELOS','FRANCISCO MORATO','FRANCO DA ROCHA','GUARAREMA','GUARULHOS','ITAPECERICA DA SERRA','ITAPEVI','ITAQUAQUECETUBA','JANDIRA','JUQUITIBA','MAIRIPORA','MAUA','MOGI DAS CRUZES','OSASCO','PIRAPORA DO BOM JESUS','POA','RIBEIRAO PIRES','RIO GRANDE DA SERRA','SALESOPOLIS','SANTA ISABEL','SANTANA DE PARNAIBA','SANTO ANDRE','SAO BERNARDO DO CAMPO','SAO CAETANO DO SUL','SAO LOURENCO DA SERRA','SAO PAULO','SUZANO','TABOAO DA SERRA','VARGEM GRANDE PAULISTA']
v['mun']=v['Município'].map(norm)
def reg(uf,mun):
    if uf in('RJ','ES'): return 'Regional Rio de Janeiro'
    if uf in('PR','SC','RS'): return 'Regional Sul'
    if uf=='SP': return 'Regional SPC' if mun in RMSP else 'Regional SPI'
    if uf in('GO','MT','MS','DF','MG'): return 'Regional Centro Oeste + MG'
    return 'Regional NONE'
v['Regional']=[reg(u,m) for u,m in zip(v.UF,v.mun)]
CH={'REGIONAL KEY ACCOUNT':'RKA','DISTRIBUIDOR':'Distribuidores','DISTRIBUIDOR FOOD':'Distribuidores','DISTRIBUIDOR ATACADISTA':'Distribuidores',
    'CASH NACIONAL':'Cash & Carry Nacional','CASH REGIONAL':'Cash & Carry Regional','KEY ACCOUNT':'Key Accounts Nacionais','ATACADO':'Atacado','VAREJO':'Varejo','MEDIO VAREJO':'Médio Varejo','HONEST MARKET':'Honest Market','ROTA FS':'Rota Food Service','B2B':'B2B','GLOBAIS FS':'Contas Food Service','CLIENTES ESPECIAIS FS':'Contas Food Service'}
v['CanalNovo']=v['Sub Canal'].map(CH).fillna('Sem subcanal')
# margem: MC/kg outubro
r=r[r.Volume.notna()].copy()
r['cod']=pd.to_numeric(r['Produto'].str.split(' - ').str[0],errors='coerce')
v['cod']=pd.to_numeric(v['Cód. Prod.'],errors='coerce')
atu=r.groupby('Carteira')['Atuação'].first().to_dict(); atu.setdefault('EXTERNO RIO GRANDE DO SUL','VENDAS DIRETAS')
v['Atu']=v['Equipe - CARTEIRA'].map(atu)
def rate(keys):
    g=r.groupby(keys)[['MC','Volume']].sum(); g=g[g.Volume>50]; return (g.MC/g.Volume).rename('k_'+'_'.join(keys))
L1=rate(['Carteira','cod']); L2=rate(['Atuação','cod']); L3=rate(['cod']); L4=rate(['Linha de Produto'])
v=v.join(L1,on=['Equipe - CARTEIRA','cod']).join(L2,on=['Atu','cod']).join(L3,on='cod').join(L4,on='Linha')
tot=r.MC.sum()/r.Volume.sum()
v['mckg']=v['k_Carteira_cod'].fillna(v['k_Atuação_cod']).fillna(v['k_cod']).fillna(v['k_Linha de Produto']).fillna(tot)
v['fonte']=np.select([v['k_Carteira_cod'].notna(),v['k_Atuação_cod'].notna(),v['k_cod'].notna(),v['k_Linha de Produto'].notna()],['carteira+produto','atuação+produto','produto','linha'],'média geral')
v['MC']=v.mckg*v.Peso
print(v.groupby('fonte').Peso.sum()/v.Peso.sum())
v.to_pickle('data/vm.pkl')
