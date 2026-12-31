import '@fontsource/vt323/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import './style.css';
import {log,textoDoLog,limparLog} from './log.js';
import {Share} from '@capacitor/share';
import {metaDoDia,MEDIDA,UNIDADE,norm,num,iso,shift,REFEICOES,refeicaoAgora,buscar,parseLocal,calcular} from './core.js';
import * as S from './store.js';
import {iniciarExtras} from './extras.js';
import {ouvir,falar,lerCodigo,botaoVoltar} from './native.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const hoje=()=>iso(new Date());
const br=d=>d.slice(8)+'/'+d.slice(5,7);
let dia=hoje(),aba='hoje',ultimos=[];

const metaBase=()=>S.dados.perfil.perfil?.dados?.meta;
const config=()=>S.lista('perfil').find(x=>x.id==='config')?.dados||{};
const meta=(d=dia)=>metaDoDia(metaBase(),config(),d);
const refeicoes=()=>[...new Set([...REFEICOES,...(config().refeicoes||[]),...S.lista('refeicoes').filter(r=>r.dia===dia).map(r=>r.refeicao)])];
const doDia=d=>S.lista('refeicoes').filter(r=>r.dia===d);
const soma=itens=>itens.reduce((t,i)=>{const k=i.gramas/100;t.kcal+=i.kcal*k;t.p+=i.proteina*k;t.c+=i.carbo*k;t.g+=i.gordura*k;return t},{kcal:0,p:0,c:0,g:0});
function anotar(f,gramas,{d=dia,refeicao,estimado=false}={}){
  const id=S.uid();
  S.salvar('refeicoes',{id,dia:d,refeicao:refeicao||refeicaoAgora(),nome:f.nome,gramas:Math.round(gramas),kcal:f.kcal,proteina:f.p,carbo:f.c,gordura:f.g,estimado});
  log('anotado',{nome:f.nome,g:Math.round(gramas),dia:d});
  return id;
}
const guardarAlimento=(f,ean)=>{
  const igual=S.lista('meus_alimentos').find(a=>ean&&a.ean===ean);
  log('alimento guardado',{nome:f.nome,kcal100:f.kcal,ean});
  S.salvar('meus_alimentos',{id:igual?.id||'meu-'+S.uid(),nome:f.nome,kcal:f.kcal,proteina:f.p,carbo:f.c,gordura:f.g,ean:ean||null});
};

/* ---------- visor ---------- */
const segmentos=f=>Array.from({length:24},(_,i)=>`<i class="${i<Math.round(Math.min(f,1)*24)?'on':''}"></i>`).join('');
function visor(){
  const t=soma(doDia(dia)),m=meta();
  $('rotdia').textContent=dia===hoje()?'HOJE '+br(dia):br(dia);
  $('prox').disabled=dia>=hoje();
  $('kcal').textContent=Math.round(t.kcal);
  $('resta').innerHTML=m?(t.kcal<=m.kcal?`RESTAM<br><b>${Math.round(m.kcal-t.kcal)}</b>`:`PASSOU<br><b>${Math.round(t.kcal-m.kcal)}</b>`):'KCAL';
  $('barra').innerHTML=segmentos(m?t.kcal/m.kcal:0);
  $('macros').innerHTML=[['PROT',t.p,m?.p],['CARB',t.c,m?.c],['GORD',t.g,m?.g]].map(([n,v,a])=>`<div><span>${n}</span><b>${Math.round(v)}${a?'/'+a:''}g</b><div class="seg">${segmentos(a?v/a:0)}</div></div>`).join('');
}
/* ---------- hoje ---------- */
function telaHoje(){
  const itens=doDia(dia);
  $('refeicoes').innerHTML=(meta()?'':'<button class="tecla larga" data-ir="perfil">Calcule sua meta primeiro ▶</button>')+
  refeicoes().map(r=>{const g=itens.filter(i=>i.refeicao===r);return `<section><div class="linha"><h2>${esc(r)}</h2><b>${Math.round(soma(g).kcal)} kcal</b></div>`+
    g.map(i=>`<button class="item" data-item="${esc(i.id)}"><span>${esc(i.nome)}<small>${+i.gramas} g${i.estimado?' · estimado':''}</small></span><b>${Math.round(i.kcal*i.gramas/100)}</b></button>`).join('')+
    `<div class="linha"><button class="mais" data-add="${esc(r)}">+ adicionar</button>${extras.botoes(r,g)}</div></section>`}).join('');
}
/* ---------- folha (janela de baixo) ---------- */
function folha(html){$('folha').innerHTML=`<div class="cartao"><button class="tecla fechar" data-fechar aria-label="Fechar">✕</button>${html}</div>`;$('folha').hidden=false}
function fechar(){if($('folha').hidden)return false;$('folha').hidden=true;return true}
const aviso=t=>{log('aviso',t);$('aviso').textContent=t;$('aviso').hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>$('aviso').hidden=true,3500)};
const opcoes=atual=>refeicoes().map(r=>`<option ${r===atual?'selected':''}>${r}</option>`).join('');

