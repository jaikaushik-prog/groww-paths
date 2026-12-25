'use strict';
// Local Tesseract LSTM. The standalone build reads the same three assets from its inline bundle.
async function binary(name){
 if(window.embedded){
  const raw=atob(window.embedded[name]),data=new Uint8Array(raw.length);
  for(let j=0;j<raw.length;j++)data[j]=raw.charCodeAt(j);
  return data.buffer;
 }
 const r=await fetch('assets/'+name,{credentials:'omit'});if(!r.ok)throw Error('asset unavailable');return r.arrayBuffer()
}
function engineWorker(){
 self.onmessage=async event=>{
  const {wasm,eng,image}=event.data;
  try{
   const M=await TesseractCore({wasmBinary:wasm,printErr:()=>{}});
   M.FS.writeFile('eng.traineddata',new Uint8Array(eng));
   const api=new M.TessBaseAPI();
   if(api.Init(null,'eng',1,'')!==0)throw Error();
   api.SetVariable('tessedit_pageseg_mode','6');
   M.FS.writeFile('/input',new Uint8Array(image));api.SetImageFile(1,0);
   api.Recognize(null);const text=api.GetUTF8Text();api.End();self.postMessage({text});
  }catch{self.postMessage({text:''})}
 };
}
async function recognise(file){
 if(!/^image\/(png|webp|jpeg)$/.test(file.type)||file.size>8388608)throw Error('image');
 const bmp=await createImageBitmap(file);
 const scale=Math.min(2,2200/Math.max(bmp.width,bmp.height)),canvas=document.createElement('canvas');
 canvas.width=Math.ceil(scale*bmp.width);canvas.height=Math.ceil(scale*bmp.height);
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();
 const image=await (await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))).arrayBuffer();
 const [lib,wasm,eng]=await Promise.all(['tesseract-core-lstm.js','tesseract-core-lstm.wasm','eng.traineddata'].map(binary));
 const url=URL.createObjectURL(new Blob([lib,'\n;('+engineWorker.toString()+')();'],{type:'text/javascript'}));
 let worker,tid;
 try{
  worker=new Worker(url);
  return await new Promise((resolve,reject)=>{
   tid=setTimeout(()=>reject(Error('timeout')),22000);
   worker.onmessage=e=>resolve(e.data.text);worker.onerror=reject;
   worker.postMessage({wasm,eng,image},[wasm,eng,image]);
  });
 }finally{clearTimeout(tid);worker?.terminate();URL.revokeObjectURL(url)}
}
