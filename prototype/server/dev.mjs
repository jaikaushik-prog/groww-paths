import http from 'node:http';
import worker from '../dist/server/index.js';
const port=Number(process.env.PORT||4091);
http.createServer(async(req,res)=>{
 try{
 let body=[];for await(const c of req){body.push(c);if(body.length>64)throw Error('too large')}
 const url=new URL(req.url,'http://127.0.0.1:'+port);
 const request=new Request(url,{method:req.method,headers:req.headers,body:body.length?Buffer.concat(body):undefined});
 const out=await worker.fetch(request,{});
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));
 }catch(e){res.writeHead(400);res.end('Invalid request')}
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Local http://127.0.0.1:'+port));
