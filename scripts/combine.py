import re,sys
N=open('/home/user/virangel/organograma/index.html').read()
A=open('/home/user/virangel/estrutura-atual/index.html').read()
def parts(s):
    css=s[s.index('<style>')+7:s.index('</style>')]
    body=s[s.index('<body>')+6:s.index('<script>{')]
    js=s[s.index('<script>{')+8:s.rindex('}</script>')+1]
    return css,body,js
nc,nb,nj=parts(N); ac,ab,aj=parts(A)
# remove cross links
nb=re.sub(r'<p style="font-size:14px">Para comparar:.*?</p>\n','',nb)
ab=re.sub(r'<p style="font-size:14px">Estrutura proposta:.*?</p>\n','',ab)
# prefix ids in atual
ids=['intro','kpis','regs','leg','ch','cp','mt','clientes','fg','fe','fc','fq','sum','tb']
for i in ids:
    ab=ab.replace(f'id="{i}"',f'id="a-{i}"').replace(f'for="{i}"',f'for="a-{i}"')
    aj=aj.replace(f"getElementById('{i}')",f"getElementById('a-{i}')")
for i in ['intro','kpis','regs','clientes','fr','fc','fq','sum','tb']:
    nb=nb.replace(f'id="{i}"',f'id="n-{i}"').replace(f'for="{i}"',f'for="n-{i}"')
    nj=nj.replace(f"getElementById('{i}')",f"getElementById('n-{i}')")
nj=nj.replace("document.querySelectorAll('.ch button')","document.querySelectorAll('#tab-nova .ch button')")
aj=aj.replace("document.querySelectorAll('.ch button')","document.querySelectorAll('#tab-atual .ch button')").replace("document.querySelectorAll('.vw button')","document.querySelectorAll('#tab-atual .vw button')")
assert "querySelectorAll('.ch" not in nj+aj and "querySelectorAll('.vw" not in aj
nj=nj.replace('const D=','const D=window.__N=',1); aj=aj.replace('const D=','const D=window.__A=',1)
# wrap capture areas: header + first section
def wrapcap(b,key):
    i=b.index('<header'); j=b.index('</section>')+len('</section>')
    return b[:i]+f'<div class="cap" id="cap-{key}">'+b[i:j]+'</div>'+b[j:]
