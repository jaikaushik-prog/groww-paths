"""Fictional fixtures for P07. Asset order is savings, debt, equity."""
from engine import stamp,confirmed_event,price
from copy import deepcopy

def case(h,assets,monthly,final,**changes):
    p=dict(n=h,current=assets,pay=[[monthly,0,0] for _ in range(h)],
        cap=[monthly]*h,bills=[[stamp(h),final]],cut=[0,200,1500],
        willing=0,capacity=0,floor=0,lag=[0,0,0],ready=[0,0,0],
        rates=[[0,0] for _ in range(h)],skip=[],fresh=True,confirmed=True,
        income='stable',flex=0,age_months=max(0,6-h),anchor=0,unposted=[0,0],
        locked=[False]*3,events=[],currency='INR',as_of='M0 after reconciliation',
        sources=['Fictional scenario. Input terms checked within this review.'])
    p.update(changes)
    return p

def aarav():
    return case(24,[40000,0,0],3000,int(price(120000,[500,500])),
        rates=[[300,700] for _ in range(24)],capacity=None,willing=None, # not reported, not zero
        sources=['PMx 2027 brief pp. 12–13','P02 Summary B8:H23',
        'Design assumption: start in savings. No loss or growth request inferred.'])

def kabir():
    return case(6,[47000,0,20000],3000,80000,capacity=3000,willing=3000,
            skip=[[m] for m in range(1,7)],floor=500,
            sources=['Feature 2 laptop extension. Six deposits, any one missed, 15% stress.'])

def fee():
    p=case(12,[16000,0,0],3000,32500,bills=[[stamp(1),17500],[stamp(12),32500]],
        lag=[0,11,0],cut=[0,0,1500],age_months=12)
    p['pay'][0]=[1000,2000,0]
    return p

def entry():
    return case(12,[60000,0,0],3000,90000,rates=[[300,700] for _ in range(12)],
        capacity=1200,willing=1200,skip=[[m] for m in range(1,13)],floor=2400)

def scenarios():
    a=aarav();k=kabir();steady=deepcopy(k);steady['skip']=[]
    steady['sources']=['Identical laptop. No missed-deposit protection selected.']
    low=deepcopy(k);low['capacity']=600
    deep=deepcopy(k);deep['cut'][2]=3000
    late=deepcopy(k);late['ready'][2]=stamp(7)
    ch=deepcopy(k);ch.update(n=5,pay=[[3000,0,0] for _ in range(5)],cap=[3000]*5,
        rates=[[0,0] for _ in range(5)],skip=[],age_months=1,events=['missed-actual'],
        current=[47000,0,17000],cut=[0,200,0],floor=0,bills=[[stamp(5),80000]],
        sources=['After the fall and miss. Flat residual value, no further shock.'])
    funded=case(6,[65000,0,25000],0,80000,capacity=5000,willing=5000)
    funded['events']=['mark-reflects-rally']
    return {'aarav':a,'steady':steady,'kabir':k,'lower_capacity':low,'deeper_fall':deep,
            'late':late,'after_loss':ch,'fees':fee(),'early_lock':funded,'entry_cash':entry()}

# ---- v2 fictional controls. None of these is Aarav. ----
def tight_payday(amount):
    """Kabir with an answer to: on a tight payday, how much can you still save?"""
    p=kabir();p['tight']=amount;return p

def answered_24m():
    """The brief's amounts for an unnamed user who HAS answered both loss questions."""
    p=aarav();p.update(capacity=2000,willing=2000,sources=['Hypothetical control. Not Aarav.']);return p

def short_over_limit():
    return case(6,[47000,0,20000],3000,90000,capacity=1500,willing=1500,sources=['Hypothetical control.'])

def near_target():
    """Month 12 of 24, before a 25% rally. Stress also assumes no more deposits."""
    return case(12,[60000,0,17600],3000,80000,capacity=5000,willing=5000,age_months=12,
        skip=[list(range(1,13))],sources=['Hypothetical control.'])

def course_fee():
    """Confirmed currency-linked course fee. INR 10,000 + USD 500 at INR 80."""
    return case(6,[32000,0,0],3000,50000,cap=[3400]*6,sources=['Hypothetical control.'])
