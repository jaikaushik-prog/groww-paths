import {test} from 'node:test';
import assert from 'node:assert/strict';
import service from '../dist/server/index.js';
import {E,cases} from '../scripts/scenarios.mjs';
import fs from 'node:fs';
const f=x=>E.paise(x)/100;
const p=E.basePlan(),q={...p,caseId:null,tight:3000,willing:2000,spare:3000};
async function call(path,body,status=200){
 const r=await service.fetch(new Request('https://simulation.test/api/'+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({version:E.rules.version,...body})}),{});
 const out=await r.json();assert.equal(r.status,status,JSON.stringify(out).slice(0,180));return out
}
test('published fixtures match the shared engine',()=>{
 assert.equal(JSON.stringify(JSON.parse(fs.readFileSync('engine/scenarios.json')).cases),JSON.stringify(cases))
});
test('baseline and month-end credits',()=>{
 const a=E.assessment(p);assert.equal(a.canChoose,false);assert.equal(a.min,3639);
 assert.equal(f(a.base.projected),116520.85);assert.equal(f(a.base.gap),15779.15);assert.equal(f(a.all.gap),9593.15);assert.equal(E.balances(p,11).total,73000);
 assert.equal(E.balances(p,12).total,77695);assert.equal(E.lastDebt(p),12);assert.equal(E.lastDebt({...p,rateCut:true}),11);
});
test('confirm both constraints separately, never manufacture capacity',async()=>{
 for(const delta of [{spare:0},{spare:null},{willing:0},{willing:null},{tight:null},{willing:1497},{spare:1497},{months:6},{price:90000}]){
  const a=await call('plan',{p:{...q,...delta}});assert.equal(a.canChoose,false,JSON.stringify(delta))
 }
 const a=await call('plan',{p:q,share:50});assert.equal(a.canChoose,true);assert.equal(f(a.preview.gap),13016.15);assert.equal(f(a.preview.loss),1497.16);
 assert.equal(E.assessment(q,100).canChoose,false);
 const r=E.assessment({...q,held:54000},'minimum');assert.equal(r.plan.opening,21093);
 assert.ok(E.worst(r.plan)>=r.base.target&&E.worst({...r.plan,opening:21092})<r.base.target);
});
test('the fourth deposit breaches the loss limit, existing debt stays',async()=>{
 const x=await call('scenario',{mode:'debt',part:0,cap:2000});assert.equal(f(x.now.loss),1959.57);assert.equal(f(x.continued.loss),2077.16);
 assert.equal(x.minimum,2732);assert.equal(x.max,1031);assert.deepEqual(x.before,[0,49000,0]);assert.deepEqual(x.after,[3000,0,0]);
 assert.equal(E.debtReview(2000,1031).limitOK,true);assert.equal(E.debtReview(2000,1032).limitOK,false);
 const review={mode:'debt',cap:2000,part:1032};const expected=await call('scenario',review);await call('approve',{kind:'scenario',review,expected,approve:true},400);
});
test('payday, missed deposits and refund status',async()=>{
 for(const refundState of ['pending','included','cancelled','unknown']){
  const b={month:12,available:4100,family:3350,refund:1550,side:'before',refundState};
  const z=await call('refund',{p,b});assert.equal(z.safe,750);assert.equal(z.cleared,refundState==='pending'?2300:750);
 }
 const z=await call('record',{p,at:12,deposit:700});assert.equal(f(z.change),2369);
 assert.equal(E.minimum(z.plan,13),4492);assert.equal(E.minimum(z.plan,13,false,E.snapshot(p).projected),3195);
 assert.equal(f(E.snapshot(E.withExtra(z.plan,2300)).gap),15779.15);
 await call('record',{p:z.plan,at:12,deposit:700},400);await call('record',{p,at:1,deposit:3001},400);
});
test('all three official scenarios and other signals are independent',async()=>{
 for(const [mode,held,gap] of [['dip',95695,15779.15],['rally',77695,15779.15],['price',77695,22079.15],['raise',77695,15779.15],['job',73000,21951.65],['rate',58000,15779.15]]){
  const r=await call('scenario',{mode});assert.equal(f(r.x.gap),gap);assert.equal(r.x.held,held)
 }
 const r=E.eventPlan('aarav_raise'),s=E.starts(r,4500);assert.equal(s.last,14);assert.equal(f(s.opts[1].gap),-927.10);assert.equal(f(s.opts[2].gap),610.4);
 const x=E.snapshot(E.addMonthly(r,14,4500));assert.equal(f(x.gap+x.credit),2105);
});
test('hold, redirect or move only the excess',()=>{
 for(const [cut,tight,move] of [[15,1500,0],[15,1499,7],[15,0,10000],[20,0,12500],[30,0,15000]])assert.equal(E.equityTest(cut,tight).move,move);
 const x=E.assessment(q).plan;const y=E.protectOrders({...x,month:1,willing:0});assert.equal(y.orders[1],1500);assert.equal(y.opening,20000);assert.equal(y.orders[2],undefined)
});
test('four additional controls stay separate from Aarav',()=>{
 assert.equal(cases.control_gap_debt.eligible,true);assert.equal(cases.control_short_over_limit.move,10000);assert.equal(cases.control_near_target.move,20000);
 assert.equal(cases.control_course_fee_fx.lastStart,4);assert.equal(cases.control_course_fee_fx.need,1100);
});
test('approval replays the review and refuses stale, oversized or unsigned changes',async()=>{
 const a=await call('plan',{p:q});const review={p:q,q:a.plan,accepted:true,mode:'allocate',share:50};
 const expected=await call('review',review);const ok={kind:'review',review,expected,approve:true};
 assert.ok((await call('approve',ok)).confirmed);await call('approve',{...ok,approve:false},400);
 await call('review',{...review,accepted:false},400);await call('review',{...review,q:{...a.plan,opening:40000}},400);
 await call('approve',{...ok,expected:{...expected,after:{gap:0}}},400);
 await call('plan',{p,version:'stale'},409);await call('plan',{p:{...p,held:-10}},400);await call('plan',{p:{...p,note:'unwanted'}},400);
});
test('cash, debt and equity always reconcile across supported horizons',()=>{
 for(let months=6;months<=36;months++)for(let share of [0,25,50,75,100]){
  let t={...q,months},a=E.assessment(t,share),x=a.preview;
  assert.equal(f(x.heldSplit.reduce((x,y)=>x+y,0)),40000);assert.equal(x.nextSplit.reduce((x,y)=>x+y,0),3000);
  if(a.canChoose){assert.ok(x.loss<=a.room);assert.ok(x.stress>a.base.projected)}
 }
});
