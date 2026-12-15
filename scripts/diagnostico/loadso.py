# Lê a planilha de sell out dos distribuidores e grava so/so.pkl
# Uso: python3 loadso.py "<planilha de sell out>.xlsx"
import sys, os, pandas as pd
os.makedirs('so', exist_ok=True)
df = pd.read_excel(sys.argv[1], dtype={'Cód. PDV': str, 'CEP PDV': str})
df = df[df['Agente de Distribuição'] != 'Total']
df.columns = ['Agente', 'Agente2', 'PDV', 'RazaoPDV', 'UF', 'Cidade', 'End', 'Bairro', 'CEP', 'Seg', 'Acum', 'Marca', 'AnoMes', 'RS', 'SKUs', 'SKUPDV', 'KG']
df.to_pickle('so/so.pkl')
print(len(df), 'linhas;', df.Agente.nunique(), 'agentes;', df.PDV.nunique(), 'PDVs')