nb=wrapcap(nb,'nova'); ab=wrapcap(ab,'atual')
extra_css='''
body{display:grid;grid-template-columns:232px minmax(0,1fr);min-height:100vh}
.side{position:sticky;top:0;height:100vh;background:#001f30;color:#fdf0d5;display:flex;flex-direction:column;gap:18px;padding:22px 14px;overflow:auto}
.brand{font:600 20px Outfit,sans-serif;padding:0 8px}.brand small{display:block;font:13px Inter,sans-serif;color:#9fb8c8;margin-top:2px}
.tl{display:flex;flex-direction:column;gap:4px}.tl [role=tab]{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:10px 12px;border-radius:8px;font:500 15px Inter,sans-serif;color:#d9e6ee;border-left:3px solid transparent}
.tl [role=tab]:hover{background:rgba(255,255,255,.06)}.tl [role=tab][aria-selected=true]{background:rgba(102,155,188,.22);color:#fff;border-left-color:#c1121f;font-weight:600}
.tl [role=tab]:focus-visible,.exb button:focus-visible{outline:3px solid #669bbc;outline-offset:2px}
.exb{margin-top:auto;display:flex;flex-direction:column;gap:8px}.exb .ex.x2{color:#fdf0d5;border-color:rgba(253,240,213,.4)}
.exb #msg{color:#b9cfdc;text-align:left}
.mainc{min-width:0}
.kpis.k6{grid-template-columns:repeat(6,minmax(0,1fr));column-gap:22px}.kpis.k6 .kpi b{font-size:clamp(18px,2cqi,25px)}@container (max-width:1000px){.kpis.k6{grid-template-columns:repeat(3,minmax(0,1fr));row-gap:18px}.kpis.k6 .kpi b{font-size:clamp(18px,3.4cqi,26px)}}.kpis.k4{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:18px}
.kpi b{font-size:clamp(20px,2.4vw,28px)}
.g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 18px}.card h3{font-size:19px;font-weight:600}.sub{color:var(--mut);font-size:14px;margin:4px 0 12px}
.hb2{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(70px,1fr) 6.5em 5.5em;gap:8px;align-items:center;font-size:14px;margin-bottom:7px}.hb2>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb2 small{display:block;color:var(--mut);font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hb2 .b{height:12px;background:var(--soft);border-radius:3px}.hb2 .b i{display:block;height:100%;background:#003049;border-radius:3px}.hb2 .r{text-align:right;white-space:nowrap}.hb2.hd{font-size:12px;font-weight:600;color:var(--mut);border-bottom:1px solid var(--line);padding-bottom:6px;margin-bottom:10px;align-items:end}.hb2.hd small{font-weight:400}.hb2.hd>span{white-space:normal}
.hm td[data-r]{cursor:pointer;text-align:center}.hm td.sel{outline:3px solid #c1121f;outline-offset:-3px}.hm td:focus-visible{outline:3px solid var(--steel);outline-offset:-3px}.hm th{text-align:center}
.ctl.dk label{color:#d9e6ee}.ctl.dk{margin-top:18px}
#p-line{position:relative;min-height:300px}#p-line>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.mut{color:var(--mut)}
.pt2{width:100%;font-size:14px}.pt2 td,.pt2 th{white-space:nowrap}.pt2 tr.tot td{font-weight:600;background:var(--soft)}
.hb .b{max-width:100%}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
@media(prefers-reduced-motion:no-preference){.ln{stroke-dasharray:2000;stroke-dashoffset:2000;animation:dr 1.2s ease-out forwards}@keyframes dr{to{stroke-dashoffset:0}}}
@media(max-width:1100px){.kpis.k6{grid-template-columns:repeat(3,minmax(0,1fr))}.g2{grid-template-columns:minmax(0,1fr)}}
@media(max-width:900px){body{display:block}.side{position:sticky;top:0;z-index:6;height:auto;flex-direction:row;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px}.brand{display:none}.tl{flex-direction:row;overflow-x:auto;flex:1 1 100%}.tl [role=tab]{flex:none;border-left:0;border-bottom:3px solid transparent;padding:8px 12px}.tl [role=tab][aria-selected=true]{border-bottom-color:#c1121f}.exb{flex-direction:row;flex-wrap:wrap;margin:0}}
@media(max-width:600px){.kpis.k6,.kpis.k4{grid-template-columns:repeat(2,minmax(0,1fr))}.hb2{grid-template-columns:minmax(0,1fr) 5.5em 4.8em}.hb2 .b,.hb2.hd>span:nth-child(2){display:none}}

.wrap{container-type:inline-size}
.rh .n{flex-wrap:wrap;row-gap:0}.cv{flex-wrap:wrap;row-gap:0}.cn{overflow-wrap:anywhere}
@container (max-width:1180px){.regs{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:26px}.regs::before,.regs::after,.reg::before{display:none}}
@container (max-width:680px){.regs{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container (max-width:400px){.regs{grid-template-columns:minmax(0,1fr)}}
.tb td,.tb th{white-space:nowrap}.tb td{max-width:20em;overflow:hidden;text-overflow:ellipsis}.tb td.uf{max-width:9em}
@media(max-width:600px){.tb td,.tb td.uf{max-width:none;white-space:normal}}
.card{container-type:inline-size}#tab-clientes .tb table{font-size:13.5px}#tab-clientes .tb td,#tab-clientes .tb th{padding:7px 9px}
@container (max-width:1080px){#tab-clientes .tb tr>:nth-child(4),#tab-clientes .tb tr>:nth-child(7),#tab-clientes .tb tr>:nth-child(10),#tab-clientes .tb tr>:nth-child(12),#tab-clientes .tb tr>:nth-child(13){display:none}}
@container (max-width:720px){#tab-clientes .tb td:nth-child(1){max-width:12em}#tab-clientes .tb td:nth-child(3){max-width:9.5em}#tab-clientes .tb td,#tab-clientes .tb th{padding:7px 6px}}
@container (max-width:720px){#tab-clientes .tb tr>:nth-child(2),#tab-clientes .tb tr>:nth-child(11){display:none}}
.exp body{display:block}.exp .side{display:none}

.exp .regs{grid-template-columns:repeat(7,minmax(0,1fr))!important}.exp .regs::before,.exp .regs::after,.exp .reg::before{display:block!important}.exp .kpis{grid-template-columns:repeat(4,minmax(0,1fr))!important}.exp .cap{width:1320px}.exp .vw{display:none}
.tabs{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding:8px max(5vw,16px);display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.tabs [role=tab]{font:600 15px Inter,sans-serif;min-height:44px;padding:8px 18px;border-radius:22px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
.tabs [role=tab][aria-selected=true]{background:#003049;color:#fdf0d5;border-color:#003049}
.tabs .sp{flex:1}.ex{font:600 15px Inter,sans-serif;min-height:44px;padding:8px 16px;border-radius:6px;border:1px solid #c1121f;background:#c1121f;color:#fff;cursor:pointer}.ex.x2{background:transparent;color:var(--ink);border-color:var(--line)}
.tabs button:focus-visible{outline:3px solid var(--steel);outline-offset:2px}.ex[disabled]{opacity:.55;cursor:wait}
#msg{font-size:13px;color:var(--mut);width:100%;text-align:right;min-height:0}#msg:empty{display:none}
[role=tabpanel][hidden]{display:none}
@media(max-width:600px){.tabs .sp{display:none}.tabs{gap:6px}.tabs [role=tab],.ex{padding:8px 12px;font-size:14px}}
'''
css=nc+'\n'+extra_css+'\n'+ac[ac.index('.mix{'):]  # atual-specific additions appended
head='''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Painel Comercial: Estruturas, Clientes e Produtividade</title>
<meta name="claude:search" content="Painel comercial com menu lateral e cinco páginas: estrutura nova por regionais e canais, estrutura atual por gerências, clientes pela nova distribuição e produtividade com positivação, itens por cliente e por rede, frequência de compra e volume e valor médio por item, e o DNA Distribuidor, que separa os indiretos em DNA Food, transferidos para Food Service, e DNA Varejo, que ficam nas regionais. Mostra volume, faturamento e margem de contribuição estimada, com filtros por regional e canal, gráficos e tabelas. Tem duas páginas de leitura comercial, na estrutura atual e na proposta, com receita e volume, margem, preço por kg, clientes ativos e recorrência, frequência, penetração de categorias, concentração e atendimento. Tem uma página para baixar books em PowerPoint por regional e por gerência, e botões para exportar em PDF para apresentação e em Excel.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>'''+css+'''</style><script>new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})</script></head><body>
<nav class="side" aria-label="Páginas do painel"><div class="brand">Painel Comercial<small>Jan a nov/2026</small></div><div role="tablist" aria-orientation="vertical" class="tl"><button role="tab" id="t-nova" aria-controls="tab-nova" aria-selected="true">Estrutura nova</button><button role="tab" id="t-atual" aria-controls="tab-atual" aria-selected="false">Estrutura atual</button><button role="tab" id="t-clientes" aria-controls="tab-clientes" aria-selected="false">Clientes</button><button role="tab" id="t-produtividade" aria-controls="tab-produtividade" aria-selected="false">Produtividade</button><button role="tab" id="t-so" aria-controls="tab-so" aria-selected="false">Sell out</button><button role="tab" id="t-dna" aria-controls="tab-dna" aria-selected="false">DNA Distribuidor</button><button role="tab" id="t-lat" aria-controls="tab-lat" aria-selected="false">Leitura atual</button><button role="tab" id="t-lnv" aria-controls="tab-lnv" aria-selected="false">Leitura proposta</button><button role="tab" id="t-books" aria-controls="tab-books" aria-selected="false">Books PowerPoint</button></div><div class="exb"><button class="ex" id="xpdf" hidden>Exportar PDF</button><button class="ex x2" id="xxls" hidden>Exportar Excel</button><div id="msg" role="status"></div></div></nav>
<div class="mainc">
<main role="tabpanel" id="tab-nova" aria-labelledby="t-nova">'''+nb+'''</main>
<main role="tabpanel" id="tab-atual" aria-labelledby="t-atual" hidden>'''+ab+'''</main>
'''+open('pages_html.html').read()+open('so_html.html').read()+open('dna_html.html').read()+open('leitura_html.html').read()+open('books_html.html').read()+'</div>'
EXP=open('export.js').read()
html=head+'<script>'+nj+'</script>\n<script>'+aj+'</script>\n<script>window.__P='+open('data/prod.json').read()+';</script>\n<script>window.__PS='+open('data/prod_so.json').read()+';</script>\n<script>'+open('pages.js').read()+'</script>\n<script>window.__SO='+open('data/so.json').read()+';</script>\n<script>'+open('so.js').read()+'</script>\n<script>window.__DNA='+open('data/dna.json').read()+';</script>\n<script>'+open('dna.js').read()+'</script>\n<script>window.__AN='+open('data/an.json').read()+';</script>\n<script>'+open('leitura.js').read()+'</script>\n<script>window.__BF='+open('data/bookfiles.json').read()+';</script>\n<script>'+open('books.js').read()+'</script>\n<script>'+EXP+'</script></body></html>'
open(sys.argv[1],'w').write(html.replace('__DEFAULT__',sys.argv[2]))
