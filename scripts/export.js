{
const tabs=['nova','atual','clientes','produtividade','so','dna','lat','lnv','books'].map(n=>[n,'t-'+n,'tab-'+n]);
function show(k){tabs.forEach(([n,t,p])=>{document.getElementById(t).setAttribute('aria-selected',n==k?'true':'false');document.getElementById(p).hidden=n!=k});if(window.__redraw)requestAnimationFrame(window.__redraw)}
tabs.forEach(([n,t])=>document.getElementById(t).addEventListener('click',()=>{show(n);if(location.hash!='#'+n)history.replaceState(null,'','#'+n)}));
const fromHash=()=>{const h=location.hash.slice(1);show(tabs.some(t=>t[0]==h)?h:'__DEFAULT__')};
addEventListener('hashchange',fromHash);fromHash();
document.querySelector('.tl').addEventListener('keydown',e=>{const k={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!k)return;e.preventDefault();const i=tabs.findIndex(t=>document.getElementById(t[1]).getAttribute('aria-selected')=='true');const n=tabs[(i+k+tabs.length)%tabs.length];show(n[0]);history.replaceState(null,'','#'+n[0]);document.getElementById(n[1]).focus()});

const msg=document.getElementById('msg'),bp=document.getElementById('xpdf'),bx=document.getElementById('xxls');
const say=t=>{msg.textContent=t};
let dl=null;
(async()=>{try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){dl=null}if(dl){bp.hidden=false;bx.hidden=false}})();
const CDN={pdf:'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',at:'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',h2c:'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js',xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'};
const load=u=>new Promise((ok,no)=>{if(document.querySelector('script[src="'+u+'"]'))return ok();const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('não foi possível carregar a biblioteca de exportação'));document.head.appendChild(s)});
const ERR={declined:'Download cancelado.',rate_limited:'Já há um download aguardando confirmação. Tente de novo em instantes.',host_unavailable:'Este aplicativo não salva arquivos. Abra a página no navegador ou no computador.'};
async function save(filename,data){try{await dl.save({filename,data});say('Arquivo pronto: '+filename)}catch(e){say(ERR[e&&e.code]||('Não foi possível salvar o arquivo'+(e&&e.message?': '+e.message:'.')))}}

