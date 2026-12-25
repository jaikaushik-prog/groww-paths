'use strict';
const {basePlan,paise,inr,sched,amount,quote,snapshot,regular,eventPlan,addMonthly,withExtra,stressStart,minimum,badState}=Paths;
let busy=false;
async function service(op,values){
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),14000);
 try{
  const r=await fetch('/api/'+op,{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({...values,version:Paths.rules.version}),signal:ac.signal});
  if(!(r.headers.get('content-type')||'').includes('json'))throw Error('The simulator is unavailable. Please try again.');
  const x=await r.json();
  if(!r.ok)throw Error(x.error||'Could not verify the current plan.');
  return x;
 }finally{clearTimeout(t)}
}
async function waitFor(fn){
 if(busy)return;
 busy=true;document.body.classList.add('checking');let message=setTimeout(()=>{$('live').textContent='Checking the plan…'},350);
 try{await fn()}catch(e){
  const msg=e.name==='TypeError'||e.name==='AbortError'?'Cannot reach the simulator. Nothing was applied. Please try again.':e.message;
  if($('error'))warn(msg);else notify(msg)
 }finally{clearTimeout(message);busy=false;document.body.classList.remove('checking')}
}
// Store only confirmed numerical state in this tab, never raw notes, photos or pending approvals.
const slot='groww.sim.'+Paths.rules.version;
function remember(){
 if(st.suspended)return;
 try{
  if(!st.saved){sessionStorage.removeItem(slot);return}
  const {saved,check,recovery,payment,version,kept}=st;
  sessionStorage.setItem(slot,JSON.stringify({saved,check,recovery,payment,version,kept}));
 }catch{}
}
async function resumeSession(){
 let data;
 try{data=JSON.parse(sessionStorage.getItem(slot))}catch{}
 if(!data?.saved)return go(1);
 try{
   const x=await service('check',{p:data.saved});
   if(x.x?.held>=0){
    st={...newState(),...data,fees:'yes',reserve:true};
    setNotice('Saved plan restored','This simulation is private to this tab.');
    go(4);return;
   }
 }catch{notify('Unable to restore the previous simulation.')}
 go(1)
}
function errorIf(b,message){if(b)throw Error(message)}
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
function extractMonth(raw){
 // Draft only. Refund state and transfer timing are always a separate confirmation.
 const s=raw.toLowerCase().replace(/([0-9]),(?=[0-9])/g,'$1').replace(/\b(on|on day|day)\s+\d+(st|nd|rd|th)?\b/g,'').replace(/\b\d+(st|nd|rd|th)\b/g,'');
 if(/\d\.\d|−\s*\d|-\s*₹?\s*\d|\d\s*(?:k|lakh|lac)\b/i.test(s))return null;
 const fields={};
 for(const clause of s.split(/[.!?;\n,]+/)){
   const ns=clause.match(/\d+/g)||[];
   if(!ns.length)continue;
   const type=/\b(office|refund|work|reimbursement|reimburse|travel|claim)\b/.test(clause)?'refund':
      /\b(ghar|home|family|parents)\b/.test(clause)?'family':
      /\b(balance|bank|left|remaining|available|baaki|bache|bacha|i have)\b/.test(clause)?'available':null;
   if(!type||ns.length!==1||Object.hasOwn(fields,type)||+ns[0]>1e7)return null;
   fields[type]=+ns[0];
 }
 if(Object.keys(fields).length!==3)return null;
 let guess=/revers|unclear|unsure/.test(s)?'unknown':/reject|cancel/.test(s)?'cancelled':/already included|already in|jod ke|jud gaya|balance mein hai/.test(s)?'included':/abhi nahi|owes|pending|aane hain|milenge|still due/.test(s)?'pending':'unknown';
 return {...fields,guess};
}

