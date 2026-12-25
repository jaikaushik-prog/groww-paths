'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const ic=(n,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[n]||shapes.CircleCheck}</svg>`;

const logo=`<div class="brand"><svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><clipPath id="brand-crop"><circle cx="18" cy="18" r="18"/></clipPath><g clip-path="url(#brand-crop)"><path fill="#5367ff" d="M0 0h36v36H0z"/><path fill="#00b386" d="M-1 18l10-8 9 9L35 6v31H-1z"/><path fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" d="M-1 18l10-8 9 9L35 6"/></g></svg>Groww<span>Paths</span></div>`;
const btn=(a,label,cl='primary',ico='',off=false)=>`<button type="button" data-a="${a}" class="${cl}" ${off?'disabled':''}>${label}${ico?ic(ico,18):''}</button>`;
const tiny=(a,i,t)=>`<button type="button" data-a="${a}" class="tiny" title="${t}" aria-label="${t}">${ic(i)}</button>`;
const line=(k,v,cl='')=>`<div class="line ${cl}"><span>${k}</span><strong>${v}</strong></div>`;
const item=(a,i,t,sub='',v='')=>`<button class="item" data-a="${a}"><span class="icon">${ic(i,21)}</span><span class="words"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span>${v?`<b>${v}</b>`:''}${ic('ChevronRight',17)}</button>`;
const hint=(s,i='Info',cl='')=>`<div class="hint ${cl}">${ic(i,18)}<span>${s}</span></div>`;
const exp=(title,content)=>`<details><summary>${title}${ic('ChevronDown',17)}</summary><div class="details">${content}</div></details>`;
const choice=(a,t,on=false)=>`<button class="option" data-a="${a}" aria-pressed="${on}">${on?ic('Check',15):''}${t}</button>`;
const field=(id,name,v,unit='₹',extra='')=>`<label class="field" for="${id}"><span>${name}</span><span class="box">${unit==='₹'?'₹':''}<input id="${id}" type="text" autocomplete="off" inputmode="numeric" maxlength="12" ${extra} value="${v==null?'':Number(v).toLocaleString('en-IN')}" placeholder="Enter">${unit==='₹'?'':unit}</span></label>`;
const checked=(id,t,on=false)=>`<label class="check"><input type="checkbox" id="${id}" ${on?'checked':''}>${t}</label>`;
const val=id=>{const x=$(id).value.trim().replaceAll(',','');return /^\d+$/.test(x)&&+x<=1e7?Number(x):null};
const value=id=>$(id).value.trim();
const moneyGap=(gap,full=true)=>Math.abs(gap)<.005?'Just enough':inr(Math.abs(gap),full)+(gap>0?' short':' left');
const status=(gap)=>`<span class="${gap>.004?'red':'green'}">${moneyGap(gap)}</span>`;
const actions=(first,second='')=>`<div class="actions">${first}${second}</div>`;
const note=(id,t)=>`<textarea spellcheck="false" id="${id}" rows="2" maxlength="500" aria-label="${id==='note'?'Describe your goal':'Describe this month'}">${esc(t)}</textarea>`;
let timer,seq=0;
function notify(t){clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,3400)}
function warn(t,id){const el=document.querySelector('dialog[open] .error')||$('error');el.textContent=t;el.hidden=false;if(id&&$(id))$(id).focus();el.scrollIntoView({block:'nearest'});return false}
const err='<p class="error" role="alert" hidden></p>';
const dialog=$('sheet');
function close(){if(dialog.open)dialog.close();dialog.innerHTML='';document.body.classList.remove('modal')}
function sheet(title,html){
  close();dialog.innerHTML=`<div class="sheetTop"><h2 id="dialog-title">${title}</h2>${tiny('close','X','Close')}</div>${html}${err}`;
  dialog.showModal();document.body.classList.add('modal');dialog.scrollTop=0;
}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
const blankPlan=()=>({...basePlan(),caseId:null,held:null,monthly:null,price:null,months:null});
const newState=()=>({screen:1,goal:'',text:'',source:'From your note',saved:null,draft:blankPlan(),fees:'',reserve:false,edit:false,look:false,notice:null,version:1,proposal:null,kabir:null,bad:null,check:null,recovery:null,rides:null,payment:null,preview:false,ownership:null});
let st=newState();
const goal=()=>esc(st.goal||'Your goal');

const isService=()=>/\b(course|fee|fees|tuition|degree|wedding|travel|trip|vacation|holiday|rent|tour|event|education|admission|training|classes|school|deposit|exam|mba|college|studies|fund|savings|move|moving|relocation)\b/i.test(st.goal);
function workspaceTabs(){
 const demo=Boolean(st.suspended);
 return `<nav class="modeTabs" aria-label="Prototype view">
 <button type="button" data-a="myPlan" aria-pressed="${!demo}">My plan</button>
 <button type="button" data-a="judgeDemo" aria-pressed="${demo}">${ic('CirclePlay',17)}Judge demo</button>
 </nav>`;
}
function header(n){
 const demo=Boolean(st.suspended);
 const menu=demo?btn('examples',ic('PanelsTopLeft',18)+'<span>Cases</span>','demo','ChevronDown'):btn('about',ic('CircleHelp',18)+'How it works','infoBtn');
 const restart=demo?tiny('reset','RotateCcw','Restart Aarav’s demo'):n!==1||st.saved?tiny('reset','RotateCcw','Start over'):'';
 return `<header><div class="nav">${logo}${workspaceTabs()}<div class="navRight">${menu}${restart}</div></div></header>`;
}
function reset(){if(st.suspended)return demo('base');judgeView=null;st=newState();go(1)}
function go(n,stay=false){
 close();seq++;$('toast').hidden=true;st.screen=n;
 const data=[null,capture,confirmPlan,verdict,home,oneBad,recover,review,future][n]();
 const showLabel=st.goal&&n!==1&&!st.kabir&&!st.debt;
 const step=n<=3&&!st.edit&&!st.look&&!st.rechecking;
 const hero=showLabel&&n!==2?`<div class="mobileGoal">${ic('Flag',15)}<span>${goal()}</span></div>`:'';
 $('app').innerHTML=`${header(n)}
 <main class="s${n}${st.preview?' preview':''}"><div class="workspace"><aside>${data.left??goalSide(data.p||st.saved)}</aside>
 <section class="task" aria-labelledby="title">
 ${hero}<div class="context">${data.back?tiny(data.back,'ArrowLeft','Back'):''}<span>${data.kicker}</span>${step?`<div class="steps" aria-label="Step ${n} of 3">${[1,2,3].map(i=>`<i class="${i<=n?'done':''}"></i>`).join('')}</div>`:''}</div>
 <h1 id="title" tabindex="-1">${data.title}</h1>${data.intro?`<p class="lead">${data.intro}</p>`:''}
 <div class="content">${data.body}</div><p id="error" class="error" role="alert" hidden></p>${data.actions||''}
 </section></div></main>
 <footer>${ic('ShieldCheck',16)}<span>PMx simulation · No money moves</span>${st.suspended?btn('about','How it works','plain'):''}</footer>`;
 if(!stay){window.scrollTo(0,0);$('title').focus({preventScroll:true})}
 $('live').textContent=data.title;remember();
}
const progress=(held,target)=>`<div class="track" role="img" aria-label="${Math.round(100*held/target)}% of target held"><div style="width:${Math.min(100,100*held/target)}%"></div></div>`;
function journey(n){
 const stages=[['Flag','Set your goal','What will it cost and when is it due?'],['Wallet','Check your budget','See what fits after bills.'],['ChartPie','Review your plan','Decide where your money goes.']];
 return `<div class="journey"><div class="journeyTop"><span>Groww Paths</span><h2>${n===1?'From first deposit<br>to final payment':goal()}</h2></div>
 <svg class="pathArt" viewBox="0 0 420 158" fill="none" aria-hidden="true">
 <circle cx="306" cy="65" r="39" fill="#ffe6a1"/>
 <path d="M0 91C71 80 72 41 129 60S208 110 267 63S351 14 420 50V158H0Z" fill="#d0f0e4"/>
 <path d="M0 74Q50 54 132 102T313 90T420 56V158H0Z" fill="#9ddfc9"/>
 <path d="M0 103C90 112 122 133 220 92S338 47 420 67V158H0Z" fill="#60c4a9"/>
 <path d="M0 118Q70 95 136 124T292 116T420 92V158H0Z" fill="#219b80"/>
 <path d="M0 153C80 145 86 135 123 137Q230 144 295 129T420 119V158H0Z" fill="#08785e"/>
 <path d="M48 161C91 109 280 132 217 103C171 82 296 81 328 60" stroke="#effff8" stroke-width="14" stroke-linecap="round"/>
 <path d="M48 161C91 109 280 132 217 103C171 82 296 81 328 60" stroke="#51b89d" stroke-width="2" stroke-dasharray="5 5"/>
 <path d="M328 60V15" stroke="#192d45" stroke-width="3" stroke-linecap="round"/><path d="M329 16H371L360 26L371 36H329Z" fill="#5367eb"/>
 <g fill="#fbfffe" stroke-width="3" stroke="#097b64"><circle cx="116" cy="132" r="7"/><circle cx="224" cy="107" r="7"/><circle cx="328" cy="60" r="6"/></g>
 <path d="M50 44q7-3 12 2q3-7 12-7M89 25q5-2 9 2q3-5 9-5" stroke="#57998e" stroke-width="2" stroke-linecap="round"/>
 </svg><ol>${stages.map(([icon,name,desc],i)=>`<li class="${i+1<=n?'active':''}"><span>${ic(i+1<n?'Check':icon,19)}</span><div><b>${name}</b><small>${desc}</small></div></li>`).join('')}</ol></div>`;
}
function goalSide(p){
 const x=snapshot(p),time=p.months-p.month,paid=['paid','collected'].includes(st.payment?.stage),title=paid?(st.preview?'Simulated payment':'Payment recorded'):st.preview?'Payment preview':st.suspended?'Judge demo':'Your goal';
 return `<div class="goal ledgerCard"><div class="cardTop"><span>${ic('Flag',18)}${title}</span><h2>${goal()}</h2><div class="pair"><span>${time?time+' months left':'Payment date'}</span><b>${dueMonth(p.months)}</b></div></div>
 ${paid?`<div class="balance"><span>Left after payment</span><h2>${inr(x.held-st.payment.price,true)}</h2></div>`:`<div class="balance"><span>${st.preview?'Projected at deadline':p.month?'Balance after month '+p.month:'Starting balance'}</span><h2>${inr(x.held,true)}</h2>${progress(x.held,x.target)}<div class="pair"><span>${Math.floor(100*x.held/x.target)}% ${st.preview?'projected':'saved'}</span><span>of ${inr(x.target)}</span></div></div>`}
 ${time?`<div class="ledgerSub">${line('Next deposit',inr(x.next))}${line('Estimated at deadline',inr(x.projected,true))}</div>`:''}</div>`;
}
function captureFields(){
 const x=extract(st.text),name=labelFrom(st.text);
 if(!st.text.trim())return `<div class="draftTip">${ic('LockKeyhole',16)}<span>Your note stays in this browser. Use fictional numbers.</span></div>`;
 return `<div class="draft"><div class="pair"><b>${esc(st.source)}</b><span>Editable next</span></div>
 ${line('Goal',name?esc(name):'Add a name')}${line('Cost today',x.price?inr(x.price):'Add cost')}${line('Deadline',x.months?dueMonth(x.months)+' · '+x.months+' mo':'Add a date')}
 ${x.held!=null?line('Already saved',inr(x.held)):''}${x.monthly!=null?line('Monthly limit',inr(x.monthly)):''}
 ${x.offers||x.fees?hint('Confirm the full cost. Instalments and partial quotes can be misleading.','Info','amber'):''}</div>`;
}
function capture(){
 return {left:journey(1),kicker:'01  /  Goal',title:'What are you saving for?',intro:'Tell us your goal, its cost today and when you’ll need the money, 6 to 36 months from now.',body:`
 <div class="composer"><textarea id="note" spellcheck="false" aria-label="Describe your goal" rows="3" maxlength="500" placeholder="I’m saving for …&#10;It costs ₹… and I need it in … months.">${esc(st.text)}</textarea>
 <div class="tools">${btn('upload',ic('ImagePlus',18)+'Screenshot','tool')}${btn('voice',ic('Mic',18)+'Voice sample','tool')}</div></div>
 <div id="extracted" aria-live="polite">${captureFields()}</div>`,
 actions:actions(btn('next1','Continue to budget','primary','ArrowRight'),btn('manual','Enter details manually','plain'))};
}
function enter(manual){
 const x=extract(st.text);
 st.manual=manual;
 if(st.draftSource!==st.text||st.manualDraft!==manual){
   st.goal=manual?'':labelFrom(st.text);
   st.draft={...blankPlan(),...(!manual?{price:x.price,months:x.months,held:x.held,monthly:x.monthly}:{})};
   st.draftSource=st.text;st.manualDraft=manual;
   st.fees='';st.reserve=false;
 }
 go(2)
}

