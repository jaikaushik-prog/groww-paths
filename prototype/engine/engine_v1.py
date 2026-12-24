"""Groww Paths P07 | research simulator only. No account access, advice or orders.
Inputs are fictional. Money is whole INR for principal/routing, rates integer bp.
Exact fractional accrual, whole-rupee candidate moves, integer constraint checks.
"""
from copy import deepcopy
from fractions import Fraction as F
from itertools import groupby
import json
from math import floor
import numpy as np
from scipy.optimize import milp, LinearConstraint, Bounds

class Check(ValueError): pass

def require(ok, message):
    if not ok: raise Check(message)

def nat(n):
    return type(n) is int and n >= 0

def price(sticker, annual_bps):
    value = F(sticker)
    for bps in annual_bps: value *= F(10000+bps,10000)
    return value

def weights(row):
    """Largest remainder to 0.01%, exact 100% or no allocation."""
    t=sum(row)
    if not t: return None
    raw=[F(v*10000,t) for v in row]
    ints=[floor(x) for x in raw]
    for j in sorted(range(3),key=lambda k: (ints[k]-raw[k],k))[:10000-sum(ints)]: ints[j]+=1
    return ints

def stamp(m,phase=2):
    # phase 0 before deposit, 1 after deposit, 2 after annual posting if any
    return 3*m+phase

def validate(p):
    for k in ('n','current','pay','cap','bills','cut','willing','capacity','floor',
              'lag','ready','rates','skip','fresh','confirmed','income','flex','age_months',
              'anchor','unposted','locked','events','currency','as_of','sources'):
        require(k in p and p[k] is not None,'Confirm '+k)
    h=p['n']
    require(nat(h) and 0<=h<=36 and nat(p['age_months']) and 6<=h+p['age_months']<=36,'Check horizon')
    require(p['currency']=='INR' and p['as_of'] and p['sources'],'Missing provenance')
    require(p['fresh'] is True and p['confirmed'] is True,'Refresh facts or resolve conflict before a split')
    require(p['income'] in ('stable','uneven','interrupted') and nat(p['flex']),'Confirm income and date flexibility')
    require(nat(p['anchor']) and p['anchor']<12,'Annual posting anchor')
    require(len(p['pay'])==len(p['cap'])==len(p['rates'])==h,'One row per month')
    require(len(p['unposted'])==2 and all(nat(x) for x in p['unposted']),'Unposted interest in paise')
    for row in [p['current']]+p['pay']:
        require(len(row)==3 and all(nat(x) for x in row),'Negative or invalid amount')
    for i,row in enumerate(p['pay']):
        require(nat(p['cap'][i]) and sum(row)<=p['cap'][i],'Contribution above free cash cap')
    for r in p['rates']:
        require(len(r)==2 and all(nat(x) and x<=10000 for x in r),'Unsupported rate path')
    for key in ('ready','lag','cut'):
        require(len(p[key])==3 and p[key][0]==0 and all(nat(x) for x in p[key]),'Confirm '+key)
    require(all(x<=10000 for x in p['cut']),'Haircut must be 0 to 100%')
    require(all(nat(p[k]) for k in ['capacity','willing','floor']),'Confirm loss limits and protected cash')
    require(p['bills'] and all(nat(t) and t<=stamp(h) and nat(v) and v>0 for t,v in p['bills']),'Check bill amount or date')
    require(not any(sum(r) and stamp(m,1)>max(t for t,_ in p['bills']) for m,r in enumerate(p['pay'],1)),'A deposit is scheduled after the final cutoff')
    require(all(isinstance(a,list) and all(nat(m) and 1<=m<=h for m in a) for a in p['skip']),'Confirm missed months')
    require(p['income']=='stable' or p['skip'] or 0 in p['cap'] or h==0,'Specify interruption or reduced cap')
    require(len(p['locked'])==3 and all(type(v)==bool for v in p['locked']),'Confirm sale permissions')
    require(len(p['events'])==len(set(p['events'])) and all(isinstance(k,str) and k for k in p['events']),'Confirm event history')


def bills(p):
    return [(t,sum(v for _,v in group)) for t,group in groupby(sorted(p['bills']),key=lambda x:x[0])]

