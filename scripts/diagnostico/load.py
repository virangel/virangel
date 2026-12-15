import pandas as pd, sys
U='/root/.claude/uploads/e537484e-84a5-5ae1-be38-62853eee108b/'
a=pd.read_excel(U+'9a9a0fec-Varejo_Anoi.xlsx',dtype={'Código':str})
b=pd.read_excel(U+'c86bc671-varejo2sem.xlsx',dtype={'Código':str})
v=pd.concat([a,b]); v.columns=[c.strip() for c in v.columns]
for c in v.select_dtypes('object'): v[c]=v[c].astype(str).str.strip()
v.to_pickle('data/v.pkl')
r=pd.read_excel(U+'af57355c-Resultados_por_Ger_nciav1.xlsx',header=2)
r.to_pickle('data/r.pkl')
