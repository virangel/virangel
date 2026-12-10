{
const BF=window.__BF,DX=window.__DNA,$=id=>document.getElementById(id);
const nf=(x,d=0)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const pc=x=>nf(x*100,1)+'%',kg=o=>o.t?o.mc/(o.t*1000):0,pm=o=>o.rs?o.mc/o.rs:0;
const mb=b=>nf(b/1024,0)+' KB';
const card=(tit,sub,file,stats,sec)=>{const f=BF[file]||[0,0];return '<article class="bc"><h3>'+tit+'</h3><p class="sub" style="margin:0">'+sub+'</p>'+(stats?'<div class="st">'+stats.map(s=>'<div><b>'+s[0]+'</b><span>'+s[1]+'</span></div>').join('')+'</div>':'')+'<p class="sub" style="margin:2px 0 8px">'+f[0]+' slides, PowerPoint, '+mb(f[1])+'</p><a class="dl'+(sec?' sec':'')+'" href="'+file+'" download="'+file.split('/').pop()+'" data-f="'+file+'">Baixar book</a></article>'};
const st=x=>[[nf(x.antes.t)+' t',pc(pm(x.antes))+' de MC'],['R$ '+nf(kg(x.antes),2),'margem por kg'],[nf(x.food.t)+' t','DNA Food para FS'],['R$ '+nf(kg(x.depois),2),'R$/kg depois do DNA']];
$('b-exe').innerHTML=card('Antes e depois da estrutura comercial','Cada gerência atual comparada com a unidade nova que herda a sua carteira: organograma antes e depois com subcanais, ponte de volume, margem, canais, produtividade e pontos de decisão.','books/Antes_e_Depois_Estrutura_Comercial.pptx',[['7','equipes comparadas'],['2','páginas por equipe'],['4','pontos de decisão'],['Catupiry','template institucional']]);
$('b-full').innerHTML=card('Book da estrutura nova','Seis regionais e Food Service, visão geral, migração, DNA Distribuidor e decisões.','books/Book_Estrutura_Nova_Regionais.pptx',null)+card('Book da estrutura atual','Sete gerências, incluindo Food Brasil, equipes, para onde vai cada carteira e DNA Distribuidor.','books/Book_Estrutura_Atual_Gerencias.pptx',null,1);
const RF={'Rio de Janeiro':'Regional_Rio_de_Janeiro','Sul':'Regional_Sul','SPC':'Regional_SPC','SPI':'Regional_SPI','Centro Oeste + MG':'Regional_Centro_Oeste_e_MG','NONE':'Regional_NONE'};
const RS={'Rio de Janeiro':'Rio de Janeiro e Espírito Santo','Sul':'Paraná, Santa Catarina e Rio Grande do Sul','SPC':'São Paulo Capital e região metropolitana','SPI':'Interior de São Paulo','Centro Oeste + MG':'Centro Oeste e Minas Gerais','NONE':'Norte e Nordeste'};
const FBk=(DX.mat['Food Brasil']||{})['Food Service']||{t:0,rs:0,mc:0},FSk=DX.dep.find(d=>d.u=='Food Service'),DF=DX.dna['DNA Food'];
$('b-reg').innerHTML=DX.R.map(x=>card('Regional '+x.u,RS[x.u],'books/regionais/'+RF[x.u]+'.pptx',st(x))).join('')+card('Food Service','Food Brasil e indiretos DNA Food','books/regionais/Food_Service.pptx',[[nf(FSk.t)+' t',pc(pm(FSk))+' de MC'],['R$ '+nf(kg(FSk),2),'margem por kg'],[nf(FBk.t)+' t','da Food Brasil'],[nf(DF.t)+' t','DNA Food recebido']]);
$('b-ger').innerHTML=DX.G.map(x=>card('Gerência '+x.u,'Estrutura atual','books/gerencias/Gerencia_'+x.u.replace(/ /g,'_')+'.pptx',st(x),1)).join('')+card('Gerência Food Brasil','Estrutura atual','books/gerencias/Gerencia_Food_Brasil.pptx',[[nf(FBk.t)+' t',pc(pm(FBk))+' de MC'],['R$ '+nf(kg(FBk),2),'margem por kg'],['100%','vai para Food Service'],['R$ '+nf(kg(FSk),2),'R$/kg do Food Service']],1);
const msg=t=>$('b-msg').textContent=t;
let dl=null;(async()=>{try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){dl=null}})();
document.getElementById('tab-books').addEventListener('click',async e=>{const a=e.target.closest('a.dl');if(!a||!dl)return;e.preventDefault();if(a.getAttribute('aria-busy')=='true')return;
 const name=a.getAttribute('download');a.setAttribute('aria-busy','true');msg('Preparando '+name+'...');
 try{const f=a.dataset.f;window.__BK=window.__BK||{};if(!window.__BK[f])await new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src=f.replace(/\.pptx$/,'.js');sc.onload=ok;sc.onerror=()=>ko(new Error('arquivo não encontrado'));document.head.appendChild(sc)});const bin=atob(window.__BK[f]);const buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);await dl.save({filename:name,data:buf});msg('Arquivo pronto: '+name)}
 catch(err){msg('Não foi possível baixar '+name+(err&&err.message?': '+err.message:'.'))}finally{a.removeAttribute('aria-busy')}});
}