def avail(p,m,k):
    return p['ready'][k] if m==0 else stamp(m+p['lag'][k],1)

def projection(p,rows):
    """Interest credited annually, after the month's contribution. Sales in order
    cash, then accessible debt, then accessible equity. No borrowing on a miss.
    Sales are arithmetic for the conditional benchmark, never queued actions."""
    pots=[] # [asset, first accessible tick, balance, unposted]
    def add(m):
        for k,v in enumerate(rows[m]):
            unposted=F(p['unposted'][k],100) if not m and k<2 else F(0)
            if v or unposted: pots.append([k,avail(p,m,k),F(v),unposted])
    add(0)
    due=dict(bills(p));log=[];paid=F(0);unpaid=F(0)
    for tick in range(max(due)+1):
        m,phase=divmod(tick,3)
        if m and phase==0:
            for pot in pots:
                if pot[0]<2:pot[3]+=pot[2]*F(p['rates'][m-1][pot[0]],120000)
        if m and phase==1:add(m)
        if m and phase==2 and (p['anchor']+m)%12==0:
            for pot in pots:pot[2]+=pot[3];pot[3]=F(0)
        if tick not in due:continue
        amount=due[tick];left=F(amount)
        usable=sum((q[2] for q in pots if q[1]<=tick),F(0))
        for q in sorted(pots,key=lambda x:(x[0],x[1])):
            if q[1]<=tick and left:
                use=min(q[2],left);q[2]-=use;left-=use
        paid+=amount-left;unpaid+=left
        log.append(dict(at=tick,available=usable,due=amount,short=left,remaining=usable-amount+left))
    first=next((r for r in log if r['short']),None)
    return dict(log=log,first=first,missed=unpaid,final_bill_gap=log[-1]['short'],
                by_cutoff=paid+log[-1]['remaining'],net_gap=max(F(0),unpaid-log[-1]['remaining']),
                excess=log[-1]['remaining'] if not first else None)

def matrix(p,rows,ring=False):
    """Constraints in INR x 10,000. At each prefix, every unit enters once.
    x[m,k] is the amount redirected from asset k to cash for row m.
    No unconfirmed sale, implicit borrowing, new exposure or cross-goal funding."""
    var=[(m,k) for m,row in enumerate(rows) for k in (1,2) if row[k] and
         (m or (p['ready'][k]==0 and not p['locked'][k]))]
    constraints=[]
    def add(coeff,need,tag):
        if need>0:constraints.append((coeff,need,tag))
    # Independent ceilings. Cumulative gross stress loss on all planned lots.
    gross=sum(row[k]*p['cut'][k] for row in rows for k in (1,2))
    add([p['cut'][k] for _,k in var],gross-min(p['capacity'],p['willing'])*10000,'loss limit')
    total=0
    for t,bill in bills(p):
        total+=bill
        for skip in [[]]+p['skip']:
            def unit(m,k):
                if m in skip or avail(p,m,k)>t:return 0
                if ring and k:return 0
                return 10000-p['cut'][k]
            now=sum(row[k]*unit(m,k) for m,row in enumerate(rows) for k in range(3))
            add([unit(m,0)-unit(m,k) for m,k in var],(total+p['floor'])*10000-now,(t,skip))
    return var,constraints

def solve(p,rows,ring=False):
    var,constraints=matrix(p,rows,ring)
    if not constraints:return deepcopy(rows)
    upper=[rows[m][k] for m,k in var]
    if not var or any(sum(c*u for c,u in zip(a,upper))<rhs for a,rhs,_ in constraints):return None
    mat=[a for a,_,_ in constraints];lower=[rhs for _,rhs,_ in constraints]
    bound=[np.inf]*len(lower)
    def optimise(cost):
        res=milp(np.array(cost,float),integrality=np.ones(len(cost)),bounds=Bounds(0,upper),
                 constraints=LinearConstraint(np.array(mat,float),lower,bound),
                 options={'mip_rel_gap':0.0,'time_limit':5.0})
        require(res.success,'No certified solution. Review inputs.')
        x=[int(round(j)) for j in res.x]
        require(all(0<=v<=u for v,u in zip(x,upper)) and all(
            lo<=sum(a*b for a,b in zip(row,x))<=hi for row,lo,hi in zip(mat,lower,bound)),
            'Rounding failed constraint check')
        val=sum(a*b for a,b in zip(cost,x))
        mat.append(cost);lower.append(val);bound.append(val)
        return x
    # Lexicographic minimum. Prefer future redirection to a current sale.
    existing=[int(m==0) for m,k in var]
    if any(existing):optimise(existing)
    optimise([1]*len(var))
    # Prefer earlier redirection, then reduce equity before debt. Equal ties allowed.
    x=optimise([m*3+2-k for m,k in var])
    out=deepcopy(rows)
    for (m,k),move in zip(var,x):
        out[m][k]-=move;out[m][0]+=move
    assert all(sum(r)==sum(s) for r,s in zip(rows,out))
    assert not matrix(p,out,ring)[1]
    return out