// dados
const CH=['RKA','Distribuidores','Cash & Carry Nacional','Cash & Carry Regional','Key Accounts Nacionais','Atacado','Varejo','Médio Varejo','Honest Market','Rota Food Service','B2B','Contas Food Service','Sem subcanal'];
const RG=['Regional Rio de Janeiro','Regional Sul','Regional SPC','Regional SPI','Regional Centro Oeste + MG','Regional NONE','Food Service'];
const GE=['GERENTE LESTE','GERENTE SUL','GERENTE SP','GERENTE KEY ACCOUNT','GERENTE CENO','GERENTE NE','GERENTE FOOD BRASIL'];
const GN={'GERENTE LESTE':'Gerência Leste','GERENTE SUL':'Gerência Sul','GERENTE SP':'Gerência SP','GERENTE KEY ACCOUNT':'Gerência Key Account','GERENTE CENO':'Gerência CENO','GERENTE NE':'Gerência NE','GERENTE FOOD BRASIL':'Gerência Food Brasil'};
const PR=['Rio de Janeiro','Sul','SPC','SPI','Centro Oeste + MG','NONE','Food Service'];
const ci=c=>{const i=CH.indexOf(c);return i<0?99:i};
const kgv=(mc,t)=>t?mc/(t*1000):0;
function totals(rows,key,ti,ri,mi){const o={};rows.forEach(r=>{const k=r[key];o[k]=o[k]||{t:0,rs:0,mc:0};o[k].t+=r[ti];o[k].rs+=r[ri];o[k].mc+=r[mi]});return o}
function sheets(){const N=window.__N,A=window.__A,S=[];
 const tN=totals(N.s,0,2,3,4);
 S.push(['Nova - Regional',[['Regional','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg']].concat(RG.map(r=>[r.replace('Regional ',''),tN[r].t,tN[r].rs,tN[r].mc,tN[r].mc/tN[r].rs,kgv(tN[r].mc,tN[r].t)]))]);
 S.push(['Nova - Regional x Canal',[['Regional','Canal','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','Clientes']].concat(N.s.slice().sort((a,b)=>RG.indexOf(a[0])-RG.indexOf(b[0])||ci(a[1])-ci(b[1])).map(x=>[x[0].replace('Regional ',''),x[1],x[2],x[3],x[4],x[3]?x[4]/x[3]:0,kgv(x[4],x[2]),x[5],x[6]]))]);
 S.push(['Nova - Clientes',[['Regional','Canal','Cliente','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','UFs','Itens comprados','Meses com compra','Pedidos']].concat(N.c.slice().sort((a,b)=>RG.indexOf(a[0])-RG.indexOf(b[0])||ci(a[1])-ci(b[1])||b[3]-a[3]).map(x=>[x[0].replace('Regional ',''),x[1],x[2],x[3],x[4],x[5],x[4]?x[5]/x[4]:0,kgv(x[5],x[3]),x[6],x[7],x[8],x[9],x[10]]))]);
 const tA=totals(A.s,0,2,3,4);
 S.push(['Atual - Gerência',[['Gerência','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg']].concat(GE.map(g=>[GN[g],tA[g].t,tA[g].rs,tA[g].mc,tA[g].mc/tA[g].rs,kgv(tA[g].mc,tA[g].t)]))]);
 S.push(['Atual - Gerência x Canal',[['Gerência','Canal','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','Clientes']].concat(A.gc.slice().sort((a,b)=>GE.indexOf(a[0])-GE.indexOf(b[0])||ci(a[1])-ci(b[1])).map(x=>[GN[x[0]],x[1],x[2],x[3],x[4],x[3]?x[4]/x[3]:0,kgv(x[4],x[2]),x[5],x[6]]))]);
 S.push(['Atual - Equipes',[['Gerência','Equipe','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','Clientes']].concat(A.s.slice().sort((a,b)=>GE.indexOf(a[0])-GE.indexOf(b[0])||b[2]-a[2]).map(x=>[GN[x[0]],x[1],x[2],x[3],x[4],x[3]?x[4]/x[3]:0,kgv(x[4],x[2]),x[5],x[6]]))]);
 S.push(['Atual - Clientes',[['Gerência','Equipe','Canal','Cliente','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','UFs','Regional proposta']].concat(A.c.slice().sort((a,b)=>GE.indexOf(a[0])-GE.indexOf(b[0])||String(a[1]).localeCompare(b[1])||b[4]-a[4]).map(x=>[GN[x[0]],x[1],x[2],x[3],x[4],x[5],x[6],x[5]?x[6]/x[5]:0,kgv(x[6],x[4]),x[7],x[8],x[9]]))]);
 const M={};A.m.forEach(([g,p,t])=>M[g+'|'+p]=t);
 S.push(['Migração (t)',[['Gerência atual'].concat(PR,['Total'])].concat(GE.map(g=>{const r=PR.map(p=>M[g+'|'+p]||0);return [GN[g]].concat(r,[r.reduce((a,b)=>a+b,0)])}),[['Total proposta'].concat(PR.map(p=>A.m.filter(x=>x[1]==p).reduce((a,x)=>a+x[2],0)),[A.m.reduce((a,x)=>a+x[2],0)])])]);
 const P=window.__P,PR2=['Todas','Rio de Janeiro','Sul','SPC','SPI','Centro Oeste + MG','NONE'],PC2=['Todos'].concat(CH);const pr=[];PR2.forEach(r=>PC2.forEach(c=>{const o=P[r+'|'+c];if(o)pr.push([r=='Todas'?'Todas as regionais':r,c=='Todos'?'Todos os canais':c,o.base,o.tx,o.posm,o.ipm,o.ipp,o.redes,o.ir,o.freq,o.mes,o.vkg,o.vrs,o.t,o.rs].concat(o.pos))}));
 S.push(['Produtividade',[['Regional','Canal','Pontos de entrega','% Positivação','PDVs positivados por mês','Itens por PDV por mês','Itens por PDV no período','Redes','Itens por rede','Pedidos por PDV por mês','Meses com compra','Volume médio por item (kg)','Valor médio por item (R$)','Volume vendido (t)','Faturamento vendido (R$)'].concat(['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov'].map(m=>'PDVs positivados '+m))].concat(pr)]);
 const X=window.__DNA,kgd=o=>o.t?o.mc/(o.t*1000):0,pmd=o=>o.rs?o.mc/o.rs:0;
 const migR=L=>L.map(x=>[x.u,x.antes.t,pmd(x.antes),kgd(x.antes),x.ind.t,x.varejo.t,x.food.t,x.food.t/x.antes.t,x.depois.t,pmd(x.depois),kgd(x.depois),kgd(x.depois)-kgd(x.antes)]);
 const MH=['Volume antes (t)','% MC antes','R$/kg antes','Indiretos (t)','DNA Varejo fica (t)','DNA Food sai (t)','% Volume que sai','Volume depois (t)','% MC depois','R$/kg depois','Variação R$/kg'];
 S.push(['DNA - Regionais',[['Regional'].concat(MH)].concat(migR(X.R),[['Food Service',0,0,0,0,0,0,0,X.dna['DNA Food'].t,pmd(X.dna['DNA Food']),kgd(X.dna['DNA Food']),0]])]);
 S.push(['DNA - Gerências',[['Gerência'].concat(MH)].concat(migR(X.G))]);
 const D7=['SPC','NONE','SPI','Rio de Janeiro','Sul','Centro Oeste + MG','Food Service'];
 S.push(['DNA - Migração (t)',[['Gerência atual'].concat(D7,['Total'])].concat(Object.keys(X.mat).map(g=>{const r=D7.map(d=>(X.mat[g][d]||{}).t||0);return [g].concat(r,[r.reduce((a,b)=>a+b,0)])}),[['Total depois'].concat(X.dep.map(d=>d.t),[X.tot.t])],[['% MC depois'].concat(X.dep.map(pmd),[pmd(X.tot)])],[['R$/kg depois'].concat(X.dep.map(kgd),[kgd(X.tot)])])]);
 S.push(['DNA - Faixas Food',[['Faixa de food (R$)','Clientes','Volume (t)','Faturamento (R$)','DNA']].concat(X.faixas.map(f=>[f.fx,f.cli,f.t,f.rs,/^(80|90)/.test(f.fx)?'DNA Food':'DNA Varejo']))]);
 S.push(['DNA - Clientes',[['Cliente','DNA','Subcanal','Regional','Gerência atual','UFs','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Pontos de entrega','% Food (R$)','% Food (kg)','DNA pelo critério de kg']].concat(X.cli.map(c=>[c[0],c[11],c[1],c[2],c[3],c[4],c[5],c[6],c[7],c[6]?c[7]/c[6]:0,c[5]?c[7]/(c[5]*1000):0,c[8],c[9],c[10],c[10]>=.8?'DNA Food':'DNA Varejo']))]);
 const AN=window.__AN;['atual','nova'].forEach(sc=>{const U=AN[sc];S.push([sc=='atual'?'Leitura - Atual':'Leitura - Proposta',[['Unidade','Volume (t)','Faturamento (R$)','MC estimada (R$)','% MC','MC R$/kg','Volume out/26 (kg)','Volume out/25 (kg)','% Volume out contra out/25','Receita bruta out/26 (R$)','Receita bruta out/25 (R$)','Efeito volume (R$)','Efeito mix (R$)','Efeito preço (R$)','% Descontos out/26','PDVs no período','PDVs ativos set a nov','Perdidos','Novos','Saldo novos e perdidos (t por mês)','Pedidos por PDV jun a ago','Pedidos por PDV set a nov','Kg por pedido jun a ago','Kg por pedido set a nov','% Receita 10 maiores','% Margem 10 maiores','Devoluções (R$)','% Devolução']].concat(Object.entries(U).map(([k,x])=>{const y=x.ytd,o=x.out||{},c=x.cli4,d=x.dec5,dr=x.dev.rs.reduce((a,b)=>a+b,0);return [k,y.t,y.rs,y.mc,y.rs?y.mc/y.rs:0,y.t?y.mc/(y.t*1000):0,o.v1,o.v0,o.v0?o.v1/o.v0-1:null,o.r1,o.r0,o.vol,o.mix,o.pr,o.rb?o.desc/o.rb:null,c.base,c.ativosB,c.perd,c.novos,c.kgnov-c.kgper,d.a.fr,d.b.fr,d.a.kp,d.b.kp,x.conc['10'][0],x.conc['10'][1],dr,dr/x.dev.fat]}))])});
 S.push(['Premissas',[['Premissa'],['Volume e faturamento: base de notas fiscais (auditoria de 8/12), janeiro a novembro de 2026 (11 meses), sete gerências incluindo Food Brasil; volume em toneladas.'],['Margem de contribuição estimada: R$/kg de margem de outubro de 2026 por carteira e produto, aplicado ao volume de cada mês.'],['Estrutura nova: regional pela UF e município de entrega. Rio de Janeiro: RJ e ES. Sul: PR, SC e RS. SPC: capital e Região Metropolitana. SPI: demais municípios de SP. Centro Oeste + MG: GO, MT, MS, DF e MG. NONE: Norte e Nordeste. Food Service: carteira da Gerência Food Brasil e indiretos DNA Food (80% ou mais do faturamento em Food).'],['Estrutura atual: campos Gerente e Equipe de carteira da base de notas fiscais.'],['Canais: RKA, Distribuidores (DISTRIBUIDOR, DISTRIBUIDOR FOOD, DISTRIBUIDOR ATACADISTA), Cash & Carry Nacional, Cash & Carry Regional, Key Accounts Nacionais e os outros canais pelo subcanal de origem.'],['Cliente: Grupo de Cliente, ou Nome Fantasia quando o grupo não está informado.'],['Produtividade: vendas com faturamento positivo (sem devoluções). Positivação sobre os pontos de entrega que compraram ao menos uma vez no período. Item = produto distinto; volume e valor médio por item = por linha de pedido.'],['Leitura comercial: ano anterior e efeitos de volume, mix e preço vêm do resultado de outubro (receita bruta), único mês com ano anterior; a coluna de orçamento da base está zerada, por isso não há comparação com a meta. Nas unidades novas, o ano anterior é rateado pela participação de cada regional nas vendas de outubro de cada carteira e produto. Perdido: PDV sem compra há mais que o dobro do seu ciclo habitual. Atendimento de pedidos não está na base; a leitura usa devoluções.'],['DNA Distribuidor: indiretos (canal INDIRETO: Distribuidor, Distribuidor Food, Distribuidor Atacadista e Atacado) com 80% ou mais do faturamento em produtos do segmento Food são DNA Food e vão para Food Service; abaixo disso são DNA Varejo e ficam na regional. Classificação por grupo de cliente.']]]);
 return S}
