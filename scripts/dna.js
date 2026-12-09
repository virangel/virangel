{
const X=window.__DNA,$=id=>document.getElementById(id);
const nf=(x,d=0)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=(x,d=1)=>nf(x*100,d)+'%',mi=x=>'R$ '+nf(x/1e6,1)+' mi',kg=o=>o.t?o.mc/(o.t*1000):0,pm=o=>o.rs?o.mc/o.rs:0;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const kpi=(b,s)=>'<div class="kpi"><b>'+b+'</b><span>'+s+'</span></div>';
const F=X.dna['DNA Food'],V=X.dna['DNA Varejo'],I=X.ind,T=X.tot;
const FB=(X.mat['Food Brasil']||{})['Food Service']||{t:0,rs:0,mc:0},FSd=X.dep.find(d=>d.u=='Food Service');
const fr=X.cli.filter(c=>c[9]>=.6&&c[9]<.8),frt=fr.reduce((a,c)=>a+c[5],0);
$('d-lead').textContent='Os '+nf(I.cli)+' clientes indiretos somam '+nf(I.t)+' t ('+pc(I.t/T.t,0)+' do volume da empresa). Pela regra de 80% do faturamento em produtos Food, '+nf(F.cli)+' clientes e '+nf(F.t)+' t passam para Food Service, que já tem '+nf(FB.t)+' t da Gerência Food Brasil e chega a '+nf(FSd.t)+' t; '+nf(V.cli)+' clientes e '+nf(V.t)+' t ficam nas regionais. Os indiretos da própria Food Brasil já são Food Service e não entram na classificação.';
$('d-kpis').innerHTML=kpi(nf(I.t)+' t','Indiretos, '+nf(I.cli)+' clientes')+kpi(nf(F.t)+' t','DNA Food, '+nf(F.cli)+' clientes')+kpi(pc(pm(F)),'Margem DNA Food, R$ '+nf(kg(F),2)+'/kg')+kpi(nf(V.t)+' t','DNA Varejo, '+nf(V.cli)+' clientes')+kpi(pc(pm(V)),'Margem DNA Varejo, R$ '+nf(kg(V),2)+'/kg')+kpi(nf(frt)+' t','Fronteira 60% a 80%, '+nf(fr.length)+' clientes');
// faixas
const fx=X.faixas,mt=Math.max(...fx.map(f=>f.t));
$('d-fx').innerHTML='<div class="hb2 hd"><span>Faixa de food</span><span></span><span class="r">Volume</span><span class="r">Clientes</span></div>'+fx.map(f=>{const food=/^(80|90)/.test(f.fx),bd=/^(60|70)/.test(f.fx);return '<div class="hb2"><span>'+f.fx+'<small>'+(food?'DNA Food':bd?'DNA Varejo, fronteira':'DNA Varejo')+'</small></span><div class="b"><i style="width:'+Math.max(1,f.t/mt*100)+'%;background:'+(food?'#c1121f':bd?'#669bbc':'#003049')+'"></i></div><span class="r">'+nf(f.t)+' t</span><span class="r">'+nf(f.cli)+'</span></div>'}).join('');
// subcanal
const subs=[...new Set(X.sub.map(s=>s.sub))],gs=(s,k)=>X.sub.find(x=>x.sub==s&&x.dna==k)||{t:0,cli:0,rs:0,mc:0};
$('d-sub').innerHTML='<thead><tr><th>Subcanal</th><th class="r">DNA Food (t)</th><th class="r">Clientes</th><th class="r">DNA Varejo (t)</th><th class="r">Clientes</th><th class="r">% Food</th></tr></thead><tbody>'+subs.map(s=>{const a=gs(s,'DNA Food'),b=gs(s,'DNA Varejo');return '<tr><td>'+esc(s)+'</td><td class="r">'+nf(a.t)+'</td><td class="r">'+nf(a.cli)+'</td><td class="r">'+nf(b.t)+'</td><td class="r">'+nf(b.cli)+'</td><td class="r">'+pc(a.t/(a.t+b.t),0)+'</td></tr>'}).join('')+'<tr class="tot"><td>Total</td><td class="r">'+nf(F.t)+'</td><td class="r">'+nf(F.cli)+'</td><td class="r">'+nf(V.t)+'</td><td class="r">'+nf(V.cli)+'</td><td class="r">'+pc(F.t/I.t,0)+'</td></tr></tbody>';
// migração para FS
let mv='R';
function mig(){const L=X[mv],nm=mv=='R'?'Regional':'Gerência';
 $('d-msub').textContent=mv=='R'?'Cada regional antes e depois de transferir os clientes DNA Food para Food Service. Os clientes DNA Varejo continuam na regional.':'Cada gerência atual: quanto do volume é de indiretos DNA Food e sairia para Food Service.';
 const H=[nm,'Antes<br>volume (t)','Antes<br>% MC','Antes<br>R$/kg','Indiretos<br>(t)','DNA Varejo<br>fica (t)','DNA Food<br>sai (t)','% do<br>volume','Depois<br>volume (t)','Depois<br>% MC','Depois<br>R$/kg','Variação<br>R$/kg'];
 const row=x=>{const d=kg(x.depois)-kg(x.antes);return [esc(x.u),nf(x.antes.t),pc(pm(x.antes)),'R$ '+nf(kg(x.antes),2),nf(x.ind.t),nf(x.varejo.t),'<b>'+nf(x.food.t)+'</b>',pc(x.food.t/x.antes.t),nf(x.depois.t),pc(pm(x.depois)),'R$ '+nf(kg(x.depois),2),'<span style="color:'+(d<0?'#c1121f':'inherit')+'">'+(d>=0?'+':'')+nf(d,2)+'</span>']};
 const S=k=>L.reduce((a,x)=>{['t','rs','mc'].forEach(f=>a[f]+=x[k][f]);return a},{t:0,rs:0,mc:0});
 const tot={u:mv=='R'?'Total das regionais':'Total das gerências',antes:S('antes'),ind:S('ind'),varejo:S('varejo'),food:S('food'),depois:S('depois')};
 $('d-mig').innerHTML='<thead><tr>'+H.map((h,i)=>'<th'+(i?' class="r"':'')+'>'+h+'</th>').join('')+'</tr></thead><tbody>'+L.slice().sort((a,b)=>b.food.t-a.food.t).map(x=>'<tr>'+row(x).map((v,i)=>'<td'+(i?' class="r"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'<tr class="tot">'+row(tot).map((v,i)=>'<td'+(i?' class="r"':'')+'>'+v+'</td>').join('')+'</tr><tr class="tot"><td>Food Service (Food Brasil + DNA Food)</td><td class="r">'+nf(FB.t)+'</td><td class="r">'+pc(pm(FB))+'</td><td class="r">R$ '+nf(kg(FB),2)+'</td><td></td><td></td><td class="r"><b>+'+nf(F.t)+'</b></td><td></td><td class="r">'+nf(FSd.t)+'</td><td class="r">'+pc(pm(FSd))+'</td><td class="r">R$ '+nf(kg(FSd),2)+'</td><td class="r">'+(kg(FSd)-kg(FB)>=0?'+':'')+nf(kg(FSd)-kg(FB),2)+'</td></tr></tbody>'}
document.querySelectorAll('#tab-dna .vw button').forEach(b=>b.addEventListener('click',()=>{mv=b.dataset.v;document.querySelectorAll('#tab-dna .vw button').forEach(x=>x.setAttribute('aria-pressed',x==b?'true':'false'));mig()}));
mig();
// matriz
const D7=['SPC','NONE','SPI','Rio de Janeiro','Sul','Centro Oeste + MG','Food Service'],G6=Object.keys(X.mat);
const mm=Math.max(...G6.flatMap(g=>D7.map(r=>(X.mat[g][r]||{}).t||0)));
$('d-mx').innerHTML='<thead><tr><th>Gerência</th>'+D7.map(r=>'<th>'+esc(r.replace('Centro Oeste + MG','CO + MG').replace('Food Service','Food Service'))+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+G6.map(g=>{let s=0;return '<tr><td>'+esc(g)+'</td>'+D7.map(r=>{const v=(X.mat[g][r]||{}).t||0;s+=v;const a=v/mm,fs=r=='Food Service';return '<td style="text-align:center;background:'+(v<.5?'transparent':fs?'rgba(193,18,31,'+(.15+a*.85)+')':'rgba(0,48,73,'+(.1+a*.9)+')')+';color:'+(a>.35?'#fff':'inherit')+'">'+(v>=.5?nf(v):'')+'</td>'}).join('')+'<td class="r"><b>'+nf(s)+'</b></td></tr>'}).join('')+'<tr class="tot"><td>Total</td>'+X.dep.map(d=>'<td style="text-align:center">'+nf(d.t)+'</td>').join('')+'<td class="r">'+nf(T.t)+'</td></tr><tr><td>% MC depois</td>'+X.dep.map(d=>'<td style="text-align:center">'+pc(pm(d))+'</td>').join('')+'<td class="r">'+pc(pm(T))+'</td></tr><tr><td>R$/kg depois</td>'+X.dep.map(d=>'<td style="text-align:center">'+nf(kg(d),2)+'</td>').join('')+'<td class="r">'+nf(kg(T),2)+'</td></tr></tbody>';
// cenários
const cen=[['Hoje: 7 gerências (6 de varejo e Food Brasil)',X.G.map(x=>x.antes),FB],['Proposta sem DNA: 6 regionais e Food Brasil',X.R.map(x=>x.antes),FB],['Proposta com DNA: 6 regionais e Food Service',X.dep.filter(d=>d.u!='Food Service'),FSd]];
const rat=a=>Math.max(...a.map(o=>o.t))/Math.min(...a.map(o=>o.t));
$('d-cen').innerHTML='<thead><tr><th>Cenário</th><th class="r">Unidades</th><th class="r">Food (t)</th><th class="r">Food R$/kg</th><th class="r">Maior varejo (t)</th><th class="r">Menor varejo (t)</th><th class="r">Maior / menor varejo</th><th class="r">Menor % MC</th></tr></thead><tbody>'+cen.map(([n,a,f])=>'<tr><td>'+n+'</td><td class="r">'+(a.length+1)+'</td><td class="r">'+nf(f.t)+'</td><td class="r">R$ '+nf(kg(f),2)+'</td><td class="r">'+nf(Math.max(...a.map(o=>o.t)))+'</td><td class="r">'+nf(Math.min(...a.map(o=>o.t)))+'</td><td class="r">'+nf(rat(a),1)+'x</td><td class="r">'+pc(Math.min(...a.map(pm)))+'</td></tr>').join('')+'</tbody>';
const sul=X.R.find(x=>x.u=='Sul');
$('d-cen2').textContent='Sul é a regional mais afetada: '+nf(sul.food.t)+' t ('+pc(sul.food.t/sul.antes.t,0)+' do volume) vão para Food Service e a margem cai de R$ '+nf(kg(sul.antes),2)+' para R$ '+nf(kg(sul.depois),2)+' por kg.';
// FS composição
const bl=(tit,L,key)=>{const m=Math.max(...L.map(x=>x.t));return '<div><h4 style="margin:4px 0 8px;font-size:15px">'+tit+'</h4>'+L.slice().sort((a,b)=>b.t-a.t).map(x=>'<div class="hb2"><span title="'+esc(x.u)+'">'+esc(x.u)+'<small>'+pc(x.t/F.t,0)+' do Food Service</small></span><div class="b"><i style="width:'+Math.max(1,x.t/m*100)+'%"></i></div><span class="r">'+nf(x.t)+' t</span><span class="r">R$ '+nf(kg(x),2)+'</span></div>').join('')+'</div>'};
$('d-fsub').textContent='Food Service recebe '+nf(F.t)+' t de indiretos DNA Food, '+mi(F.rs)+' de faturamento e margem de '+pc(pm(F))+' (R$ '+nf(kg(F),2)+'/kg), de '+nf(F.cli)+' clientes. Somados às '+nf(FB.t)+' t da Food Brasil, o Food Service fica com '+nf(FSd.t)+' t e R$ '+nf(kg(FSd),2)+'/kg. Valores por kg à direita.';
$('d-fs').innerHTML=bl('Por regional de origem',X.FS.porR)+bl('Por gerência atual',X.FS.porG)+bl('Por subcanal',X.FS.porSub)+bl('Principais linhas de produto',X.FS.linhas);
// lista
const dr=$('d-r'),df=$('d-f'),dq=$('d-q');
const regs=[...new Set(X.cli.flatMap(c=>String(c[2]).split(', ')))].filter(Boolean).sort();
dr.innerHTML='<option value="">Todas</option>'+regs.map(r=>'<option>'+esc(r)+'</option>').join('');
function ld(){const f=df.value,r=dr.value,q=dq.value.trim().toUpperCase();
 const L=X.cli.filter(c=>(!f||(f=='fr'?c[9]>=.6&&c[9]<.8:c[11]==f))&&(!r||String(c[2]).split(', ').includes(r))&&(!q||String(c[0]).toUpperCase().includes(q)));
 const t=L.reduce((a,c)=>a+c[5],0);$('d-sum').textContent=nf(L.length)+' clientes, '+nf(t)+' t.'+(L.length>400?' Mostrando os 400 maiores; o Excel traz todos.':'');
 $('d-tb').innerHTML=L.slice(0,400).map(c=>'<tr><td title="'+esc(c[0])+'">'+esc(c[0])+'</td><td><b style="color:'+(c[11]=='DNA Food'?'#c1121f':'inherit')+'">'+c[11]+'</b></td><td>'+esc(c[1])+'</td><td title="'+esc(c[2])+'">'+esc(c[2])+'</td><td>'+esc(c[3])+'</td><td class="r">'+nf(c[5],1)+'</td><td class="r">'+mi(c[6])+'</td><td class="r">'+(c[6]?pc(c[7]/c[6]):'')+'</td><td class="r">'+(c[5]?nf(c[7]/(c[5]*1000),2):'')+'</td><td class="r">'+pc(c[9],0)+'</td><td class="r">'+pc(c[10],0)+'</td></tr>').join('')}
[df,dr].forEach(e=>e.addEventListener('change',ld));dq.addEventListener('input',ld);ld();
}
