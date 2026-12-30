/* Registro de tudo que o app faz, para copiar e mandar quando algo der errado.
   Nunca registre senha, e-mail ou chave aqui. */
const CHAVE='balanca-log';
const MAX=600;
let linhas=[];
try{linhas=JSON.parse(localStorage.getItem(CHAVE))||[]}catch{}

export function log(evento,detalhe){
  let d='';
  if(detalhe!==undefined){
    d=detalhe instanceof Error?detalhe.message+' | '+(detalhe.stack||'').split('\n').slice(0,3).join(' '):typeof detalhe==='string'?detalhe:JSON.stringify(detalhe);
    d=' '+String(d).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g,'<email>').slice(0,600);
  }
  linhas.push(new Date().toLocaleString('sv-SE')+' '+evento+d);
  if(linhas.length>MAX)linhas=linhas.slice(-MAX);
  try{localStorage.setItem(CHAVE,JSON.stringify(linhas))}catch{}
}
export const textoDoLog=()=>['Balança, registro de eventos',navigator.userAgent,'online: '+navigator.onLine,'',...linhas].join('\n');
export const limparLog=()=>{linhas=[];try{localStorage.removeItem(CHAVE)}catch{}};

addEventListener('error',e=>log('ERRO',`${e.message} (${(e.filename||'').split('/').pop()}:${e.lineno})`));
addEventListener('unhandledrejection',e=>log('ERRO promessa',e.reason instanceof Error?e.reason:String(e.reason?.message||e.reason)));
