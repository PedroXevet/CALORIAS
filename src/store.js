/* Guarda tudo no celular primeiro; com login, sincroniza com o Supabase. */
import {createClient} from '@supabase/supabase-js';
import {CapacitorHttp} from '@capacitor/core';
import {SUPABASE_URL,SUPABASE_KEY} from '../configuracao.js';
import {BASE} from './core.js';
import {log} from './log.js';

export const nuvem=SUPABASE_URL&&SUPABASE_KEY?createClient(SUPABASE_URL,SUPABASE_KEY):null;
const TABELAS=['refeicoes','meus_alimentos','pesos','perfil'];
const CHAVE='balanca-v1';
const vazio=()=>({dono:null,refeicoes:{},meus_alimentos:{},pesos:{},perfil:{},extras:[]});
export let dados=vazio();
try{dados={...vazio(),...JSON.parse(localStorage.getItem(CHAVE))}}catch{}
let aoMudar=()=>{};
export const observar=fn=>{aoMudar=fn};
const gravar=()=>localStorage.setItem(CHAVE,JSON.stringify(dados));
export const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);

export function salvar(tabela,linha){
  dados[tabela][linha.id]={...linha,atualizado:new Date().toISOString(),apagado:!!linha.apagado,pendente:true};
  gravar();aoMudar();agendar();
}
export const apagar=(tabela,id)=>dados[tabela][id]&&salvar(tabela,{...dados[tabela][id],apagado:true});
export const lista=tabela=>Object.values(dados[tabela]).filter(x=>!x.apagado);

export function alimentos(){
  const meus=lista('meus_alimentos').map(a=>({id:a.id,nome:a.nome,kcal:a.kcal,p:a.proteina,c:a.carbo,g:a.gordura,ean:a.ean,fonte:'meu'}));
  return [...meus,...dados.extras,...BASE];
}

let timer,rodando=null;
const agendar=()=>{clearTimeout(timer);timer=setTimeout(()=>sincronizar().catch(()=>{}),1500)};

export async function usuario(){
  if(!nuvem)return null;
  const {data}=await nuvem.auth.getSession();
  return data.session?.user??null;
}
const conferir=r=>{if(r.error)throw r.error;return r.data};
async function tudo(consulta){
  const out=[];
  for(let i=0;;i+=1000){const d=conferir(await consulta().range(i,i+999));out.push(...d);if(d.length<1000)return out}
}
export function sincronizar(){
  if(rodando)return rodando;
  rodando=(async()=>{
    const u=await usuario();if(!u){log('sincronizar: sem login');return false}
    if(dados.dono&&dados.dono!==u.id)dados=vazio();
    dados.dono=u.id;
    for(const t of TABELAS){
      const pend=Object.values(dados[t]).filter(x=>x.pendente);
      if(pend.length){
        conferir(await nuvem.from(t).upsert(pend.map(({pendente,user_id,...x})=>({...x,user_id:u.id}))));
        for(const x of pend)if(dados[t][x.id]===x)delete x.pendente;
      }
      const remotas=await tudo(()=>nuvem.from(t).select('*').order('id'));
      for(const {user_id,...r} of remotas){
        const local=dados[t][r.id];
        if(!local||(!local.pendente&&Date.parse(r.atualizado)>=Date.parse(local.atualizado)))dados[t][r.id]=r;
      }
    }
    /* alimentos que você acrescentar no painel do Supabase */
    const novos=await tudo(()=>nuvem.from('alimentos').select('*').not('codigo','like','taco-%').order('codigo'));
    dados.extras=novos.map(a=>({id:a.codigo,nome:a.nome,kcal:a.kcal,p:a.proteina,c:a.carbo,g:a.gordura,ean:a.ean,fonte:a.fonte}));
    gravar();aoMudar();log('sincronizar: ok',{extras:dados.extras.length});return true;
  })().catch(e=>{log('sincronizar: FALHOU',e.message+' '+(e.code||'')+' '+(e.hint||''));throw e}).finally(()=>{rodando=null});
  return rodando;
}
export async function entrar(email,senha,criar){
  const r=await nuvem.auth[criar?'signUp':'signInWithPassword']({email,password:senha});
  conferir(r);
  if(!r.data.session)throw new Error('Conta criada. Confirme o e-mail ou desligue "Confirm email" no Supabase e entre.');
  await sincronizar();
}
export async function sair(){
  await sincronizar();
  await nuvem.auth.signOut();dados=vazio();gravar();aoMudar();
}
/* devolve {r} com a resposta ou {motivo} dizendo por que a IA não foi usada.
   Usa a rede nativa do Android (CapacitorHttp): sem bloqueio de CORS e com o código de erro real. */
export async function ia(corpo){
  const falhou=motivo=>{log('IA não usada: '+motivo);return {motivo}};
  if(!nuvem)return falhou('Supabase não configurado');
  const {data}=await nuvem.auth.getSession();
  if(!data.session)return falhou('entre na sua conta na aba PERFIL');
  log('IA: chamando',corpo.tipo);
  let res;
  try{
    res=await CapacitorHttp.post({url:SUPABASE_URL+'/functions/v1/ia',data:corpo,connectTimeout:15000,readTimeout:90000,
      headers:{'Content-Type':'application/json',apikey:SUPABASE_KEY,Authorization:'Bearer '+data.session.access_token}});
  }catch(e){return falhou('não consegui falar com o Supabase ('+e.message+')')}
  let r=res.data;
  if(typeof r==='string'){try{r=JSON.parse(r)}catch{}}
  if(res.status>=200&&res.status<300){log('IA: resposta',r);return {r}}
  log('IA: erro',{status:res.status,corpo:r});
  const st=res.status;
  return {motivo:st===404?'a função "ia" não está publicada no Supabase (erro 404)':
    st===401?'o Supabase recusou o login (erro 401): desligue Verify JWT na função e entre de novo':
    r?.detalhe?'o Gemini recusou: '+r.detalhe:'erro '+st+' na função "ia"'};
}
