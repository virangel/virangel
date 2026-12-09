import openpyxl,sys,pandas as pd
wb=openpyxl.load_workbook(sys.argv[1],read_only=True); ws=wb.worksheets[0]
it=ws.iter_rows(values_only=True); h=[str(c).strip() for c in next(it)]
rows=list(it); df=pd.DataFrame(rows,columns=h)
for c in df.columns:
    if df[c].dtype==object: 
        try: df[c]=df[c].map(lambda x: x.strip() if isinstance(x,str) else x)
        except Exception: pass
df.to_pickle(sys.argv[2]); print(df.shape)
