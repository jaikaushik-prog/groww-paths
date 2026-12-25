// Reproducible fixture export. Every amount is in rupees.
import fs from 'node:fs';
import vm from 'node:vm';
export const E=vm.runInNewContext(fs.readFileSync('engine/policy.js','utf8')+'\nPaths;', {structuredClone});
const c={};
for(const id of ['base','dip','price','job','rate','rally','raise']){
 const p=E.eventPlan('aarav_'+id);
 c[p.caseId]={p,result:E.snapshot(p),decision:'hold'};
}
c.aarav_raise.starts=E.starts(c.aarav_raise.p,4500);
c.month_four=E.debtReview(2000,0);
for(const [name,cut,tight] of [['kabir_hold',15,1500],['kabir_change',15,0],['control_deeper_fall',30,0],['kabir_20',20,0]])c[name]=E.equityTest(cut,tight);
const p={...E.basePlan(),caseId:null,tight:3000,spare:3000,willing:2000};
const a=E.assessment(p,50);
c.control_gap_debt={p,approvedOnly:a.plan,projection:a.preview,eligible:a.canChoose};
// Controls only. They do not introduce goal types to the application.
const before=20000,allowed=1500,fall=.15;
c.control_short_over_limit={bill:90000,gross:47000+before+3000*6,move:before-Math.floor(allowed/fall)};
const rallied=17600*1.25;
c.control_near_target={bill:80000,cash:60000,rallied,move:Math.min(rallied,80000-60000),remaining:rallied-20000};
const quote=51100,fx=10000+500*84,need=quote-32000-6*3000,extra=3400-3000;
c.control_course_fee_fx={estimate:fx,confirmed:quote,need,lastStart:7-Math.ceil(need/extra)};
export const cases=c;
if(process.argv.includes('--export'))fs.writeFileSync('engine/scenarios.json',JSON.stringify({version:E.rules.version,currency:'INR',cases},null,2)+'\n');