const feeChoices=()=>choice('fee-yes','Yes',st.fees==='yes')+choice('fee-unsure','Unsure',st.fees==='unsure');
function confirmPlan(){
 const p=st.draft,edit=st.edit,monthly=edit?sched(p,p.month+1):p.monthly;
 const adjustable=!p.month&&!(edit&&(p.opening||p.equity||Object.keys(p.orders).length));
 const entered=st.tightKnown??(p.tight!=null?'yes':'');
 const flexible=st.flexKnown??(p.spare==null?'':p.spare?'yes':'no');
 return {left:edit||st.rechecking?goalSide(st.saved):journey(2),back:edit||st.rechecking?'home':'capture',kicker:edit?'Edit goal':st.rechecking?'Review risk':'02  /  Budget',title:edit?'Update your plan':'What fits your budget?',body:`
 <div class="form">
 ${!edit&&!st.rechecking?`<label class="nameLabel" for="goalName">Goal name<input autocomplete="off" type="text" id="goalName" value="${esc(st.goal)}" placeholder="Name your goal" maxlength="55"></label>`:''}

 ${field('price',p.month?'Starting cost':'Full cost today',p.price,'₹',p.month||st.rechecking?'readonly':'')}
 ${field('months',p.month?'Payment month':'Time to goal',p.months,p.month?'of plan':'months',st.rechecking?'readonly':'')}
 ${!p.month?`<div class="fees"><span>Includes all required fees? *</span><div class="options" id="fees">${feeChoices()}</div><p id="feeNote" class="fine amber" ${st.fees==='unsure'?'':'hidden'}>You can check an estimate. Confirm the full bill to save.</p></div>`:''}
 <h3>What you can set aside</h3>
 ${field('held',p.month?'Starting balance':'Already saved',p.held,'₹',adjustable&&!st.rechecking?'':'readonly')}
 ${!edit&&!st.rechecking?exp('Already invested some of this?',`<p>Included in the amount above. Enter the current values, excluding your emergency savings.</p>${field('existing','In debt funds',p.existing)}${field('equity','In equity',p.equity)}`):''}
 ${field('monthly','Monthly limit after bills',monthly,'₹',st.rechecking?'readonly':'')}
 ${checked('reserve','I’ve kept emergency money separate. *',st.reserve)}
 <details class="riskBox" ${p.tight!=null||p.willing!=null||p.spare!=null||st.rechecking?'open':''}>
 <summary>Check my risk limits ${ic('ChevronDown',17)}</summary>
 <h3>If one payday is tight</h3>
 <p class="fine">How much could you still put aside after bills?</p>
 <div class="options" id="tightChoices">${choice('tight-full','Full amount',entered==='yes'&&p.tight===monthly)}${choice('tight-zero','₹0',p.tight===0)}${choice('tight-other','Other',entered==='yes'&&!!p.tight&&p.tight!==monthly)}${choice('tight-unknown','Unsure',!entered)}</div>
 <div id="tightBox" ${entered==='yes'&&!!p.tight&&p.tight!==monthly?'':'hidden'}>${field('tight','On a tight payday',p.tight)}</div>
 <p class="question">Could you cover a shortfall from other money?</p>
 <p class="fine">Exclude borrowing, money already counted and emergency savings.</p>
 <div class="options" id="flexChoices">${choice('flex-no','No',flexible==='no')}${choice('flex-yes','Yes, up to…',flexible==='yes')}${choice('flex-unknown','Unsure',!flexible)}</div>
 <div id="spareBox" ${flexible==='yes'?'':'hidden'}>${field('spare','Available backup',p.spare||null)}</div>
 <p class="fine">Backup is never added to your balance.</p>
 <h3>What fall would you accept?</h3>
 <p class="fine">A fund could leave you with less than projected. Enter the most you’d be comfortable losing from that estimate. ₹0 or blank keeps new money in savings.</p>
 ${field('comfort','Acceptable fall · optional',p.willing)}</details><p class="fine">Optional. With no loss limit, new deposits stay in savings.</p>
 </div>${p.month?hint('Your recorded deposits stay unchanged.','ShieldCheck'):''}`,
 actions:actions(btn('next2',edit?'Review changes':'Check my plan'))}
}
const selectedIn=id=>$(id).querySelector('[aria-pressed="true"]')?.dataset.a.split('-')[1];
async function confirmDetails(){
 const price=val('price'),months=val('months'),monthly=val('monthly'),held=val('held'),p=st.draft;
 const errors=[];
 if($('goalName')){st.goal=value('goalName').replace(/\s+/g,' ');if(!st.goal||!/[\p{L}]/u.test(st.goal))errors.push(['goalName','Name the goal you are saving for.'])}
 const tightChoice=selectedIn('tightChoices'),flex=selectedIn('flexChoices');
 const tight=tightChoice==='full'?monthly:tightChoice==='zero'?0:tightChoice==='other'?val('tight'):null;
 const spare=flex==='no'?0:flex==='yes'?val('spare'):null;
 const existing=$('existing')?val('existing'):p.existing,equity=$('equity')?val('equity'):p.equity;
 if(!price)errors.push(['price','Enter the full price in whole rupees.']);
 if(!months||months<6||months>36||months<=p.month)errors.push(['months','Choose a month from '+Math.max(6,p.month+1)+' to 36.']);
 if(!p.month&&(!st.fees||(st.edit&&st.fees!=='yes')))errors.push(['fees',st.edit?'Confirm the full price to update this plan.':'Check whether the price includes registration and insurance.']);
 if(held==null||monthly==null)errors.push([held==null?'held':'monthly','Enter the savings and monthly limit, including zero.']);
 if(existing===null||equity===null||existing+equity>held){
  if($('existing'))$('existing').closest('details').open=true;
  errors.push(['held','Debt and equity together cannot exceed the saved amount.']);
 }
 if(!$('reserve').checked)errors.push(['reserve','Confirm your emergency savings are separate.']);
 if(tightChoice==='other'&&(tight===null||tight>monthly))errors.push(['tight','Enter an amount within your monthly limit.']);
 if(flex==='yes'&&!spare)errors.push(['spare','Confirm an amount or choose No.']);
 if(errors.length){
  for(const [id] of errors)$(id)?.setAttribute('aria-invalid','true');
  return warn(errors.map(e=>e[1]).join('\n'),errors[0][0])
 }
 const willing=val('comfort');
 if(value('comfort')&&willing===null)return warn('Enter a whole rupee amount, or leave blank.','comfort');
 const q={...p,price,months,held,existing,equity,spare,tight,willing};
 if(!p.month){q.monthly=monthly;q.future={}}
 else if(monthly!==sched(p,p.month+1))q.future=addMonthly(p,p.month+1,monthly).future;
 if(!st.edit)q.opening=existing;
 q.caseId=st.suspended&&regular(q)&&!p.month?'aarav_base':null;
 st.reserve=true;st.draft=q;
 if(st.edit)return propose(q,'edit',2);
 st.share=50;st.analysis=await service('plan',{p:q,share:50});
 go(3)
}

