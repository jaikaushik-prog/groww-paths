"""Single entry point. Runs every case through engine.py and writes scenarios.json.
Money in the file is integer paise, weights are basis points, order is [savings, debt, equity].
Display text is built from the same numbers, so copy and figures cannot drift apart."""
import json
from fractions import Fraction as F
from engine import *
from cases import *

def paise(x):
    return floor(F(x)*100+F(1,2))

def inr(x):
    """Whole rupees with Indian commas."""
    s=str(floor(F(x)+F(1,2)));head,tail=s[:-3],s[-3:]
    while len(head)>2:tail=head[-2:]+','+tail;head=head[:-2]
    return '₹'+(head+',' if head else '')+tail

def row(id,source,month,assumption,old,new,rows,action,reason,message,approval,decline,stress_name,
        cutoff,debt=None):
    """old/new are the plans just before and after the event. rows is the approved plan or None."""
    keep=[new['current']]+new['pay'];ok=rows or keep
    cash=[[sum(r),0,0] for r in keep]
    res=lambda r:projection(new,r)
    low=lambda r:min(s['available'] for s in stress(new,r) if s['at']==max(t for t,_ in new['bills']))
    a,b,c=res(keep),res(ok),res(cash);total=sum(v for _,v in new['bills'])
    early=a['first'] if a['first'] and a['first']['at']<max(t for t,_ in new['bills']) else None
    three=lambda v:[paise(x) for x in v]
    nxt=lambda r:r[1] if len(r)>1 else [0,0,0]
    out=dict(id=id,source_type=source,month=month,assumption=assumption,action=action,reason=reason,
        message=message,approval=approval,decline=decline,
        held_before=three(old['current']),held_after_event=three(new['current']),held_if_approved=three(ok[0]),
        mark_change=three([y-x for x,y in zip(old['current'],new['current'])]),
        switch_if_approved=three([y-x for x,y in zip(new['current'],ok[0])]),
        next_if_declined=three(nxt(keep)),next_if_approved=three(nxt(ok)),
        weights_before=weights(old['current']),weights_after_event=weights(new['current']),
        weights_if_approved=weights(ok[0]),next_weights_declined=weights(nxt(keep)),
        next_weights_approved=weights(nxt(ok)),
        target=paise(total),projected_no_action=paise(a['by_cutoff']),projected_approved=paise(b['by_cutoff']),
        projected_all_savings=paise(c['by_cutoff']),
        gap_no_action=paise(a['missed']),gap_approved=paise(b['missed']),
        stress_name=stress_name,stress_no_action=paise(low(keep)),stress_approved=paise(low(ok)),
        stress_all_savings=paise(low(cash)),
        cutoff=cutoff,earlier_unmet_bill=None if not early else dict(at=early['at'],short=paise(early['short'])),
        debt_only_projected=None if debt is None else paise(debt['by_cutoff']),
        debt_only_gap=None if debt is None else paise(debt['missed']))
    return out

def all_debt(p):
    """Illustration only: the same plan with every rupee in debt from Month 0."""
    return projection(p,[[0,sum(r),0] for r in [p['current']]+p['pay']])

BIKE='Month 24, after the last deposit and yearly interest, before paying for the bike'
LAPTOP='Month 6, after that payday, before paying'
CALM='No future interest. All planned deposits arrive. Nothing held can fall.'
BIG=10**9