const fmtFor=h=>/^% /.test(h)?'0.0%':/^Variação/.test(h)?'0.00':/(por mês|por rede|no período|Meses com|Valor médio|Volume médio)/.test(h)?'#,##0.0':/R\$\/kg/.test(h)?'0.00':/\(t\)|^Total|Rio de Janeiro|Sul|SPC|SPI|Centro|NONE/.test(h)?'#,##0.0':/\(R\$\)/.test(h)?'#,##0':/Pontos|Clientes/.test(h)?'#,##0':null;
bx.addEventListener('click',async()=>{bx.disabled=true;say('Gerando Excel...');try{await load(CDN.xlsx);const X=window.XLSX,wb=X.utils.book_new();
 sheets().forEach(([name,rows])=>{const ws=X.utils.aoa_to_sheet(rows);const hdr=rows[0];
  for(let r=1;r<rows.length;r++)hdr.forEach((h,c)=>{const f=fmtFor(h),cell=ws[X.utils.encode_cell({r,c})];if(f&&cell&&cell.t=='n')cell.z=f});
  ws['!cols']=hdr.map((h,c)=>({wch:Math.min(48,Math.max(String(h).length+2,...rows.slice(1,300).map(r=>typeof r[c]=='number'?12:String(r[c]??'').length+1)))}));
  ws['!autofilter']={ref:X.utils.encode_range({s:{r:0,c:0},e:{r:rows.length-1,c:hdr.length-1}})};
  X.utils.book_append_sheet(wb,ws,name)});
 const out=X.write(wb,{bookType:'xlsx',type:'array'});await save('Painel_Comercial_Estruturas_Clientes_Produtividade.xlsx',new Uint8Array(out))}catch(e){say('Não foi possível gerar o Excel: '+e.message)}bx.disabled=false});