function amounts(p,showGap=true){
 const x=snapshot(p);
 return `<div class="values">${line('Projected balance',inr(x.projected,true))}${line(p.quote?'Updated cost at deadline':'Estimated cost at deadline',inr(x.target))}${showGap?line(x.gap>0?'Still needed':'Left over',inr(Math.abs(x.gap),true),x.gap>0?'deficit':'surplus'):''}</div>`
}
function splitTable(c1,c2,a,b){
 const cells=['Savings','Debt','Equity'].map((t,i)=>`<tr><th scope="row"><i class="dot d${i}"></i>${t}</th><td>${inr(a[i])}</td><td>${inr(b[i])}</td></tr>`).join('');
 return `<table><thead><tr><th>Where</th><th>${c1}</th><th>${c2}</th></tr></thead><tbody>${cells}</tbody></table>`
}
function method(p){return exp('How we calculated this',methodBody(p))}
function methodBody(p){
 const f=snapshot(p);
 return `${line('Starting savings',inr(p.held))}${line('Total contributions',inr(f.inflow-p.held))}${line('Interest credited',inr(f.projected-f.inflow,true))}${line('Price rise since quote',inr(f.target-(p.quote?.value||p.price),true))}<p>We add deposits at month-end. Savings earn an illustrative 3% and debt 7% on each month’s opening balance. We assume no gains on equity. Interest accrues monthly and posts every 12 months. We exclude uncredited interest. The target grows at an assumed 5% annually from the latest quote, prorated exponentially for part years.</p><p>Illustration before tax and charges. Rates and prices can change. Debt at 7% is an illustration, with the same timing and no guarantee.</p>`
}
function estimateGap(g){
 if(!paise(Math.abs(g)))return 'Just enough';
 if(Math.abs(g)<1)return moneyGap(g,true);
 return 'About '+moneyGap(Math.round(g),false);
}
function verdict(){
 const p=st.look?st.saved:st.draft,x=snapshot(p),a=st.analysis,unknown=st.fees==='unsure'&&!st.look;
 const selected=x.heldSplit[1]+x.heldSplit[2]>0||x.nextSplit[1]>0;
 const reasons={existing:'You already hold investments. Check the existing balance separately from the next deposit.',covered:'Savings already cover the purchase in this estimate. There is no reason to add risk.',time:'There isn’t enough earning time to justify a new fund deposit after a fall.',unknown:'We don’t know how much you could cover on a tight payday. Keep new deposits in savings.',unwilling:'You haven’t confirmed a loss you’d accept. Keep new money in savings.',none:'Your loss limit is zero. Keep new deposits in savings.',capacity:'The fund comparison needs more backup than you confirmed. Savings stay selected.',choice:'You can compare a fund split. Savings stay selected unless you review and approve a change.'};
 const move=a?.reduce&&(a.reduce.opening!==p.opening||a.reduce.equity!==p.equity);
 const reconsider=st.look&&!p.month&&!selected&&!unknown&&!st.check;
 return {p,back:st.look?'home':'confirm',kicker:st.look?'Allocation · '+dueMonth(p.months):'03  /  Plan · '+dueMonth(p.months),title:estimateGap(x.gap),body:`
 ${unknown?hint('Estimate only. Confirm the full price before saving.','Info','amber'):''}
 ${amounts(p,false)}
 <p class="fine">${st.look?'Based on recorded deposits and your remaining plan.':'Based on '+inr(p.monthly)+' a month.'} We assume 5% annual cost growth, 3% on savings${selected?', 7% on debt':''} and no equity gains.</p>
 ${!st.look&&a.min>p.monthly&&!selected?`<p class="reason">Savings would need <b>${inr(a.min)} a month</b>. That’s ${inr(a.min-p.monthly)} above your limit. We’ve kept your budget and date.</p>`:''}
 <h3>${selected?'Current allocation':'Keep it in savings'}</h3>
 ${splitTable('Held now','Next deposit',x.heldSplit,x.nextSplit)}
 ${st.look?`<p class="reason">${selected?'Your approved split is shown above. A shortfall never increases your risk.':'New deposits stay in savings. A shortfall alone cannot justify taking a risk.'}</p>
 ${selected?line('After the modelled fall',status(x.target-x.stress)):''}
 ${reconsider?btn('recheck','Review risk and budget','plain'):''}`:
 `<p class="reason">${reasons[a.reason]}</p>
 ${a.existing?`${line('After the modelled fall',status(x.target-x.stress))}${move&&p.tight!==null&&p.spare!==null&&p.willing!==null&&!unknown?btn('reduce','Review a smaller exposure','secondary'):hint('No existing holding changes without a review.')}`:
 `${line('All debt at 7% · illustration',status(a.all.gap))}
 ${btn('compare','Compare risk and returns','plain','ChevronRight')}`}`}
 ${method(p)}`,
 actions:st.look?actions(btn('home',st.suspended?'Back to the demo':'Back to my plan')):unknown?actions(btn('confirm','Check purchase price')):actions(btn('save',selected?'Save this allocation':'Save my plan'),btn('confirm','Edit budget','plain'))};
}
async function compare(share=st.share){
 const p=st.draft;
 if(share!==st.share){st.analysis=await service('plan',{p,share});st.share=share}
 const a=st.analysis,x=a.preview;
 const why={time:'No deposit earns enough extra after stress.',covered:'Savings cover the bill. Keep the simpler plan.',unknown:'Confirm your tight payday and backup first.',unwilling:'Confirm what loss you would accept.',none:'The lower of capacity and comfort is zero.',capacity:'The split exceeds your limits or weakens the protected amount.'};
 sheet('What could a debt fund change?',`<p>Compare with savings. Debt could earn more, but its value can fall. No equity return is assumed.</p>
 ${a.until>=0?`<h3>Share going to debt</h3><div class="options shares">${[25,50,75,100].map(n=>choice('share-'+n,n+'%',share===n)).join('')}${a.hasMinimum?choice('share-minimum','Smallest fit',share==='minimum'):''}</div>
 <p class="fine">${share==='minimum'?'The smallest total in debt that covers the stressed bill, starting with the earliest rupees.':'Applies to the starting balance and deposits through month '+a.until+'.'} Later deposits go to savings.</p>
 ${splitTable('At setup','First deposit',x.heldSplit,x.nextSplit)}`:''}
 ${line('Savings only',status(a.base.gap))}
 ${line('Selected split',status(x.gap))}
 ${line('3.5% fall in projected debt',inr(x.loss,true))}
 ${line('After this fall',status(x.target-x.stress))}
 ${p.tight!==null?line('Plus one tight payday',status(x.target-a.low)):''}
 ${line('Larger fall of 10% alone',status(x.target-x.severe))}
 ${line('Loss capacity',p.tight===null||p.spare===null?'Unknown':inr(a.capacity,true))}
 ${line('Fall you would accept',p.willing===null?'Unknown':inr(p.willing))}
 ${line('Lower limit applies',inr(a.room,true))}
 <p class="fine">Capacity uses any savings above the bill after one tight payday, plus separate backup. Backup never counts towards the projected balance. Losses can be larger.</p>
 ${a.canChoose&&st.fees==='yes'?`${checked('willing','I would accept the illustrated '+inr(x.loss,true)+' fall. I understand the loss could be larger.')}
 ${actions(btn('chooseSplit','Review this split'),btn('close','Keep savings','plain'))}`:`${hint(st.fees!=='yes'?'Confirm the complete price first.':why[a.reason]||'Keep savings for this purchase.')}${actions(btn('close','Keep savings'),btn('confirm','Edit details','plain'))}`}`);
}
async function chooseSplit(){
 if(!$('willing')?.checked)return warn('Only continue if you are comfortable with this loss.','willing');
 await propose(st.analysis.plan,'allocate',3);
}
function allocationReview(pr){
 const {before:f,after:g}=pr.expected,reduce=pr.type==='reduce',p=pr.q;
 return {p:pr.review.p,back:'editProposal',kicker:'Review allocation',title:reduce?'Reduce the amount at risk?':'Use this debt split?',body:`
 ${splitTable('Now','Proposed',f.heldSplit,g.heldSplit)}
 <h3>Next deposit</h3>${splitTable('Current','Proposed',f.nextSplit,g.nextSplit)}
 ${line('Keep current plan',status(f.gap))}${line('After the change',status(g.gap))}
 ${line('Tested loss after change',inr(g.loss,true))}
 ${line('With one tight payday too',status(g.target-Paths.worst(p)))}
 <p class="reason">${reduce?'Less exposure also means giving up possible gains.':(Object.keys(p.orders).length?'Deposits after month '+Math.max(...Object.keys(p.orders).map(Number))+' go to savings.':'All new deposits go to savings.')} We test a 3.5% fall in projected debt and 15% in equity. Larger losses are possible.</p>${hint('Only this simulation changes. No order is placed.','ShieldCheck')}`,actions:reviewButtons()};
}

// S04. Events affect what needs attention, without changing a confirmed instruction.
const events={
 aarav_dip:['Equity fell 15%','You hold ₹0 in equity. Your savings and funding gap are unchanged. Nothing to approve.'],
 aarav_price:['The bike price rose 10%','The new ₹1,32,000 quote adds ₹6,300 to the price at month 24. Your savings split stays the same.'],
 aarav_job:['Two deposits paused','The example skips months 12 and 13 after a job loss. Deposits resume in month 14. This month’s interest is still pending.'],
 aarav_rate:['Policy rates fell by 0.5 percentage points','The assumed savings rate stays at 3%. You hold no debt. The illustrative debt gap rises from ₹9,593 to ₹10,250. Nothing to approve.'],
 aarav_rally:['Equity rose 25%','You hold ₹0 in equity and about 59% of the estimated bike price in savings. Nothing to approve.'],
 aarav_raise:['Your pay rose 20%','Your monthly limit stays at ₹3,000 until you confirm what’s available after bills.']
};
function notice(title,text,i='Info'){
 const receipt=i==='CircleCheck';
 return `<div class="notice${receipt?' receipt':''}">${receipt?ic(i,20):''}<div><b>${title}</b><p>${text}</p></div></div>`;
}
function setNotice(t,x,i){st.notice=[t,x,i||'CircleCheck']}
function home(){
 if(st.debt||st.kabir)return caseHome();
 const p=st.saved,x=snapshot(p),end=p.month>=p.months,isRaise=p.caseId==='aarav_raise',job=p.caseId==='aarav_job',e=events[p.caseId],r=st.recovery,check=st.check;
 if(end||st.preview)return finish(p,x);
 const due=p.month+1,short=x.gap>.004;
 const opening=st.suspended&&p.caseId==='aarav_base'&&!p.month&&!check&&!st.notice&&regular(p);
 const profile=opening?'Aarav, 23, works in sales in Indore. He earns ₹35,000 a month and can save '+inr(p.monthly)+'. The bike costs '+inr(p.price)+' today. His emergency fund is separate.':'';
 const needsReview=!st.kept&&r&&short&&r.type!=='limit',promptLimit=isRaise&&!st.kept;
 const report=check?notice('Check saved. No deposit recorded.',check.remind?'Only count the refund if it arrived.':'Record one total. Don’t add the same refund twice.','CircleCheck'):st.notice?notice(...st.notice):'';
 const record=btn('actual','Record month '+(check?.month||(job?14:due))+' deposit',promptLimit||needsReview?'plain':'primary');
 const primary=opening?btn('bad','Try One Bad Month'):check?btn('actual','Record month '+check.month+' total'):promptLimit?(r?.type==='limit'?btn('recovery','Compare start dates'):btn('limit','Check my new limit')):needsReview?btn('recovery','Review the gap'):record;
 const label=job?'Next deposit · Month 14':'Month '+due+' plan'+(x.nextSplit[1]?' · Split':' · Savings');
 return {intro:profile,kicker:opening?'PMx case · '+p.months+' months':check?'Deposit pending':p.month?'Month '+p.month+' of '+p.months:'Your plan · '+p.months+' months',title:check?'Month '+check.month+' check-in':e&&!st.notice?e[0]:short?estimateGap(x.gap):'On track for '+dueMonth(p.months),body:`
 ${e&&!st.notice&&!check?`<p class="reason">${e[1]}</p>`:report}
 ${amounts(p,Boolean(check||e&&!st.notice||!short))}
 <div class="deposit${opening?' firstPayday':''}">${opening?`<b>Month 12 · A tight payday</b><p>He has ₹3,700 left, sends ₹3,000 home and is waiting for a ₹2,300 refund. How much can he save today?</p>`:check?`${line('Checked amount',inr(check.safe))}<p class="fine">${check.month>due?'Recording month '+check.month+' assumes full deposits in months '+due+'–'+(check.month-1)+'. ':''}Only confirm what actually arrived.</p>`:line(label,job?'₹3,000':inr(x.next))}
 ${primary}${check?btn('clearCheck','Dismiss check','plain'):promptLimit||needsReview?record:''}</div>
 <div class="links">
 ${opening?item('allocation','ChartPie','See the starting allocation','How the ₹40,000 and each ₹3,000 deposit are split')+item('actual','Wallet','Record month 1 deposit','Go through the plan one month at a time'):''}
 ${!opening&&!check&&!job?item('bad','CalendarClock','One Bad Month','Check how much you can spare this payday'):''}
 ${r&&short&&st.kept&&r.type!=='extra'?item('recovery','CalendarClock','Review the gap','See what changed'):short&&!check&&!job&&!isRaise&&!needsReview?item('limit','TrendingUp','Compare a higher deposit','Only if more is available after bills'):''}
 ${!opening?item('allocation','ChartPie','Where my money goes'):''}
 ${item('rides','Route','Try Your Future','Check your monthly budget after reaching this goal')}
 ${!check?item('advance','Flag','Preview payment day',dueMonth(p.months)+' · Assume the remaining deposits arrive'):''}
 </div>`,
 actions:check||job?'':actions(`<div class="inline">${btn('edit','Edit goal details','plain')}${btn('price','Update price','plain')}</div>`)};
}