def resilience(p,rows):
    # Principal after the chosen market stress, no interest. Each cutoff is separate.
    # k is the number of ANY whole scheduled deposits that may fail, not a probability.
    total=0;limit=sum(bool(sum(r)) for r in rows[1:]);tight=None
    for tick,amount in bills(p):
        total+=amount
        per=[sum(row[k]*(10000-p['cut'][k]) for k in range(3) if avail(p,m,k)<=tick)
             for m,row in enumerate(rows)]
        slack=sum(per)-(total+p['floor'])*10000
        if slack<0:return {'count':0,'already_short':True,'at':tick}
        for j,v in enumerate(sorted(per[1:],reverse=True)):
            slack-=v
            if slack<0:
                if j<limit:limit=j;tight=tick
                break
    return {'count':limit,'already_short':False,'at':tight}

def stress(p,rows):
    out=[];total=0
    for tick,amount in bills(p):
        total+=amount
        for skip in [[]]+p['skip']:
            val=F(sum(row[k]*(10000-p['cut'][k]) for m,row in enumerate(rows) if m not in skip
                      for k in range(3) if avail(p,m,k)<=tick),10000)
            out.append(dict(at=tick,skipped=skip,available=val,due_cumulative=total,
                            margin=val-total,floor_margin=val-total-p['floor']))
    return out

def next_slice(row):
    """First INR 1,000 at plan proportions, or the actual amount when smaller."""
    n=sum(row)
    if n<=1000:return row[:]
    raw=[F(1000*x,n) for x in row]
    down=[floor(x) for x in raw]
    for j in sorted(range(3),key=lambda k:(down[k]-raw[k],k))[:1000-sum(down)]:down[j]+=1
    return down

def recovery(p):
    """Optional cash-only timing counterfactual. No returns, confirmed cleared cash.
    No assumptions about future raises or shifting due dates. Each added rupee counts once."""
    validate(p)
    require(not sum(p['current'][1:]) and not any(sum(x[1:]) for x in p['pay']),
            'Review liquidation timing separately. Never assume a sale.')
    normal=[row[0] for row in p['pay']]
    room=[u-d for u,d in zip(p['cap'],normal)]
    plan=[0]*p['n'];target=p['floor'];path=[]
    for tick,amount in bills(p):
        target+=amount
        limit=sum(stamp(m,1)<=tick for m in range(1,p['n']+1))
        gap=max(0,target-p['current'][0]-sum(normal[:limit])-sum(plan[:limit]))
        for j in reversed(range(limit)):
            extra=min(room[j]-plan[j],gap)
            plan[j]+=extra;gap-=extra
        path.append((tick,gap))
    fail=next(((t,v) for t,v in path if v),None)
    if fail:return dict(fits=False,first=fail,unresolved=path,extras=None)
    return dict(fits=True,extras=plan,latest_start=next((i+1 for i,v in enumerate(plan) if v),None),
                cumulative_min=[sum(plan[:j]) for j in range(1,len(plan)+1)])

