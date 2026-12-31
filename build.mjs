import {build} from 'esbuild';
import {cpSync,existsSync,mkdirSync,rmSync} from 'node:fs';
rmSync('www',{recursive:true,force:true});mkdirSync('www');
await build({entryPoints:['src/app.js'],bundle:true,format:'iife',outdir:'www',minify:true,target:'es2022',
  loader:{'.woff2':'file','.woff':'file'},logLevel:'warning'});
cpSync('src/index.html','www/index.html');
if(existsSync('src/produtos.json'))cpSync('src/produtos.json','www/produtos.json');
console.log('Interface montada em www/');