function recordSheet(){
 const p=st.saved,b=st.check,m=b?.month||(p.caseId==='aarav_job'?14:p.month+1);
 const limit=sched(p,m);
 sheet('What reached your goal?',`<p>Month ${m} · ${b&&m>p.month+1?'Assumes all '+(m-1)+' earlier deposits arrived. ':''}Leave out any pending reimbursement.</p>
 ${field('actualAmount','Total deposited this month',b&&!st.suspended?b.safe:null)}
 <div class="options">${[...new Set([0,...(b?[b.safe]:[]),limit])].map(x=>choice('actual-'+x,inr(x))).join('')}</div>
 ${actions(btn('record','Confirm deposit'),btn('close','Cancel','plain'))}`)
}
async function recordDeposit(){
 let p=st.saved,b=st.check,m=b?.month||(p.caseId==='aarav_job'?14:p.month+1),v=val('actualAmount'),limit=sched(p,m);
 if(v==null||v>limit)return warn('Enter an amount from ₹0 to '+inr(limit)+'. Review any extra money separately.','actualAmount');
 const old=snapshot(p),before=structuredClone(p);
 const receipt=await service('record',{p,at:m,deposit:v});p=st.saved=receipt.plan;
 st.check=null;st.notice=null;st.version++;let x=snapshot(p);
 st.kept=false;st.recovery=v!==limit?{type:'short',old:old.gap,delta:x.gap-old.gap,before,miss:limit-v,m}:null;
 setNotice('Month '+m+' recorded',inr(v)+' reached the goal fund. '+(v===limit?'Your plan is unchanged.':'Your future deposits stay the same.'));
 go(v!==limit&&x.gap>.004&&m<p.months?6:4);
}
function priceSheet(){
 const p=st.saved;
 sheet('Update the full cost',`<p>Use a confirmed quote for month ${p.month}. This changes the estimate. Your deposits stay the same.</p>${field('quote','Price now',Math.round(quote({...p,months:p.month})))}${actions(btn('confirmPrice','Update estimate'),btn('close','Cancel','plain'))}`);
}
function confirmPrice(){
 const n=val('quote'),p=st.saved;if(!n)return warn('Enter a confirmed price.','quote');
 const old=snapshot(p).gap;p.quote={value:n,at:p.month};if(!p.month){p.price=n;p.quote=null}
 p.caseId=null;st.version++;st.check=null;
 const delta=snapshot(p).gap-old;
 st.kept=false;st.recovery=Math.abs(delta)>.004?{type:'price',old,delta}:null;
 setNotice('Quote updated',inr(n)+' confirmed for month '+p.month+'. Your existing instructions stay in place.');go(delta>.004&&snapshot(p).gap>.004?6:4);
}
function finish(p,x){
 const pay=st.payment,preview=st.preview;
 const held=preview?x.projected:x.held,done=pay?.stage==='collected',pending=pay?.stage==='unknown';
 const when=preview?'Payment preview · '+dueMonth(p.months):'Month '+p.months+' · Payment date';
 const exit=preview?btn('exitPreview',st.suspended?'Back to the demo':'Back to my plan','plain'):'';
 const side=preview?goalSide({...p,month:p.months,caseId:null}):goalSide(p);
 if(pay?.stage==='paid'||done){
  return {left:side,back:preview?'exitPreview':'',kicker:when,title:done?(preview?'Goal complete in this preview':'Goal complete'):isService()?'Payment recorded':'Confirm receipt',body:
  notice(done?goal()+' · Complete':preview?'Simulated payment':'External payment recorded',done?'You’ve reached your goal.':isService()?'Check that your payment was accepted.':'Confirm you received what you paid for.','CircleCheck')+
  line(preview?'Projected at deadline':'Available at deadline',inr(held,true))+line('Final bill',inr(pay.price))+line('Left after payment',inr(held-pay.price,true))+
  (preview?hint('This is a preview. Your saved balance and deposits are unchanged.'):''),actions:done?actions(preview?btn('exitPreview',st.suspended?'Back to the demo':'Return to my plan'):btn('reset',st.suspended?'Restart demo':'Start over')):actions(btn('collected',isService()?'Confirm goal reached':'Confirm I received it'),exit||btn('wait','Still waiting','plain'))};
 }
 const gap=(pay?.price??x.target)-held,short=gap>.004;
 return {left:side,back:preview?'exitPreview':'',kicker:when,title:pending?'Check the payment first':short?moneyGap(gap)+' at the deadline':pay?.stage==='ready'?'The bill fits your budget':'Check the final cost',body:`
 ${preview?`<p class="reason">This preview assumes all ${p.months-p.month} remaining deposits arrive. Your saved balance is still ${inr(x.held,true)}.</p>`:''}
 ${line(preview?'Projected balance':'Balance at deadline',inr(held,true))}${line(pay?.price?'Confirmed bill':'Estimated final cost',inr(pay?.price||x.target,true))}${line('After payment',status(gap))}
 ${pending?hint('Check the status before trying again. An uncertain payment keeps this goal open.','CircleAlert','amber'):short?hint('You cannot mark this goal as paid while the bill exceeds the balance.','Info','amber'):hint('Check the final amount and access to funds. No payment is made here.','ShieldCheck')}
 ${method(p)}`,actions:actions(pay?.stage==='ready'?btn('paid',preview?'Simulate external payment':'I paid outside Groww'):btn('bill',pending?'Recheck payment details':'Check final price'),`${pay?.stage==='ready'?btn('uncertain','Payment is uncertain','plain'):''}${exit||btn('holdEnd','Keep goal open','plain')}`)}
}
function bill(){
 sheet('Verify the final bill',`${field('bill','Final cost',st.payment?.price??Math.ceil(snapshot(st.saved).target))}${checked('funds',st.preview?'Assume the projected funds are accessible by the deadline.':'I can access the goal balance today.')}${actions(btn('billcheck','Check amount'),btn('close','Cancel','plain'))}`)
}

// S05. A rehearsal never writes to the ledger. recordDeposit() is the only actual confirmation.
function startBad(){
 const p=st.saved;
 if(!st.suspended){
  st.bad={month:p.month+1,available:null,family:0,refund:0,side:null,text:'',draft:true};
 }else{
  const month=!p.month&&p.months>=12?12:p.month+1;
  st.bad={month,available:3700,family:3000,refund:2300,refundState:'pending',side:'before',text:'I have ₹3,700 left. I send ₹3,000 home on the 8th. Work owes me ₹2,300 for travel.'};
 }
 go(5)
}
function monthInputs(b){
 return `${st.suspended?note('monthNote',b.text)+`<div class="inline">${btn('readNote','Read note','plain')}${btn('sentExample','Try a paid example','plain')}</div>`:
 `<details class="monthCapture"><summary>Use a note instead ${ic('ChevronDown',17)}</summary>${note('monthNote',b.text)}${btn('readNote','Read note','plain')}<p class="fine">Use separate sentences for your balance, family payment and refund. Check the amounts below.</p></details>`}
 ${field('free','Balance after other bills',b.available)}
 ${field('family','Family payment',b.family)}
 <div id="timingBox" ${b.family?'':'hidden'}><p class="question">Is this balance from before or after sending money home?</p><div class="options" id="side">${choice('side-before','Before',b.side==='before')}${choice('side-after','After',b.side==='after')}</div></div>
 ${field('refund','Reimbursement',b.refund)}
 <div id="refundBox" ${b.refund?'':'hidden'}><p class="question">What happened to the reimbursement?</p><div class="options refunds" id="refundChoices">${refundButtons()}</div><p class="fine" id="guess">Confirm the status even if it appears in your note.</p></div>
 <p class="fine">Leave payments and refunds at ₹0 if they don’t apply. Exclude emergency savings.</p>`;
}
function refreshMonthFields(){
 $('timingBox').hidden=!val('family');$('refundBox').hidden=!val('refund');
}
function oneBad(){
 const p=st.saved,b=st.bad;
 if(b.draft)return {kicker:'One Bad Month · Month '+b.month,back:'home',title:'What can you spare today?',intro:'Your planned deposit is '+inr(sched(p,b.month))+'. Check a smaller amount before recording it.',body:monthInputs(b),actions:actions(btn('applyBad','Check this payday'),btn('dismissBad','Leave plan unchanged','plain'))};
 const z=badState(p,b),before=b.side==='before',canCheck=z.cleared>z.safe;
 const explain=z.uncovered?'Your family payment is '+inr(z.uncovered)+' short. Cover it before making any deposit.':b.family?before?'Set aside the family payment first.':'The family payment is already reflected in this balance.':'Your monthly limit still applies.';
 const title=z.safe?inr(z.safe)+' fits today':z.uncovered?'Bills come first':'No deposit fits today';
 return {kicker:'One Bad Month · Month '+b.month,back:'home',title,body:`
 <p class="fine drill">Rehearsal only. ${b.month>p.month+1?'Assumes full deposits through month '+(b.month-1)+'. ':''}No deposit is recorded.</p>
 ${b.family?`<p class="prompt" id="when">Was ${inr(b.available)} your balance before or after sending ${inr(b.family)} home?</p>
 <div class="options timing" aria-labelledby="when" role="group">${choice('timing-before','Before sending',before)}${choice('timing-after','After sending',!before)}</div>`:''}
 <div class="equation">${line('Balance after other bills',inr(b.available))}
 ${b.family?line('Family payment',before?'−'+inr(b.family):'Already sent'):''}
 ${line('Fits within '+inr(z.limit)+' limit',inr(z.safe),'total')}</div>
 <p class="reason ${z.uncovered?'amber':''}">${explain}</p>
 ${b.refund?line(refundWords[b.refundState],inr(b.refund)):''}
 ${b.refund&&b.refundState!=='pending'?hint('Nothing extra counted. '+(b.refundState==='included'?'It is already in this balance.':'Only use money you know has cleared.')):''}
 ${btn('badedit',ic('Pencil',16)+'Edit note or amounts','plain')}
 <h3>Effect on your goal in month ${p.months}</h3>
 ${z.safe>0?line('Save '+inr(z.safe),moneyGap(z.gap(z.safe))):''}
 ${line('Skip this month',moneyGap(z.gap(0)))}
 ${canCheck?line(inr(z.cleared)+' if cleared',moneyGap(z.gap(z.cleared))):''}
 ${z.uncovered&&canCheck?'<p class="fine">After covering the bill and receiving the refund.</p>':''}`,
 actions:actions(st.suspended?btn('remind',canCheck?'Save a check for day 20':'Save this check'):btn('checkedDeposit','Review month '+b.month+' deposit'),btn('dismissBad','Leave plan unchanged','plain'))};
}

