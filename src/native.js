import {Capacitor} from '@capacitor/core';
import {SpeechRecognition} from '@capacitor-community/speech-recognition';
import {TextToSpeech} from '@capacitor-community/text-to-speech';
import {BarcodeScanner,BarcodeFormat,GoogleBarcodeScannerModuleInstallState as Estado} from '@capacitor-mlkit/barcode-scanning';
import {App} from '@capacitor/app';

const celular=Capacitor.isNativePlatform();

export async function ouvir(){
  if(!celular)throw new Error('A voz funciona no app instalado no Android.');
  if(!(await SpeechRecognition.available()).available)throw new Error('Este celular não tem reconhecimento de voz. Instale ou ative o app Google.');
  const p=await SpeechRecognition.requestPermissions();
  if(p.speechRecognition!=='granted')throw new Error('Permita o microfone nas configurações do app.');
  const r=await SpeechRecognition.start({language:'pt-BR',popup:true,prompt:'Diga o que você comeu',maxResults:1});
  return r?.matches?.[0]??'';
}
export async function falar(texto){
  try{if(celular){await TextToSpeech.stop();await TextToSpeech.speak({text:texto,lang:'pt-BR'})}}catch{}
}
export async function lerCodigo(avisar){
  if(!celular)throw new Error('O leitor funciona no app instalado no Android.');
  if(!(await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable()).available){
    avisar('Baixando o leitor do Google (só na primeira vez)…');
    let h;
    const pronto=new Promise((ok,erro)=>{
      const limite=setTimeout(()=>erro(new Error('O download demorou. Tente de novo.')),60000);
      BarcodeScanner.addListener('googleBarcodeScannerModuleInstallProgress',e=>{
        if(e.state===Estado.COMPLETED){clearTimeout(limite);ok()}
        if(e.state===Estado.FAILED){clearTimeout(limite);erro(new Error('Não consegui instalar o leitor.'))}
      }).then(x=>{h=x;return BarcodeScanner.installGoogleBarcodeScannerModule()}).catch(erro);
    });
    try{await pronto}finally{h?.remove()}
  }
  const {barcodes}=await BarcodeScanner.scan({formats:[BarcodeFormat.Ean13,BarcodeFormat.Ean8,BarcodeFormat.UpcA,BarcodeFormat.UpcE]});
  return barcodes[0]?.rawValue??'';
}
export function botaoVoltar(fechar){
  if(celular)App.addListener('backButton',()=>{if(!fechar())App.exitApp()});
}