function medidas(f){
  const propria=S.lista('perfil').find(x=>x.id==='porcao-'+f.id)?.dados.g;
  const primeira=norm(f.nome).split(/[^a-z]+/)[0],un=UNIDADE[primeira];
  const nomes={'colher sopa':'colher de sopa','colher cha':'colher de chá','xicara':'xícara','copo':'copo','concha':'concha','escumadeira':'escumadeira','fatia':'fatia','scoop':'scoop','file':'filé'};
  return [...(propria?[['minha porção ('+Math.round(propria)+' g)',propria]]:[]),['g ou ml',1],...(un?[['unidade ('+un+' g)',un]]:[]),...Object.entries(nomes).map(([k,n])=>[n+' ('+MEDIDA[k]+' g)',MEDIDA[k]])];
}
function porcao(f,{refeicao,ean,novo}={}){
  folha(`<h2>${novo?'Produto encontrado':esc(f.nome)}</h2>
  ${novo?`<label>Nome<input id="pnome" value="${esc(f.nome)}"></label>`:''}
  <p class="nota">Em 100 g: ${Math.round(f.kcal)} kcal · P ${+f.p} · C ${+f.c} · G ${+f.g}${novo?'. Confira com o rótulo.':''}</p>
  <div class="dupla"><label>Quantidade<input id="pg" type="number" inputmode="decimal" placeholder="ex.: 100"></label><label>Medida<select id="pm">${medidas(f).map(([n,g])=>`<option value="${g}">${esc(n)}</option>`).join('')}</select></label></div>
  <label>Refeição<select id="pr">${opcoes(refeicao||refeicaoAgora())}</select></label>
  <button class="tecla principal larga" id="pok">ANOTAR</button>
  ${novo?'<button class="tecla larga" id="pguardar">SÓ GUARDAR NA BASE</button>':''}
  <button class="tecla larga" id="pcorrigir">CORRIGIR CALORIAS E NUTRIENTES</button>
  <button class="tecla larga" id="pfav">★ SALVAR COMO FAVORITO</button>
  <button class="tecla larga" id="pporcao">ESTA QUANTIDADE É A MINHA PORÇÃO</button>`);
  const gramas=()=>num($('pg').value)*+$('pm').value;
  $('pfav').onclick=()=>{const g=gramas()||100;extras.favoritar(nomeAtual(),[{...f,nome:nomeAtual(),gramas:g}]);aviso('Salvo nos favoritos.')};
  $('pporcao').onclick=()=>{const g=gramas();if(!g||!f.id)return aviso('Digite a quantidade primeiro.');S.salvar('perfil',{id:'porcao-'+f.id,dados:{g}});aviso('Porção guardada: '+Math.round(g)+' g.')};
  const nomeAtual=()=>$('pnome')?.value.trim()||f.nome;
  if($('pguardar'))$('pguardar').onclick=()=>{guardarAlimento({...f,nome:nomeAtual()},ean);fechar();aviso('Guardado na sua base.')};
  $('pcorrigir').onclick=()=>cadastro(ean||f.ean||'',nomeAtual(),f);
  $('pok').onclick=()=>{
    const g=gramas();if(!g)return $('pg').focus();
    const final={...f,nome:$('pnome')?.value.trim()||f.nome};
    if(novo)guardarAlimento(final,ean);
    anotar(final,g,{refeicao:$('pr').value});fechar();aviso('Anotado.');
  };
}
function editar(id){
  const i=S.dados.refeicoes[id];if(!i)return;
  folha(`<h2>${esc(i.nome)}</h2><label>Gramas<input id="eg" type="number" inputmode="decimal" value="${+i.gramas}"></label>
  <label>Refeição<select id="er">${opcoes(i.refeicao)}</select></label>
  <button class="tecla principal larga" id="eok">SALVAR</button><button class="tecla larga" id="edel">APAGAR</button>`);
  $('eok').onclick=()=>{const g=num($('eg').value);if(g){S.salvar('refeicoes',{...i,gramas:g,refeicao:$('er').value,estimado:false});fechar()}};
  $('edel').onclick=()=>{S.apagar('refeicoes',id);fechar()};
}
function procurar(refeicao){
  folha(`<h2>Adicionar em ${refeicao||'refeição'}</h2><input id="fq" placeholder="buscar alimento"><div id="fres" class="resultados"></div>`);
  $('fq').oninput=()=>resultados($('fq').value,$('fres'),f=>porcao(f,{refeicao}));
  $('fq').focus();
}
function resultados(q,alvo,escolher){
  const rec=q.trim()?[]:extras.recentes();
  const l=q.trim()?[...buscar(q,S.alimentos(),25),...extras.produtos(q,25)]:[...rec,...S.alimentos().filter(a=>a.fonte==='meu').slice(0,15)];
  alvo.innerHTML=l.length?l.map((f,n)=>`<button class="item" data-n="${n}"><span>${esc(f.nome)}<small>${esc(f.fonte)}</small></span><b>${Math.round(f.kcal)}</b></button>`).join(''):`<p class="nota">${q.trim()?'Nada encontrado. Cadastre um alimento novo.':'Digite para buscar. O que você comer aparece aqui depois.'}</p>`;
  alvo.onclick=e=>{const b=e.target.closest('[data-n]');if(b)escolher(l[b.dataset.n])};
}
function cadastro(ean='',nome='',atual=null){
  folha(`<h2>${atual?'Corrigir alimento':'Alimento novo'}</h2><label>Nome<input id="cn" value="${esc(nome)}"></label>
  <label>Os valores abaixo são por<select id="cbase"><option value="100">100 g ou ml</option><option value="1">1 g ou ml (ex.: 3,5 kcal por grama)</option><option value="x">uma porção (informe o tamanho)</option></select></label>
  <label id="ctamr" hidden>Tamanho da porção (g ou ml)<input id="ctam" type="number" inputmode="decimal"></label>
  <div class="dupla"><label>kcal<input id="ck" type="number" inputmode="decimal" value="${atual?atual.kcal:''}"></label><label>Proteína (g)<input id="cp" type="number" inputmode="decimal" value="${atual?atual.p:''}"></label><label>Carbo (g)<input id="cc" type="number" inputmode="decimal" value="${atual?atual.c:''}"></label><label>Gordura (g)<input id="cg" type="number" inputmode="decimal" value="${atual?atual.g:''}"></label></div>
  <p class="nota">Só o nome e as kcal são obrigatórios.</p>
  <label>Código de barras<input id="ce" inputmode="numeric" value="${esc(ean)}"></label>
  <button class="tecla larga" id="cfoto">LER RÓTULO COM A CÂMERA (IA)</button><input type="file" id="cfile" accept="image/*" capture="environment" hidden>
  <button class="tecla principal larga" id="cok">SÓ GUARDAR NA BASE</button>
  <button class="tecla larga" id="cusar">GUARDAR E ANOTAR QUANTO COMI</button>`);
  $('cbase').onchange=()=>$('ctamr').hidden=$('cbase').value!=='x';
  const guardar=()=>{
    const base=$('cbase').value==='x'?num($('ctam').value):+$('cbase').value,nomeF=$('cn').value.trim();
    if(!nomeF||$('ck').value.trim()===''||!base){aviso('Preencha o nome, as kcal e o tamanho da porção.');return null}
    const por100=id=>Math.round(num($(id).value)*100/base*10)/10;
    const f={nome:nomeF,kcal:por100('ck'),p:por100('cp'),c:por100('cc'),g:por100('cg'),fonte:'meu'};
    if(f.kcal>950){aviso('Deu mais de 950 kcal por 100 g. Confira a base escolhida.');return null}
    guardarAlimento(f,$('ce').value.replace(/\D/g,''));return f;
  };
  $('cok').onclick=()=>{if(guardar()){fechar();aviso('Guardado na sua base.')}};
  $('cusar').onclick=()=>{const f=guardar();if(f)porcao(f)};
  $('cfoto').onclick=()=>$('cfile').click();
  $('cfile').onchange=async e=>{
    const arq=e.target.files[0];if(!arq)return;aviso('Lendo o rótulo…');
    try{
      const {r,motivo}=await S.ia({tipo:'rotulo',imagem:await reduzir(arq)});
      if(!r)return aviso('IA indisponível: '+motivo);
      if(!r.legivel||!$('cn'))return aviso('Não consegui ler. Tente outra foto.');
      $('cbase').value='100';$('ctamr').hidden=true;
      if(!$('cn').value)$('cn').value=r.nome||'';
      [['ck','kcal'],['cp','p'],['cc','c'],['cg','g']].forEach(([i,k])=>$(i).value=r[k]??'');
      aviso('Confira os valores antes de guardar.');
    }catch(err){log('rótulo: erro',err);aviso('A IA falhou. Preencha à mão.')}
  };
}
async function reduzir(arq){
  const img=await createImageBitmap(arq),k=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement('canvas');
  c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',.85).split(',')[1];
}