function updateTiming(side){
 const b=st.bad;
 b.side=side;
 if(st.suspended)b.text=monthText(b);
 go(5,true);
 document.querySelector('[data-a="timing-'+side+'"]').focus({preventScroll:true});
}
const refundWords={pending:'Refund still due',included:'Already in balance',unknown:'Refund unclear',cancelled:'Refund cancelled'};
const refundButtons=state=>Object.entries(refundWords).map(([id,t])=>choice('refund-'+id,t,id===state)).join('');
function monthText(b){
 return 'I have '+inr(b.available)+' left. '+(b.side==='before'?'I will send ':'I already sent ')+inr(b.family)+' home. '+refundWords[b.refundState]+' · work refund '+inr(b.refund)+'.';
}
function badEdit(){
 sheet('Check this month',monthInputs(st.bad)+actions(btn('applyBad','Compare amounts')))
}
function parseBad(){
 const z=extractMonth(value('monthNote'));
 if(z){$('free').value=z.available;$('family').value=z.family;$('refund').value=z.refund}
 else for(let n of ['free','family','refund'])$(n).value='';
 $('side').innerHTML=choice('side-before','Before')+choice('side-after','After');
 $('refundChoices').innerHTML=refundButtons();$('guess').textContent=z?'Draft reading · '+refundWords[z.guess]+'. Please confirm.':'Check the refund manually.';
 refreshMonthFields();
 if(!z)return warn('Check the three amounts manually. The note wasn’t clear.');
 if(dialog.open)dialog.querySelector('.error').hidden=true;else $('error').hidden=true;
}
async function applyBad(){
 const available=val('free'),family=val('family'),refund=val('refund');
 const side=family?selectedIn('side'):'after';
 if([available,family,refund].includes(null))return warn('Check your amounts. Enter zero if a payment doesn’t apply.');
 if(!side)return warn('Select Before or After for the family payment.');
 const refundState=refund?selectedIn('refundChoices'):'unknown';if(!refundState)return warn('Confirm whether the refund is included, pending, cancelled or unclear.');
 const b={available,side,family,refund,refundState,month:st.bad.month},noteText=value('monthNote');
 await service('refund',{p:st.saved,b});
 st.bad={...b,text:st.suspended?monthText(b):noteText};go(5)
}
function exitBad(remind){
 if(!remind){st.bad=null;backHome();return notify('Rehearsal closed. No deposit recorded.')}
 const z=badState(st.saved,st.bad);remind=z.cleared>z.safe;
 st.check={month:st.bad.month,remind,safe:z.safe};st.notice=null;st.bad=null;go(4);
}
// S06. Fresh facts and possible changes are separate.
function newLimit(){
 const p=st.saved,limit=sched(p,p.month+1),need=minimum(p,p.month+1);
 sheet('What’s free after bills?',`<p>${p.caseId==='aarav_raise'?'After 12 deposits, your pay rose 20%. ':''}Your next planned deposit is ${inr(limit)}. Use only money left after other commitments.</p>
 ${field('limit','New monthly limit',st.recovery?.limit??null)}
 <p class="fine">${need>limit?'Starting in month '+(p.month+1)+', '+inr(need)+' per month would cover the current estimate.':'Keep the current amount if it fits.'}</p>
 ${checked('agreed','I can set this aside without using emergency savings.')}${actions(btn('confirmLimit','Compare start dates'),btn('close','Keep '+inr(limit),'plain'))}`)
}
function recover(){
 const p=st.saved,x=snapshot(p),r=st.recovery;
 if(r.type==='limit'){
  const first=p.month+1,v=r.limit,min=minimum(p,first);
  const gaps=new Map(r.table.opts.map(v=>[v.month,v.gap]));
  const last=r.table.last,final=snapshot(addMonthly(p,r.start,v));
// Always show the actual boundary, including when the ceiling is edited.
  const rows=[...new Set([first,first+1,first+2,last,last+1,r.start].filter(m=>gaps.has(m)))].sort((a,b)=>a-b);
  const selected=r.start;
  return {kicker:'Goal recovery · Month '+p.month,back:'home',title:last?'Month '+last+' is the last start that fits':'The new limit still leaves a gap',intro:'Keep saving '+inr(sched(p,first))+' until the first '+inr(v)+' deposit. Your purchase date stays fixed.',body:`
  <h3>When to start ${inr(v)} a month</h3>
  <div class="radioRows">${rows.map(m=>`<button class="radio" data-a="start-${m}" aria-pressed="${selected===m}"><span>Month ${m}${m===last?'<small>Last start that fits</small>':''}</span>${status(gaps.get(m))}</button>`).join('')}</div>
  ${line('Held today',inr(x.held))}${line('Current gap',inr(x.gap,true))}
  <p class="reason">You’d need at least ${inr(min)} a month from month ${first} to cover the estimate.</p>
  ${final.credit&&final.gap<=0&&final.gap+final.credit>0?hint('Before the last interest credit, you’d be '+moneyGap(final.gap+final.credit)+'. Check the payment date.','CalendarClock','amber'):''}
  ${exp('If I miss the month '+selected+' deposit',`<p>Starting in month ${selected} and missing the first ${inr(v)} deposit would leave you ${moneyGap(stressStart(p,selected,v))}. All other deposits arrive as planned.</p>`)}
  ${btn('limit','Edit monthly limit','plain') }`,actions:actions(btn('reviewLimit','Review month '+selected+' start'),btn('keep','Keep '+inr(x.next)+' a month','plain'))}
 }
 if(r.type==='extra'){
  const value=r.extra;
  return {kicker:'Goal recovery · One-off money',back:'backRecovery',title:'How much can go to your goal?',intro:'Use only cleared money you haven’t already counted. The monthly plan stays the same.',body:`
  ${field('extra','Free amount',value)}
  <p class="fine">Effect on the estimated gap at month ${p.months}</p>
  <div class="radioRows" id="extraRows" aria-live="polite">${extraOptions(value||0,r.part)}</div>
  ${checked('cleared','The money has arrived and is free to use.',false)}`,actions:actions(btn('reviewExtra','Review amount'),btn('backRecovery','Go back','plain'))}
 }
 const miss=r.miss!=null;
 return {kicker:'Goal recovery · Month '+p.month,back:'home',title:miss?'Your deposit was '+inr(r.miss)+' lower':r.type==='job'?'Two deposits are on pause':'Your revised estimate',body:`
 <div class="result">${status(x.gap)}<p>${miss?'You put away '+inr(p.paid[r.m])+' this month.':'Your latest estimate includes the new facts.'}</p></div>
 ${line('Before this change',moneyGap(r.old))}
 ${miss?line('Smaller deposit','+'+inr(r.miss)):''}
 ${line(miss?'Interest missed':r.type==='job'?'Pause and lost interest':'Price change',(r.delta>=0?'+':'')+inr(r.delta-(r.miss||0),true))}
 ${miss?line('Impact at deadline',(r.delta>=0?'+':'')+inr(r.delta,true),'deficit'):''}
 ${miss?`<h3>From month ${p.month+1} · Monthly amount</h3>${line('Restore original projection',inr(minimum(p,p.month+1,false,x.target-r.old)))}${line('Cover the full price',inr(minimum(p,p.month+1)))}`:''}
 ${p.caseId!=='aarav_job'&&x.gap>.004?item('limit','CalendarClock','Compare a higher deposit','See how the start month affects your goal'):''}
 ${notice('Monthly plan stays at '+inr(sched(p,p.month+1)),'No extra income or risk is assumed.')}
 ${p.caseId==='aarav_job'?hint('Month 13 is paused too. The next planned deposit is ₹3,000 in month 14.','CalendarDays'):p.month===0?item('extra','HandCoins','I received extra money','Edit starting savings to include cleared money once'):item('extra','HandCoins','I received extra money','Check a one-time amount')}`,
 actions:actions(btn('keep','Keep my plan'),p.caseId==='aarav_job'?'':btn('edit','Edit my limits','plain'))}
}
function extraOptions(value,part){
 if(!value)return '<p class="fine">Enter the cleared amount to compare keeping none, half or all of it for this goal.</p>';
 return ['None','Half','All'].map((label,i)=>{
  const v=[0,Math.floor(value/2),value][i];if(i===1&&!v)return '';
  return `<button data-a="extra-${i}" class="radio" aria-pressed="${part===i}"><span>${label} · ${inr(v)}</span>${status(snapshot(withExtra(st.saved,v)).gap)}</button>`
 }).join('');
}
// S07. The server recalculates a proposal at approval, including after an edit.
async function propose(q,type,from){
 const p=from===3?st.draft:st.saved;
 const same=JSON.stringify({...p,caseId:null})===JSON.stringify({...q,caseId:null});
 if(same){if(from===3)return go(3);backHome();return notify('Your plan is unchanged.')}
 const r=st.recovery,review={p,q,mode:type};
 if(type==='allocate')Object.assign(review,{share:st.share,accepted:true});
 if(type==='limit')Object.assign(review,{start:r.start,limit:r.limit});
 if(type==='extra')review.oneOff=(q.extras[p.month]||0)-(p.extras[p.month]||0);
 const expected=await service('review',review);
 st.proposal={review,expected,q:expected.q,type,from,version:st.version,signature:JSON.stringify(p)};go(7)
}
function review(){
 if(st.kabir)return laptopReview();
 if(st.debt)return debtReviewUI();
 if(st.proposal.from===3)return allocationReview(st.proposal);

 const p=st.saved,pr=st.proposal,q=pr.q,f=snapshot(p),g=snapshot(q),extra=pr.type==='extra',raise=pr.type==='limit',start=raise?st.recovery.start:p.month+1;
 const delta=g.held-f.held;
 const redirect=JSON.stringify(p.orders)!==JSON.stringify(q.orders);
 const title=extra?'Add '+inr(delta)+' once':raise?inr(amount(q,start))+' from month '+start:'Review your changes';
 const end=start===q.months?'Month '+start:'Months '+start+'–'+q.months;
 return {back:'editProposal',kicker:'Review change',title,body:`
 <div class="changeList">${redirect?splitTable('Next · now','Proposed',f.nextSplit,g.nextSplit)+hint('Future fund deposits that no longer fit your limits go to savings. Existing holdings stay in place.'):''}${p.willing!==q.willing?line("Acceptable fall",q.willing===null?"Unsure":inr(q.willing)):""}${p.tight!==q.tight?line("Tight payday",q.tight===null?"Unsure":inr(q.tight)):""}${p.spare!==q.spare?line("Separate backup",q.spare===null?"Unsure":inr(q.spare)):""}
 ${raise?line(end+' · Monthly',inr(amount(p,start))+' → '+inr(amount(q,start))):''}
 ${raise&&start>p.month+1?line(start===p.month+2?'Month '+(start-1)+' stays':'Months '+(p.month+1)+'–'+(start-1)+' stay',inr(f.next)):''}
 ${delta!==0?line('Held for goal',inr(f.held,true)+' → '+inr(g.held,true)):''}
 ${!raise&&f.next!==g.next?line('Monthly from month '+start,inr(f.next)+' → '+inr(g.next)):''}
 ${q.months!==p.months?line('Payment month',p.months+' → '+q.months):''}${q.price!==p.price?line('Price today',inr(p.price)+' → '+inr(q.price)):''}
 </div>
 <p class="reason">${delta===0?inr(f.held)+' already held stays in place. ':''}${redirect?'Review the revised deposits before accepting.':extra?'Only this one-off amount changes. Future deposits stay as planned.':!raise&&f.next===g.next?'Next deposit stays at '+inr(f.next)+'.':'The previously agreed split still applies.'}</p>
 <h3>At month ${q.months}</h3>
 ${line('Projected balance',inr(g.projected,true))}${line('Estimated cost at deadline',inr(g.target,true))}
 ${line('If you apply',status(g.gap),'total')}${line('If you decline',status(f.gap))}
 ${raise?line('Miss month '+start,status(stressStart(p,start,amount(q,start)))):''}
 <p class="reason">${raise?'That’s '+inr(amount(q,start)-amount(p,start))+' more to set aside each month. ':extra?'This cash would no longer be available for other bills. ':''}Only the simulation changes. No transfer is made.</p>`,actions:reviewButtons(raise?'Apply from month '+start+' in simulation':extra?'Add '+inr(delta)+' in simulation':'Apply to simulation')};
}
const reviewButtons=(label='Apply to simulation',edit='Edit')=>actions(btn('approve',label),`<div class="inline">${btn('editProposal',edit,'plain')}${btn('decline','Decline','plain')}</div>`);
async function handleDecision(yes){
 const alt=st.kabir||st.debt;
 if(alt){
  if(yes)await service('approve',{kind:'scenario',review:alt.review,expected:alt.expected,approve:true});
  alt.answer=yes?'yes':'no';go(4);return
 }
 const pr=st.proposal;
 if(!pr||pr.version!==st.version||JSON.stringify(pr.from===3?st.draft:st.saved)!==pr.signature){st.proposal=null;go(st.saved?4:3);return notify('Details changed. Review again.')}
 if(!yes&&pr.from===3){st.proposal=null;go(3);return notify('Change declined. Nothing applied.')}
 if(yes){
  await service('approve',{kind:'review',review:pr.review,expected:pr.expected,approve:true});
  
const start=st.recovery?.start;
  st.saved=pr.q;st.check=null;st.recovery=null;st.version++;
  setNotice('Simulation updated',pr.type==='limit'?inr(sched(pr.q,start))+' a month from month '+start+'. Earlier deposits are unchanged.':'Only your illustration changed. No money moved.');
 }else {st.kept=true;if(pr.type==='extra')st.recovery=st.recovery.oldState;setNotice('Change declined','Your recorded deposits and previous instructions are unchanged.');}
 st.proposal=null;backHome();
}
function backHome(){st.rechecking=false;st.look=false;st.edit=false;st.proposal=null;go(4)}


