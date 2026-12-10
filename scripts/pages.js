{
const N=window.__N,PD=window.__P,PSO=window.__PS;let P=PD;
const nf=(x,d=0)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=x=>nf(x*100,1)+'%',cls=x=>x<.12?'lo':x<.18?'mi':'hi',mi=x=>'R$ '+nf(x/1e6,1)+' mi',mil=x=>'R$ '+nf(x/1e3,0)+' mil',mr=x=>Math.abs(x)<1e6?mil(x):mi(x);
const kgv=(mc,t)=>t?mc/(t*1000):0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const RG=['Regional Rio de Janeiro','Regional Sul','Regional SPC','Regional SPI','Regional Centro Oeste + MG','Regional NONE','Food Service'];
const RN=r=>r.replace('Regional ','');
const CH=['RKA','Distribuidores','Cash & Carry Nacional','Cash & Carry Regional','Key Accounts Nacionais','Atacado','Varejo','Médio Varejo','Honest Market','Rota Food Service','B2B','Contas Food Service','Sem subcanal'];
const $=id=>document.getElementById(id);
const kpi=(b,s)=>'<div class="kpi"><b>'+b+'</b><span>'+s+'</span></div>';
/* ---------- Clientes ---------- */
const cr=$('c-r'),cc=$('c-c'),co=$('c-o'),cq=$('c-q');
cr.innerHTML='<option value="">Todas as regionais</option>'+RG.map(r=>'<option value="'+r+'">'+RN(r)+'</option>').join('');
const chUsed=CH.filter(c=>N.c.some(x=>x[1]==c));
cc.innerHTML='<option value="">Todos os canais</option>'+chUsed.map(c=>'<option>'+esc(c)+'</option>').join('');
function cdraw(){const r=cr.value,c=cc.value,q=cq.value.trim().toUpperCase(),o=co.value;
 const L=N.c.filter(x=>(!r||x[0]==r)&&(!c||x[1]==c)&&(!q||String(x[2]).toUpperCase().includes(q)));
 const key=o=='kg'?(x=>kgv(x[5],x[3])):(x=>x[+o]);L.sort((a,b)=>key(b)-key(a));
 const t=L.reduce((a,x)=>a+x[3],0),rs=L.reduce((a,x)=>a+x[4],0),mc=L.reduce((a,x)=>a+x[5],0),pdv=L.reduce((a,x)=>a+x[6],0);
 const redes=new Set(L.map(x=>x[2])).size;
 const byT=L.slice().sort((a,b)=>b[3]-a[3]);const top20=byT.slice(0,20).reduce((a,x)=>a+x[3],0);
 $('c-kpis').innerHTML=kpi(nf(redes),'Clientes (redes)')+kpi(nf(pdv),'Pontos de entrega')+kpi(nf(t)+' t','Volume')+kpi(mi(rs),'Faturamento')+kpi(mi(mc),'Margem estimada, '+pc(rs?mc/rs:0)+' e R$ '+nf(kgv(mc,t),2)+'/kg')+kpi(pc(t?top20/t:0),'Volume dos 20 maiores');
 const T=L.slice(0,15),mx=Math.max(1,...T.map(key));
 $('c-topsub').textContent=L.length?'Os '+T.length+' primeiros pela ordem escolhida.':'Nenhum cliente com esse filtro.';
 const lab=o=='kg'?(x=>'R$ '+nf(kgv(x[5],x[3]),2)):o=='3'?(x=>nf(x[3])+' t'):o=='8'?(x=>nf(x[8])+' itens'):(x=>mr(x[+o]));
 const vt={'3':'Volume','4':'Faturamento','5':'Margem','kg':'MC R$/kg','8':'Itens'}[o];
 $('c-top').innerHTML=(T.length?'<div class="hb2 hd"><span>Cliente<small>Regional | canal</small></span><span></span><span class="r">'+vt+'</span><span class="r">MC R$/kg</span></div>':'')+T.map(x=>{const v=Math.max(0,key(x));const k=kgv(x[5],x[3]);return '<div class="hb2"><span title="'+esc(x[2])+'">'+esc(x[2])+'<small>'+esc(RN(x[0]))+' | '+esc(x[1])+'</small></span><div class="b"><i style="width:'+Math.max(1,v/mx*100)+'%"></i></div><span class="r">'+lab(x)+'</span><span class="r mc '+cls(x[4]?x[5]/x[4]:0)+'">R$ '+nf(k,2)+'</span></div>'}).join('');
 // matriz contagem
 const M={};N.c.filter(x=>!q||String(x[2]).toUpperCase().includes(q)).forEach(x=>{const k=x[0]+'|'+x[1];M[k]=(M[k]||0)+1});const mm=Math.max(1,...Object.values(M));
 $('c-mx').innerHTML='<thead><tr><th>Canal</th>'+RG.map(r=>'<th>'+esc(RN(r))+'</th>').join('')+'</tr></thead><tbody>'+chUsed.map(ch=>'<tr><td>'+esc(ch)+'</td>'+RG.map(rg=>{const n=M[rg+'|'+ch]||0,a=n/mm,sel=rg==r&&ch==c;return '<td tabindex="0" role="button" data-r="'+rg+'" data-c="'+esc(ch)+'" class="'+(sel?'sel':'')+'" style="background:rgba(0,48,73,'+(a*.85).toFixed(2)+');color:'+(a>.45?'#fdf0d5':'inherit')+'">'+(n||'')+'</td>'}).join('')+'</tr>').join('')+'</tbody>';
 $('c-sum').textContent=nf(L.length)+' linhas de cliente'+(L.length>500?'; mostrando as 500 primeiras pela ordem escolhida.':'.');
 $('c-tb').innerHTML=L.slice(0,500).map(x=>{const m=x[4]?x[5]/x[4]:0;return '<tr><td title="'+esc(x[2])+'">'+esc(x[2])+'</td><td>'+esc(RN(x[0]))+'</td><td title="'+esc(x[1])+'">'+esc(x[1])+'</td><td class="uf" title="'+esc(x[7])+'">'+esc(x[7])+'</td><td class="r">'+nf(x[3],1)+'</td><td class="r">'+mil(x[4])+'</td><td class="r">'+mil(x[5])+'</td><td class="r mc '+cls(m)+'">'+pc(m)+'</td><td class="r">'+nf(kgv(x[5],x[3]),2)+'</td><td class="r">'+nf(x[6])+'</td><td class="r">'+nf(x[8])+'</td><td class="r">'+nf(x[9])+'</td><td class="r">'+nf(x[10])+'</td></tr>'}).join('')}
[cr,cc,co].forEach(e=>e.addEventListener('change',cdraw));cq.addEventListener('input',cdraw);
const mxPick=e=>{const td=e.target.closest('td[data-r]');if(!td)return;if(cr.value==td.dataset.r&&cc.value==td.dataset.c){cr.value='';cc.value=''}else{cr.value=td.dataset.r;cc.value=td.dataset.c}cdraw()};
$('c-mx').addEventListener('click',mxPick);$('c-mx').addEventListener('keydown',e=>{if(e.key=='Enter'||e.key==' '){e.preventDefault();mxPick(e)}});
cdraw();
/* ---------- Produtividade ---------- */
const MO=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov'];
const PR=['Rio de Janeiro','Sul','SPC','SPI','Centro Oeste + MG','NONE','Food Service'];
const PCD=CH.filter(c=>PD['Todas|'+c]);let PC=PCD;const po=document.getElementById('p-o');const SOM=()=>po.value=='s';
const PRS=PR.filter(r=>PSO.d[r+'|Todos']);
const IND0=[['tx','Taxa de positivação',x=>pc(x)],['posm','Pontos de entrega positivados por mês',x=>nf(x)],['ipm','Itens por ponto de entrega por mês',x=>nf(x,1)],['ipp','Itens por ponto de entrega no período',x=>nf(x,1)],['ir','Itens por rede',x=>nf(x,1)],['freq','Pedidos por ponto de entrega por mês',x=>nf(x,1)],['mes','Meses com compra (de 11)',x=>nf(x,1)],['vkg','Volume médio por item (kg)',x=>nf(x,1)],['vrs','Valor médio por item',x=>'R$ '+nf(x,0)],['txi','Positivação nos meses informados',x=>pc(x)],['kgpm','Volume por PDV no mês (kg)',x=>nf(x,1)],['rspm','Valor por PDV no mês',x=>'R$ '+nf(x,0)]];
const SOK=['tx','txi','posm','ipm','mes','kgpm','rspm'];let IND=IND0;
[PD].forEach(D=>Object.values(D).forEach(o=>{const n=o.pos.reduce((a,b)=>a+b,0);o.kgpm=n?o.t*1000/n:0;o.rspm=n?o.rs/n:0}));
const pr=$('p-r'),pcs=$('p-c'),pm=$('p-m');let pv='r';
pr.innerHTML='<option value="Todas">Todas as regionais</option>'+PR.map(r=>'<option>'+esc(r)+'</option>').join('');
pcs.innerHTML='<option value="Todos">Todos os canais</option>'+PC.map(c=>'<option>'+esc(c)+'</option>').join('');
function opts(){const so=SOM(),v=pm.value||'ipm',cv=pcs.value,rv=pr.value;P=so?PSO.d:PD;PC=so?PSO.ch:PCD;IND=so?IND0.filter(i=>SOK.includes(i[0])):IND0;
 pr.innerHTML='<option value="Todas">Todas as regionais</option>'+(so?PRS:PR).map(r=>'<option>'+esc(r)+'</option>').join('');pr.value=[...pr.options].some(o=>o.value==rv)?rv:'Todas';
 pcs.innerHTML='<option value="Todos">'+(so?'Todos os segmentos de PDV':'Todos os canais')+'</option>'+PC.map(c=>'<option>'+esc(c)+'</option>').join('');pcs.value=[...pcs.options].some(o=>o.value==cv)?cv:'Todos';
 document.querySelector('label[for=p-c]').textContent=so?'Segmento do PDV':'Canal';document.querySelector('#tab-produtividade .vw button[data-v=c]').textContent=so?'Por segmento':'Por canal';
 pm.innerHTML=IND.map(i=>'<option value="'+i[0]+'">'+i[1]+'</option>').join('');pm.value=IND.some(i=>i[0]==v)?v:'ipm';
 document.getElementById('p-h1').textContent=so?'Produtividade do sell out dos distribuidores':'Produtividade da nova distribuição'}
opts();
const svg=$('p-line').querySelector('svg');let cur=null;
function line(){if(!cur)return;const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const nar=W<460,fs=nar?10:11.5;
 const pad={l:14,r:14,t:26,b:30},s=cur.pos,hi=Math.max(...s),lo=Math.min(...s),sp=Math.max(hi-lo,hi*.06,4),mx=hi+sp*.45,mn=Math.max(0,lo-sp*.45);
 const x=i=>pad.l+18+i*(W-pad.l-pad.r-36)/(s.length-1),y=v=>pad.t+(1-(v-mn)/(mx-mn))*(H-pad.t-pad.b);
  svg.innerHTML='<line x1="'+pad.l+'" x2="'+(W-pad.r)+'" y1="'+y(cur.posm)+'" y2="'+y(cur.posm)+'" stroke="#c1121f" stroke-dasharray="4 4" stroke-opacity=".8"/>'+
 '<line x1="'+pad.l+'" x2="'+(W-pad.r)+'" y1="'+(H-pad.b)+'" y2="'+(H-pad.b)+'" stroke="currentColor" stroke-opacity=".2"/>'+
 '<polyline fill="none" stroke="#003049" stroke-width="2.5" stroke-linejoin="round" points="'+s.map((v,i)=>x(i)+','+y(v)).join(' ')+'" class="ln"/>'+
 s.map((v,i)=>{const p=s[i-1],n=s[i+1];let d=-1,an='middle',dx=0;
 if(p==null)d=n>v?1:-1;else if(n==null)d=p>v?1:-1;else if(v>=p&&v>=n)d=-1;else if(v<=p&&v<=n)d=1;else if(p<v){d=-1;an='end';dx=-7}else{d=-1;an='start';dx=7}
 const ty=y(v)+(d<0?-10:fs+8);return '<circle cx="'+x(i)+'" cy="'+y(v)+'" r="4" fill="#669bbc" stroke="#fff" stroke-width="1.5"><title>'+MO[i]+': '+nf(v)+' pontos de entrega</title></circle>'+
 '<text x="'+(x(i)+dx)+'" y="'+ty+'" text-anchor="'+an+'" font-size="'+fs+'" font-weight="600" fill="currentColor" paint-order="stroke" stroke="var(--card)" stroke-width="3">'+nf(v)+'</text>'+
 '<text x="'+x(i)+'" y="'+(H-10)+'" text-anchor="middle" font-size="'+fs+'" fill="currentColor" fill-opacity=".7">'+MO[i]+'</text>'}).join('')}
const ro=new ResizeObserver(line);ro.observe(svg);
const rows=()=>pv=='r'?(SOM()?PRS:PR).map(r=>[r,P[r+'|'+pcs.value]]):PC.map(c=>[c,P[pr.value+'|'+c]]).filter(x=>!SOM()||x[1]);
function bars(){const k=pm.value,I=IND.find(i=>i[0]==k),R=rows().filter(x=>x[1]),mx=Math.max(...R.map(x=>x[1][k]))||1,avg=cur?cur[k]:0;
 $('p-bt').textContent=I[1];
 $('p-bars').innerHTML=R.sort((a,b)=>b[1][k]-a[1][k]).map(([n,o])=>'<div class="hb"><span>'+esc(n)+'</span><div class="b" style="width:'+Math.max(1,o[k]/mx*100)+'%;background:'+(o[k]<avg?'#669bbc':'#003049')+'"></div><span class="r">'+I[2](o[k])+'</span><span class="r mut">'+nf(o.base)+' PDVs</span></div>').join('')+'<p class="note">Azul escuro: acima do total do filtro ('+I[2](avg)+'). Azul claro: abaixo.</p>'}
function pdraw(){const k=pr.value+'|'+pcs.value;cur=P[k];
 if(!cur){$('p-kpis').innerHTML='';$('p-lead').textContent='Sem vendas para essa combinação de regional e canal.';svg.innerHTML='';$('p-tb').innerHTML='';$('p-bars').innerHTML='';return}
 const nome=(pr.value=='Todas'?'todas as regionais':pr.value)+(pcs.value=='Todos'?', todos os canais':', '+pcs.value);
 if(SOM()){const nm=(pr.value=='Todas'?'todas as regionais':pr.value)+(pcs.value=='Todos'?', todos os segmentos de PDV':', '+pcs.value);const dr=pr.value=='Todas'?PD['Todas|Todos']:PD[pr.value+'|Todos'];
 $('p-lead').textContent='Filtro: '+nm+'. '+nf(cur.base)+' PDVs compraram Catupiry de '+nf(cur.dist)+(cur.dist==1?' distribuidor que informa':' distribuidores que informam')+' sell out, num total de '+nf(cur.t)+' t. Nesta origem só entram os distribuidores do arquivo de sell out; a venda direta da Catupiry fica de fora.';
 $('p-kpis').innerHTML=kpi(pc(cur.tx),'Positivação média ('+nf(cur.posm)+' PDVs por mês)')+kpi(pc(cur.txi),'Positivação só nos meses em que o distribuidor informou')+kpi(nf(cur.ipm,1),'SKUs por PDV por mês')+kpi(nf(cur.mes,1)+' de '+nf(cur.mpos,1),'Meses com compra, sobre os meses informados')+kpi(nf(cur.kgpm,1)+' kg','Volume por PDV no mês')+kpi('R$ '+nf(cur.rspm,0),'Valor por PDV no mês, sem Segalas')+kpi(nf(cur.t)+' t','Sell out no período')+kpi(dr?pc(dr.tx):'n.d.','Positivação da venda direta, para comparar')}
 else{
 $('p-lead').textContent='Filtro: '+nome+'. '+nf(cur.base)+' pontos de entrega compraram no período, de '+nf(cur.redes)+' redes, com '+nf(cur.skus)+' produtos diferentes vendidos.';
 $('p-kpis').innerHTML=kpi(pc(cur.tx),'Positivação média ('+nf(cur.posm)+' PDVs por mês)')+kpi(nf(cur.ipm,1),'Itens por PDV por mês')+kpi(nf(cur.ir,1),'Itens por rede no período')+kpi(nf(cur.freq,1),'Pedidos por PDV por mês')+kpi(nf(cur.mes,1)+' de 11','Meses com compra por PDV')+kpi(nf(cur.vkg,1)+' kg','Volume médio por item')+kpi('R$ '+nf(cur.vrs,0),'Valor médio por item')+kpi(nf(cur.ipp,1),'Itens por PDV no período')}
 $('p-lsub').textContent='Pontos de entrega que compraram em cada mês, de janeiro a novembro de 2026. Linha tracejada vermelha: média de '+nf(cur.posm)+'. Maior mês: '+MO[cur.pos.indexOf(Math.max(...cur.pos))]+' ('+nf(Math.max(...cur.pos))+'); menor: '+MO[cur.pos.indexOf(Math.min(...cur.pos))]+' ('+nf(Math.min(...cur.pos))+').';
 line();bars();
 const R=rows();$('p-tsub').textContent=SOM()?(pv=='r'?'Cada regional com o segmento de PDV escolhido no filtro ('+(pcs.value=='Todos'?'todos':pcs.value)+'), só com o sell out dos distribuidores.':'Cada segmento de PDV com a regional escolhida no filtro ('+pr.value+'), só com o sell out dos distribuidores.'):(pv=='r'?'Cada regional com o canal escolhido no filtro ('+pcs.value+').':'Cada canal com a regional escolhida no filtro ('+pr.value+').');
 const so=SOM(),H=so?[pv=='r'?'Regional':'Segmento do PDV','PDVs','Distribuidores','Positivação','Positivação (meses informados)','PDVs por mês','SKUs por PDV por mês','Meses com compra','Volume por PDV no mês (kg)','Valor por PDV no mês','Sell out (t)']:[pv=='r'?'Regional':'Canal','PDVs','Positivação','PDVs por mês','Itens por PDV por mês','Itens por rede','Pedidos por PDV por mês','Meses com compra','Volume médio por item (kg)','Valor médio por item','Volume (t)'];
 const f=so?o=>[nf(o.base),nf(o.dist),pc(o.tx),pc(o.txi),nf(o.posm),nf(o.ipm,1),nf(o.mes,1),nf(o.kgpm,1),'R$ '+nf(o.rspm,0),nf(o.t)]:o=>[nf(o.base),pc(o.tx),nf(o.posm),nf(o.ipm,1),nf(o.ir,1),nf(o.freq,1),nf(o.mes,1),nf(o.vkg,1),'R$ '+nf(o.vrs,0),nf(o.t)];
 $('p-tb').innerHTML='<thead><tr>'+H.map((h,i)=>'<th'+(i?' class="r"':'')+'>'+h+'</th>').join('')+'</tr></thead><tbody>'+R.map(([n,o])=>o?'<tr><td>'+esc(n)+'</td>'+f(o).map(v=>'<td class="r">'+v+'</td>').join('')+'</tr>':'<tr><td>'+esc(n)+'</td><td class="r" colspan="'+(H.length-1)+'">'+(so?'sem sell out':'sem vendas')+'</td></tr>').join('')+'<tr class="tot"><td>Total do filtro</td>'+f(cur).map(v=>'<td class="r">'+v+'</td>').join('')+'</tr></tbody>'}
[pr,pcs].forEach(e=>e.addEventListener('change',pdraw));po.addEventListener('change',()=>{opts();pdraw()});pm.addEventListener('change',bars);
document.querySelectorAll('#tab-produtividade .vw button').forEach(b=>b.addEventListener('click',()=>{pv=b.dataset.v;document.querySelectorAll('#tab-produtividade .vw button').forEach(x=>x.setAttribute('aria-pressed',x==b?'true':'false'));pdraw()}));
pdraw();
window.__redraw=()=>{line()};
}
