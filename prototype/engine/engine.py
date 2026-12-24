"""Groww Paths P07 v2 | research simulator only. No account access, advice or orders.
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

def tight(p):
    """Rupees still saved on a tight payday. Absent or unknown counts as 0 in a stress."""
    return p.get('tight') or 0

def loss_room(p):
    """None means not answered. Zero means the user confirmed zero. Both block new risk."""
    return None if None in (p['capacity'],p['willing']) else min(p['capacity'],p['willing'])

def validate(p):
    # An unanswered limit is acceptable only while nothing in the plan can fall.
    exposed=any(sum(r[1:]) for r in [p['current']]+p['pay'])
    for k in ('capacity','willing'):require(k in p and (p[k] is not None or not exposed),'Confirm '+k)
    require(not (exposed and p['skip'] and p.get('tight',0) is None),'Confirm tight')
    require(nat(tight(p)),'Check tight payday amount')
    for k in ('n','current','pay','cap','bills','cut','floor',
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
    require(len(p['unposted'])==2 and all(nat(x) or (isinstance(x,F) and x>=0) for x in p['unposted']),'Unposted interest in paise')
    for row in [p['current']]+p['pay']:
        require(len(row)==3 and all(nat(x) for x in row),'Negative or invalid amount')
    for i,row in enumerate(p['pay']):
        require(nat(p['cap'][i]) and sum(row)<=p['cap'][i],'Contribution above free cash cap')
    for r in p['rates']:
        require(len(r)==2 and all(nat(x) and x<=10000 for x in r),'Unsupported rate path')
    for key in ('ready','lag','cut'):
        require(len(p[key])==3 and p[key][0]==0 and all(nat(x) for x in p[key]),'Confirm '+key)
    require(all(x<=10000 for x in p['cut']),'Haircut must be 0 to 100%')
    require(nat(p['floor']) and all(p[k] is None or nat(p[k]) for k in ['capacity','willing']),'Confirm loss limits and protected cash')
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
    add([p['cut'][k] for _,k in var],gross-(loss_room(p) or 0)*10000,'loss limit')
    total=0
    for t,bill in bills(p):
        total+=bill
        for skip in [[]]+p['skip']:
            def unit(m,k):
                if m in skip or avail(p,m,k)>t:return 0
                if ring and k:return 0
                return 10000-p['cut'][k]
            now=sum(row[k]*unit(m,k) for m,row in enumerate(rows) for k in range(3))
            # A tight payday still brings its confirmed amount, and it goes to savings.
            now+=10000*sum(min(tight(p),sum(rows[m])) for m in skip if avail(p,m,0)<=t)
            add([unit(m,0)-unit(m,k) for m,k in var],(total+p['floor'])*10000-now,(t,skip))
    return var,constraints

def solve(p,rows,ring=False,partial=False):
    """partial=True drops only bills that even all savings cannot cover. The loss
    limit and every coverable bill still bind, so a short goal keeps its protection."""
    var,constraints=matrix(p,rows,ring)
    if partial:
        full=[rows[m][k] for m,k in var]
        constraints=[c for c in constraints if c[2]=='loss limit' or
                     sum(a*u for a,u in zip(c[0],full))>=c[1]]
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
    assert partial or not matrix(p,out,ring)[1]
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
            val+=sum(min(tight(p),sum(rows[m])) for m in skip if avail(p,m,0)<=tick)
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
        # Offer the lock only if today's cover could fail in the stress with no more
        # deposits. Otherwise stay quiet. The lock stays available on request.
        early_due=(early is not None and early!=before[0] and after is not None and
                   bool(matrix(p,[before[0]]+[[0,0,0] for _ in before[1:]])[1]))
        if early_due:status='review early lock'
        partial=solve(p,before,partial=True) if after is None else None
        if partial==before:partial=None
        if partial:status='review partial protection'
        topup=None
        if base['first'] and not any(sum(x[1:]) for x in before):
            found=recovery(p)
            if found['fits']:
                topup=[before[0]]+[[r[0]+x,0,0] for r,x in zip(before[1:],found['extras'])]
                status='review top-up'
        return dict(status=status,before=before,proposal=after,
            before_weights=[weights(x) for x in before],
            proposal_weights=[weights(x) for x in after] if after is not None else None,
            next_original=next_slice(before[1]) if len(before)>1 else None,
            next_preview=next_slice(after[1]) if after and len(after)>1 else None,
            pending=changed or early_due or bool(partial) or bool(topup),partial=partial,topup=topup,
            unpaid=total,marked_today=sum(before[0]),accessible_savings=before[0][0],
            funded=F(sum(before[0]),total),base=base,
            contribution_effect=base['by_cutoff']-no_pay['by_cutoff'],cash_path=cash,savings=savings,
            held_only=no_pay,loss_room=loss_room(p),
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
    return json.dumps(p,sort_keys=True,separators=(',',':'),default=encode)

def ticket(p,choice='minimum'):
    result=review(p)
    require(choice in ('minimum','ring','early','cash','partial','topup'),'Unknown preview')
    if choice in ('partial','topup'):
        require(result.get(choice),'No such path')
        return dict(version=snapshot(p),choice=choice,rows=deepcopy(result[choice]))
    require(result['proposal'] is not None,'No schedule clears the chosen tests')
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
    # Key on the money to move, rounded up to INR 1,000, never on the balance itself.
    # A normal daily mark must not re-alert a hold.
    after=([r['early_lock']]+r['before'][1:] if r['status']=='review early lock' else
           r['proposal'] or r['partial'] or r['topup'] or r['before'])
    moved=lambda a,b:-(-sum(abs(x-y) for x,y in zip(a,b))//1000)
    return (r['status'],first['at'] if first else None,tuple(map(tuple,bills(p))),
            moved(r['before'][0],after[0]),sum(moved(x,y) for x,y in zip(r['before'][1:],after[1:])),
            r['missed_before']['count'])

def signal(old,new):
    """What the app does after an update. confirm > silent > preview > hold."""
    if review(new)['status']=='check facts':return 'confirm'
    if alert_key(old)==alert_key(new):return 'silent'
    return 'preview' if review(new)['pending'] else 'hold'

def confirmed_event(p,key,kind,value):
    """Facts update independently of approval. Revisions never auto-approve a move.
    Values are absolute replacements. A forecast shock is never stacked on a marked value."""
    q=deepcopy(p)
    if key in p['events']:return q
    require(bool(key),'Missing event identifier')
    if kind=='mark':
        require(isinstance(value,(list,tuple)) and len(value)==3 and all(nat(x) for x in value),'Confirm current mark')
        q['current']=list(value)
    elif kind=='salary':
        # Information only. The monthly cap moves only when the user confirms a new cap.
        require(nat(value),'Confirm salary');q['salary']=value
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

def outcome(p,rows):
    """Everything that must not get worse: each bill, final value, each stress, loss."""
    f=projection(p,rows)
    return ([-r['short'] for r in f['log']]+[f['by_cutoff']]+
            [s['margin'] for s in stress(p,rows)]+
            [-sum(row[k]*p['cut'][k] for row in rows for k in (1,2))])

def better_mix(p,rows):
    """Return a same-money mix that is no worse on every outcome and better on one.
    Whole-class swaps are enough here because each lot's value and loss are linear,
    savings cannot fall and equity has no assumed return. Needs a non-zero debt stress,
    which every preview already requires. Checked by brute force."""
    base=outcome(p,rows)
    for m,row in enumerate(rows):
        for k in (2,1):
            if not row[k]:continue
            for j in range(3):
                if j==k:continue
                alt=deepcopy(rows);alt[m][j]+=alt[m][k];alt[m][k]=0
                new=outcome(p,alt)
                if all(a>=b for a,b in zip(new,base)) and new!=base:return alt
    return None

def pays_back(p,m,k=1):
    """New risk must be expected to earn, before the last cutoff, more than its own
    stress loss. A tie stays in savings. Equity has no assumed return, so never passes."""
    q=deepcopy(p);q['bills']=[[max(t for t,_ in p['bills']),1]]
    def end(j):
        rows=[[0,0,0] for _ in range(p['n']+1)];rows[m][j]=10000
        return projection(q,rows)['by_cutoff']
    return end(k)-end(0)>p['cut'][k]

def gap_preview(p,ceiling):
    """User-requested comparison for a goal that is short even with savings.
    ceiling is the most debt the user asked to see. Never starts by itself.
    Oldest money first: same stress loss per rupee, more time to earn."""
    validate(p);require(nat(ceiling),'Check requested amount')
    before=[p['current']]+p['pay']
    require(not any(sum(r[1:]) for r in before),'Use a cash starting routine')
    base=projection(p,before);room=loss_room(p)
    no=lambda why:dict(pending=False,reason=why,rows=before,base=base)
    if not base['first']:return no('Goal already covered')
    if room is None:return no('Confirm loss ability and willingness')
    if not room:return no('No loss room')
    if not p['cut'][1]:return no('Confirm a stress for debt')
    lots=[m for m in range(p['n']+1) if before[m][0] and pays_back(p,m)]
    known={str(t) for _,_,t in matrix(p,before)[1]}
    def move(x):
        rows=deepcopy(before)
        for m in lots:
            v=min(x,rows[m][0]);rows[m][0]-=v;rows[m][1]+=v;x-=v
        return rows
    def largest(ok,hi):
        lo=0
        while lo<hi:
            mid=(lo+hi+1)//2
            if ok(mid):lo=mid
            else:hi=mid-1
        return lo
    # Every bill that savings covers in the stress must stay covered.
    x=largest(lambda v:{str(t) for _,_,t in matrix(p,move(v))[1]}<=known,
              min(ceiling,sum(before[m][0] for m in lots),room*10000//p['cut'][1]))
    if x and not projection(p,move(x))['missed']:
        x=largest(lambda v:projection(p,move(v))['missed']>0,x)+1  # no more than needed
    rows=move(x);new=projection(p,rows)
    if not x or new['missed']>=base['missed']:return no('No change passes the checks')
    return dict(version=snapshot(p),ceiling=ceiling,rows=rows,pending=True,base=base,comparison=new,
                gain=new['by_cutoff']-base['by_cutoff'],loss=F(x*p['cut'][1],10000),
                last_debt_payday=max((m for m in range(1,p['n']+1) if rows[m][1]),default=None))

def gap_decide(p,preview,action):
    if action in ('edit','decline'):return deepcopy(p)
    require(action=='approve' and preview and preview['pending'] and snapshot(p)==preview['version']
            and preview==gap_preview(p,preview['ceiling']),'Stale comparison')
    q=deepcopy(p);q['current'],q['pay']=deepcopy(preview['rows'][0]),deepcopy(preview['rows'][1:])
    return q

def equity_room(p):
    """Most equity that can sit inside today's money without breaking a bill, the
    cushion or the loss limit. A limit, never a suggestion to buy."""
    total=sum(p['current']);lo=0;hi=total
    if loss_room(p) is None:return None
    while lo<hi:
        mid=(lo+hi+1)//2
        if matrix(p,[[total-mid,0,mid]]+p['pay'])[1]:hi=mid-1
        else:lo=mid
    return lo if not matrix(p,[[total-lo,0,lo]]+p['pay'])[1] else 0

def questions(p,ceiling=0):
    """Unanswered items worth asking, in order. An item qualifies only if some answer
    changes the action. ceiling>0 means the user asked to compare debt."""
    top={'tight':max([sum(r) for r in p['pay']] or [0])}
    money=sum(p['current'])+sum(map(sum,p['pay']))
    missing=[k for k in ('tight','capacity','willing') if k in p and p[k] is None]
    def action(values):
        q=deepcopy(p);q.update(values);r=review(q)
        rows=gap_preview(q,ceiling)['rows'] if ceiling else None
        return (r['status'],r['proposal'],r.get('partial'),rows)
    out=[]
    for k in missing:
        rest=[j for j in missing if j!=k]
        for combo in range(2**len(rest)):
            fixed={j:(top.get(j,money) if combo>>i&1 else 0) for i,j in enumerate(rest)}
            if action({**fixed,k:0})!=action({**fixed,k:top.get(k,money)}):
                out.append(k);break
    return out

def rebase(p,m):
    """Same plan seen after month m. Uncredited interest is carried exactly and is
    never shown as spendable money. Unpaid bills only, immediate access only."""
    require(0<=m<=p['n'] and all(t>stamp(m) for t,_ in p['bills']) and not any(p['lag'])
            and all(t==0 for t in p['ready']),'Cannot roll forward')
    now=[F(x) for x in p['current']];pending=[F(x,100) for x in p['unposted']]
    for i in range(1,m+1):
        for k in (0,1):pending[k]+=now[k]*F(p['rates'][i-1][k],120000)
        now=[a+b for a,b in zip(now,p['pay'][i-1])]
        if (p['anchor']+i)%12==0:now=[now[0]+pending[0],now[1]+pending[1],now[2]];pending=[F(0),F(0)]
    require(all(x.denominator==1 for x in now),'Balances must be whole rupees')
    q=deepcopy(p)
    q.update(n=p['n']-m,current=[int(x) for x in now],pay=q['pay'][m:],cap=q['cap'][m:],rates=q['rates'][m:],
             bills=[[t-3*m,v] for t,v in p['bills']],age_months=p['age_months']+m,anchor=(p['anchor']+m)%12,
             unposted=[x*100 for x in pending],skip=[[j-m for j in a if j>m] for a in p['skip']])
    return q

def opening_preview(p,requested):
    """Voluntary first allocation. Zero investment exposure is the default.
    The request is a ceiling, never a way to make an unreachable goal look feasible."""
    validate(p)
    require(p['current'][1:]==[0,0] and sum(requested)==p['current'][0],
            'Opening comparison needs unallocated cash and a conserved total')
    require(all(y[1:]==[0,0] for y in p['pay']),'Use a cash starting routine')
    if loss_room(p) is None:return None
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
    # v2: beating all cash is not enough. No simpler swap may beat the mix itself.
    if better_mix(r,[r['current']]+r['pay']):return None
    if r['current'][1] and not pays_back(p,0):return None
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
        self.plan=deepcopy(p);self.pending=None;self.last_alert=None;self.before=None
    def preview(self,choice='minimum'):
        self.pending=None
        self.pending=ticket(self.plan,choice)
        return deepcopy(self.pending)
    def respond(self,action):
        require(self.pending is not None,'Preview required')
        t=self.pending;self.pending=None
        new=decide(self.plan,t,action)
        if action=='approve':self.before=self.plan
        self.plan=new
        return review(self.plan)
    def undo(self):
        """Restore the saved example until a new fact arrives."""
        require(self.before is not None,'Nothing to undo')
        self.plan,self.before,self.pending=self.before,None,None
        return review(self.plan)
    def update(self,key,kind,value):
        new=confirmed_event(self.plan,key,kind,value)
        if new!=self.plan:
            self.pending=None;self.before=None;self.plan=new
        return review(self.plan)
    def notify_once(self):
        key=alert_key(self.plan)
        if key==self.last_alert:return False
        self.last_alert=key
        return True


if __name__=='__main__':
    import sys
    print(json.dumps(review(json.load(sys.stdin)),indent=2,default=encode))