def aarav_rows():
    out=[];a=aarav();q0=review(a);g=q0['base']['missed'];target=132300
    no_risk='Loss ability and willingness are not reported, so no new risk is proposed.'
    keep='There is no move to decline. Your plan stays the same.'
    def add(id,source,month,assumption,old,new,reason,message,debt,decline=keep,action='hold'):
        assert not review(new)['pending'] and not questions(new)
        out.append(row(id,source,month,assumption,old,new,None,action,reason,message,None,decline,CALM,BIKE,debt))
    d=all_debt(a)
    add('aarav_base','official_base',0,'₹40,000 is accessible savings. Savings 3%, debt 7%, before tax and charges. Not guaranteed.',
        a,a,no_risk+' Even all debt leaves a gap.',
        f"Your plan may reach {inr(q0['base']['by_cutoff'])}. The bike may cost {inr(target)}. You may be {inr(g)} short. Keep adding ₹3,000 a month.",d)
    p=rebase(a,18);s,b,e=p['current']
    q=confirmed_event(p,'dip-18','mark',[s,b,int(e*F(85,100))])
    assert signal(p,q)=='silent'
    add('aarav_dip','official_shock',18,'Equity falls 15% just after the Month 18 deposit.',p,q,
        'He holds no equity, so the direct loss is zero.',
        f'Equity fell 15%. You hold none, so your bike money did not change. Your gap is still about {inr(g)}.',d)
    p=rebase(a,12);new=int(price(120000,[1000,500]))
    q=confirmed_event(p,'price-12','replace_schedule',[[stamp(12),new]]);a2=confirmed_event(a,'price','replace_schedule',[[stamp(24),new]])
    g2=review(q)['base']['missed']
    add('aarav_price','official_shock',12,'Bike price rises 10% in year one, then 5% in year two. New price known after Month 12 interest.',p,q,
        'The price is replaced once. Moving money cannot cover the rise.',
        f'The bike may now cost {inr(new)}. You may be {inr(g2)} short. Your ₹3,000 plan stays. Moving money will not cover this.',
        all_debt(a2),'The price rise stays. Your plan does not change.')
    p=rebase(a,11);gone=lambda m:[(m,0,[0,0,0]),(m+1,0,[0,0,0])]
    q=confirmed_event(p,'job-12','income',gone(1));a2=confirmed_event(a,'job','income',gone(12))
    g2=review(q)['base']['missed'];assert not recovery(q)['fits']
    add('aarav_job','official_shock',12,'Job lost at the start of Month 12. Deposits for Months 12 and 13 are missed. ₹3,000 restarts in Month 14. Nothing withdrawn.',p,q,
        'His limit leaves no room to catch up.',
        f'Two deposits will be missed. If ₹3,000 restarts in Month 14, you may be {inr(g2)} short. We will not suggest borrowing.',
        all_debt(a2),'The missed deposits stay missed. Nothing else changes.')
    p=rebase(a,6);q=confirmed_event(p,'rate-6','new_rates',[[300,650]]*18)
    a2=deepcopy(a);a2['rates']=[[300,700]]*6+[[300,650]]*18
    a3=deepcopy(a);a3['rates']=[[300,700]]*6+[[250,650]]*18;g3=review(a3)['base']['missed']
    add('aarav_rate','official_shock',6,'From Month 7 debt earns 6.5%, not 7%. Savings stays 3% because the brief names only FDs and debt funds, and a bank sets its own savings rate. '
        f'If savings also fell to 2.5%, the gap would be {inr(g3)}.',p,q,
        'He holds no debt, and no change to his savings rate is confirmed.',
        f'RBI cut rates. Your savings rate has not changed in this plan, so your gap is still about {inr(g)}.',all_debt(a2))
    p=rebase(a,12);s,b,e=p['current'];q=confirmed_event(p,'rally-12','mark',[s,b,int(e*F(5,4))])
    share=F(s*100,target)
    add('aarav_rally','official_shock',12,f'Equity is up 25% after Month 12 interest. The brief says he is close to target, but he has {float(share):.1f}% of it. See control_near_target.',p,q,
        'He holds no equity, so the direct gain is zero.',
        f'Equity rose 25%. You hold none, so your bike money did not change. You have {inr(s)} of {inr(target)}.',d)
    q=confirmed_event(p,'raise-12','salary',42000);assert signal(p,q)=='silent' and q['cap']==p['cap']
    add('aarav_raise','official_alternative',12,'Salary rises 20% to ₹42,000. No new monthly cap is confirmed.',p,q,
        'Salary is not spare cash. The cap changes only when he confirms it.',
        'Your salary went up. Your bike plan stays at ₹3,000 a month unless you choose a new limit.',d)
    return out