// PDF
const nf=(x,d=0)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
function trim(cv){const c=cv.getContext('2d'),W=cv.width,H=cv.height,d=c.getImageData(0,0,W,H).data;let y=H-1;for(;y>0;y--){let ink=false;for(let x=0;x<W;x+=3){const i=(y*W+x)*4;if(d[i]<245||d[i+1]<245||d[i+2]<245){ink=true;break}}if(ink)break}const o=document.createElement('canvas');o.width=W;o.height=Math.min(H,y+40);o.getContext('2d').drawImage(cv,0,0);return o}
async function capture(id){const el=document.getElementById(id);document.documentElement.classList.add('exp');await new Promise(r=>setTimeout(r,120));
 try{const h=el.scrollHeight+800;return trim(await window.html2canvas(el,{scale:2,backgroundColor:'#ffffff',windowWidth:1400,windowHeight:h,width:el.scrollWidth,height:h,logging:false}))}finally{document.documentElement.classList.remove('exp')}}
bp.addEventListener('click',async()=>{bp.disabled=true;say('Gerando PDF, isso leva alguns segundos...');
 const cur=tabs.find(t=>document.getElementById(t[1]).getAttribute('aria-selected')=='true')[0];const th=document.documentElement.getAttribute('data-theme');
 try{await load(CDN.h2c);await load(CDN.pdf);await load(CDN.at);
  document.documentElement.setAttribute('data-theme','light');
  const {jsPDF}=window.jspdf,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'});
  const img=(cv)=>{const W=190,H=277,r=cv.height/cv.width;let w=W,h=W*r;if(h>H){h=H;w=H/r}doc.addImage(cv.toDataURL('image/jpeg',0.92),'JPEG',10+(W-w)/2,10,w,h)};
  const head=t=>{doc.setFont('helvetica','bold');doc.setFontSize(14);doc.setTextColor(0,48,73);doc.text(t,10,16);doc.setFont('helvetica','normal')};
  const tbl=(y,h,b)=>doc.autoTable({startY:y,head:[h],body:b,theme:'grid',styles:{fontSize:7.5,cellPadding:1.4,lineColor:[201,214,223]},headStyles:{fillColor:[0,48,73],textColor:[253,240,213]},columnStyles:Object.fromEntries(h.map((x,i)=>[i,{halign:i<2?'left':'right'}])),margin:{left:10,right:10},didParseCell:d=>{if(d.section=='body'&&d.row.raw&&d.row.raw.tot)d.cell.styles.fontStyle='bold'}});
  const row=(a,b,t,rs,mc)=>[a,b,nf(t),'R$ '+nf(rs/1e6,1)+' mi',rs?nf(mc/rs*100,1)+'%':'','R$ '+nf(kgv(mc,t),2)];
  const H=['','Canal','Volume (t)','Faturamento','% MC','MC R$/kg'];
  const S=sheets();
  // nova
  show('nova');img(await capture('cap-nova'));
  doc.addPage();head('Estrutura nova: regional e canal');
  const ns=S[1][1].slice(1);let body=[];RG.forEach(r=>{const n=r.replace('Regional ','');const L=ns.filter(x=>x[0]==n);L.forEach((x,i)=>body.push(row(i?'':n,x[1],x[2],x[3],x[4])));const t=S[0][1].find(x=>x[0]==n);const tr=row('',"Total "+n,t[1],t[2],t[3]);tr.tot=1;body.push(tr)});
  H[0]='Regional';tbl(22,H.slice(),body);
  // atual
  show('atual');const cb=document.querySelector('#tab-atual .vw button[data-m=canal]');if(cb&&cb.getAttribute('aria-pressed')!='true')cb.click();
  doc.addPage();img(await capture('cap-atual'));
  doc.addPage();head('Estrutura atual: gerência e canal');
  const as=S[4][1].slice(1);body=[];GE.forEach(g=>{const n=GN[g];as.filter(x=>x[0]==n).forEach((x,i)=>body.push(row(i?'':n,x[1],x[2],x[3],x[4])));const t=S[3][1].find(x=>x[0]==n);const tr=row('','Total '+n,t[1],t[2],t[3]);tr.tot=1;body.push(tr)});
  H[0]='Gerência';tbl(22,H.slice(),body);
  // comparativo
  doc.addPage();head('Comparativo: hoje e proposta');
  const hj=S[3][1].slice(1).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],nf(x[1]),'R$ '+nf(x[2]/1e6,1)+' mi',nf(x[4]*100,1)+'%','R$ '+nf(x[5],2)]);
  const pp=S[0][1].slice(1).sort((a,b)=>b[1]-a[1]).map(x=>[x[0],nf(x[1]),'R$ '+nf(x[2]/1e6,1)+' mi',nf(x[4]*100,1)+'%','R$ '+nf(x[5],2)]);
  doc.setFontSize(10);doc.setTextColor(60,70,80);doc.text('Hoje, por gerência',10,25);
  doc.autoTable({startY:28,head:[['Gerência','Volume (t)','Faturamento','% MC','MC R$/kg']],body:hj,theme:'grid',styles:{fontSize:8,cellPadding:1.5},headStyles:{fillColor:[0,48,73],textColor:[253,240,213]},columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}},margin:{left:10,right:10}});
  let y=doc.lastAutoTable.finalY+8;doc.text('Proposta, por regional',10,y);
  doc.autoTable({startY:y+3,head:[['Regional','Volume (t)','Faturamento','% MC','MC R$/kg']],body:pp,theme:'grid',styles:{fontSize:8,cellPadding:1.5},headStyles:{fillColor:[0,48,73],textColor:[253,240,213]},columnStyles:{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'}},margin:{left:10,right:10}});
  y=doc.lastAutoTable.finalY+8;doc.text('Para onde vai o volume de cada gerência (t)',10,y);
  const mg=S[7][1];doc.autoTable({startY:y+3,head:[mg[0]],body:mg.slice(1).map(r=>r.map((v,i)=>i?(v>=1?nf(v):''):v)),theme:'grid',styles:{fontSize:7.5,cellPadding:1.4,halign:'right'},columnStyles:{0:{halign:'left'}},headStyles:{fillColor:[0,48,73],textColor:[253,240,213],halign:'right'},didParseCell:d=>{if(d.column.index==0)d.cell.styles.halign='left'},margin:{left:10,right:10}});
  y=doc.lastAutoTable.finalY+8;doc.setFontSize(8);doc.setTextColor(90,100,110);
  doc.text(doc.splitTextToSize('Premissas: notas fiscais de janeiro a novembro de 2026, sete gerências com Food Brasil; margem de contribuição estimada com o R$/kg de outubro de 2026 por carteira e produto. Estrutura nova alocada pela UF e município de entrega do cliente; Food Brasil e indiretos DNA Food em Food Service.',190),10,y);
  // clientes
  doc.addPage();head('Clientes pela nova distribuição: 40 maiores em volume');
  const cl=window.__N.c.slice().sort((a,b)=>b[3]-a[3]).slice(0,40).map(x=>[x[2],x[0].replace('Regional ',''),x[1],nf(x[3]),'R$ '+nf(x[4]/1e6,1)+' mi',x[4]?nf(x[5]/x[4]*100,1)+'%':'','R$ '+nf(kgv(x[5],x[3]),2),nf(x[8]),nf(x[9])]);
  doc.autoTable({startY:22,head:[['Cliente','Regional','Canal','Volume (t)','Faturamento','% MC','MC R$/kg','Itens','Meses']],body:cl,theme:'grid',styles:{fontSize:7,cellPadding:1.2},headStyles:{fillColor:[0,48,73],textColor:[253,240,213]},columnStyles:{3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{halign:'right'},8:{halign:'right'}},margin:{left:10,right:10}});
  // produtividade
  const P=window.__P,ph=['','PDVs','Positiv.','Itens/PDV mês','Itens/rede','Pedidos/PDV mês','Meses','Kg/item','R$/item'];
  const pf=(n,o)=>[n,nf(o.base),nf(o.tx*100,1)+'%',nf(o.ipm,1),nf(o.ir,1),nf(o.freq,1),nf(o.mes,1),nf(o.vkg,1),'R$ '+nf(o.vrs,0)];
  doc.addPage();head('Produtividade da nova distribuição');
  doc.setFontSize(10);doc.setTextColor(60,70,80);doc.text('Por regional, todos os canais',10,25);
  const pst={theme:'grid',styles:{fontSize:7.5,cellPadding:1.4,halign:'right'},headStyles:{fillColor:[0,48,73],textColor:[253,240,213],halign:'right'},didParseCell:d=>{if(d.column.index==0)d.cell.styles.halign='left';if(d.section=='body'&&d.row.index==d.table.body.length-1)d.cell.styles.fontStyle='bold'},margin:{left:10,right:10}};
  doc.autoTable(Object.assign({startY:28,head:[['Regional'].concat(ph.slice(1))],body:PR.map(r=>pf(r,P[r+'|Todos'])).concat([pf('Total',P['Todas|Todos'])])},pst));
  let y2=doc.lastAutoTable.finalY+8;doc.setFontSize(10);doc.text('Por canal, todas as regionais',10,y2);
  doc.autoTable(Object.assign({startY:y2+3,head:[['Canal'].concat(ph.slice(1))],body:CH.filter(c=>P['Todas|'+c]).map(c=>pf(c,P['Todas|'+c])).concat([pf('Total',P['Todas|Todos'])])},pst));
  y2=doc.lastAutoTable.finalY+8;doc.setFontSize(10);doc.text('Pontos de entrega positivados por mês',10,y2);
  const MO=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov'];
  doc.autoTable(Object.assign({startY:y2+3,head:[['Regional'].concat(MO)],body:PR.map(r=>[r].concat(P[r+'|Todos'].pos.map(v=>nf(v)))).concat([['Total'].concat(P['Todas|Todos'].pos.map(v=>nf(v)))])},pst));
  y2=doc.lastAutoTable.finalY+6;doc.setFontSize(7.5);doc.setTextColor(90,100,110);doc.text(doc.splitTextToSize('Produtividade: vendas com faturamento positivo, sem devoluções. Positivação sobre os pontos de entrega que compraram ao menos uma vez no período. Item = produto distinto; kg e R$ por item = por linha de pedido.',190),10,y2);
  // DNA
  {const X=window.__DNA,kd=o=>o.t?o.mc/(o.t*1000):0,pd=o=>o.rs?o.mc/o.rs:0,F=X.dna['DNA Food'],V=X.dna['DNA Varejo'];
  doc.addPage();head('DNA Distribuidor: indiretos DNA Food para Food Service');
  doc.setFontSize(9);doc.setTextColor(60,70,80);doc.text(doc.splitTextToSize('Indiretos: '+nf(X.ind.t)+' t de '+nf(X.ind.cli)+' clientes. DNA Food (80% ou mais do faturamento em Food): '+nf(F.t)+' t, '+nf(F.cli)+' clientes, '+nf(pd(F)*100,1)+'% de MC (R$ '+nf(kd(F),2)+'/kg), transferidos para Food Service. DNA Varejo: '+nf(V.t)+' t, '+nf(V.cli)+' clientes, permanecem nas regionais.',190),10,24);
  const mh=['','Antes (t)','% MC antes','R$/kg antes','DNA Food sai (t)','% sai','Depois (t)','% MC depois','R$/kg depois'];
  const mr=x=>[x.u,nf(x.antes.t),nf(pd(x.antes)*100,1)+'%',nf(kd(x.antes),2),nf(x.food.t),nf(x.food.t/x.antes.t*100,1)+'%',nf(x.depois.t),nf(pd(x.depois)*100,1)+'%',nf(kd(x.depois),2)];
  const ds={theme:'grid',styles:{fontSize:7.5,cellPadding:1.4,halign:'right'},headStyles:{fillColor:[0,48,73],textColor:[253,240,213],halign:'right'},didParseCell:d=>{if(d.column.index==0)d.cell.styles.halign='left'},margin:{left:10,right:10}};
  doc.setFontSize(10);doc.text('Regionais da estrutura nova',10,38);
  doc.autoTable(Object.assign({startY:41,head:[['Regional'].concat(mh.slice(1))],body:X.R.map(mr).concat([['Food Service','','','',nf(F.t),'',nf(F.t),nf(pd(F)*100,1)+'%',nf(kd(F),2)]])},ds));
  let y3=doc.lastAutoTable.finalY+8;doc.setFontSize(10);doc.text('Gerências da estrutura atual',10,y3);
  doc.autoTable(Object.assign({startY:y3+3,head:[['Gerência'].concat(mh.slice(1))],body:X.G.map(mr)},ds));
  y3=doc.lastAutoTable.finalY+8;doc.setFontSize(10);doc.text('Para onde vai o volume de cada gerência com o DNA (t)',10,y3);
  const D7=['SPC','NONE','SPI','Rio de Janeiro','Sul','Centro Oeste + MG','Food Service'];
  doc.autoTable(Object.assign({startY:y3+3,head:[['Gerência'].concat(D7.map(d=>d.replace('Centro Oeste + MG','CO + MG')),['Total'])],body:Object.keys(X.mat).map(g=>{const r=D7.map(d=>(X.mat[g][d]||{}).t||0);return [g].concat(r.map(v=>v>=.5?nf(v):''),[nf(r.reduce((a,b)=>a+b,0))])}).concat([['Total'].concat(X.dep.map(d=>nf(d.t)),[nf(X.tot.t)]),['% MC'].concat(X.dep.map(d=>nf(pd(d)*100,1)+'%'),[nf(pd(X.tot)*100,1)+'%']),['R$/kg'].concat(X.dep.map(d=>nf(kd(d),2)),[nf(kd(X.tot),2)])])},ds));
  doc.addPage();head('DNA Distribuidor: 40 maiores indiretos classificados');
  doc.autoTable(Object.assign({startY:22,head:[['Cliente','DNA','Subcanal','Regional','Volume (t)','% MC','R$/kg','% Food (R$)']],body:X.cli.slice(0,40).map(c=>[c[0],c[11],c[1],c[2],nf(c[5]),c[6]?nf(c[7]/c[6]*100,1)+'%':'',c[5]?nf(c[7]/(c[5]*1000),2):'',nf(c[9]*100,0)+'%'])},ds,{didParseCell:d=>{if(d.column.index<4)d.cell.styles.halign='left';if(d.section=='body'&&d.column.index==1&&d.cell.raw=='DNA Food')d.cell.styles.textColor=[193,18,31]}}));}
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(7);doc.setTextColor(120,130,140);doc.text('Painel comercial  |  página '+i+' de '+n,10,292)}
  await save('Painel_Comercial_Estruturas_Clientes_Produtividade.pdf',doc.output('blob'))
 }catch(e){say('Não foi possível gerar o PDF: '+e.message)}
 finally{if(th==null)document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',th);show(cur);bp.disabled=false}});
}
