import unittest as u
from itertools import product
from random import Random
from engine import *
from cases import *

class Paths(u.TestCase):
    def test_01_p02(self):
        a=aarav()
        for bp,gap in [(0,'20300'),(300,'15779.15'),(700,'9593.15')]:
            k=1 if bp==700 else 0
            lots=[[40000*(1-k),40000*k,0]]+[[3000*(1-k),3000*k,0]]*24
            a['rates']=[[bp,bp]]*24
            v=projection(a,lots)['by_cutoff'];r=F(bp,10000)
            self.assertEqual(v,40000*(1+r)**2+3000*(12+F(11,2)*r)*(2+r))
            self.assertEqual(132300-v,F(gap))
        self.assertEqual(review(aarav())['funded'],F(40000,132300))
        self.assertEqual(review(aarav())['status'],'funding gap')
        self.assertEqual(review(aarav())['next_original'],[1000,0,0])
        self.assertEqual(112000*F('1.07')**2,F('128228.8'))
    def test_02_zero_equity_dip_and_rally(self):
        p=aarav()
        for event in ('dip','rally'):
            q=confirmed_event(p,event,'mark',p['current'])
            self.assertEqual(review(q)['base'],review(p)['base'])
            self.assertEqual(alert_key(p),alert_key(q))
    def test_03_cash_beats_early_failure(self):
        a=case(24,[40000,0,0],3000,50000)
        for first in (6,7):
            a['bills']=[[stamp(first),60000],[stamp(24),50000]]
            r=review(a)
            self.assertEqual(r['base']['net_gap'],0)
            self.assertEqual(r['base']['log'][0]['short'],2000 if first==6 else 0)
            if first==7:self.assertEqual(r['base']['excess'],2000)
            else:self.assertEqual(r['status'],'funding gap')
    def test_04_revised_deposit(self):
        p=fee();r=review(p);x=r['proposal']
        self.assertEqual(x[0],p['current']);self.assertEqual(x[1],[1500,1500,0])
        self.assertEqual(r['next_preview'],[500,500,0])
        self.assertEqual(r['base']['first']['short'],500)
        self.assertEqual(r['forecast']['excess'],2000)
        self.assertEqual(r['savings']['log'][0]['remaining'],1500)
        self.assertEqual(r['savings']['excess'],2000)
    def test_05_one_rupee_boundary(self):
        for amt,short in [(1500,0),(1499,1),(1000,500)]:
            p=fee();p['pay'][0]=[amt,0,0];p['cap'][0]=amt
            self.assertEqual(review(p)['base']['log'][0]['short'],short)
            self.assertEqual(recovery(p)['fits'],not short)
        p['current'][0]+=945
        self.assertEqual(review(p)['base']['log'][0]['remaining'],445)
    def test_06_conflicting_dates(self):
        p=case(1,[42570,0,0],3000,44250)
        self.assertEqual(review(p)['base']['excess'],1320)
        p['pay'][0]=[0,0,0];p['bills']=[[stamp(1,0),44250]]
        self.assertEqual(review(p)['base']['first']['short'],1680)
        p['confirmed']=False
        self.assertEqual(review(p)['status'],'check facts')
    def test_07_price_replacement(self):
        a=aarav();target=int(price(120000,[1000,500]));self.assertEqual(target,138600)
        p=confirmed_event(a,'quote-2','replace_schedule',[[stamp(24),target]])
        self.assertEqual(p,confirmed_event(p,'quote-2','replace_schedule',[[stamp(24),150000]]))
        self.assertEqual(review(p)['base']['missed'],F('22079.15'))
        self.assertEqual(projection(p,[[0,40000,0]]+[[0,3000,0]]*24)['missed'],F('15893.15'))
    def test_08_approaching_cutoff(self):
        p=case(1,[20000,5000,0],3000,26000,ready=[0,stamp(2),0],capacity=200,willing=200)
        self.assertEqual(review(p)['base']['missed'],3000)
        p['ready'][1]=stamp(1,1)
        self.assertEqual(review(p)['status'],'hold')
    def test_09_sale_locked(self):
        p=kabir();p['locked'][2]=True
        self.assertEqual(review(p)['status'],'stress not covered')
        p['ready'][2]=stamp(7)
        self.assertEqual(review(p)['status'],'funding gap')
    def test_10_joint_miss_and_fall(self):
        r=review(kabir())
        self.assertEqual(r['base']['excess'],5000)
        self.assertEqual([v['margin'] for v in r['stressed_before']][:2],[2000,-1000])
        self.assertEqual(min(v['margin'] for v in r['stressed_after']),500)
        self.assertEqual(r['proposal'][0],[57000,0,10000])
        self.assertEqual(r['ring'][0],[65500,0,1500])
        self.assertEqual(r['missed_before']['count'],0)
        self.assertEqual(r['missed_after']['count'],1)
        self.assertEqual(next(x for x in range(20001) if 47000+x+F(85,100)*(20000-x)+15000>=80500),10000)
    def test_11_capacity_separate_from_appetite(self):
        for cap,app,want in [(3000,3000,10000),(600,3000,4000),(3000,600,4000),(0,3000,0)]:
            p=kabir();p.update(willing=app,capacity=cap)
            self.assertEqual(review(p)['proposal'][0][2],want)
    def test_12_early_lock(self):
        p=scenarios()['early_lock'];r=review(p)
        self.assertEqual(r['early_lock'],[80000,0,10000])
        self.assertEqual(decide(p,ticket(p,'early'),'approve')['current'],r['early_lock'])
        self.assertTrue(all(x is None for x in r['proposal_weights'][1:]))
    def test_13_zero_capacity(self):
        p=case(6,[50000,0,0],0,60000)
        r=review(p);self.assertEqual(r['status'],'funding gap')
        self.assertEqual(r['next_original'],[0,0,0]);self.assertIsNone(r['before_weights'][1])
        self.assertIsNone(recovery(p)['extras'])
    def test_14_stale_and_bad_facts(self):
        for d in [dict(fresh=False),dict(confirmed=False),dict(willing=None),dict(current=[-1,0,0]),
                  dict(cap=[1]*6),dict(income='unknown'),dict(currency='USD'),dict(bills=[]),dict(lag=[0,0,None])]:
            p=kabir();p.update(d);self.assertEqual(review(p)['status'],'check facts')
        p=kabir();p.pop('capacity');self.assertFalse(review(p)['pending'])
    def test_15_consent(self):
        p=kabir();t=ticket(p)
        for act in ['edit','decline']:
            self.assertEqual(p,decide(p,t,act))
        self.assertEqual(decide(p,t,'approve')['current'],[57000,0,10000])
        q=confirmed_event(p,'new-quote','replace_schedule',[[stamp(6),81000]])
        with self.assertRaises(Check):decide(q,t,'approve')
        self.assertEqual(decide(q,t,'decline')['bills'],q['bills'])
        t['rows'][0][0]+=1
        with self.assertRaises(Check):decide(p,t,'approve')
    def test_16_income_loss_and_contribution_effect(self):
        p=aarav()
        q=confirmed_event(p,'interruption','income',[(13,0,[0,0,0]),(14,0,[0,0,0])])
        r=compare_payments(p,q);self.assertEqual(r['principal'],-6000)
        self.assertEqual(r['projected'],-6000-3000*21*F(3,1200))
        q=confirmed_event(p,'partial','pay_change',[12,[700,0,0]])
        self.assertEqual(compare_payments(p,q)['gap_change'],2369)
    def test_17_rate_signal(self):
        p=aarav()
        q=confirmed_event(p,'repo-only','new_rates',p['rates'])
        self.assertEqual(alert_key(q),alert_key(p))
        q=confirmed_event(q,'verified-new-yield','new_rates',[[300,700]]*6+[[250,650]]*18)
        self.assertLess(review(q)['base']['by_cutoff'],review(p)['base']['by_cutoff'])
    def test_18_no_retroactive_sale(self):
        p=scenarios()['after_loss']
        self.assertEqual(review(p)['base']['missed'],1000)
        self.assertIsNone(review(p)['proposal'])
    def test_19_sums_and_floors(self):
        for p in scenarios().values():
            r=review(p)
            for name in ('before_weights','proposal_weights'):
                for v in (r[name] or []):
                    if v is not None:self.assertEqual(sum(v),10000)
            if r['proposal']:
                self.assertTrue(all(s['floor_margin']>=0 for s in r['stressed_after']))
                self.assertEqual(list(map(sum,r['before'])),list(map(sum,r['proposal'])))
    def test_20_new_cash_comparison(self):
        p=entry();t=opening_preview(p,[20000,40000,0])
        self.assertEqual(t['proposed'],[30000,30000,0])
        self.assertEqual(t['comparison']['by_cutoff']-t['base']['by_cutoff'],1200)
        self.assertEqual(t['base']['by_cutoff'],60000*F('1.03')+3000*(12+F(11,2)*F('.03')))
        self.assertEqual(opening_decide(p,t,'decline'),p)
        self.assertEqual(opening_decide(p,t,'approve')['current'],t['proposed'])
        self.assertIsNone(opening_preview(aarav(),[10000,30000,0]))
    def test_21_recovery_and_no_headroom(self):
        p=case(5,[64000,0,0],3000,80000,cap=[3400,3400,3000,3400,3400])
        r=recovery(p);self.assertEqual(r['extras'],[0,200,0,400,400])
        self.assertEqual(r['latest_start'],2)
        p['pay'][0]=[3075,0,0];self.assertEqual(recovery(p)['extras'][1],125)
        p['pay'][0]=[3000,0,0];p['cap'][0:2]=[3000,3000]
        self.assertEqual(recovery(p)['first'][1],200)
    def test_22_annual_cutoff(self):
        full=aarav();full.update(bills=[[stamp(23),3000],[stamp(24),129300]],
             cap=[3000]*12+[4500]*12,pay=[[3000,0,0]]*12+[[4500,0,0]]*12)
        self.assertEqual(review(full)['base']['excess'],F('2460.85'))
        full['bills'][-1][0]=stamp(24,1)
        self.assertEqual(review(full)['base']['missed'],605)
    def test_23_compare_exhaustive(self):
        # Independent brute force with tiny INR positions and all alternative moves.
        rng=Random(7027)
        for _ in range(80):
            d,e,f,g=[rng.randrange(5) for _ in range(4)]
            p=case(1,[2,d,e],0,rng.randrange(2,16),pay=[[2,f,g]],cap=[2+f+g],
                   lag=[0,rng.randrange(2),0],cut=[0,1000,2500],floor=rng.randrange(2),
                   capacity=rng.randrange(4),willing=rng.randrange(4))
            valid=[]
            for a,b,c,h in product(range(d+1),range(e+1),range(f+1),range(g+1)):
                loss=(d-a+f-c)*10+(e-b+g-h)*25
                total=(4+a+b+c+h)*100+(d-a)*90+(e-b+g-h)*75
                if not p['lag'][1]:total+=(f-c)*90
                if loss<=min(p['willing'],p['capacity'])*100 and total>=(p['bills'][0][1]+p['floor'])*100:
                    valid.append((a+b,a+b+c+h))
            r=review(p)['proposal']
            if not valid:self.assertIsNone(r)
            else:self.assertEqual((r[0][0]-2,r[0][0]+r[1][0]-4),min(valid))
    def test_24_fresh_after_edit(self):
        s=Session(kabir());s.preview();s.respond('edit')
        with self.assertRaises(Check):s.respond('approve')
        self.assertTrue(s.notify_once());self.assertFalse(s.notify_once())
        s.preview();s.update('q2','replace_schedule',[[stamp(6),81000]])
        with self.assertRaises(Check):s.respond('approve')
        self.assertTrue(s.notify_once());self.assertFalse(s.notify_once())
        s.preview();s.respond('decline');self.assertFalse(s.notify_once())
    def test_25_fx_no_stacking(self):
        self.assertEqual(currency_quote(10000,500,8000,True),50000)
        self.assertEqual(currency_quote(10000,500,8400,True),52000)
        self.assertEqual(currency_quote(10000,500,8400,True,51100),51100)
        with self.assertRaises(Check):currency_quote(10000,500,8400,False)
    def test_26_full_loss_and_tighter_appetite(self):
        p=kabir();p['cut'][2]=10000
        self.assertEqual(review(p)['proposal'][0],[65500,0,1500])
        p['willing']=0
        self.assertEqual(review(p)['proposal'][0],[67000,0,0])
    def test_27_interrupted_before_volatility(self):
        p=kabir();s=Session(p);s.preview()
        s.update('miss','income',[(1,0,[0,0,0])])
        s.update('dip','mark',[47000,0,17000])
        self.assertEqual(review(s.plan)['base']['missed'],1000)
        s.update('conflict','conflict',True)
        self.assertEqual(review(s.plan)['status'],'check facts')
        with self.assertRaises(Check):s.respond('approve')
    def test_28_rally_early_lock(self):
        p=case(6,[65000,0,20000],0,80000,capacity=5000,willing=5000)
        p=confirmed_event(p,'mark+25','mark',[65000,0,25000])
        self.assertEqual(review(p)['early_lock'],[80000,0,10000])
    def test_29_interruptions(self):
        p=case(6,[9000,0,0],3000,20000,income='uneven')
        self.assertEqual(review(p)['status'],'check facts')
        p['skip']=[[1,2]];self.assertEqual(review(p)['status'],'hold')
        p['skip']=[[1,2,3]];self.assertEqual(review(p)['status'],'stress not covered')
    def test_30_recomputed_macro(self):
        p=kabir();p['current']=[47000,0,20000]
        p=confirmed_event(p,'repriced','replace_schedule',[[stamp(6),81000]])
        self.assertEqual(review(p)['proposal'][0],[63667,0,3333])
        self.assertEqual(F(3333*15,100),F('499.95'))
    def test_31_no_future_spend(self):
        p=case(1,[10000,0,0],0,10000,bills=[[stamp(1,0),10000]])
        self.assertEqual(review(p)['status'],'hold')
        p['cap']=[3000];p['pay']=[[3000,0,0]]
        self.assertEqual(review(p)['status'],'check facts')
    def test_32_released_dated_offer(self):
        p=case(6,[47000,0,20000],3000,80000,floor=500,capacity=3000,willing=3000)
        self.assertEqual(review(p)['status'],'hold')
        p=confirmed_event(p,'earlier','replace_schedule',[[stamp(5),80000]])
        p['pay'][5]=[0,0,0];p['cap'][5]=0
        self.assertEqual(review(p)['proposal'][0],[57000,0,10000])

if __name__=='__main__':u.main(verbosity=2)