def review(p):
    try:
        validate(p)
        before=[p['current']]+p['pay']
        base=projection(p,before)
        cash=deepcopy(before)
        for i,row in enumerate(cash):
            for k in (1,2):
                if i or (not p['locked'][k] and p['ready'][k]==0):
                    row[0]+=row[k];row[k]=0
        savings=projection(p,cash)
        after=solve(p,before)
        ring=solve(p,before,True)
        total=sum(v for _,v in p['bills'])
        no_pay=projection(p,[before[0]]+[[0,0,0] for _ in before[1:]])
        changed=after is not None and after!=before
        # A full cash comparison is always available. A voluntary early lock is
        # calculated without relying on another payday.
        early=None
        if sum(before[0])>=total+p['floor']:
            lock=solve(p,[before[0]]+[[0,0,0] for _ in before[1:]],True)
            if lock is not None and not matrix(p,[lock[0]]+before[1:],True)[1]:early=lock[0]
        status=('review change' if changed else 'hold') if after is not None else (
            'funding gap' if base['first'] and savings['first'] else 'stress not covered')
        if early is not None and early!=before[0] and after is not None:status='review early lock'
        return dict(status=status,before=before,proposal=after,
            before_weights=[weights(x) for x in before],
            proposal_weights=[weights(x) for x in after] if after is not None else None,
            next_original=next_slice(before[1]) if len(before)>1 else None,
            next_preview=next_slice(after[1]) if after and len(after)>1 else None,
            pending=changed or (early is not None and early!=before[0]),
            unpaid=total,marked_today=sum(before[0]),accessible_savings=before[0][0],
            funded=F(sum(before[0]),total),base=base,
            contribution_effect=base['by_cutoff']-no_pay['by_cutoff'],cash_path=cash,savings=savings,
            held_only=no_pay,loss_room=min(p['capacity'],p['willing']),
            forecast=projection(p,after) if after is not None else None,
            stressed_before=stress(p,before),stressed_after=stress(p,after) if after is not None else None,
            missed_before=resilience(p,before),missed_after=resilience(p,after) if after is not None else None,
            ring=ring,early_lock=early,
            violated=[tag for _,_,tag in matrix(p,before)[1]])
    except (Check,ValueError,TypeError,KeyError,IndexError,ArithmeticError) as e:
        return dict(status='check facts',reason=str(e),pending=False,proposal=None)

def encode(x):
    if isinstance(x,F):return str(x)
    raise TypeError(type(x).__name__)

def snapshot(p):
    return json.dumps(p,sort_keys=True,separators=(',',':'))

def ticket(p,choice='minimum'):
    result=review(p)
    require(result['proposal'] is not None,'No schedule clears the chosen tests')
    require(choice in ('minimum','ring','early','cash'),'Unknown preview')
    rows={'minimum':result['proposal'],'ring':result['ring'],'cash':result['cash_path'],
          'early':([result['early_lock']]+deepcopy(p['pay'])) if result['early_lock'] is not None else None}[choice]
    require(rows is not None,'No such path')
    require(not matrix(p,rows,choice in ('early','ring'))[1],'Other exposures still breach constraints')
    return dict(version=snapshot(p),choice=choice,rows=deepcopy(rows))

def decide(p,t,action):
    """Local state transition only. Edited facts require a new ticket."""
    if action in ('decline','edit'):return deepcopy(p)
    require(action=='approve' and snapshot(p)==t['version'],'Stale version or unknown action')
    require(ticket(p,t['choice'])==t,'Preview modified')
    q=deepcopy(p);q['current'],q['pay']=deepcopy(t['rows'][0]),deepcopy(t['rows'][1:])
    return q

def alert_key(p):
    r=review(p)
    if r['status']=='check facts':return ('check facts',r['reason'])
    first=r['base']['first']
    return (r['status'],first['at'] if first else None,tuple(map(tuple,bills(p))),
            tuple(map(tuple,r['proposal'] or [])),tuple(r.get('early_lock') or []),r['missed_before']['count'])

def confirmed_event(p,key,kind,value):
    """Facts update independently of approval. Revisions never auto-approve a move.
    Values are absolute replacements. A forecast shock is never stacked on a marked value."""
    q=deepcopy(p)
    if key in p['events']:return q
    require(bool(key),'Missing event identifier')
    if kind=='mark':q['current']=list(value)
    elif kind=='replace_schedule':q['bills']=deepcopy(value)
    elif kind=='new_rates':q['rates']=deepcopy(value)
    elif kind=='pay_change':
        month,plan=value
        require(1<=month<=q['n'] and sum(plan)<=p['cap'][month-1],'Check approved amount')
        q['pay'][month-1]=plan[:]
    elif kind=='income':
        for month,cap,plan in value:
            require(1<=month<=q['n'],'Income date')
            q['pay'][month-1]=plan[:];q['cap'][month-1]=cap
        q['income']='interrupted'
    elif kind=='conflict':q['confirmed']=False
    else:raise Check('Unrecognised or unconfirmed event')
    q['events'].append(key)
    return q

