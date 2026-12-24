// Node 18+. Runs the same browser maths against the exports and a separate closed-form check.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const src=['scenarios.js','math.js'].map(f=>fs.readFileSync(path.join(root,'dist',f),'utf8')).join('\n');
const code=String.raw`
let checks=0;
function check(g,e,label){assert.equal(g,e,label);checks++}
for (const [id,row] of Object.entries(canon)){
 if(id.startsWith('aarav')){
 const p=eventPlan(id),x=snapshot(p),end=ledger(p);
 check(paise(end.cash),row.projected_no_action,id+' projection');
 check(paise(quote(p)),row.target,id+' target');
 check(paise(quote(p)-end.cash),row.gap_no_action,id+' gap');
 check(paise(x.held),row.held_after_event[0],id+' held');
 check(paise(x.next),row.next_if_declined[0],id+' next');
 check(row.action,'hold',id+' allocation');
 check(row.approval,null,id+' no action');
 }else{
 const tight=id==='kabir_hold'?1500:0,fall=id==='control_deeper_fall'?.3:.15;
 for(const [key,out] of [['held_before','stress_no_action'],['held_if_approved','stress_approved']]){
  const a=row[key];check(Math.round(a[0]+a[2]*(1-fall)+(15000+tight)*100),row[out],id+' stress');
  check(a.reduce((v,w)=>v+w,0),6700000,id+' principal');
 }
 check(row.next_if_approved[0],300000,id+' next');
 check(row.stress_all_savings,(82000+tight)*100,id+' cash');
 }
}
const base=basePlan();
check(paise(ledger(base,24,7).cash),canon.aarav_base.debt_only_projected,'debt');
for(const r of [0,.03,.07]){
 const annual=36000+3000*5.5*r,closed=40000*(1+r)**2+annual*(2+r);
 check(paise(closed),paise(ledger(base,24,r*100).cash),'closed form');
}
for(const r of fixtures.S05.month_12_options){
 const q={...base,month:12,caseId:null,paid:{12:r.deposit_paise/100}},x=snapshot(q);
 check(paise(x.gap),r.gap_paise,'bad month gap');check(paise(x.projected),r.projected_paise,'bad month projection');
}
const poor={...base,month:12,caseId:null,paid:{12:700}};
check(paise(snapshot(poor).held),fixtures.S04_S06.held_paise,'actual');
check(paise(snapshot(poor).gap-snapshot(base).gap),fixtures.S04_S06.additional_gap_paise,'lost interest');
check(paise(snapshot(poor).gap-snapshot(withExtra(poor,1000)).gap),103000,'one-time extra');
check(paise(snapshot(poor).gap),1814815,'proposal does not mutate');
for(const r of fixtures.S06_S07_confirmed_new_cap_only.compare){
 const p=eventPlan('aarav_raise'),m=r.first_higher_deposit;
 const q=addMonthly(p,m,r.new_total_paise/100);
 check(-paise(snapshot(q).gap),r.margin_paise,'payday');
 check(paise(snapshot(q).projected),r.available_after_advance_paise,'end balance');
 check(minimum(p,m),[4298,4417,4561][m-13],'minimum');
 check(sched(p,m),3000,'original untouched');
 check(sched(q,m),4500,'proposed');
 check(sched(q,m-1),3000,'earlier deposit retained');
}
const cap=addMonthly(eventPlan('aarav_raise'),13,4500);
check(paise(snapshot({...cap,paid:{13:0}}).gap),215540,'raise stress');
const t={released:3000,cost:3000,priority:800,car:150,ride:50};
for(const a of [[true,7,false],[true,8,true],[false,2,false],[false,3,true]]){
 const s=rideState(t,Array(a[1]).fill(a[0]));
 check(s.stop,a[2],'stop');if(a[1]===8){check(paise(s.min),fixtures.S08.min_paise,'min');check(paise(s.max),fixtures.S08.max_paise,'max')}
}
const b={month:12,available:3700,family:3000,refund:2300,side:'before'};
check(badState(base,b).safe,700,'before');check(badState(base,{...b,side:'after'}).safe,3000,'after');
check(badState(base,{...b,refund:0}).safe,700,'pending');check(badState(base,{...b,available:0}).safe,0,'essentials first');
check(extract('I want a bike for ₹1,20,000 in two years').price,120000,'listing');
check(extract('Mujhe yeh bike 2 saal mein chahiye. Price ₹1.2 lakh hai.').price,120000,'lakh');
check(extract('Rs 1,20,000\n24 months').months,24,'date');
check(extract('₹1,20,000 or ₹1,40,000').price,null,'two prices');
check(extract('₹1,20,000, EMI ₹5,000').price,null,'EMI');
check(extract('₹1 lakh in 5 months').months,null,'horizon');
check(extract('12 months or 2 years').months,null,'conflicting dates');
check(extractMonth('₹3,000 ghar bhej diye. Ab ₹3,700 bache hain. Office se ₹2,300 aane hain.').available,3700,'Hinglish');
check(extractMonth('₹3700 left. Family and work.'),null,'unsupported');
// Regression checks for cash coverage, note roles, selected month and initial balance.
const uncovered={...b,available:2000};
check(badState(base,uncovered).safe,0,'uncovered family bill');
check(badState(base,uncovered).uncovered,1000,'short before reimbursement');
check(badState(base,uncovered).cleared,1300,'cover bill first');
check(badState(base,{...uncovered,refund:700}).cleared,0,'still negative');
check(badState(base,{...uncovered,side:'after'}).safe,2000,'no duplicate subtraction');
check(badState(base,{...b,available:4700}).cleared,3000,'monthly ceiling');
for(const line of [
 'I have ₹3,700 left. I already sent ₹3,000 home. Work owes me ₹2,300.',
 'I already sent ₹3,000 home. Work owes me ₹2,300. ₹3,700 left.',
 'I have ₹3,700 left. I send ₹3,000 home on the 8th. Work owes me ₹2,300 for travel.',
 '₹3,000 ghar bhej diye. Ab ₹3,700 bache hain. Office se ₹2,300 aane hain.']){
 const result=extractMonth(line);
 check(result.available,3700,'balance identified');
 check(result.family,3000,'commitment identified');
 check(result.refund,2300,'unpaid claim identified');
 check(result.side,'','require timing confirmation');
}
for(const s of ['₹3,700 ₹3,000 ₹2,300 family work','₹200 left. ₹300 home. ₹10 refund. ₹73 work.','₹3.7k left. ₹300 family. ₹2,300 work.','I sent ₹3,000 home and have ₹3,700 left. Work owes ₹2,300.'])check(extractMonth(s),null,'ambiguous');
const raise=eventPlan('aarav_raise');
for(const [m,miss] of [[13,215540],[14,368540],[15,521165]]){
 check(paise(stressStart(raise,m,4500)),miss,'miss chosen payday '+m);
 check(sched(raise,m),3000,'rehearsal leaves plan unchanged');
}
const t0={...base,price:125000,caseId:null},plus=withExtra(t0,1000);
check(snapshot(t0).held,40000,'opening unaffected');
check(snapshot(plus).held,41000,'count once at month zero');
check(paise(snapshot(plus).projected),11758175,'opening interest');
check(paise(snapshot(plus).gap),2023075,'revised opening gap');
check(Object.keys(plus.extras).length,0,'no deposit before month one');
check(rideState({...t,released:4500},[]).stop,true,'skip decided rides');
check(rideState({...t,released:4500},[]).min,1500,'floor after raise');
check(otherGoal('An ₹80,000 camera in two years'),true,'bike scope');
check(extract('Bike by March 2029').months,null,'unsupported date left blank');
console.log(checks+' client checks passed.');
`;
vm.runInNewContext(src+'\n'+code,{console,assert,structuredClone});