async function alternative(mode,vals,initial=false){
 const review={mode,...vals},expected=await service('scenario',review);
 if(initial)suspend();
 st[mode==='debt'?'debt':'kabir']={review,expected};
 go(7);
}
function specialSide(what,price,label,amountNow){
 return `<div class="goal"><div class="caseArt">${ic(what==='Laptop'?'Laptop':'ChartPie',42)}<span>${label}</span><h2>${what}</h2>${line('Bill at deadline',inr(price))}</div><div class="balance"><span>Held now</span><h2>${inr(amountNow)}</h2>${progress(amountNow,price)}</div></div>`;
}
function debtReviewUI(){
 const v=st.debt.expected,{cap,now,continued,edited,part,max,limitOK}=v;
 const sell=now.loss>cap;
 return {left:specialSide('Fixed bill',107000,'Existing debt plan',49000),kicker:'Month 4 · Existing plan',back:'resume',title:part?'Split the next ₹3,000?':'Send the next ₹3,000 to savings?',body:`
 <p class="reason">The ₹1,07,000 bill is due in month 24. Your starting ₹40,000 and three deposits are in debt. A fourth full deposit would put the projected loss over your ${inr(cap)} limit.</p>
 ${line('Already in debt · unchanged','₹49,000')}
 ${line('Loss if next ₹3,000 goes to debt',inr(continued.loss,true),'deficit')}
 ${line('Loss if it goes to savings',inr(now.loss,true),'surplus')}
 ${splitTable('Next · current','Proposed',[0,3000,0],edited.nextSplit)}
 ${line('Projected at month 24',inr(edited.projected,true))}
 ${line('Tested loss',inr(edited.loss,true))}
 ${!limitOK?hint('That split exceeds the loss limit. Edit it to continue.','Info','amber'):''}
 ${exp('Why change in month 4?',`<p>We test 3.5% of the projected debt fund value at month 24. Existing deposits alone use ${inr(now.loss,true)} of the ${inr(cap)} accepted loss. Even with one missed deposit, contributions total ₹1,09,000 before returns, ₹2,000 above the fixed bill.</p>
 <p>At most ${inr(max)} of the next deposit fits the limit. Redirecting the full ₹3,000 leaves more breathing room. All subsequent deposits here go to savings. No existing units are sold.</p>
 <p>At 7% against 3%, time alone would allow debt through month 12. The loss limit binds first. If starting fresh, savings alone at ${inr(v.minimum)} a month cover the bill even with one missed deposit. No new debt is needed.</p>`)}
 <p class="fine">This split gives up a possible ${inr(continued.projected-edited.projected,true)}. Returns and losses are illustrative. No money moves.</p>`,
 actions:limitOK?reviewButtons('Apply to simulation','Edit split'):actions(btn('editProposal','Edit split'),btn('decline','Decline','plain'))};
}
function debtEditor(){
 let x=st.debt.expected;
 sheet('Edit the next deposit',`<p>Keep ₹49,000 invested. Of the next ₹3,000, up to ${inr(x.max)} fits your ${inr(x.cap)} fall limit. The rest goes to savings.</p>${field('part','Into debt',x.part)}${actions(btn('updateDebt','Review revised split'),btn('close','Cancel','plain'))}`);
}
function laptopOptions(){
 sheet('Check a different payday',`<p>Each example holds the same ₹67,000. Change one assumption to see how the decision changes.</p>
 ${item('k-kabir_hold','Wallet','Save ₹1,500 · 15% fall','One tight payday')}
 ${item('k-kabir_change','TrendingDown','Miss a deposit · 15% fall')}
 ${item('k-twenty','TrendingDown','Miss a deposit · 20% fall')}
 ${item('k-control_deeper_fall','TrendingDown','Miss a deposit · 30% fall')}`);
}
function laptopReview(){
 const z=st.kabir.expected,{cut,tight,before,after,change,stay,bill,move}=z;
 return {left:specialSide('Laptop',bill,'Kabir · 6 months left',67000),kicker:'Kabir’s laptop · 6 months left',back:'resume',title:move?'Move '+inr(move)+' to savings?':'Keep the current split',body:`
 <p class="reason">Kabir needs ₹80,500. He saves ₹3,000 on five paydays and ${inr(tight)} on one tight payday. He can accept up to a ₹3,000 fall.</p>
 ${line('Room above the bill',inr(z.all-bill))}
 ${line('If equity falls '+cut+'%',inr(20000*cut/100)+' loss')}
 ${splitTable('Held now',move?'Proposed':'Keep',before,after)}
 ${line('Without a change',status(bill-stay))}
 ${line(move?'After the change':'At the deadline',status(bill-change))}
 ${line('All new deposits','Savings')}
 ${exp('How much equity can stay?',`<p>Use the lower of the ${inr(z.all-bill)} cushion and Kabir’s ₹3,000 limit. At a ${cut}% fall this protects the bill with up to ${inr(after[2])} in equity. We count no equity gains or interest.</p>`)}
 <p class="fine">${move?'Move only the excess before a possible fall. If equity rose 10% instead, Kabir would miss '+inr(move*.1)+' of upside.':'This split covers the bill under this test. A larger fall may leave a gap.'} No trade is placed.</p>`,
 actions:move?reviewButtons('Apply to simulation','Edit assumptions'):actions(btn('holdKabir','Keep current split'),btn('editProposal','Edit assumptions','plain'))};
}
function caseHome(){
 const s=st.debt||st.kabir,z=s.expected,yes=s.answer==='yes',debt=!!st.debt;
 const left=debt?specialSide('Fixed bill',107000,'Existing plan',49000):specialSide('Laptop',z.bill,'Kabir · 6 months left',67000);
 return {left,kicker:debt?'Month 4 · Next deposit':'Kabir · Allocation',title:yes?'Simulation updated':s.answer==='held'?'Allocation kept':'Change declined',body:`
 ${notice(yes?'Change confirmed':'Original plan kept',debt?'The ₹49,000 already held stays invested.':'Future contributions go to savings.','CircleCheck')}
 ${debt?splitTable('Held now','Next deposit',z.before,yes?z.after:[0,3000,0])+line('Tested fall',inr((yes?z.edited:z.continued).loss,true))+
 (!yes?hint('The original deposit exceeds the accepted loss limit. Nothing has moved.','Info','amber'):''):
 splitTable('Before','Now',z.before,yes?z.after:z.before)+line('After a '+z.cut+'% fall',status(z.bill-(yes?z.change:z.stay)))}
 <p class="fine">This is a separate simulation. Your own plan is unchanged.</p>`,actions:actions(btn('resume','Back to Aarav’s bike'),btn('examples','Try another scenario','plain'))};
}
// Off-screen controls stay in memory so incomplete forms survive tab changes.
// Only a confirmed personal plan may reach session storage.
let personalView=null,judgeView=null;
function park(){
 return {state:st,nodes:[...$('app').childNodes],scroll:window.scrollY};
}
function restore(view){
 close();seq++;$('toast').hidden=true;
 st=view.state;$('app').replaceChildren(...view.nodes);
 window.scrollTo(0,view.scroll);$('title').focus({preventScroll:true});
 $('live').textContent=$('title').textContent;
}
function suspend(){
 if(!st.suspended&&$('app').firstChild)personalView=park();
 st=newState();st.suspended=true;st.fees='yes';st.reserve=true;
}
function judgeDemo(){
 if(st.suspended)return;
 if(!judgeView)return demo('base');
 personalView=park();restore(judgeView);judgeView=null;
}
function myPlan(){
 if(!st.suspended)return;
 close();judgeView=park();
 if(personalView){restore(personalView);personalView=null;return}
 // A direct judge link has never displayed the personal workspace.
 const url=new URL(location.href);url.searchParams.delete('review');url.searchParams.delete('case');
 history.replaceState(null,'',url);
 return resumeSession();
}
async function start(){
 const params=new URLSearchParams(location.search);
 if(params.get('review')!=='1')return resumeSession();
 await waitFor(async()=>{
  await demo('base');
  if(params.get('case')!=='aarav')examples();
 });
 if(!st.suspended){await resumeSession();notify('Couldn’t load the demo. Try Judge demo again.')}
}


