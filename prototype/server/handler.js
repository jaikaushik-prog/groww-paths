// Stateless JSON service. Notes, images, names and account identifiers stay off the API.
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const uint=(v,hi=10000000)=>Number.isInteger(v)&&v>=0&&v<=hi;
const expect=(b,msg='Check the amounts and time period.')=>{if(!b)throw new Error(msg)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function validatePlan(p){
 expect(p&&uint(p.months,36)&&p.months>=6&&uint(p.month,p.months)&&uint(p.held)&&uint(p.price)&&p.price>0&&uint(p.monthly));
 for(const k of ['spare','tight','willing'])expect(p[k]===null||uint(p[k]));
 expect(uint(p.existing)&&uint(p.opening)&&uint(p.equity)&&Math.max(p.existing,p.opening)+p.equity<=p.held);
 for(const k of ['paid','future','extras','orders']){
  const m=p[k];expect(m&&typeof m==='object'&&!Array.isArray(m));
  for(const t of Object.keys(m))expect(/^([1-9]|[12][0-9]|3[0-6])$/.test(t)&&uint(m[t]));
 }
 expect(!p.quote||uint(p.quote.at,p.month)&&uint(p.quote.value)&&p.quote.value>0);
 expect(!p.bill&&typeof p.rateCut==='boolean');
 expect(Object.keys(p).every(k=>Object.hasOwn(Paths.basePlan(),k)));
 expect(p.caseId===null||/^aarav_(base|raise|rally|dip|job|rate|price)$/.test(p.caseId));
 return p;
}
function rebalance(p){
 // At setup only. Reduce equity, then debt, only to the extent needed to cover the bill or fix the limit.
 const b=Paths.bank(p),available=Paths.worst(b,false),goal=Paths.quote(p);
 const room=Math.min(p.willing??0,p.tight===null||p.spare===null?0:Math.max(0,available-goal)+p.spare);
 const q={...p,caseId:null},failure=t=>Paths.balances(t).loss>room+1e-8||Paths.worst(t)<Math.min(goal,available)-1e-7;
 for(const k of ['equity','opening']){
   if(!failure(q)||!q[k])continue;
   let lo=0,hi=q[k];
   while(lo<hi){const n=Math.floor((lo+hi+1)/2);if(failure({...q,[k]:n}))hi=n-1;else lo=n}
   q[k]=lo;
 }
 q.existing=q.opening;
 if(failure(q))return b;
 return q;
}
function handle(op,v){
 const {mode,part,cap,cut,tight,share}=v;
 if(op==='scenario'){
  if(mode==='debt'){
   expect(uint(cap)&&uint(part,3000));
   return Paths.debtReview(cap,part);
  }
  if(mode==='equity'){
   expect([15,20,30].includes(cut)&&uint(tight,3000));
   return Paths.equityTest(cut,tight);
  }
  expect(['base','raise','dip','rally','rate','price','job'].includes(mode));
  const p=Paths.eventPlan('aarav_'+mode);
  return {p,x:Paths.snapshot(p),analysis:Paths.assessment(p)};
 }
 const p=validatePlan(v.p);
 switch(op){
 case 'plan':{
  expect(share==null||share==='minimum'||uint(share,100));
  const a=Paths.assessment(p,share);
  if(a.existing&&!p.month)a.reduce=rebalance(p);
  return a;
 }
 case 'starts':expect(uint(v.limit));return Paths.starts(p,v.limit);
 case 'refund':{
  const b=v.b;
  expect(b&&['before','after'].includes(b.side)&&['included','pending','unknown','cancelled'].includes(b.refundState)&&
    [b.refund,b.family,b.available].every(x=>uint(x))&&uint(b.month,p.months)&&b.month>p.month);
  const x=Paths.badState(p,b);
  return {safe:x.safe,cleared:x.cleared,gap:x.gap(x.safe),laterGap:x.gap(x.cleared)};
 }
 case 'record':{
  expect(uint(v.at,p.months)&&v.at>p.month&&uint(v.deposit,Paths.sched(p,v.at)));
  const q={...p,paid:{...p.paid,[v.at]:v.deposit},caseId:null,month:v.at};
  if(p.caseId==='aarav_job')expect(v.at>=14);
  return {plan:q,change:Paths.snapshot(q).gap-Paths.snapshot(p).gap};
 }
 case 'check':return {x:Paths.snapshot(p)};
 case 'review':{
  let q=validatePlan(v.q);
  expect(p.month===q.month&&equal(p.paid,q.paid)&&(!p.month||q.held===p.held),'Recorded amounts must stay unchanged.');
  if(mode==='allocate'){
   expect(!p.month&&!p.existing&&!p.opening&&!p.equity&&(share==='minimum'||uint(share,100)));
   const a=Paths.assessment(p,share);
   expect(a.canChoose&&equal(q,a.plan)&&v.accepted===true,'Review the downside and confirm the inputs first.');
  }else if(mode==='reduce'){
   expect(!p.month&&equal(q,rebalance(p)));
  }else {
   expect(['limit','edit','extra'].includes(mode)&&q.opening===p.opening&&q.equity===p.equity&&equal(q.orders,p.orders),'Review the allocation separately.');
   expect(q.existing===p.existing&&q.rateCut===p.rateCut&&equal(q.quote,p.quote));
   if(mode==='edit'){
    expect(equal(p.extras,q.extras));
    if(p.month)expect(p.price===q.price&&p.monthly===q.monthly);
    if(p.opening||p.equity)expect(q.held===p.held);
   }
   for(let i=1;i<=p.month;i++)expect(Paths.amount(q,i)===Paths.amount(p,i));
   if(mode==='limit'){
    expect(uint(v.start,p.months)&&v.start>p.month&&uint(v.limit)&&equal(q,Paths.addMonthly(p,v.start,v.limit)));
   }
   if(mode==='extra')expect(uint(v.oneOff)&&v.oneOff>0&&equal(q,Paths.withExtra(p,v.oneOff)));
  }
  if(mode==='edit'||mode==='extra'||mode==='limit')q=Paths.protectOrders(q);
  return {before:Paths.snapshot(p),after:Paths.snapshot(q),q};
 }
 default:throw Error('Unknown simulation request.');
 }
}
async function api(request,path){
 if(path==='/api/health')return json({ok:true,policy:Paths.rules.version,simulation:true});
 if(request.method!=='POST')return json({error:'POST required'},405);
 if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415);
 try {
  const body=await request.text();if(body.length>24000)return json({error:'Request too large'},413);
  const v=JSON.parse(body);
  if(v.version!==Paths.rules.version)return json({error:'The simulator changed. Reload and review the new figures.'},409);
  const op=path.slice(5);
  if(op==='approve'){
   const {kind,review,expected}=v;
   expect(['scenario','review'].includes(kind)&&v.approve===true,'Review the change before accepting it.');
   const fresh=handle(kind,review);
   expect(equal(fresh,expected),'Details changed. Review again.');
   if(kind==='scenario')expect(review.mode==='debt'?fresh.limitOK:review.mode==='equity'&&fresh.move>0);
   return json({confirmed:true,decision:fresh});
  }
  return json(handle(op,v));
 }catch(e){return json({error:/^(Check the amounts|Review |The simulator|Details changed|Recorded amounts)/.test(e.message)?e.message:'Check your inputs and try again.'},400)}
}
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/'))return api(request,path);
  const key=path==='/'?'/index.html':path;
  if(Object.hasOwn(files,key)){
   const [type,blob,zipped]=files[key];
   let data=null;
   if(request.method!=='HEAD'){
     const raw=atob(blob),bytes=new Uint8Array(raw.length);
     for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i);
     data=zipped?new Response(bytes).body.pipeThrough(new DecompressionStream('gzip')):bytes;
   }
   return new Response(request.method==='HEAD'?null:data,{headers:{'Content-Type':type,'Cache-Control':key.startsWith('/assets/')?'public,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
  }
  return new Response('Not found',{status:404});
 }
};
