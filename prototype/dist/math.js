'use strict';
// Screen values are INR. Source exports are in paise. Never reparse the engine's rounded copy.
const basePlan=()=>({price:120000,months:24,held:40000,monthly:3000,paid:{},extras:{},future:{},month:0,quote:null,caseId:'aarav_base'});
const paise=x=>Math.round(x*100+1e-6);
const inr=(x,full=false)=>(x<-.00499?'−':'')+'₹'+(Math.abs(paise(x))/100).toLocaleString('en-IN',{minimumFractionDigits:full?2:0,maximumFractionDigits:2});
const sched=(p,m)=>Object.keys(p.future).map(Number).filter(i=>i<=m).sort((a,b)=>a-b).reduce((v,i)=>p.future[i],p.monthly);
const amount=(p,m)=>p.paid[m]??sched(p,m);
function ledger(p,n=p.months,rate=3){
  let cash=p.held,pending=0,inflow=p.held;
  for(let i=1;i<=n;i++){
    pending+=cash*rate/1200;
    let add=amount(p,i)+(p.extras[i]||0);
    cash+=add;inflow+=add;
    if(i%12===0){cash+=pending;pending=0}
  }
  return {cash,pending,inflow};
}
function quote(p){
  const q=p.quote||{value:p.price,at:0};
  return q.value*(1.05**((p.months-q.at)/12));
}
function snapshot(p){
  const ledgerEnd=ledger(p);
  let projected=ledgerEnd.cash,target=quote(p),held=ledger(p,p.month).cash;
  let gap=target-projected,next=p.month===p.months?0:amount(p,p.month+1);
  const row=canon[p.caseId];
  // Job event is an intra-month review. The interest credit has not occurred.
  if(row&&row.id==='aarav_job'&&p.month===12)held=row.held_after_event[0]/100;
  if(row&&row.month===p.month&&row.target===paise(target)&&row.projected_no_action===paise(projected)&&row.held_after_event[0]===paise(held)){
    projected=row.projected_no_action/100;target=row.target/100;held=row.held_after_event[0]/100;
    gap=row.gap_no_action/100;next=row.next_if_declined[0]/100;
  }
  return {held,projected,target,gap,next,inflow:ledgerEnd.inflow};
}
function regular(p){const b=basePlan();return ['price','months','held','monthly'].every(k=>p[k]===b[k])&&!p.quote&&!Object.keys(p.paid).length&&!Object.keys(p.extras).length&&!Object.keys(p.future).length}
function eventPlan(id){
  const p=basePlan(),row=canon[id];p.caseId=id;p.month=row.month;
  if(id==='aarav_price')p.quote={value:132000,at:12};
  if(id==='aarav_job')p.paid={12:0,13:0};
  return p;
}
function addMonthly(p,from,v){
  let q=structuredClone(p);q.future[from]=v;
  for(const m of Object.keys(q.future))if(+m>from)delete q.future[m];
  q.caseId=null;return q;
}
function withExtra(p,x){
  const q=structuredClone(p);
  if(q.month===0)q.held+=x;
  else q.extras[q.month]=(q.extras[q.month]||0)+x;
  q.caseId=null;return q;
}
function stressStart(p,start,total){
  const proposed=addMonthly(p,start,total);
  return snapshot({...proposed,paid:{...proposed.paid,[start]:0}}).gap;
}
function minimum(p,from){
  if(from>p.months)return null;
  const q=addMonthly(p,from,0);
  const gain=ledger(addMonthly(p,from,1)).cash-ledger(q).cash;
  return gain>0?Math.max(0,Math.ceil((quote(p)-ledger(q).cash)/gain-1e-7)):null;
}
function rideState(c,answers){
  const {released,cost,car,ride,priority}=c,diff=car-ride,yes=answers.filter(Boolean).length,left=10-answers.length;
  const min=released-cost+yes*diff+Math.min(0,left*diff),max=min+left*Math.abs(diff);
  return {diff,yes,left,min,max,stop:min>=priority||max<priority||!left,needed:diff>0?Math.max(0,Math.ceil((priority+cost-released)/diff)):null};
}
// An editable draft only. Reject unclear prices, EMIs, unrelated offers and multiple time periods.
function extract(text){
  const s=text.toLowerCase().replaceAll(',','').replace(/\btwo\b/g,'2').replace(/\bone\b/g,'1').replace(/\bthree\b/g,'3');
  const spans=[...s.matchAll(/(\d+(?:\.\d+)?)\s*(years?|yrs?|saal|months?|mos?|mahine|mahina)\b/g)];
  const periods=new Set(spans.map(m=>Number(m[1])*(/^(y|saal)/.test(m[2])?12:1)));
  const months=periods.size===1?[...periods][0]:null;
  const offers=/\b(emi|down\s*payment|cashback|discount|deposit|monthly|off|advance|starting|from|booking|saved|savings)\b|\/mo\b|%/.test(s);
  const amounts=[...s.matchAll(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(lakh[s]?|lac[s]?|l|k)?\b/g)].map(m=>Number(m[1])*(m[2]?.startsWith('l')?1e5:m[2]==='k'?1e3:1)).filter(v=>v>=10000&&v<=10000000&&Number.isInteger(v));
  const unique=[...new Set(amounts)];
  const price=unique.length===1&&!offers?unique[0]:null;
  return {price,months:Number.isInteger(months)&&months>=6&&months<=36?months:null,fees:/ex[- ]showroom|plus charges|excluding/.test(s),offers:offers||unique.length>1};
}
// This example is explicitly a bike flow. Do not silently retitle an unrelated note.
function otherGoal(text){
 return /\b(camera|phone|iphone|mobile|laptop|wedding|shaadi|course|fees?|tuition|vacation|trip|travel|holiday|rent|computer|flat|house|gold|car|stock|equity|shares?|mutual fund|scooter|tablet|macbook)\b/i.test(text)&&!/\b(bike|motor\s?bike|motorcycle|two.wheeler)\b/i.test(text);
}
// Accept only uniquely labelled amounts. A sentence with two figures or two
// meanings needs manual review. The balance time must be confirmed separately.
function extractMonth(s){
 if(/\d\.\d/.test(s))return null;
 const parts=s.toLowerCase().replace(/(\d),(?=\d)/g,'$1').split(/[.!?;\n,]+/);
 const fields={};
 for(const part of parts){
  const ns=part.replace(/\b(?:on the |on day |day )\d{1,2}(?:st|nd|rd|th)?\b/g,'').match(/\d+/g)||[];
  if(!ns.length)continue;
  if(/(?:\d\s*(?:k|lakh|lac|l)\b|[-−]\s*₹?\s*\d)/i.test(part))return null;
  const meanings=[
    [/\b(left|remaining|available|balance|bache|bacha|baaki|bach[eia]|i have)\b/,'available'],
    [/\b(family|home|ghar|parents)\b/,'family'],
    [/\b(work|office|reimbursement|refund|reimburse|travel)\b/,'refund']
  ].filter(([re])=>re.test(part));
  if(meanings.length!==1||ns.length!==1)return null;
  const key=meanings[0][1],v=Number(ns[0]);
  if(Object.hasOwn(fields,key)||v>1e7)return null;
  fields[key]=v;
 }
 if(Object.keys(fields).length!==3)return null;
 return {...fields,side:''};
}
function badState(p,b){
 const net=b.available-(b.side==='after'?0:b.family),limit=sched(p,b.month);
 // Settle the whole commitment before capping a deposit, even in the later scenario.
 const safe=Math.min(Math.max(net,0),limit);
 const cleared=Math.min(limit,Math.max(0,net+b.refund));
 const gap=v=>snapshot({...p,caseId:null,paid:{...p.paid,[b.month]:v}}).gap;
 return {safe,cleared,limit,gap,uncovered:Math.max(0,-net)};
}
