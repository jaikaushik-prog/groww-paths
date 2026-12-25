import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {extname} from 'node:path';
const read=f=>fs.readFileSync(f,'utf8');
const files={},types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff':'font/woff','.txt':'text/plain','.wasm':'application/wasm'};
for(const x of ['server','.openai'])fs.mkdirSync('dist/'+x,{recursive:true});
const source=read('engine/policy.js');
files['/policy.js']=[types['.js'],Buffer.from(source).toString('base64')];
for(const p of fs.readdirSync('client',{recursive:true})){
 if(!fs.statSync('client/'+p).isFile())continue;
 if(p.endsWith('.wasm')||p.endsWith('.traineddata')){
  files['/'+p]=[types[extname(p)]||'application/octet-stream',gzipSync(fs.readFileSync('client/'+p),{level:9}).toString('base64'),true];continue
 }
 files['/'+p]=[types[extname(p)]||'application/octet-stream',fs.readFileSync('client/'+p).toString('base64')];
}
fs.writeFileSync('dist/server/index.js',source+'\nconst files='+JSON.stringify(files)+';\n'+read('server/handler.js'));
if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');
console.log('Worker built with shared policy');
