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
// Keep the confirmed goal label and plan in this tab. Never store raw notes, photos or pending approvals.
const reviewer=new URLSearchParams(location.search).get('review')==='1';
const slot='groww.goal.v4.'+Paths.rules.version+(reviewer?'.review':'');
function remember(){
 if(st.suspended||st.preview)return;
 try{
  if(!st.saved){sessionStorage.removeItem(slot);return}
  const {saved,check,recovery,payment,version,kept}=st;
  sessionStorage.setItem(slot,JSON.stringify({saved,check,recovery,payment,version,kept,goal:st.goal,ownership:st.ownership}));
 }catch{}
}
async function resumeSession(){
 let data;
 try{data=JSON.parse(sessionStorage.getItem(slot))}catch{}
 if(reviewer){go(1);return examples()}
 if(!data?.saved||!data.goal)return go(1);
 try{
   const x=await service('check',{p:data.saved});
   if(x.x?.held>=0){
    st={...newState(),...data,fees:'yes',reserve:true};
    setNotice('Plan restored','Your last confirmed amounts are saved in this tab.');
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
// Only draft fields that can be confirmed by the user. Keep the goal label off the API.
const monthsLong='january february march april may june july august september october november december'.split(' ');
function dueMonth(n){
 const d=new Date(),t=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'numeric',timeZone:'Asia/Kolkata'}).formatToParts(d);
 const get=k=>+t.find(i=>i.type===k).value;
 const index=get('month')-1+n;
 return monthsLong[index%12].slice(0,3).replace(/^./,c=>c.toUpperCase())+' '+(get('year')+Math.floor(index/12));
}
function extract(raw){
 const s=raw.toLowerCase().replace(/(\d),(?=\d)/g,'$1').replace(/\b(one|two|three|six|twelve|eighteen|twenty four)\b(?=\s*(years?|months?))/g,t=>({one:1,two:2,three:3,six:6,twelve:12,eighteen:18,'twenty four':24})[t]);
 const time=/\b(\d+(?:\.\d+)?)\s*(years?|yrs?|saal|months?|mos?|mahine|mahina)\b/g;
 const spans=[...s.matchAll(time)],periods=new Set(spans.map(m=>Number(m[1])*(/^(y|saal)/.test(m[2])?12:1)));
 const dateRE=/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*[,]?\s*(20\d{2})\b/g;
 for(const t of s.matchAll(dateRE)){
  const n=Array.from({length:37},(_,n)=>n).find(n=>dueMonth(n).toLowerCase()===t[1].slice(0,3)+' '+t[2]);
  periods.add(n??-1);
 }
 const months=periods.size===1?[...periods][0]:null;
 const noDate=s.replace(time,' ').replace(dateRE,' ');
 const money=/(₹|rs\.?\s*|inr\s*)?\s*(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|l|k)?\b/g;
 const values={price:[],held:[],monthly:[]};
 for(const t of noDate.matchAll(money)){
  const n=Number(t[2])*(t[3]?.startsWith('l')?1e5:t[3]==='k'?1000:1);
  const pre=noDate.slice(Math.max(0,t.index-26),t.index).trim(),post=noDate.slice(t.index+t[0].length).trim();
  const monthly=/^(?:(?:per|a|each|every|\/)\s*(?:mo(?:nth)?|mahina)|monthly|\/m\b)/.test(post)||/(monthly|per month)(?: limit| budget)?(?: is| of)?$/.test(pre);
  const held=/(saved|already have|set aside|have saved|savings)(?: of| is| up)?$/.test(pre)||/^(?:already )?(?:saved|set aside|in savings)\b/.test(post);
  if(!t[1]&&!t[3]&&n<1000&&!(monthly||held))continue;
  if(!Number.isInteger(n)||n>1e7||/[-−]$/.test(pre))continue;
  values[monthly?'monthly':held?'held':'price'].push(n);
 }
 const pick=key=>new Set(values[key]).size===1?values[key][0]:null;
 const offers=/\b(emi|down\s*payment|cashback|discount|advance|starting from|booking|instalment|installment|off)\b|%/.test(s)||new Set(values.price).size>1;
 return {price:offers?null:pick('price'),held:pick('held'),monthly:pick('monthly'),months:Number.isInteger(months)&&months>=6&&months<=36?months:null,fees:/ex[- ]showroom|plus charges|excluding|extra fees/.test(s),offers};
}
function labelFrom(raw){
 // Accept amount-first notes as well as goal-first notes.
 const afterAmount=raw.match(/(?:₹|inr|rs\.?|\b)\s*\d[\d,.]*\s*(?:lakh[s]?|lac[s]?|l|k)?\s+for\s+((?:a |an |my )?[\p{L}].*)/iu);
 if(afterAmount&&!/\b(months?|years?|mahine|saal)\b/i.test(afterAmount[1].split(' ').slice(0,2).join(' ')))raw=afterAmount[1];
 let clean=raw.trim().replace(/\s+/g,' ').replace(/^(?:i(?:’m|'m| am)?\s+)?(?:(?:want|plan|need|would like|hope)\s+(?:to\s+)?)?(?:(?:saving|save|buying|buy|purchase|fund|pay|get|afford|planning)\s+(?:for\s+)?)?(?:a |an |the |my |this )?/i,'');
 clean=clean.replace(/^(?:mujhe|mera|meri)\s+(?:ek\s+)?/i,'').split(/(?:[;,!.?₹]|\b(?:inr|rs\.?|for|worth|costs?|costing|priced|with|by|within|in|after|before|ke liye|chahiye|of ₹|at ₹|budget|price|and i|i have|i can)\b|\d[\d,]*\s*(?:k|lakhs?|lacs?|years?|months?|saal|mahine)\b|\b\d{4,}\b)/i)[0].replace(/[\s:–-]+$/,'').trim();
 if(!clean||/^(?:a|an|buy|saving|save|my|i|to|this|and|my goal|i'd like|to buy|goal|on|have|need|it|saved|in|start)$/i.test(clean)||!/\p{L}/u.test(clean))return '';
 return (clean.charAt(0).toUpperCase()+clean.slice(1)).slice(0,55);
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


