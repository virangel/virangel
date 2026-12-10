import base64, json, os, shutil, zipfile, re
S='/tmp/claude-0/s/131864042760/scratchpad'; E='/home/user/virangel/estruturas'; B='/home/user/virangel/books'
src={}
for root,_,fs in os.walk(S+'/bk5'):
    for f in fs:
        if f.endswith('.pptx'): src['books/'+os.path.relpath(os.path.join(root,f),S+'/bk5')]=os.path.join(root,f)
src['books/Relatorio_Executivo_Estrutura_Comercial.pptx']=S+'/rel/Relatorio_Executivo_Estrutura_Comercial.pptx'
src['books/Relatorio_Executivo_Estrutura_Comercial.pdf']=S+'/rel/Relatorio_Executivo_Estrutura_Comercial.pdf'
src['books/Antes_e_Depois_Estrutura_Comercial.pptx']=S+'/ad/Antes_e_Depois_Estrutura_Comercial.pptx'
bf=json.load(open(S+'/data/bookfiles.json'))
assert set(src)==set(bf)
for k,p in src.items():
    dst=os.path.join(E,k); shutil.copy(p,dst)
    if k.endswith('.pdf'): js=dst[:-4]+'_pdf.js'; n=bf[k][0]
    else: js=dst[:-5]+'.js'; n=len([x for x in zipfile.ZipFile(p).namelist() if re.match(r'ppt/slides/slide\d+\.xml$',x)])
    open(js,'w').write('(window.__BK=window.__BK||{})['+json.dumps(k)+']="'+base64.b64encode(open(p,'rb').read()).decode()+'";')
    bf[k]=[n,os.path.getsize(p)]
    rb=os.path.join(B,k[len('books/'):])
    if os.path.exists(os.path.dirname(rb)): shutil.copy(p,rb)
json.dump(bf,open(S+'/data/bookfiles.json','w'),ensure_ascii=False)
print(len(bf),'arquivos')
