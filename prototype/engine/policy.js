// Sole policy used by the HTTP service, browser previews and scenario exporter.
// INR, month-end contributions, annual credit. Never round to display precision mid-ledger.
const Paths = (() => {
'use strict';
const rules=Object.freeze({version:"paths-3.0",cash:.03,debt:.07,cut:.065,price:.05,debtFall:.035,deep:.10,equity:.15});
const basePlan=()=>({price:120000,months:24,held:40000,monthly:3000,paid:{},extras:{},future:{},month:0,quote:null,caseId:'aarav_base',
 willing:null,tight:null,spare:null,existing:0,equity:0,opening:0,orders:{},rateCut:false});
const paise=x=>Math.round(x*100+1e-6);
const inr=(x,full=false)=>(paise(x)<0?'−':'')+'₹'+(Math.abs(paise(x))/100).toLocaleString('en-IN',{minimumFractionDigits:full?2:0,maximumFractionDigits:2});
const sched=(p,m)=>{for(let i=m;i>0;i--)if(Object.hasOwn(p.future,i))return p.future[i];return p.monthly};
const amount=(p,m)=>p.paid[m]??sched(p,m);
const quote=p=>p.bill??((p.quote?.value??p.price)*(1+rules.price)**((p.months-(p.quote?.at??0))/12));
const rate=(p,i)=>p.rateCut&&i>6?rules.cut:rules.debt;
const split=(p,m)=>{const x=amount(p,m),d=Math.min(x,p.orders?.[m]||0);return [x-d,d,0]};
function balances(p,n=p.months,skip=0){
 let d=p.opening||0,e=p.equity||0,c=p.held-d-e,ic=0,id=0,inflow=p.held,credit=0;
 for(let m=1;m<=n;m++){
   ic+=c*rules.cash/12; id+=d*rate(p,m)/12;
   let [a,b]=split(p,m);
   if(m===skip){a=Math.min(a+b,p.tight??0);b=0}
   c+=a+(p.extras[m]||0);d+=b;inflow+=a+b+(p.extras[m]||0);
   credit=0;
   if(m%12===0&&!(p.caseId==='aarav_job'&&n===12&&m===12)){
      c+=ic;d+=id;credit=ic+id;ic=0;id=0;
   }
 }
 const loss=d*rules.debtFall+e*rules.equity;
 return {total:c+d+e,split:[c,d,e],inflow,credit,loss,stress:c+d+e-loss,severe:c+d*(1-rules.deep)+e*.8};
}
function snapshot(p){
 const h=balances(p,p.month),f=balances(p),target=quote(p);
 const nextSplit=p.month===p.months?[0,0,0]:split(p,p.month+1);
 return {held:h.total,heldSplit:h.split,projected:f.total,target,gap:target-f.total,next:nextSplit[0]+nextSplit[1],nextSplit,inflow:f.inflow,credit:f.credit,stress:f.stress,loss:f.loss,severe:f.severe};
}
function regular(p){const b=basePlan();return ['price','months','held','monthly'].every(k=>p[k]===b[k])&&!p.quote&&!Object.keys(p.paid).length&&!Object.keys(p.extras).length&&!Object.keys(p.future).length&&!p.opening&&!p.equity&&!p.existing}
function eventPlan(id){
 const p=basePlan(),m={base:0,dip:18,price:12,job:12,raise:12,rate:6,rally:12}[id.replace(/^aarav_/,'')];
 if(!Number.isInteger(m))throw Error('Invalid case');
 p.caseId=id;p.month=m;
 if(id==='aarav_price')p.quote={value:132000,at:12};
 if(id==='aarav_job')p.paid={12:0,13:0};
 if(id==='aarav_rate')p.rateCut=true;
 return p;
}
function addMonthly(p,from,v){
 const q=structuredClone(p);q.future[from]=v;
 for(const m of Object.keys(q.future))if(+m>from)delete q.future[m];
 q.caseId=null;return q;
}
function withExtra(p,x){
 const q=structuredClone(p);
 if(!q.month)q.held+=x;else q.extras[q.month]=(q.extras[q.month]||0)+x;
 q.caseId=null;return q;
}
function stressStart(p,start,total){
 const proposed=addMonthly(p,start,total);
 return snapshot({...proposed,paid:{...proposed.paid,[start]:0}}).gap;
}
// All-cash benchmark and the most adverse single reduced future payday.
const bank=p=>({...p,existing:0,equity:0,opening:0,orders:{}});
function worst(p,stress=true){
 const field=stress?'stress':'total';
 let min=balances(p)[field];
 if(p.tight!==null)for(let i=p.month+1;i<=p.months;i++){
  if(!Object.hasOwn(p.paid,i))min=Math.min(min,balances(p,p.months,i)[field]);
 }
 return min;
}
function smallest(lo,hi,ok){
 if(!ok(hi))return null;
 while(lo<hi){let mid=Math.floor((lo+hi)/2);if(ok(mid))hi=mid;else lo=mid+1}
 return lo;
}
function minimum(p,from=1,protect=false,target=quote(p)){
 if(from>p.months)return null;
 const q={...p,future:{...p.future,[from]:0}};
 for(let m of Object.keys(q.future))if(+m>from)delete q.future[m];
 return smallest(0,Math.ceil(target)+1,n=>{q.future[from]=n;return (protect?worst(q,true):balances(q).total)+1e-7>=target});
}
// Return advantage after the test on the DEBT balance at the actual cutoff.
// A new month-end deposit starts earning the following month.
function advantage(p,m){
 let c=1,d=1,ic=0,id=0;
 for(let i=m+1;i<=p.months;i++){
  ic+=c*rules.cash/12;id+=d*rate(p,i)/12;
  if(i%12===0){c+=ic;d+=id;ic=id=0}
 }
 return d*(1-rules.debtFall)-c;
}
function lastDebt(p){
 for(let m=p.months;m>=0;m--)if(advantage(p,m)>1e-10)return m;
 return -1;
}
function candidate(p,share,until=lastDebt(p)){
 let q={...p,orders:{},opening:until>=0?Math.floor(p.held*share/100):0,caseId:null};
 for(let i=1;i<=until;i++)q.orders[i]=Math.floor(amount(p,i)*share/100);
 return q;
}
// Earliest eligible rupees have the most time. Consider every whole rupee,
// independently of the quarter / half / full comparison shortcuts.
function distribute(p,n,until){
 let q={...p,caseId:null,orders:{},opening:Math.min(p.held,n)};n-=q.opening;
 for(let i=1;i<=until&&n>0;i++){let a=Math.min(n,amount(q,i));q.orders[i]=a;n-=a}
 return q;
}
function assessment(p,share=50){
 const cash=bank(p),b=snapshot(cash),until=lastDebt(p),target=b.target;
 const safe=worst(cash,false),answered=p.spare!==null&&p.tight!==null;
 const capacity=answered?Math.max(0,safe-target)+p.spare:0;
 const room=Math.min(capacity,p.willing??0);
 const cashWins=safe+1e-7>=target;
 const existing=!!(p.existing||p.equity);
 let inputs=0;
 for(let i=0;i<=until;i++)inputs+=i?amount(cash,i):cash.held;
 const covers=q=>worst(q)>=target-1e-7;
 // A shortfall cannot create a risk budget. Back-up funds do not enter the ledger.
 let solved=null;
 if(!cashWins&&answered&&room>0&&inputs&&!existing){
   const n=smallest(1,inputs,x=>covers(distribute(cash,x,until)));
   if(n!=null){
     let q=distribute(cash,n,until);
     if(balances(q).loss<=room+1e-7 && balances(q).severe+p.spare>=Math.min(target,b.projected)-1e-7)solved=q;
   }
 }
 const plan=share==='minimum'&&solved?solved:candidate(cash,typeof share==='number'?share:50,until);
 const preview=snapshot(plan),low=worst(plan);
 const fits=preview.loss<=room+1e-7 && low>=Math.min(safe,target)-1e-7 && preview.severe+p.spare>=Math.min(target,b.projected)-1e-7;
 const reason=existing?'existing':cashWins?'covered':until<0||!inputs?'time':!answered?'unknown':p.willing===null?'unwilling':!room?'none':!fits?'capacity':'choice';
 const canChoose=reason==='choice'&&preview.loss>0&&preview.stress>b.projected;
 const full=candidate(cash,100,cash.months);
 return {base:b,min:minimum(cash),protectedMin:p.tight===null?null:minimum(cash,1,true),safe,capacity,room,reason,low,until,canChoose,
   hasMinimum:!!solved,plan,preview,all:snapshot(full),existing};
}
// An existing fund plan is reviewed at the end of month three. The first
// three deposits are history. Compare only the fourth deposit, then bank.
function debtReview(cap=2000,part=0){
 const p={...basePlan(),month:3,bill:107000,opening:40000,existing:40000,tight:0,spare:0,caseId:null,orders:{1:3000,2:3000,3:3000}};
 const opt=n=>({...p,orders:{...p.orders,4:n}});
 const now=snapshot(p),continued=snapshot(opt(3000)),edited=snapshot(opt(part));
 const max=Math.max(0,Math.min(3000,Math.floor((cap-now.loss)*3000/(continued.loss-now.loss)+1e-8)));
 const original={...bank(p),month:0};
 return {cap,part,now,continued,edited,max,limitOK:edited.loss<=cap+1e-8&&worst(opt(part))>=p.bill,
   minimum:minimum(original,1,true),startValue:worst(original,false),benefit:edited.projected-now.projected,
   before:now.heldSplit,after:edited.nextSplit,remaining:p.months-p.month};
}
function equityTest(cut=15,tight=0,config={}){
 const {c=47000,e=20000,bill=80500,monthly=3000,n=6,limit=3000}=config;
 const gross=c+e+monthly*(n-1)+tight;
 const keep=Math.min(e,Math.floor(Math.min(Math.max(0,gross-bill),limit)*100/cut));
 const move=e-keep;
 return {cut,tight,move,before:[c,0,e],after:[c+move,0,keep],stay:gross-e*cut/100,change:gross-keep*cut/100,all:gross,bill};
}
function badState(p,b){
 const net=b.available-(b.side==='after'?0:b.family),limit=sched(p,b.month);
 const safe=Math.min(Math.max(net,0),limit);
 const cleared=b.refundState==='pending'?Math.min(limit,Math.max(0,net+b.refund)):safe;
 const gap=v=>snapshot({...p,caseId:null,paid:{...p.paid,[b.month]:v}}).gap;
 return {safe,cleared,limit,gap,uncovered:Math.max(0,-net)};
}
function starts(p,total){
 const opts=Array.from({length:p.months-p.month},(_,i)=>p.month+1+i).map(month=>({month,gap:snapshot(addMonthly(p,month,total)).gap}));
 return {opts,last:opts.filter(x=>x.gap<=1e-7).at(-1)?.month??null};
}
// An edit can reduce an existing future instruction. Never expand it or sell a holding.
// Paid months stay intact. Recheck time and the remaining loss budget on every review.
function protectOrders(p){
 const q={...p,orders:{...p.orders}};
 for(const k of Object.keys(q.orders))if(+k>p.month)delete q.orders[k];
 const safe=worst(q,false),cap=Math.min(p.willing??0,p.tight===null||p.spare===null?0:Math.max(0,worst(bank(p),false)-quote(p))+p.spare);
 if(!cap||worst(q)>=quote(q))return q;
 const until=lastDebt(p);
 for(let i=p.month+1;i<=until;i++){
  const n=Math.min(p.orders[i]||0,amount(p,i));
  if(!n)continue;
  const next={...q,orders:{...q.orders,[i]:n}};
  if(balances(next).loss<=cap+1e-8&&worst(next)>=Math.min(quote(q),safe)-1e-8)q.orders[i]=n;
 }
 return q;
}
return {protectOrders,rules,basePlan,bank,balances,snapshot,regular,amount,sched,quote,split,addMonthly,withExtra,stressStart,
  eventPlan,minimum,worst,lastDebt,candidate,assessment,debtReview,equityTest,badState,starts,paise,inr};
})();
