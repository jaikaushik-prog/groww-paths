"""v2 tests. Expected values are typed in or come from the small ledger below,
which shares no code with engine.py."""
import json,unittest as u
from fractions import Fraction as F
from itertools import product
from random import Random
import engine_v1
import run_export
from engine import *
from cases import *

def lots(start,deposits,rates):
    """Independent check. Each lot earns simple interest inside a year, then compounds."""
    n=len(deposits);total=F(0)
    for m,amount in enumerate([start]+deposits):
        v=F(amount)
        for y in range(0,n,12):
            v*=1+sum((F(rates[i],120000) for i in range(max(m,y),y+12)),F(0))
        total+=v
    return total

def beats(a,b):return all(x>=y for x,y in zip(a,b)) and a!=b

class Patch(u.TestCase):
    # ---- the reported regression
    def test_01_v1_accepts_worse_mix_v2_rejects(self):
        p=entry();bad=[54749,2251,3000]
        old=engine_v1.opening_preview(p,bad)
        self.assertEqual(old['proposed'],bad);self.assertEqual(old['comparison']['by_cutoff'],F('98295.04'))
        self.assertIsNone(opening_preview(p,bad))
        q=deepcopy(p);q['current']=bad
        self.assertEqual(better_mix(q,[bad]+p['pay'])[0],[57749,2251,0])
        good=opening_preview(p,[57749,2251,0])
        self.assertEqual(good['proposed'],[57749,2251,0]);self.assertEqual(good['comparison']['by_cutoff'],F('98385.04'))
    def test_02_no_accepted_mix_is_ever_beaten(self):
        rng=Random(11);accepted=v1_bad=0
        for _ in range(12):
            n=8;s,d=rng.choice([(300,700),(300,300),(400,900),(0,500)])
            p=case(12,[n,0,0],1,rng.randrange(9,17),rates=[[s,d]]*12,cut=[0,rng.choice([100,200,600]),rng.choice([1000,1500])],
                   capacity=5,willing=5)      # 1 a month, bill 9-16
            grid=[[n-a-b,a,b] for a in range(n+1) for b in range(n+1-a)]
            out={tuple(g):outcome(dict(p,current=g),[g]+p['pay']) for g in grid}
            for g in grid:
                for mod,isnew in ((opening_preview,1),(engine_v1.opening_preview,0)):
                    t=mod(p,g)
                    if not t:continue
                    worse=any(beats(v,out[tuple(t['proposed'])]) for v in out.values())
                    if isnew:accepted+=1;self.assertFalse(worse)
                    else:v1_bad+=worse
        self.assertGreater(accepted,20);self.assertGreater(v1_bad,20)
    def test_03_better_mix_finds_every_beaten_mix(self):
        rng=Random(5)
        for _ in range(25):
            n=7;p=case(12,[n,0,0],0,9,rates=[[rng.choice([0,300,700]),rng.choice([0,300,700])]]*12,
                   cut=[0,rng.choice([100,200]),1500],capacity=9,willing=9)
            grid=[[n-a-b,a,b] for a in range(n+1) for b in range(n+1-a)]
            out=[(g,outcome(p,[g]+p['pay'])) for g in grid]
            for g,v in out:
                self.assertEqual(better_mix(p,[g]+p['pay']) is not None,any(beats(w,v) for _,w in out))
    # ---- goal is short: strict vs controlled
    def test_04_controlled_gap_reduction(self):
        p=answered_24m();self.assertIsNone(review(p)['proposal'])       # strict: nothing
        g=gap_preview(p,BIG:=10**9)
        self.assertEqual((g['gain'],g['loss'],g['last_debt_payday']),(5976,1820,17))
        r7,r3=[700]*24,[300]*24
        check=lots(40000,[3000]*17+[0]*7,r7)+lots(0,[0]*17+[3000]*7,r3)
        self.assertEqual(g['comparison']['by_cutoff'],check);self.assertEqual(132300-check,F('9803.15'))
        self.assertEqual(gap_decide(p,g,'decline'),p);self.assertEqual(gap_decide(p,g,'approve')['pay'][16:18],[[0,3000,0],[3000,0,0]])
        q=confirmed_event(p,'q','replace_schedule',[[stamp(24),138600]])
        with self.assertRaises(Check):gap_decide(q,g,'approve')
    def test_05_what_reverses_it(self):
        for change,why in [(dict(willing=0),'No loss room'),(dict(capacity=0),'No loss room'),
                           (dict(capacity=None),'Confirm loss ability and willingness'),
                           (dict(rates=[[300,390]]*24),'No change passes the checks')]:
            p=answered_24m();p.update(change);g=gap_preview(p,10**9)
            self.assertFalse(g['pending']);self.assertEqual(g['reason'],why);self.assertEqual(g['rows'],[p['current']]+p['pay'])
        p=answered_24m();p['rates']=[[300,400]]*24;self.assertTrue(gap_preview(p,10**9)['pending'])
        self.assertFalse(gap_preview(answered_24m(),0)['pending'])                 # nobody asked
        self.assertEqual(gap_preview(dict(answered_24m(),capacity=600),10**9)['loss'],600)
    def test_06_payback_switches_new_money_to_savings(self):
        p=answered_24m();self.assertEqual([pays_back(p,m) for m in (0,17,18,24)],[True,True,False,False])
        self.assertFalse(any(pays_back(p,m,2) for m in range(25)))                 # equity never
        p['bills'][0][0]=stamp(24,1);self.assertFalse(pays_back(p,12))             # unposted interest does not count
    def test_07_gap_preview_keeps_covered_bills_and_is_best(self):
        rng=Random(3);seen=0
        for _ in range(40):
            p=case(12,[rng.randrange(2,6),0,0],1,1,rates=[[300,rng.choice([500,900])]]*12,cut=[0,200,1500],
                   capacity=1,willing=1,pay=[[1,0,0]]*2+[[0,0,0]]*10,cap=[1]*12)
            p['bills']=[[stamp(1),rng.randrange(1,4)],[stamp(12),rng.randrange(2,9)]]
            g=gap_preview(p,99)
            if not g['pending']:continue
            seen+=1;b=[p['current']]+p['pay']
            safe=lambda r:all(x['margin']>=0 for x,y in zip(stress(p,r),stress(p,b)) if y['margin']>=0)
            self.assertTrue(safe(g['rows']))
            best=min(projection(p,[[p['current'][0]-a,a,0],[1-c,c,0],[1-d,d,0]]+[[0,0,0]]*10)['missed']
                for a,c,d in product(range(p['current'][0]+1),(0,1),(0,1))
                if safe([[p['current'][0]-a,a,0],[1-c,c,0],[1-d,d,0]]+[[0,0,0]]*10))
            self.assertEqual(g['comparison']['missed'],best)
        self.assertGreater(seen,5)
    def test_08_short_goal_keeps_loss_limit(self):
        p=short_over_limit();self.assertIsNone(engine_v1.review(p)['proposal']);self.assertFalse(engine_v1.review(p)['pending'])
        r=review(p);self.assertTrue(r['pending']);self.assertEqual(r['partial'][0],[57000,0,10000])
        self.assertEqual(decide(p,ticket(p,'partial'),'approve')['current'],[57000,0,10000])
        self.assertEqual(review(decide(p,ticket(p,'partial'),'approve'))['status'],'funding gap')
        p['locked'][2]=True;self.assertFalse(review(p)['pending'])
    def test_09_short_goal_still_protects_first_bill(self):
        p=case(12,[10000,0,10000],1000,60000,bills=[[stamp(1),20000],[stamp(12),60000]],capacity=3000,willing=3000)
        self.assertIsNone(engine_v1.review(p)['proposal'])
        x=review(p)['partial'];self.assertGreaterEqual(stress(p,x)[0]['margin'],0)
        self.assertEqual(x[0],[13334,0,6666])
    # ---- capacity, unknown vs zero, tight payday
    def test_10_unknown_is_not_zero(self):
        a=aarav();self.assertIsNone(review(a)['loss_room']);self.assertEqual(review(a)['status'],'funding gap')
        self.assertEqual(review(dict(a,capacity=0,willing=0))['loss_room'],0)
        self.assertEqual(review(dict(kabir(),capacity=None))['status'],'check facts')
        self.assertEqual(review(dict(kabir(),capacity=0))['proposal'][0],[67000,0,0])
    def test_11_ask_only_if_it_matters(self):
        self.assertEqual(questions(aarav()),[])
        self.assertEqual(questions(aarav(),112000),['capacity','willing'])
        self.assertEqual(questions(dict(aarav(),capacity=0),112000),[])            # ability 0: never ask willingness
        self.assertEqual(questions(dict(kabir(),tight=None)),['tight'])
        self.assertEqual(review(dict(kabir(),tight=None))['reason'],'Confirm tight')
        cash=dict(kabir(),tight=None,current=[80500,0,0]);self.assertEqual(questions(cash),[])
    def test_12_tight_payday_boundary(self):
        for amount,limit,move in [(1500,20000,0),(1499,19993,7),(0,10000,10000)]:
            p=tight_payday(amount);self.assertEqual(equity_room(p),limit)
            self.assertEqual(review(p)['proposal'][0],[47000+move,0,20000-move])
            self.assertEqual(review(p)['proposal'][1:],p['pay'])
        p=tight_payday(0);first=review(p)['proposal'];p['cut'][2]=3000
        self.assertEqual(min(s['available'] for s in stress(p,first)),79000)
        self.assertEqual(min(s['available'] for s in stress(p,[p['current']]+p['pay'])),76000)
        self.assertEqual(review(p)['proposal'][0],[62000,0,5000])
    def test_13_two_bills_counted_once(self):
        p=case(6,[20000,0,0],3000,18000,bills=[[stamp(3),10000],[stamp(6),18000]],floor=500)
        self.assertEqual([s['floor_margin'] for s in stress(p,[p['current']]+p['pay'])],[18500,9500])
        p['bills'].append([stamp(3),5000]);self.assertEqual(bills(p),[(stamp(3),15000),(stamp(6),18000)])
    def test_14_future_deposit_changes_first(self):
        p=case(6,[30000,0,10000],3000,56000,pay=[[1000,0,2000]]*6,capacity=9000,willing=9000)
        x=review(p)['proposal'];self.assertEqual(x[0],p['current']);self.assertNotEqual(x[1:],p['pay'])
    # ---- timing, events, alerts
    def test_15_same_day_cutoff(self):
        for phase,short in [(0,3000),(1,0)]:
            p=case(1,[7000,0,0],0,10000);p['bills']=[[stamp(1,phase),10000]]
            if phase:p['pay']=[[3000,0,0]];p['cap']=[3000]
            self.assertEqual(review(p)['base']['missed'],short)
        p=case(1,[10000,0,0],0,10100,rates=[[1200,0]],anchor=11,age_months=11)
        self.assertEqual(review(p)['base']['missed'],0);p['bills'][0][0]=stamp(1,1);self.assertEqual(review(p)['base']['missed'],100)
    def test_16_waiting_has_a_last_date(self):
        p=case(5,[64000,0,0],3000,80000,cap=[3400,3400,3000,3400,3400])
        self.assertEqual(recovery(p)['latest_start'],2)
        late=deepcopy(p);late['cap'][:2]=[3000,3000]
        self.assertEqual(recovery(late)['first'],(stamp(5),200));self.assertEqual(review(late)['status'],'funding gap')
        paid=confirmed_event(late,'cleared-gift','mark',[64200,0,0]);self.assertEqual(review(paid)['topup'][1:],[[3000,0,0]]*3+[[3400,0,0]]*2)
        self.assertEqual(decide(p,ticket(p,'topup'),'approve')['pay'][1],[3200,0,0]);self.assertEqual(decide(p,ticket(p,'topup'),'decline'),p)
        k=dict(kabir());k=confirmed_event(k,'miss','income',[(1,0,[0,0,0])]);self.assertEqual(k['cap'][0],0)
    def test_17_events(self):
        k=kabir();a=confirmed_event(confirmed_event(k,'m','mark',[47000,0,17000]),'q','replace_schedule',[[stamp(6),81000]])
        b=confirmed_event(confirmed_event(k,'q','replace_schedule',[[stamp(6),81000]]),'m','mark',[47000,0,17000])
        self.assertEqual(review(a)['proposal'],review(b)['proposal']);self.assertEqual(confirmed_event(a,'m','mark',[47000,0,14450]),a)
        for bad in (None,[1,2],[1,None,3],[1,-2,3]):
            with self.assertRaises(Check):confirmed_event(k,'x','mark',bad)
        r=confirmed_event(aarav(),'raise','salary',42000)
        self.assertEqual(r['cap'],aarav()['cap']);self.assertEqual(signal(aarav(),r),'silent')
        self.assertEqual(review(dict(k,fresh=False))['status'],'check facts')
    def test_18_alerts(self):
        k=dict(tight_payday(1500),capacity=9000,willing=9000)
        up=confirmed_event(k,'day','mark',[47000,0,19990])
        self.assertNotEqual(engine_v1.alert_key(dict(k,skip=[])),engine_v1.alert_key(dict(up,skip=[])))   # v1 noise
        self.assertEqual(alert_key(dict(k,skip=[])),alert_key(dict(up,skip=[])))
        self.assertEqual(signal(kabir(),confirmed_event(kabir(),'c','conflict',1)),'confirm')
        self.assertEqual(signal(tight_payday(1500),tight_payday(0)),'preview')
        self.assertEqual(signal(tight_payday(0),tight_payday(1500)),'hold')
    def test_19_consent_and_undo(self):
        p=tight_payday(0);s=Session(p);s.preview();s.respond('approve');self.assertEqual(s.plan['current'],[57000,0,10000])
        s.undo();self.assertEqual(s.plan,p)
        with self.assertRaises(Check):s.undo()
        s.preview();s.respond('approve');s.update('m','mark',[57000,0,8500])
        with self.assertRaises(Check):s.undo()                                     # never erases a real loss
        s=Session(p);s.preview();s.respond('decline');self.assertEqual(s.plan,p)
        s.preview();s.update('stale','conflict',1)
        with self.assertRaises(Check):s.respond('approve')
    def test_20_early_lock_only_when_needed(self):
        p=scenarios()['early_lock'];self.assertEqual(review(p)['status'],'hold');self.assertTrue(ticket(p,'early'))
        q=confirmed_event(near_target(),'r','mark',[60000,0,22000]);r=review(q)
        self.assertEqual((r['status'],r['early_lock']),('review early lock',[80000,0,2000]))
        self.assertEqual(ticket(q,'early')['rows'][1:],q['pay'])                   # later deposits untouched
    def test_21_fx_quote_once(self):
        self.assertEqual(currency_quote(10000,500,8400,True),52000);self.assertEqual(currency_quote(10000,500,8400,True,51100),51100)
        self.assertEqual(recovery(confirmed_event(course_fee(),'q','replace_schedule',[[stamp(6),51100]]))['extras'],[0,0,0,300,400,400])
    # ---- export
    def test_22_aarav_against_independent_ledger(self):
        d=[3000]*24;job=[3000]*11+[0,0]+[3000]*11;s=[300]*24;b=[700]*24;cut=[700]*6+[650]*18
        want=dict(aarav_base=(d,s,b,132300),aarav_dip=(d,s,b,132300),aarav_price=(d,s,b,138600),aarav_job=(job,s,b,132300),
                  aarav_rate=(d,s,cut,132300),aarav_rally=(d,s,b,132300),aarav_raise=(d,s,b,132300))
        rows={r['id']:r for r in run_export.build()}
        for k,(dep,rs,rb,target) in want.items():
            r=rows[k];v=lots(40000,dep,rs);w=lots(40000,dep,rb);near=lambda x,y:self.assertLessEqual(abs(x*100-y),F(1,2),k)
            near(v,r['projected_no_action']);near(target-v,r['gap_no_action']);near(w,r['debt_only_projected']);near(target-w,r['debt_only_gap'])
        self.assertEqual([rows[k]['gap_no_action'] for k in ('aarav_base','aarav_price','aarav_job')],[1577915,2207915,2195165])
        self.assertEqual(rows['aarav_rally']['held_before'],[7769500,0,0]);self.assertEqual(rows['aarav_base']['debt_only_gap'],959315)
    def test_23_rollforward_loses_nothing(self):
        for m in range(24):self.assertEqual(review(rebase(aarav(),m))['base']['by_cutoff'],F('116520.85'))
        self.assertEqual(rebase(aarav(),18)['unposted'][0],F('127792.5'))
    def test_24_export_shape(self):
        data=run_export.build()
        with open('scenarios.json',encoding='utf-8') as f:self.assertEqual(json.load(f),data)
        for r in data:
            for k,v in r.items():
                if k.startswith(('held','next_if','switch','mark')):self.assertTrue(len(v)==3 and all(type(x) is int for x in v))
                if 'weights' in k and v is not None:self.assertEqual(sum(v),10000)
                if k.startswith(('projected','gap','stress_no','stress_a','target')):self.assertIs(type(v),int)
            self.assertEqual(sum(r['held_after_event']),sum(r['held_if_approved']))
            self.assertLess(len(r['message']),175)
        job=next(r for r in data if r['id']=='aarav_job');self.assertEqual(job['next_if_declined'],[0,0,0]);self.assertIsNone(job['next_weights_declined'])

if __name__=='__main__':u.main(verbosity=2)