def move_text(rows,p):
    """Rupees moved into savings today."""
    return rows[0][0]-p["current"][0]

def kabir_rows():
    out=[]
    base='Laptop ₹80,000. ₹500 cushion. Can lose and will accept ₹3,000. Zero growth. '
    p=tight_payday(1500);r=review(p);assert r['status']=='hold' and equity_room(p)==20000
    out.append(row('kabir_hold','fictional_example',0,base+'One tight payday brings ₹1,500. The other five bring ₹3,000.',p,p,None,'hold',
        'Bill and cushion are covered even in the 15% fall.',
        'No change needed. Even if equity falls 15% and one payday brings only ₹1,500, you can pay ₹80,000 and keep ₹500.',
        None,'There is no move to decline. Your plan stays the same.','15% equity fall and one ₹1,500 payday',LAPTOP))
    p=tight_payday(0);r=review(p);t=ticket(p);x=move_text(t['rows'],p);assert t['rows'][1:]==p['pay']
    worst=min(s['margin'] for s in r['stressed_before'])
    out.append(row('kabir_change','fictional_example',0,base+'One tight payday brings ₹0. The other five bring ₹3,000.',p,p,t['rows'],'change',
        'Deposits are already all in savings, so only existing equity can fix this.',
        f'Move {inr(x)} from equity to savings. If equity falls 15% and one payday brings nothing, you can still pay ₹80,000. If equity rises, this {inr(x)} will miss the gain.',
        f'Move {inr(x)} from equity to savings. Next deposit stays ₹3,000 in savings.',
        f'Your ₹20,000 stays in equity. In the same bad case you would be {inr(-worst)} short.',
        '15% equity fall and one ₹0 payday',LAPTOP))
    first=t['rows']
    p=deepcopy(p);p['cut'][2]=3000;t=ticket(p);x=move_text(t['rows'],p)
    left=80000-min(s['available'] for s in stress(p,first))
    out.append(row('control_deeper_fall','hypothetical_control',0,base+f'One ₹0 payday, tested at a 30% fall. The {inr(10000)} move from kabir_change would end {inr(left)} short here.',
        p,p,t['rows'],'change','A deeper fall needs a bigger move. A stress is a test, not the worst possible loss.',
        f'If you want cover for a 30% fall, move {inr(x)} to savings.',f'Move {inr(x)} from equity to savings.',
        f"Your ₹20,000 stays in equity. In this bad case you would be {inr(-min(s['margin'] for s in stress(p,[p['current']]+p['pay'])))} short.",
        '30% equity fall and one ₹0 payday',LAPTOP))
    return out