def compare_payments(p,alternative):
    """Only for comparing contribution changes at fixed bills and returns."""
    validate(p);validate(alternative)
    require(all(p[k]==alternative[k] for k in p if k not in
                ('cap','pay','events','income','skip','sources')),'Only vary contributions')
    a=projection(p,[p['current']]+p['pay'])
    b=projection(alternative,[alternative['current']]+alternative['pay'])
    return dict(principal=sum(map(sum,alternative['pay']))-sum(map(sum,p['pay'])),
                projected=b['by_cutoff']-a['by_cutoff'],gap_change=b['net_gap']-a['net_gap'],
                first_before=a['first'],first_after=b['first'])

def opening_preview(p,requested):
    """Voluntary first allocation. Zero investment exposure is the default.
    The request is a ceiling, never a way to make an unreachable goal look feasible."""
    validate(p)
    require(p['current'][1:]==[0,0] and sum(requested)==p['current'][0],
            'Opening comparison needs unallocated cash and a conserved total')
    require(all(y[1:]==[0,0] for y in p['pay']),'Use a cash starting routine')
    q=deepcopy(p);q['current']=requested[:]
    validate(q)
    for k in (1,2):
        if requested[k]:
            require(q['cut'][k]>0 and q['ready'][k]==0 and not q['locked'][k],
                    'An exposure needs a confirmed stress and immediate exit assumption')
    old=review(p);new=review(q)
    if old['proposal'] is None or old['early_lock'] is not None or new['proposal'] is None:
        return None
    r=deepcopy(p);r['current']=new['proposal'][0]
    actual=review(r)
    if actual['base']['first'] or actual['status']!='hold':return None
    if actual['base']['by_cutoff']<=old['base']['by_cutoff']:return None
    return dict(version=snapshot(p),requested=requested[:],proposed=r['current'],pending=True,
                base=old['base'],comparison=actual['base'])

def opening_decide(p,preview,action):
    if action in ('edit','decline'):return deepcopy(p)
    require(action=='approve' and preview and snapshot(p)==preview['version'] and
            preview==opening_preview(p,preview['requested']),'Stale opening comparison')
    out=deepcopy(p);out['current']=preview['proposed'][:]
    return out

def currency_quote(fixed_inr, foreign_units, inr_paise, same_scope, new_quote=None):
    """An accepted INR replacement outranks any indicative currency calculation."""
    if new_quote is not None:
        require(nat(new_quote) and new_quote>0,'Invalid all-in quote')
        return F(new_quote)
    require(same_scope is True and all(nat(x) for x in (fixed_inr,foreign_units,inr_paise)) and
            foreign_units and inr_paise,'Confirm contractual currency linkage')
    return F(fixed_inr)+F(foreign_units*inr_paise,100)

class Session:
    """Single local example. Facts and simulated approvals use separate state."""
    def __init__(self,p):
        self.plan=deepcopy(p);self.pending=None;self.last_alert=None
    def preview(self,choice='minimum'):
        self.pending=None
        self.pending=ticket(self.plan,choice)
        return deepcopy(self.pending)
    def respond(self,action):
        require(self.pending is not None,'Preview required')
        t=self.pending;self.pending=None
        self.plan=decide(self.plan,t,action)
        return review(self.plan)
    def update(self,key,kind,value):
        new=confirmed_event(self.plan,key,kind,value)
        if new!=self.plan:
            self.pending=None;self.plan=new
        return review(self.plan)
    def notify_once(self):
        key=alert_key(self.plan)
        if key==self.last_alert:return False
        self.last_alert=key
        return True


if __name__=='__main__':
    import sys
    print(json.dumps(review(json.load(sys.stdin)),indent=2,default=encode))
