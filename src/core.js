import TACO from './taco.json';

export const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const num=v=>{const n=parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)&&n>0?n:0};
export const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export const shift=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
export const REFEICOES=['café da manhã','almoço','lanche','jantar'];
export const refeicaoAgora=(h=new Date().getHours())=>REFEICOES[h<11?0:h<15?1:h<18?2:3];

const alimento=([id,nome,kcal,p,c,g],fonte)=>({id:String(id),nome,kcal,p,c,g,fonte});
export const BASE=[
  ...TACO.map(r=>alimento(r,'TACO')),
  ...[['x1','Leite, de vaca, integral, líquido',61,3.2,4.7,3.3],['x2','Leite, de vaca, desnatado, líquido',35,3.4,4.9,0.2],['x3','Whey protein, pó (média)',400,78,9,6],
    ['x4','Chá de camomila, sem açúcar',1,0,0.2,0],['x5','Chá mate, pronto, sem açúcar',1,0,0.2,0],['x6','Chá (hortelã, cidreira, verde etc.), sem açúcar',1,0,0.2,0],
    ['x7','Café coado, sem açúcar',4,0.3,0.6,0],['x8','Refrigerante de cola',42,0,10.6,0],['x9','Refrigerante zero',0,0,0,0],['x10','Água',0,0,0,0],['x11','Açúcar refinado',387,0,99.6,0]].map(r=>alimento(r,'aproximado'))
];

const COMUM={arroz:'Arroz, tipo 1, cozido',feijao:'Feijão, carioca, cozido',frango:'Frango, peito, sem pele, grelhado','frango grelhado':'Frango, peito, sem pele, grelhado',ovo:'Ovo, de galinha, inteiro, cozido/10minutos',pao:'Pão, trigo, francês','pao frances':'Pão, trigo, francês',banana:'Banana, prata, crua',leite:'Leite, de vaca, integral, líquido',
  cafe:'Café coado, sem açúcar',cha:'Chá (hortelã, cidreira, verde etc.), sem açúcar','cha camomila':'Chá de camomila, sem açúcar','cha mate':'Chá mate, pronto, sem açúcar',mate:'Chá mate, pronto, sem açúcar',agua:'Água',acucar:'Açúcar refinado','refrigerante zero':'Refrigerante zero',refrigerante:'Refrigerante de cola','coca cola':'Refrigerante de cola'};
export const UNIDADE={ovo:50,banana:80,pao:50,'pao frances':50,maca:130,laranja:140};
/* gramas (ou ml) de cada medida caseira; são aproximações */
export const MEDIDA={'xicara':200,'xicara cha':200,'xicara cafe':50,'copo':200,'copo americano':190,'caneca':300,'lata':350,'garrafa':500,'gole':30,
  'colher':15,'colher sopa':15,'colher sobremesa':10,'colher cha':5,'colher cafe':2.5,'concha':140,'escumadeira':90,'fatia':25,'prato':350,'scoop':30,'dose':30,'file':120,'punhado':30,'pedaco':50};
const BEBIDA=/^(cha|mate|cafe|agua|suco|leite|refrigerante|coca)\b/;
const PLURAL={paes:'pao',franceses:'frances',frances:'frances',acucar:'acucar'};
const singular=w=>PLURAL[w]??(w.length>3?w.replace(/s$/,''):w);
const palavras=q=>norm(q).split(/[^a-z0-9]+/).filter(x=>x.length>1&&!['de','do','da','com','sem'].includes(x)).map(singular);