def control_rows():
    out=[]
    p=answered_24m();g=gap_preview(p,BIG);assert review(p)['proposal'] is None
    out.append(row('control_gap_debt','hypothetical_control',0,"Not Aarav. The brief's amounts, for a user who confirmed ₹2,000 loss ability and willingness and asked to compare debt. "
        'Strict policy = no action. Debt 7%, not guaranteed.',p,p,g['rows'],'change',
        f"Expected extra {inr(g['gain'])} is more than the {inr(g['loss'])} stress loss. Deposits after Month {g['last_debt_payday']} stay in savings.",
        f"You asked to compare debt. The gap may fall from {inr(g['base']['missed'])} to {inr(g['comparison']['missed'])}. A 2% fall could cost {inr(g['loss'])}. You would still be short.",
        f"Move ₹40,000 to debt. Send deposits to debt until Month {g['last_debt_payday']}, then to savings.",
        f"Money stays in savings. The gap stays about {inr(g['base']['missed'])}.",
        '2% debt fall and no interest at all. All deposits arrive.','Month 24, after the last deposit and yearly interest, before paying',all_debt(p)))
    p=short_over_limit();t=ticket(p,'partial');x=move_text(t['rows'],p);r=review(p)
    out.append(row('control_short_over_limit','hypothetical_control',0,'Laptop ₹90,000. Goal already short. Can lose and will accept ₹1,500. Zero growth.',p,p,t['rows'],'change',
        'Being short does not cancel the loss limit. v1 stayed silent here.',
        f"You are {inr(r['base']['missed'])} short either way. A 15% fall could cost ₹3,000, but your limit is ₹1,500. Move {inr(x)} to savings.",
        f'Move {inr(x)} from equity to savings.','Your ₹20,000 stays in equity, above your loss limit.','15% equity fall. All deposits arrive.',LAPTOP))
    p=near_target();q=confirmed_event(p,'rally','mark',[60000,0,22000]);assert signal(p,q)=='preview'
    t=ticket(q,'early');x=move_text(t['rows'],q)
    out.append(row('control_near_target','hypothetical_control',12,'Not Aarav. ₹17,600 equity rises 25% to ₹22,000. Bill ₹80,000. Zero growth after this.',p,q,t['rows'],'change',
        'Today’s money covers the bill. A 15% fall with no more deposits would not.',
        f'You can cover the ₹80,000 bill today. Move {inr(x)} to savings to protect it. {inr(t["rows"][0][2])} stays in equity. You decide later deposits separately.',
        f'Move {inr(x)} from equity to savings.','All ₹22,000 stays in equity. You keep any rise and any fall.',
        '15% equity fall and no more deposits','Month 24, after that payday, before paying'))
    p=course_fee();new=int(currency_quote(10000,500,8400,True,51100))
    q=confirmed_event(p,'quote','replace_schedule',[[stamp(6),new]]);t=ticket(q,'topup');f=recovery(q)
    out.append(row('control_course_fee_fx','hypothetical_control',0,'Not the bike. Fee is ₹10,000 plus 500 dollars. The dollar moves from ₹80 to ₹84, which suggests '
        f'{inr(currency_quote(10000,500,8400,True))}. The final all-in quote of {inr(new)} replaces it once. Confirmed cap ₹3,400.',p,q,t['rows'],'top_up',
        'The new bill is above plan, and confirmed room can still cover it.',
        f"Your fee is now {inr(new)}. You are {inr(review(q)['base']['missed'])} short. You can wait until payday {f['latest_start']}, then add a little more.",
        'Add '+', '.join(f'{inr(v)} in Month {i}' for i,v in enumerate(f['extras'],1) if v)+'.',
        f"The new fee stays. You would be {inr(review(q)['base']['missed'])} short.",
        'No interest. All planned deposits arrive.',LAPTOP))
    return out

def build():
    data=aarav_rows()+kabir_rows()+control_rows()
    need=['aarav_base','aarav_dip','aarav_price','aarav_job','aarav_rate','aarav_rally','kabir_hold','kabir_change']
    ids=[r['id'] for r in data];assert all(ids.count(k)==1 for k in need) and len(ids)==len(set(ids))
    for r in data:
        assert r['gap_no_action']==max(0,r['target']-r['projected_no_action']),r['id']
        assert r['gap_approved']==max(0,r['target']-r['projected_approved']),r['id']
        assert sum(r['switch_if_approved'])==0
        if r['approval'] is None:
            assert r['held_if_approved']==r['held_after_event'] and r['projected_approved']==r['projected_no_action']
    return data

def dump(data):
    line=lambda r:'  {\n'+',\n'.join(f'    {json.dumps(k)}: {json.dumps(v,ensure_ascii=False)}' for k,v in r.items())+'\n  }'
    return '[\n'+',\n'.join(map(line,data))+'\n]\n'

if __name__=='__main__':
    data=build()
    with open('scenarios.json','w',encoding='utf-8') as f:f.write(dump(data))
    print(f'{len(data)} rows written to scenarios.json')
    for r in data:print(f"{r['id']:26}{r['action']:8}gap {inr(F(r['gap_no_action'],100)):>9} -> {inr(F(r['gap_approved'],100)):>9}  stress {inr(F(r['stress_no_action'],100)):>10} -> {inr(F(r['stress_approved'],100)):>10}")