// S08. The general cost check uses the selected goal. The transport drill belongs only to the separate case.
function tryFuture(){
 const p=st.saved,freed=sched(p,p.months),c=st.ownership,edit=st.rides.edit;
 if(edit||!c)return {back:'skipRides',kicker:'Try Your Future',title:'What changes after you pay?',intro:'If your budget stays the same, your last planned deposit of '+inr(freed)+' becomes free each month.',body:`
 <h3>One month after your goal</h3>
 ${field('cost','New monthly costs',c?.cost??null)}
 <p class="fine">Include recurring costs linked to this goal. Enter ₹0 if there are none.</p>
 ${field('priority','Keep for other priorities',c?.priority??null)}
 <p class="fine">Check if the same monthly budget will still cover your priorities. Your saved plan stays unchanged.</p>`,actions:actions(btn('checkFuture','Check the monthly impact'),btn('skipRides','Back to my plan','plain'))};
 const left=freed-c.cost-c.priority,max=Math.max(0,freed-c.priority);
 return {back:'skipRides',kicker:'Try Your Future',title:left<0?inr(-left)+' short each month':left===0?'Your budget just fits':inr(left)+' left each month',body:`
 ${line('Monthly deposit that ends',inr(freed))}
 ${line('New monthly costs','−'+inr(c.cost))}
 ${line('Other priorities','−'+inr(c.priority))}
 ${line('Remaining each month',inr(left),'total')}
 <p class="reason">${c.priority>freed?'Even with no new costs, your other priorities need '+inr(c.priority-freed)+' beyond this deposit.':'To keep '+inr(c.priority)+' for other priorities, new monthly costs must stay within '+inr(max)+'.'}</p>
 ${hint('Your saved plan is unchanged.','ShieldCheck')}`,actions:actions(st.check?btn('skipRides','Return to my plan'):btn('advance','Preview payment day','primary','ArrowRight'),`<div class="inline">${btn('futureEdit','Edit costs','plain')}${st.check?'':btn('skipRides','Back to my plan','plain')}</div>`)};
}