/* ---------- código de barras ---------- */
async function porCodigo(cod){
  log('código lido',cod);
  await extras.carregar();
  const meu=S.alimentos().find(a=>a.ean&&a.ean.replace(/^0+/,'')===cod.replace(/^0+/,''))||extras.porEan(cod);
  log(meu?'código: está na base':'código: consultando Open Food Facts');
  if(meu)return porcao(meu);
  aviso('Procurando '+cod+'…');
  try{
    const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${cod}.json?fields=product_name,product_name_pt,brands,nutriments`,{signal:AbortSignal.timeout(10000)});
    const p=(await r.json()).product,n=p?.nutriments;
    const kcal=n&&(n['energy-kcal_100g']??(n.energy_100g!=null?n.energy_100g/4.184:null));
    if(kcal!=null){
      const nome=[p.product_name_pt||p.product_name||'Produto',p.brands?.split(',')[0]].filter(Boolean).join(' - ');
      return porcao({nome,kcal:Math.round(kcal),p:num(n.proteins_100g),c:num(n.carbohydrates_100g),g:num(n.fat_100g),fonte:'Open Food Facts'},{ean:cod,novo:true});
    }
    aviso('Produto não encontrado. Fotografe o rótulo uma vez e ele fica salvo.');
  }catch(e){log('Open Food Facts: erro',e);aviso('Sem resposta da base de produtos. Você pode cadastrar.')}
  cadastro(cod);
}
async function escanear(){
  try{const c=await lerCodigo(aviso);if(c)porCodigo(c)}
  catch(e){log('leitor: erro',e);if(!/cancel/i.test(e.message))aviso(e.message)}
}

/* ---------- conversa ---------- */
function balao(quem,texto){const d=document.createElement('div');d.className='balao '+quem;d.textContent=texto;$('conversa').append(d);d.scrollIntoView({block:'end'});return d}
let ocupado=false;
async function conversar(texto,porVoz){
  texto=texto.trim();if(!texto||ocupado)return;
  ocupado=true;log(porVoz?'ouvi':'escrito',texto);balao('eu',texto);const resp=balao('app','…');
  let fala;
  try{fala=await responder(texto);log('resposta',fala)}catch(e){log('conversa: erro',e);fala='Algo deu errado. Tente de novo.'}
  resp.textContent=fala;resp.scrollIntoView({block:'end'});ocupado=false;
  if(porVoz&&$('emvoz').checked)falar(fala);
}
function situacao(){
  const t=soma(doDia(hoje())),m=meta();
  if(!m)return `Hoje você anotou ${Math.round(t.kcal)} calorias. Calcule sua meta na aba Perfil.`;
  const r=Math.round(m.kcal-t.kcal);
  return `${Math.round(t.kcal)} de ${m.kcal} calorias. ${r>=0?'Restam '+r:'Passou '+-r}. Proteína: ${Math.round(t.p)} de ${m.p} gramas.`;
}
async function responder(texto){
  if(/^(apaga|apagar|desfaz|desfazer|remove)/i.test(texto)){
    if(!ultimos.length)return 'Não há nada recente para apagar.';
    ultimos.forEach(id=>S.apagar('refeicoes',id));ultimos=[];return 'Apaguei o último registro.';
  }
  if(/quanto|quantas|falta|resta/i.test(texto)&&!/com[ie]|tomei|bebi|almocei|jantei/i.test(texto))return situacao();
  const foods=S.alimentos();let r=null,semIA='';
  try{({r=null,motivo:semIA=''}=await S.ia({tipo:'refeicao',texto,alimentos:foods.map(f=>f.id+'|'+f.nome).join('\n'),agora:refeicaoAgora()}))}catch(e){log('IA: erro',e);semIA='sem conexão'}
  const itens=r?.itens?r.itens.map(i=>{
    let a=foods.find(f=>f.id===String(i.id)),estimado=!!i.estimado;
    if(!a&&i.por100){a={nome:String(i.nome),kcal:num(i.por100.kcal),p:num(i.por100.p),c:num(i.por100.c),g:num(i.por100.g)};estimado=true}
    return {alimento:a,nome:i.nome,gramas:num(i.gramas),estimado,refeicao:REFEICOES.includes(i.refeicao)?i.refeicao:null,dias:Math.min(0,Math.round(+i.dia||0))};
  }):parseLocal(texto,foods);
  const ontem=!r&&/\bontem\b/i.test(texto);
  const dita=REFEICOES.find((x,n)=>[/caf[ée] da manh/i,/almo[cç]/i,/lanch/i,/jant/i][n].test(texto));
  const feitos=[],falta=[];ultimos=[];
  for(const i of itens){
    if(!i.alimento||!i.gramas){log('não anotado',{nome:i.nome,achou:i.alimento?.nome||null});falta.push(i.alimento?`quantos gramas de ${i.nome}`:`o que é "${i.nome}"`);continue}
    const d=shift(hoje(),i.dias??(ontem?-1:0));
    ultimos.push(anotar(i.alimento,i.gramas,{d,refeicao:i.refeicao||dita,estimado:i.estimado}));
    feitos.push(`${Math.round(i.gramas)} g de ${i.alimento.nome}: ${Math.round(i.alimento.kcal*i.gramas/100)} kcal${i.estimado?' (estimado)':''}`);
  }
  if(!feitos.length&&!falta.length)return r?.resposta||'Não entendi. Diga, por exemplo: 150 gramas de arroz e 2 ovos.'+(semIA?' (Sem IA: '+semIA+'.)':'');
  return [feitos.length?'Anotei:\n'+feitos.join('\n'):'',falta.length?'Não anotei. Preciso saber '+falta.join('; ')+'.':'',feitos.length?situacao():'',semIA?'(Sem IA: '+semIA+'. Usei a busca simples, confira.)':''].filter(Boolean).join('\n');
}

/* ---------- gráficos ---------- */
function barras(dias,valores,linha,rotulo){
  const W=340,H=150,max=Math.max(linha||0,...valores,1)*1.12,l=W/dias.length,y=v=>H-v/max*H;
  return `<svg viewBox="0 -16 ${W} ${H+36}" role="img" aria-label="${rotulo}">`+valores.map((v,i)=>`<rect class="${linha&&v>linha?'alto':''}" x="${i*l+l*.12}" y="${y(v)}" width="${l*.76}" height="${H-y(v)}"/>`).join('')+
  `<line class="eixo" x1="0" x2="${W}" y1="${H}" y2="${H}"/>${linha?`<line class="alvo" x1="0" x2="${W}" y1="${y(linha)}" y2="${y(linha)}"/><text x="${W}" y="${y(linha)-4}" text-anchor="end">meta ${linha}</text>`:''}<text x="0" y="${H+16}">${br(dias[0])}</text><text x="${W}" y="${H+16}" text-anchor="end">${br(dias.at(-1))}</text></svg>`;
}
function telaGraficos(){
  extras.evolucao();
  const n=+$('periodo').value,dias=Array.from({length:n},(_,i)=>shift(hoje(),i-n+1)),t=dias.map(d=>soma(doDia(d))),m=metaBase();
  const com=t.filter(x=>x.kcal>0),media=k=>com.length?Math.round(com.reduce((s,x)=>s+x[k],0)/com.length):0;
  const pesos=S.lista('pesos').filter(p=>p.dia>=dias[0]).sort((a,b)=>a.dia.localeCompare(b.dia));
  let peso='<p class="nota">Salve seu peso para ver a evolução.</p>';
  if(pesos.length){
    const v=pesos.map(p=>+p.kg),lo=Math.min(...v)-1,hi=Math.max(...v)+1,x=d=>8+dias.indexOf(d)/(n-1)*324,y=k=>110-(k-lo)/(hi-lo)*100;
    peso=`<svg viewBox="0 0 340 140" role="img" aria-label="Peso"><polyline points="${pesos.map(p=>x(p.dia)+','+y(+p.kg)).join(' ')}"/>${pesos.map(p=>`<rect class="alto" x="${x(p.dia)-4}" y="${y(+p.kg)-4}" width="8" height="8"/>`).join('')}<text x="0" y="135">início ${v[0]} kg</text><text x="340" y="135" text-anchor="end">agora ${v.at(-1)} kg</text></svg>`;
  }
  $('graficos').innerHTML=`<section><h2>Médias</h2><p class="nota">${com.length} de ${n} dias com registro.</p><div class="numeros"><div><b>${media('kcal')}</b>kcal</div><div><b>${media('p')}g</b>prot.</div><div><b>${media('c')}g</b>carbo</div><div><b>${media('g')}g</b>gord.</div></div></section>
  <section><h2>Calorias por dia</h2>${barras(dias,t.map(x=>x.kcal),m?.kcal,'Calorias por dia')}</section>
  <section><h2>Proteína por dia (g)</h2>${barras(dias,t.map(x=>x.p),m?.p,'Proteína por dia')}</section>
  <section><h2>Peso</h2>${peso}<div class="linha"><input id="peso" type="number" inputmode="decimal" placeholder="peso de hoje (kg)"><button class="tecla" id="salvapeso">SALVAR</button></div></section>`;
  $('salvapeso').onclick=()=>{const kg=num($('peso').value);if(kg)S.salvar('pesos',{id:hoje(),dia:hoje(),kg})};
}
/* ---------- alimentos ---------- */
const telaAlimentos=()=>resultados($('q').value,$('res'),f=>porcao(f));
/* ---------- perfil ---------- */
const CAMPOS=['sexo','idade','kg','cm','atividade','plano'];
function preencher(){const f=S.dados.perfil.perfil?.dados?.form;if(f)CAMPOS.forEach(k=>$(k).value=f[k]??'')}
function mostrarMeta(){
  const m=metaBase();
  $('resultado').innerHTML=m?`<div class="lcd"><b class="grande">${+m.kcal}</b> kcal/dia<br>PROTEÍNA ${+m.p} g<br>CARBOIDRATO ${+m.c} g<br>GORDURA ${+m.g} g<br>GASTO DIÁRIO ${+m.gasto}<br>METABOLISMO BASAL ${+m.tmb}<br>IMC ${+m.imc} · ÁGUA ${+m.agua} L</div>${m.nota?`<p class="nota">${esc(m.nota)}</p>`:''}`:'';
}
async function conta(){
  const u=await S.usuario();
  $('conta').innerHTML=!S.nuvem?'<p class="nota">Nuvem não configurada. Seus dados ficam só neste celular. Veja o LEIA-ME.</p>':
  u?`<p class="nota">Conectado: ${esc(u.email)}</p><button class="tecla larga" id="sinc">SINCRONIZAR AGORA</button><button class="tecla larga" id="sair">SAIR</button>`:
  '<label>E-mail<input id="email" type="email"></label><label>Senha (6 ou mais)<input id="senha" type="password"></label><button class="tecla principal larga" id="login">ENTRAR</button><button class="tecla larga" id="criar">CRIAR CONTA</button>';
  let indo=false;
  const tentar=async(fn,ok)=>{if(indo)return;indo=true;try{await fn();aviso(ok);preencher();mostrarMeta();conta()}catch(e){aviso(e.message)}indo=false};
  if($('login'))$('login').onclick=()=>tentar(()=>S.entrar($('email').value.trim(),$('senha').value),'Conectado.');
  if($('criar'))$('criar').onclick=()=>tentar(()=>S.entrar($('email').value.trim(),$('senha').value,true),'Conta criada.');
  if($('sinc'))$('sinc').onclick=()=>tentar(()=>S.sincronizar(),'Sincronizado.');
  if($('sair'))$('sair').onclick=()=>tentar(()=>S.sair(),'Você saiu.');
}

/* ---------- registro ---------- */
function verLog(){
  folha(`<h2>Registro</h2><p class="nota">Tem o que você falou e comeu. Não tem senha nem e-mail.</p>
  <textarea id="ltxt" readonly></textarea>
  <button class="tecla principal larga" id="lshare">ENVIAR / COMPARTILHAR</button>
  <button class="tecla larga" id="lcopia">COPIAR TUDO</button>
  <button class="tecla larga" id="llimpa">LIMPAR</button>`);
  const t=$('ltxt');t.value=textoDoLog();t.scrollTop=t.scrollHeight;
  $('lshare').onclick=async()=>{try{await Share.share({title:'Registro da Balança',text:textoDoLog()})}catch(e){if(!/cancel/i.test(e.message))aviso('Não deu para compartilhar. Use COPIAR.')}};
  $('lcopia').onclick=async()=>{try{await navigator.clipboard.writeText(textoDoLog());aviso('Copiado.')}catch{t.select();document.execCommand('copy');aviso('Copiado.')}};
  $('llimpa').onclick=()=>{limparLog();t.value=textoDoLog()};
}

/* ---------- geral ---------- */
function desenhar(){visor();extras.topo();if(aba==='hoje')telaHoje();if(aba==='graficos')telaGraficos();if(aba==='alimentos')telaAlimentos()}
function ir(t){
  aba=t;document.querySelectorAll('[data-tela]').forEach(e=>e.hidden=e.dataset.tela!==t);
  document.querySelectorAll('nav [data-ir]').forEach(e=>e.setAttribute('aria-selected',e.dataset.ir===t));
  $('visor').hidden=!(t==='hoje'||t==='falar');$('visor').classList.toggle('curto',t==='falar');
  if(t==='perfil'){preencher();mostrarMeta();conta();extras.opcoes()}
  desenhar();scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(e.target.id==='folha'||b?.hasAttribute('data-fechar'))return fechar();
  if(!b)return;
  if(b.dataset.ir)ir(b.dataset.ir);
  if(b.dataset.item)editar(b.dataset.item);
  if(b.dataset.add)procurar(b.dataset.add);
  if(b.hasAttribute('data-codigo'))escanear();
});
$('ant').onclick=()=>{dia=shift(dia,-1);desenhar()};
$('prox').onclick=()=>{dia=shift(dia,1);desenhar()};
$('mic').onclick=async()=>{dia=hoje();log('microfone: tocado');try{const t=await ouvir();if(t)conversar(t,true)}catch(e){log('microfone: erro',e);if(!/cancel|^0$|no match/i.test(e.message))aviso(e.message)}};
$('envio').onsubmit=e=>{e.preventDefault();const t=$('texto').value;$('texto').value='';dia=hoje();conversar(t)};
$('q').oninput=telaAlimentos;
$('novo').onclick=()=>cadastro();
$('periodo').onchange=telaGraficos;
$('calc').onclick=()=>{
  const form=Object.fromEntries(CAMPOS.map(k=>[k,$(k).value])),m=calcular(form);
  if(!m)return aviso('Confira idade, peso e altura.');
  S.salvar('perfil',{id:'perfil',dados:{form,meta:m}});
  S.salvar('pesos',{id:hoje(),dia:hoje(),kg:num(form.kg)});mostrarMeta();
};
$('verlog').onclick=verLog;
log('app aberto',{nuvem:!!S.nuvem});
const extras=iniciarExtras({$,esc,folha,fechar,aviso,anotar,porcao,resultados,barras,reduzir,refeicoes,config,metaBase,doDia,soma,desenhar,mostrarMeta,getDia:()=>dia});
botaoVoltar(()=>fechar()||(aba!=='hoje'&&(ir('hoje'),true)));
S.observar(desenhar);
extras.carregar().then(desenhar);
ir('hoje');
S.sincronizar().catch(()=>aviso('Não sincronizou. Seus dados continuam no celular.'));
addEventListener('online',()=>S.sincronizar().catch(()=>{}));
