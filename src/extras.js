/* Água, copiar ontem, favoritos, recentes, receitas, foto do prato, produtos,
   check-in, ciclagem, medidas do corpo, sequência e lembretes.
   Tudo é guardado na tabela "perfil" (id + dados), que já existe no Supabase. */
import {Capacitor} from '@capacitor/core';
import {LocalNotifications} from '@capacitor/local-notifications';
import {num,iso,shift,norm,buscar,checkin,sequencia,refeicaoAgora} from './core.js';
import * as S from './store.js';
import {log} from './log.js';

export function iniciarExtras(app){
  const {$,esc,folha,fechar,aviso}=app;
  const hoje=()=>iso(new Date());
  const linhas=prefixo=>S.lista('perfil').filter(x=>x.id.startsWith(prefixo));
  const um=id=>S.lista('perfil').find(x=>x.id===id)?.dados;
  const por100=i=>({nome:i.nome,kcal:i.kcal,p:i.proteina,c:i.carbo,g:i.gordura,fonte:'recente'});

  /* ---- base de produtos brasileiros (arquivo dentro do app) ---- */
  let lista=[],eans=new Map(),carga;
  const produto=([ean,nome,kcal,p,c,g])=>({id:'off-'+ean,ean,nome,kcal,p,c,g,fonte:'Open Food Facts'});
  const carregar=()=>carga||=fetch('produtos.json').then(r=>r.json()).then(d=>{
    lista=d.map(x=>[...x,norm(x[1])]);eans=new Map(lista.map(x=>[x[0],x]));log('produtos carregados',{n:d.length});
  }).catch(e=>log('sem base de produtos',e.message));
  const porEan=c=>{const x=eans.get(c.replace(/^0+/,''));return x&&produto(x.slice(0,6))};
  function produtos(q,n){
    const w=norm(q).split(/\s+/).filter(Boolean);
    if(!w.length||w.join('').length<3)return [];
    const out=[];
    for(const x of lista){if(w.every(p=>x[6].includes(p))){out.push(produto(x.slice(0,6)));if(out.length>=n)break}}
    return out;
  }

  const recentes=()=>{
    const vistos=new Set();
    return S.lista('refeicoes').sort((a,b)=>b.atualizado.localeCompare(a.atualizado)).filter(i=>!vistos.has(i.nome)&&vistos.add(i.nome)).slice(0,10).map(por100);
  };

  /* ---- favoritos, combos e copiar ontem ---- */
  const favoritar=(nome,itens)=>S.salvar('perfil',{id:'combo-'+S.uid(),dados:{nome,itens:itens.map(({nome,gramas,kcal,p,c,g})=>({nome,gramas,kcal,p,c,g}))}});
  const botoes=(refeicao,itens)=>{
    const ontem=app.doDia(shift(app.getDia(),-1)).some(i=>i.refeicao===refeicao);
    return (ontem?`<button class="mais" data-copiar="${esc(refeicao)}">copiar ontem</button>`:'')+(itens.length?`<button class="mais" data-salvar="${esc(refeicao)}">★ salvar combo</button>`:'');
  };
  function combos(){
    const l=linhas('combo-');
    folha(`<h2>Favoritos e combos</h2>${l.length?l.map(x=>`<div class="linha"><button class="item" data-usar="${esc(x.id)}"><span>${esc(x.dados.nome)}<small>${x.dados.itens.length} item(ns)</small></span><b>${Math.round(x.dados.itens.reduce((s,i)=>s+i.kcal*i.gramas/100,0))}</b></button><button class="tecla" data-tirar="${esc(x.id)}">✕</button></div>`).join(''):'<p class="nota">Salve uma refeição com "★ salvar combo" ou um alimento com "★ salvar como favorito".</p>'}`);
  }

  /* ---- receitas ---- */
  function receita(ing=[],nome='',porcoes=''){
    const total=ing.reduce((s,i)=>s+i.gramas,0),kcal=ing.reduce((s,i)=>s+i.kcal*i.gramas/100,0);
    folha(`<h2>Receita</h2><label>Nome<input id="rn" value="${esc(nome)}"></label>
      ${ing.map((i,n)=>`<div class="linha"><span>${esc(i.nome)}: ${i.gramas} g</span><button class="tecla" data-ri="${n}">✕</button></div>`).join('')}
      <label>Buscar ingrediente<input id="rq"></label><div id="rres" class="resultados"></div>
      <label>Rende quantas porções<input id="rp" type="number" inputmode="decimal" value="${esc(porcoes)}"></label>
      <label>Peso pronto em gramas (vazio = soma dos ingredientes)<input id="rg" type="number" inputmode="decimal"></label>
      <p class="nota">Total: ${Math.round(kcal)} kcal em ${total} g.</p><button class="tecla principal larga" id="rok">SALVAR RECEITA</button>`);
    const outra=novos=>receita(novos,$('rn').value,$('rp').value);
    $('folha').querySelectorAll('[data-ri]').forEach(b=>b.onclick=e=>{e.stopPropagation();outra(ing.filter((_,n)=>n!==+b.dataset.ri))});
    $('rq').oninput=()=>app.resultados($('rq').value,$('rres'),f=>{
      $('rres').innerHTML=`<p>${esc(f.nome)}</p><div class="linha"><input id="rig" type="number" inputmode="decimal" placeholder="gramas"><button class="tecla" id="riok">INCLUIR</button></div>`;
      $('riok').onclick=e=>{e.stopPropagation();const g=num($('rig').value);if(g)outra([...ing,{...f,gramas:g}])};
    });
    $('rok').onclick=()=>{
      const n=$('rn').value.trim(),peso=num($('rg').value)||total,rende=num($('rp').value)||1;
      if(!n||!ing.length)return aviso('Dê um nome e inclua ingredientes.');
      const v=k=>Math.round(ing.reduce((s,i)=>s+i[k]*i.gramas,0)/peso*10)/10,id='meu-'+S.uid();
      S.salvar('meus_alimentos',{id,nome:n,kcal:v('kcal'),proteina:v('p'),carbo:v('c'),gordura:v('g'),ean:null});
      S.salvar('perfil',{id:'porcao-'+id,dados:{g:peso/rende}});
      app.porcao({id,nome:n,kcal:v('kcal'),p:v('p'),c:v('c'),g:v('g'),fonte:'meu'});
    };
  }

  /* ---- foto do prato ---- */
  async function prato(arq){
    aviso('Olhando o prato…');
    try{
      const {r,motivo}=await S.ia({tipo:'prato',imagem:await app.reduzir(arq)});
      if(!r)return aviso('IA indisponível: '+motivo);
      const itens=(r.itens||[]).filter(i=>i.por100&&num(i.gramas));
      if(!itens.length)return aviso('Não reconheci comida na foto.');
      folha(`<h2>Confira o prato</h2><p class="nota">A foto só dá uma estimativa. Ajuste os gramas; zero não anota.</p>
        ${itens.map((i,n)=>`<label>${esc(i.nome)} (${Math.round(num(i.por100.kcal))} kcal/100 g)<input type="number" inputmode="decimal" id="pr${n}" value="${Math.round(num(i.gramas))}"></label>`).join('')}
        <button class="tecla principal larga" id="prok">ANOTAR</button>`);
      $('prok').onclick=()=>{
        itens.forEach((i,n)=>{const g=num($('pr'+n).value);if(g)app.anotar({nome:String(i.nome),kcal:num(i.por100.kcal),p:num(i.por100.p),c:num(i.por100.c),g:num(i.por100.g)},g,{d:hoje(),estimado:true})});
        fechar();aviso('Anotado.');
      };
    }catch(e){log('prato: erro',e);aviso('Não consegui analisar a foto.')}
  }

  /* ---- água e topo ---- */
  function topo(){
    const d=app.getDia(),ml=um('agua-'+d)?.ml||0,alvo=(app.metaBase()?.agua||2)*1000;
    $('agua').innerHTML=`<div class="linha"><h2>Água</h2><b>${ml} / ${Math.round(alvo)} ml</b></div><div class="linha"><button class="tecla" data-agua="-250">−250</button><button class="tecla" data-agua="250">+250 ml</button><button class="tecla principal" data-agua="500">+500 ml</button></div>`;
    const n=sequencia(S.lista('refeicoes').map(r=>r.dia),hoje());
    $('seq').textContent=n>1?n+' dias seguidos':'';
    $('qtd').textContent=(S.alimentos().length+lista.length).toLocaleString('pt-BR')+' alimentos para buscar';
    agendar();
  }

  /* ---- evolução: check-in, semanas e medidas do corpo ---- */
  function evolucao(){
    const form=um('perfil')?.form,m=app.metaBase(),c=checkin(S.lista('pesos'),form,m,hoje());
    const semanas=Array.from({length:8},(_,i)=>{
      const dias=Array.from({length:7},(_,j)=>shift(hoje(),-(7-i)*7+j+1)),k=dias.map(d=>app.soma(app.doDia(d)).kcal).filter(x=>x>0);
      return {dia:dias[0],kcal:k.length?k.reduce((a,b)=>a+b,0)/k.length:0};
    });
    const med=linhas('medidas-').sort((a,b)=>a.id.localeCompare(b.id)),P=med[0]?.dados,U=med.at(-1)?.dados;
    const linha=(n,k)=>U?.[k]?`<div class="linha"><span>${n}</span><b>${U[k]} cm${P[k]&&med.length>1?` (${U[k]-P[k]>0?'+':''}${Math.round((U[k]-P[k])*10)/10})`:''}</b></div>`:'';
    $('evolucao').innerHTML=`<section><h2>Check-in da semana</h2>${
      !c?'<p class="nota">Calcule sua meta no Perfil.</p>':c.falta?'<p class="nota">Preciso de 2 pesagens nesta semana e 2 na anterior.</p>':
      `<p>Peso médio: ${c.dif>0?'+':''}${c.dif} kg na semana.</p>${c.ajuste?`<button class="tecla principal larga" id="ajusta">MUDAR META PARA ${c.kcal} kcal (${c.ajuste>0?'+':''}${c.ajuste})</button>`:'<p class="nota">No ritmo. Meta mantida.</p>'}`}</section>
      <section><h2>Média por semana</h2>${app.barras(semanas.map(s=>s.dia),semanas.map(s=>s.kcal),m?.kcal,'Média de calorias por semana')}</section>
      <section><h2>Medidas do corpo</h2>${linha('Cintura','cintura')}${linha('Quadril','quadril')}${linha('Braço','braco')}
      <div class="dupla"><label>Cintura (cm)<input id="mcin" type="number" inputmode="decimal"></label><label>Quadril (cm)<input id="mqua" type="number" inputmode="decimal"></label><label>Braço (cm)<input id="mbra" type="number" inputmode="decimal"></label></div><button class="tecla larga" id="mok">SALVAR MEDIDAS</button></section>`;
    if($('ajusta'))$('ajusta').onclick=()=>{
      const ult=um('ajuste')?.dia;
      if(ult&&ult>shift(hoje(),-7))return aviso('Você já ajustou a meta nesta semana.');
      const p=um('perfil');
      S.salvar('perfil',{id:'ajuste',dados:{dia:hoje()}});
      S.salvar('perfil',{id:'perfil',dados:{...p,meta:{...p.meta,kcal:c.kcal,c:Math.max(0,p.meta.c+Math.round(c.ajuste/4))}}});
      aviso('Meta atualizada.');
    };
    $('mok').onclick=()=>{
      const d={cintura:num($('mcin').value),quadril:num($('mqua').value),braco:num($('mbra').value)};
      if(d.cintura||d.quadril||d.braco)S.salvar('perfil',{id:'medidas-'+hoje(),dados:{...um('medidas-'+hoje()),...Object.fromEntries(Object.entries(d).filter(([,v])=>v))}});
    };
  }

  /* ---- opções: refeições, ciclagem, lembretes ---- */
  const salvarConfig=m=>S.salvar('perfil',{id:'config',dados:{...app.config(),...m}});
  function opcoes(){
    const c=app.config();
    $('opcoes').innerHTML=`<h2>Ajustes</h2>
      <label>Refeições extras (separe por vírgula)<input id="orf" value="${esc((c.refeicoes||[]).join(', '))}" placeholder="pré-treino, ceia"></label>
      <p class="nota">Dias com mais calorias (a média da semana não muda):</p>
      <div class="marcas">${['dom','seg','ter','qua','qui','sex','sáb'].map((n,i)=>`<label><input type="checkbox" data-alto="${i}" ${c.diasAltos?.includes(i)?'checked':''}>${n}</label>`).join('')}</div>
      <label>Quanto a mais nesses dias<select id="opct">${[0,5,10,15,20].map(v=>`<option value="${v}" ${v===(c.extraPct||0)?'selected':''}>${v}%</option>`).join('')}</select></label>
      <div class="marcas"><label><input type="checkbox" id="olem" ${c.lembretes?'checked':''}>Lembrar se eu esquecer uma refeição de costume</label></div>
      <button class="tecla larga" id="ook">SALVAR AJUSTES</button>`;
    $('ook').onclick=async()=>{
      let lembretes=$('olem').checked;
      if(lembretes&&Capacitor.isNativePlatform()&&(await LocalNotifications.requestPermissions()).display!=='granted'){lembretes=false;aviso('Permita as notificações do app.')}
      else aviso('Ajustes salvos.');
      salvarConfig({refeicoes:$('orf').value.split(',').map(s=>s.trim().toLowerCase().slice(0,30)).filter(Boolean),
        diasAltos:[...document.querySelectorAll('[data-alto]:checked')].map(e=>+e.dataset.alto),extraPct:+$('opct').value,lembretes});
      opcoes();
    };
  }
  let timer;
  function agendar(){
    if(!Capacitor.isNativePlatform())return;
    clearTimeout(timer);
    timer=setTimeout(async()=>{
      try{
        const ids=Array.from({length:9},(_,i)=>({id:100+i}));
        await LocalNotifications.cancel({notifications:ids});
        if(!app.config().lembretes)return;
        const semana=Array.from({length:7},(_,i)=>app.doDia(shift(hoje(),-i-1))),avisos=[];
        [['café da manhã',10],['almoço',14],['jantar',21]].forEach(([r,h],n)=>{
          if(semana.filter(d=>d.some(i=>i.refeicao===r)).length<3)return;
          for(let d=0;d<3;d++){
            const quando=new Date();quando.setDate(quando.getDate()+d);quando.setHours(h,0,0,0);
            if(quando<=new Date()||(d===0&&app.doDia(hoje()).some(i=>i.refeicao===r)))continue;
            avisos.push({id:100+n*3+d,title:'Balança',body:`Faltou anotar: ${r}.`,schedule:{at:quando}});
          }
        });
        if(avisos.length)await LocalNotifications.schedule({notifications:avisos});
      }catch(e){log('lembretes: erro',e)}
    },1500);
  }

  /* ---- botões ---- */
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    const x=b.dataset;
    if(x.agua){const d=app.getDia();S.salvar('perfil',{id:'agua-'+d,dados:{ml:Math.max(0,(um('agua-'+d)?.ml||0)+ +x.agua)}})}
    if(x.copiar){
      app.doDia(shift(app.getDia(),-1)).filter(i=>i.refeicao===x.copiar).forEach(i=>app.anotar(por100(i),i.gramas,{d:app.getDia(),refeicao:x.copiar,estimado:i.estimado}));
      aviso('Copiado de ontem.');
    }
    if(x.salvar){favoritar(x.salvar+' de costume',app.doDia(app.getDia()).filter(i=>i.refeicao===x.salvar).map(i=>({...por100(i),gramas:i.gramas})));aviso('Combo salvo em COMIDAS > Favoritos.')}
    if(x.usar){
      const c=um(x.usar);
      c.itens.forEach(i=>app.anotar(i,i.gramas,{d:app.getDia(),refeicao:refeicaoAgora()}));
      fechar();aviso('Anotado: '+c.nome);
    }
    if(x.tirar){S.apagar('perfil',x.tirar);combos()}
  });
  $('combos').onclick=combos;
  $('receita').onclick=()=>receita();
  $('prato').onclick=()=>$('pratofile').click();
  $('pratofile').onchange=e=>{const a=e.target.files[0];e.target.value='';if(a)prato(a)};
  $('testaia').onclick=async()=>{
    aviso('Testando a IA…');
    const {r,motivo}=await S.ia({tipo:'refeicao',texto:'100 gramas de arroz',alimentos:'3|Arroz, tipo 1, cozido',agora:'almoço'});
    aviso(r?.itens?'IA funcionando.':'IA não funcionou: '+motivo);
  };

  return {carregar,porEan,produtos,recentes,favoritar,botoes,topo,evolucao,opcoes};
}