const rideSummary=(z)=>z.stop?(z.min>=st.rides.costs.priority?'Your priority already fits':'Even the best case falls short'):z.diff>0?'Switch at least '+z.needed+' of 10 rides':'Check which rides fit';
function future(){
 if(!st.suspended)return tryFuture();
 const r=st.rides,c=r.costs,z=rideState(c,r.answers),done=z.stop&&(!r.more||!z.left);
 if(!r.started)return {kicker:'Try Your Future · Optional',title:rideSummary(z),back:'skipRides',intro:'Try one month of bike ownership. Assume the money you used to save for the bike is still available.',body:`
 ${line('Monthly deposit that ends',inr(c.released))}
 ${line('Other bike costs','−'+inr(c.cost))}
 ${line('Keep for the next goal',inr(c.priority),'total')}
 <h3>Your 10 usual auto rides</h3>
 ${line('Cost by auto',inr(c.car)+' each') }${line('Cost by bike',inr(c.ride)+' each')}
 <p class="reason">Each switch ${z.diff<0?'costs an extra ':'frees '}${inr(Math.abs(z.diff))}. ${z.stop?'Even with '+(z.min>=c.priority?'as little as '+inr(z.min)+' left, you cover ':'as much as '+inr(z.max)+' left, you cannot cover ')+inr(c.priority)+'. No more answers needed.':'Would you really make those switches?'}</p>
 ${btn('rideCosts','Edit estimates','plain','Pencil')}
 <p class="fine">Your bike savings stay unchanged.</p>`,
 actions:actions(z.stop?btn('skipRides','Back to my bike'):btn('startRides','Check my ten rides'),z.stop?'':btn('skipRides','Skip and return to my bike','plain'))};
 const dots=Array.from({length:10},(_,i)=>`<span class="ride ${i>=r.answers.length?'':'answered'}" aria-label="Ride ${i+1} · ${i>=r.answers.length?'undecided':r.answers[i]?'bike':'auto'}">${i>=r.answers.length?i+1:r.answers[i]?'B':'A'}</span>`).join('');
 return {back:'rideOverview',kicker:'Try Your Future · '+r.answers.length+' of 10',title:done?(z.left?'You can stop here':'Here’s your month'):'Would you switch ride '+(r.answers.length+1)+'?',intro:done?'You’d replace '+z.yes+' of your usual ten auto rides. Your bike savings are unchanged.':'Think of a recent auto ride. Would you actually take the bike instead, including in traffic or rain?',
 body:`<div class="rideDots">${dots}</div><div class="pair"><span>${z.yes} would switch</span><span>${z.left} still open</span></div>
 <div class="result rideResult">${inr(z.min)}${z.min!==z.max?' to '+inr(z.max):''}<p>Monthly balance after running costs</p></div>
 ${hint(done?(z.min>=c.priority?'Your '+inr(c.priority)+' priority fits'+(z.left?' either way.':''):'Your '+inr(c.priority)+' priority falls short even in the best remaining case.'):'Your priority is '+inr(c.priority)+'. Each switch changes your monthly balance by '+inr(z.diff)+'.',done?'Flag':'Info')}
 ${r.answers.length?btn('undoRide','Undo last ride','plain','Undo2'):''}
 ${done&&z.left?btn('moreRides','Check the remaining '+z.left+(z.left===1?' ride':' rides'),'plain'):''}`,
 actions:actions(done?btn('skipRides','Finish and return to my bike'):`<div class="twin">${btn('noRide','Keep auto','outline')}${btn('yesRide','Take bike','outline')}</div>`,btn('rideOverview','Edit costs and rides','plain'))}
}
function rideCosts(){
 const c=st.rides.costs;
 sheet('Monthly estimates',`<p>Use costs you expect after purchase. Saving for the bike stays separate.</p>${field('priority','Next goal',c.priority)}${field('cost','Other bike costs',c.cost)}${field('car','One auto ride',c.car)}${field('ride','Same ride by bike',c.ride)}${actions(btn('applyCosts','Update ride check'))}`)
}
// Presenter controls. The saved plan is suspended while a separate fixture is shown.
function examples(){
 const rows=[
  ['base','Flag','Aarav’s bike','Start again · ₹1,20,000 today · 24 months'],
  ['bad','CalendarClock','One Bad Month','Month 12 · Reimbursement pending'],
  ['dip','TrendingDown','Equity falls 15%','Month 18'],
  ['price','IndianRupee','Bike price rises 10%','Month 12'],
  ['raise','TrendingUp','Pay rises by 20%','Month 12 · Twelve full deposits'],
  ['job','Pause','Two deposits missed','Months 12 and 13'],
  ['rate','Percent','Policy rate cut','Month 6'],
  ['rally','TrendingUp','Equity rises 25%','Month 12'],
  ['debt','ChartPie','The fourth deposit','₹1,07,000 bill · Existing debt fund'],
  ['laptop','Laptop','Allocation change · Kabir’s laptop','Equity to savings']
 ];
 const options=list=>list.map(([id,i,t,s])=>item('demo-'+id,i,t,s)).join('');
 sheet('Demo scenarios',`<p>Choosing a case restarts the demo with new numbers. Your own plan stays separate.</p>
 ${st.screen===4&&st.saved&&!st.kabir&&!st.payment&&!st.preview&&st.saved.month<st.saved.months?item('advance','Flag','Jump to payment day','Assume the remaining deposits arrive'):''}
 <h3>Aarav’s plan</h3>${options(rows.slice(0,2))}
 <h3>Three scenarios from the brief</h3>${options(rows.slice(2,5))}
 <h3>More changes to test</h3>${options(rows.slice(5,8))}
 <h3>Two other allocation decisions</h3>${options(rows.slice(8))}
 ${item('myPlan','Undo2','Return to my plan')}`)
}
async function demo(id){
 if(id==='laptop')return alternative('equity',{cut:15,tight:0},true);
 if(id==='debt')return alternative('debt',{cap:2000,part:0},true);
 const result=await service('scenario',{mode:id==='bad'?'base':id});
 suspend();st.goal='Aarav’s bike';st.saved=result.p;st.analysis=result.analysis;
 if(id==='bad')return startBad();
 if(['job','price'].includes(id))st.recovery={type:id,old:snapshot(basePlan()).gap,delta:snapshot(st.saved).gap-snapshot(basePlan()).gap};
 go(4)
}
function resume(){return demo('base')}
function about(){
 sheet('About this simulation',`<p>Independent PMx 2027 concept for planning a single goal. No account connection, trade, payment, advice or real notification. Use made-up amounts only.</p>
 <h3>What works here</h3><p>Image reading runs locally. Short typed notes use limited rules. Voice uses an editable sample transcript. No live language model or microphone. Confirm every input.</p>
 <h3>How the numbers work</h3><p>The server checks your numerical inputs, calculates plans and rechecks changes before approval. Interactive previews use the same calculation rules. No market feed or predicted equity returns.</p>
 <p>We add deposits at month-end. The model assumes 3% annual interest in savings, an illustrative 7% return on debt and 5% annual cost growth. Interest is credited annually. Figures are before tax and fees.</p>
 <h3>Privacy</h3><p>Your saved plan can resume in this tab. Judge demo runs separately. Switch back to My plan to pick up where you left off. Start over in My plan to clear your saved goal. Your goal name stays in the tab. The service checks the numbers without storing a profile. Notes and photos stay in the browser. Screenshots are read in memory and discarded. No sign-in or analytics.</p>${actions(btn('close','Got it'))}`)
}
function readListing(){
 $('extracted').innerHTML=captureFields();
 
}
function voice(){
 sheet('Try a voice sample',`<p>This is an editable example transcript. Your microphone stays off.</p>
 ${item('en','Mic','“I want a laptop for ₹65,000 in 12 months.”','English')}
 ${item('hi','Mic','“Mujhe ek laptop 12 mahine mein chahiye. Price ₹65,000 hai.”','Hinglish')}`)
}
function openOCR(){
 sheet('Read a listing screenshot',`<p>Choose a cropped example with one price. Remove names and account details first. The image stays on this device.</p>${hint('Use a JPG, PNG or WebP under 8 MB. You’ll confirm the price and the date.','ScanLine') }${actions(btn('pick','Choose screenshot'),btn('manual','Enter details myself','plain'))}`)
}
$('imageFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';const token=++seq;
 sheet('Reading on this device',`<p id="readState">Looking for the full price…</p><div class="loader"></div>${btn('close','Cancel','plain')}`);
 try{
  const result=await recognise(file);
  if(seq!==token||!$('readState'))return;
  let f=extract(result);
  if(!f.price)throw Error();
  const original=labelFrom(st.text),prior=extract(st.text),duration=f.months??prior.months;
  st.text=(original?original+' for ':'')+inr(f.price)+(duration?' in '+duration+' months':'')+(prior.held!=null?'. Already saved '+inr(prior.held):'')+(prior.monthly!=null?'. '+inr(prior.monthly)+' per month':'');
  st.source='From your screenshot · Check the price';go(1);notify('Check your goal name, amount and date.');
 }catch{
  if(seq===token&&$('readState'))sheet('Let’s check the price manually',`<p>We couldn’t read one reliable full price. Enter the goal name, cost and date yourself.</p>${actions(btn('manual','Enter details myself'),btn('upload','Try again','plain'))}`)
 }
};
document.addEventListener('input',e=>{
 let id=e.target.id;
 e.target.removeAttribute('aria-invalid');if(id==='reserve')st.reserve=e.target.checked;
 if(id==='goalName'){const t=document.querySelector('.journeyTop h2');if(t)t.textContent=e.target.value.trim()||'Your goal'}
 if(id==='note'){st.text=e.target.value;st.source='From your note';readListing()}
 if(id==='extra'){st.recovery.extra=val('extra');$('extraRows').innerHTML=extraOptions(st.recovery.extra||0,0);st.recovery.part=0}
 if(id==='price'&&$('fees')){st.fees='';$('fees').innerHTML=feeChoices();$('feeNote').hidden=true}
 if(['monthNote','free','family','refund'].includes(id)){$('refundChoices').innerHTML=refundButtons();$('guess').textContent='Confirm the updated status.'}
 if(['free','family'].includes(id))$('side').innerHTML=choice('side-before','Before')+choice('side-after','After');
 if(id==='monthNote'){$('side').innerHTML=choice('side-before','Before')+choice('side-after','After');for(const n of ['free','family','refund'])$(n).value=''}
 if(['free','family','refund','monthNote'].includes(id))refreshMonthFields();
 const er=dialog.open?dialog.querySelector('.error'):$('error');if(er)er.hidden=true;
});
const acts={
 recheck:()=>{st.draft=structuredClone(st.saved);st.edit=false;st.look=false;st.rechecking=true;go(2)},
 compare:()=>compare(),chooseSplit,reduce:()=>propose(st.analysis.reduce,'reduce',3),
 updateDebt:()=>{const part=val('part');if(part==null||part>st.debt.expected.max)return warn('Choose from ₹0 to '+inr(st.debt.expected.max)+'.','part');return alternative('debt',{cap:2000,part})},
 close,about,examples,resume,myPlan,judgeDemo,exitLaptop:resume,
 reset:()=>st.suspended?sheet('Restart Aarav’s demo?',`<p>Go back to the original 24-month plan. Your own goal stays unchanged.</p>${actions(btn('resetNow','Restart demo'),btn('close','Cancel','plain'))}`):sheet('Reset this simulation?',`<p>Clear the plan in this tab and start again with a blank goal.</p>${actions(btn('resetNow','Start over'),btn('close','Cancel','plain'))}`),
 resetNow:reset,capture:()=>go(1),confirm:()=>go(2),next1:()=>enter(false),manual:()=>enter(true),next2:confirmDetails,home:backHome,
 type:()=>{$('note').focus();$('note').select()},upload:openOCR,pick:()=>$('imageFile').click(),voice,
 hi:()=>{st.text='Mujhe ek laptop 12 mahine mein chahiye. Price ₹65,000 hai.';st.source='Sample transcript';go(1)},
 en:()=>{st.text='I want a laptop for ₹65,000 in 12 months.';st.source='Sample transcript';go(1)},
 save:()=>{if(st.fees!=='yes')return;if(st.rechecking)return propose(st.draft,'edit',2);st.saved=structuredClone(st.draft);backHome();$('live').textContent='Plan saved. '+$('title').textContent},
 edit:()=>{st.draft=structuredClone(st.saved);st.edit=true;st.reserve=true;st.fees='yes';go(2)},
 allocation:()=>{st.look=true;go(3)},actual:recordSheet,record:recordDeposit,price:priceSheet,confirmPrice,
 checkedDeposit:()=>{exitBad(true);recordSheet()},clearCheck:()=>{st.check=null;backHome()},bad:startBad,badedit:badEdit,readNote:parseBad,applyBad,remind:()=>exitBad(true),dismissBad:()=>exitBad(false),
 sentExample:()=>{$('monthNote').value='₹3,000 ghar bhej diye. Ab ₹3,700 bache hain. Office se ₹2,300 aane hain.';parseBad()},
 recovery:()=>go(6),keep:()=>{st.kept=true;setNotice('Plan kept','Your confirmed facts stay recorded. Future instructions are unchanged.');backHome()},
 limit:newLimit,confirmLimit:async()=>{
  const current=sched(st.saved,st.saved.month+1),limit=val('limit');if(!limit||limit<=current||!$('agreed').checked)return warn('Confirm a limit above '+inr(current)+', or keep the current amount.');
  const table=await service('starts',{p:st.saved,limit});st.kept=false;st.recovery={type:'limit',limit,start:st.saved.month+1,table};go(6)
 },
 reviewLimit:()=>propose(addMonthly(st.saved,st.recovery.start,st.recovery.limit),'limit',6),
 extra:()=>{if(!st.saved.month){acts.edit();$('held').focus();$('held').select();notify('Enter total savings including the cleared amount once.');return}st.recovery={type:'extra',extra:null,part:0,oldState:st.recovery};go(6)},
 backRecovery:()=>{st.recovery=st.recovery.oldState;go(6)},reviewExtra:()=>{
  let r=st.recovery;r.extra=val('extra');if(!r.extra)return warn('Enter a cleared amount or go back.','extra');if(!r.part){st.recovery=r.oldState;return acts.keep()}
  const v=r.part===1?Math.floor(r.extra/2):r.extra;
  if(!v||!$('cleared').checked)return warn('Confirm the amount is available, or choose None.');
  return propose(withExtra(st.saved,v),'extra',6)
 },
 editProposal:()=>{if(st.debt)return debtEditor();if(st.kabir)return laptopOptions();let n=st.proposal.from;st.proposal=null;st.edit=n===2&&!st.rechecking;go(n)},approve:()=>handleDecision(true),decline:()=>handleDecision(false),holdKabir:()=>{st.kabir.answer='held';go(4)},
 futureEdit:()=>{st.rides.edit=true;go(8)},checkFuture:()=>{let cost=val('cost'),priority=val('priority');if(cost===null||priority===null)return warn('Enter both amounts. Use zero if a cost does not apply.');st.ownership={cost,priority};st.rides.edit=false;go(8)},
 rides:()=>{if(!st.suspended){st.rides={edit:!st.ownership};return go(8)}st.rides={costs:{released:sched(st.saved,st.saved.months),cost:3000,car:150,ride:50,priority:800},answers:[],started:false,more:false};go(8)},
 rideCosts,applyCosts:()=>{for(let k of ['priority','cost','car','ride'])if(val(k)==null)return warn('Enter each cost in whole rupees.',k);for(let k of ['priority','cost','car','ride'])st.rides.costs[k]=val(k);acts.rideOverview()},
 startRides:()=>{st.rides.started=true;go(8)},rideOverview:()=>{Object.assign(st.rides,{started:false,answers:[],more:false});go(8)},
 skipRides:()=>{st.rides=null;backHome()},yesRide:()=>answerRide(true),noRide:()=>answerRide(false),undoRide:()=>{st.rides.answers.pop();st.rides.more=false;go(8,true)},moreRides:()=>{st.rides.more=true;go(8)},
 advance:()=>{
  if(st.check)return sheet('One detail is still open',`<p>Confirm what actually arrived in month ${st.check.month} before looking ahead.</p>${btn('actual','Check deposit')}`);
  st.preview=true;st.payment=null;go(4)
 },
 exitPreview:()=>{st.preview=false;st.payment=null;backHome()},
 bill,billcheck:()=>{let price=val('bill');if(!price||!$('funds').checked)return warn('Confirm the price and access to funds.');const x=snapshot(st.saved);st.payment={price,stage:(st.preview?x.projected:x.held)>=price?'ready':'short'};go(4)},
 paid:()=>{if(st.payment?.stage==='ready'){st.payment.stage='paid';go(4)}},uncertain:()=>{st.payment.stage='unknown';go(4)},collected:()=>{st.payment.stage='collected';go(4)},holdEnd:()=>notify('Goal kept open. No purchase recorded.'),wait:()=>notify('Waiting for collection.')
};
function answerRide(yes){if(st.rides.answers.length<10)st.rides.answers.push(yes);go(8,true);if(!document.querySelector('[data-a="yesRide"]'))$('title').focus()}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');if(!el||el.disabled)return;
 const a=el.dataset.a,tail=a.slice(a.indexOf('-')+1);
 if(busy)return;
 if(Object.hasOwn(acts,a))return waitFor(()=>acts[a]());
 if(a.startsWith('share-'))return waitFor(()=>compare(tail==='minimum'?tail:+tail));
 if(a.startsWith('demo-'))return waitFor(()=>demo(tail));
 if(a.startsWith('k-'))return waitFor(()=>alternative('equity',{cut:tail==='twenty'?20:tail==='control_deeper_fall'?30:15,tight:tail==='kabir_hold'?1500:0}));
 if(a.startsWith('timing-'))return updateTiming(tail);
 if(/^(flex|tight|refund)-/.test(a)||a.startsWith('fee-')||a.startsWith('side-')||a.startsWith('extra-')||a.startsWith('start-')){
  el.parentElement.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',b===el);if(b.classList.contains('option'))b.querySelector('svg')?.remove()});
  if(el.classList.contains('option'))el.insertAdjacentHTML('afterbegin',ic('Check',15));
  if(a.startsWith('fee-')){st.fees=tail;$('feeNote').hidden=tail!=='unsure';$('fees').removeAttribute('aria-invalid');$('error').hidden=true;}
  if(a.startsWith('flex-'))$('spareBox').hidden=tail!=='yes';
  if(a.startsWith('tight-'))$('tightBox').hidden=tail!=='other';
  if(a.startsWith('extra-'))st.recovery.part=+tail;
  if(a.startsWith('start-')){const wasOpen=!!document.querySelector('details[open]');st.recovery.start=+tail;go(6,true);if(wasOpen)document.querySelector('details').open=true;document.querySelector('[data-a="'+a+'"]').focus({preventScroll:true})}
 }
 if(a.startsWith('actual-')){$('actualAmount').value=(+tail).toLocaleString('en-IN')}
});
start();