export function buscar(q,foods,n=20){
  const w=palavras(q);
  if(!w.length)return [];
  return foods.map(f=>{const t=norm(f.nome),tp=t.split(/[^a-z0-9]+/);
      const ok=w.every(x=>tp.some(y=>y.startsWith(x)));
      if(!ok)return [0,f];
      const comum=COMUM[w.join(' ')]===f.nome?500:0;
      return [comum+(f.fonte==='meu'?200:0)+100-t.length/10+(t.startsWith(w[0])?50:0),f]})
    .filter(a=>a[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,n).map(a=>a[1]);
}

const N={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6,meio:.5,meia:.5};
const NUM='\\d+(?:[.,]\\d+)?|um|uma|dois|duas|tres|quatro|cinco|seis|meio|meia';
const MED='(xicara(?: de (?:cha|cafe)(?= de (?:acucar|leite|arroz|feijao|farinha|aveia)))?|copo(?: americano)?|caneca|lata|garrafa|gole|colher(?:es)?(?: de (?:sopa|sobremesa|cha|cafe))?|concha|escumadeira|fatia|prato|scoop|dose|file|punhado|pedaco|unidade)s?';

/* usado sem IA: entende "150g de arroz", "2 ovos", "meia xícara de chá de camomila" */
export function parseLocal(texto,foods){
  const partes=texto.split(/(?<!\d),|,(?!\d)|;|\n|\+|\.\s|\se\s(?!mei[oa])/i)
    .map(s=>norm(s).replace(/^\s*((hoje|ontem|agora)\s+)?(eu )?(comi|almocei|jantei|tomei|bebi|lanchei)\s+/,'').replace(/\bda marca\b.*$/,'').replace(/\b(do |da )?(mat+e )?leao\b/,'').replace(/\.$/,'').trim())
    .filter(s=>s&&!/^(do|da)( mate| matte)?$/.test(s)&&!/^(mat+e leao|do mat+e)$/.test(s));
  const itens=partes.map(parte=>{
    let resto=parte,g=0,estimado=false,qt=0;
    const pouco=/^(um |uma )?(pouco|pouquinho) (de |do |da )?/.exec(resto);
    if(pouco)resto=resto.slice(pouco[0].length);
    let m=resto.match(/(\d+(?:[.,]\d+)?)\s*(kg|quilos?|gramas?|g|ml|litros?|l)\b\s*(?:de\s+)?/);
    if(m){g=num(m[1])*(/^(kg|quilo|l$|litro)/.test(m[2])?1000:1);resto=resto.replace(m[0],' ')}
    else{
      m=resto.match(new RegExp('^('+NUM+')\\s+'));
      if(m){qt=N[m[1]]??num(m[1]);resto=resto.slice(m[0].length)}
      const med=resto.match(new RegExp('^'+MED+'(\\s+e\\s+mei[ao])?\\s+(?:de\\s+|do\\s+|da\\s+)?'));
      if(med){
        const chave=med[1].replace(/colheres/,'colher').replace(/ de /,' ');
        const tam=MEDIDA[chave]??MEDIDA[chave.split(' ')[0]];
        if(tam){g=tam*((qt||1)+(med[2]?.5:0));estimado=true}
        resto=resto.slice(med[0].length);
      }
    }
    const nome=resto.replace(/\s+de\s*$/,'').trim()||parte, chave=palavras(nome).join(' ');
    const f=(COMUM[chave]&&foods.find(x=>x.nome===COMUM[chave]))||buscar(nome,foods,1)[0]||null;
    if(!g&&UNIDADE[chave]){g=UNIDADE[chave]*(qt||1);estimado=true}
    if(!g&&BEBIDA.test(chave)){g=pouco?100:200*(qt||1);estimado=true}
    return {alimento:f,nome,chave,gramas:g,estimado,vago:!!pouco};
  });
  /* "tomei um pouco de chá, meia xícara de chá de camomila": a segunda frase detalha a primeira */
  return itens.filter((a,i)=>!(a.vago&&itens.some((b,j)=>j!==i&&b.chave.split(' ')[0]===a.chave.split(' ')[0])));
}

export function calcular(f){
  const idade=num(f.idade),kg=num(f.kg),cm=num(f.cm);
  if(!(idade>=10&&idade<=100&&kg>=30&&kg<=350&&cm>=120&&cm<=230))return null;
  const tmb=10*kg+6.25*cm-5*idade+(f.sexo==='m'?5:-161),gasto=tmb*num(f.atividade),imc=kg/(cm/100)**2;
  let plano=f.plano,nota='';
  if(idade<18){plano='manter';nota='Para menores de 18 anos este valor é só uma referência de manutenção. Para mudar o peso, procure um profissional.'}
  else if(plano==='perder'&&imc<18.5){plano='manter';nota='Seu IMC está abaixo de 18,5, então calculei manutenção. Converse com um médico ou nutricionista.'}
  let kcal=gasto;
  if(plano==='perder'){const piso=f.sexo==='m'?1500:1200;kcal=Math.min(gasto,Math.max(gasto-Math.min(500,gasto*.2),piso))}
  if(plano==='ganhar')kcal=gasto+300;
  const ref=Math.min(kg,27*(cm/100)**2);
  const p=Math.round(ref*(plano==='manter'?1.6:1.8)),g=Math.round(Math.max(ref*.8,kcal*.25/9));
  return {kcal:Math.round(kcal/10)*10,p,g,c:Math.max(0,Math.round((kcal-p*4-g*9)/4)),gasto:Math.round(gasto),tmb:Math.round(tmb),imc:Math.round(imc*10)/10,
    agua:Math.round(kg*35/100)/10,nota};
}

/* meta do dia com ciclagem: dias altos ganham pct%, os outros perdem o bastante para a semana fechar igual */
export function metaDoDia(meta,config,dia){
  if(!meta)return null;
  const altos=config?.diasAltos||[],pct=(config?.extraPct||0)/100;
  if(!altos.length||altos.length>=7||!pct)return meta;
  const alto=altos.includes(new Date(dia+'T12:00').getDay());
  const extra=alto?meta.kcal*pct:-meta.kcal*pct*altos.length/(7-altos.length);
  return {...meta,kcal:Math.round(meta.kcal+extra),c:Math.max(0,Math.round(meta.c+extra/4))};
}

/* compara o peso médio desta semana com o da anterior */
export function checkin(pesos,form,meta,hoje){
  if(!meta||!form||meta.nota)return null;
  const media=(de,ate)=>{const l=pesos.filter(p=>p.dia>=shift(hoje,de)&&p.dia<=shift(hoje,ate));return l.length>=2?l.reduce((s,p)=>s+ +p.kg,0)/l.length:null};
  const agora=media(-6,0),antes=media(-13,-7);
  if(agora==null||antes==null)return {falta:true};
  const dif=agora-antes,piso=form.sexo==='m'?1500:1200;
  let ajuste=0;
  if(form.plano==='perder'&&dif>-0.1)ajuste=-150;
  else if(form.plano==='perder'&&dif<-agora*0.01)ajuste=150;
  else if(form.plano==='ganhar'&&dif<0.1)ajuste=150;
  else if(form.plano==='manter'&&Math.abs(dif)>0.5)ajuste=dif>0?-150:150;
  const kcal=ajuste<0?Math.max(meta.kcal+ajuste,Math.min(piso,meta.kcal)):meta.kcal+ajuste;
  return {dif:Math.round(dif*10)/10,ajuste:kcal-meta.kcal,kcal};
}

export function sequencia(dias,hoje){
  const tem=new Set(dias);let d=tem.has(hoje)?hoje:shift(hoje,-1),n=0;
  while(tem.has(d)){n++;d=shift(d,-1)}
  return n;
}
