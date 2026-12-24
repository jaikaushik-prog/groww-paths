"""Static, illustrative copy data. Runs offline. Does not change the supplied engine or its export."""
from ai_bridge import *
from engine import stamp
from copy import deepcopy
from fractions import Fraction as F
HERE=Path(__file__).parent
def extension(start,amount=4500,advance=0):
    p=aarav()
    p['cap'][12:]=[4500]*12
    p['pay'][start-1:]=[[amount,0,0] for _ in range(25-start)]
    if advance:p['bills']=[[stamp(23),advance],[stamp(24),132300-advance]]
    rows=[p['current']]+p['pay']
    end=projection(p,rows)['log'][-1]
    total=F(77695)*F(103,100)+sum(row[0]*(1+F(24-i,400)) for i,row in enumerate(rows) if i>12)-F(advance,400)
    assert total==end['available']+advance
    return dict(first_higher_deposit=start,new_total_paise=amount*100,advance_paise=advance*100,
        available_after_advance_paise=paise(end['available']),remaining_bill_paise=paise(end['due']),
        margin_paise=paise(end['available']-end['due']))
def trial(yes,no):
    if type(yes)!=int or type(no)!=int or min(yes,no)<0 or yes+no>10:raise ValueError("Invalid ride count")
    def room(n):
        value=3000+1500-(3000+50*n+(10-n)*150)
        assert value==100*n
        return value*100
    floor=room(yes);best=room(10-no)
    return dict(min_paise=floor,max_paise=best,priority_paise=80000,stop=floor>=80000 or best<80000)
def main():
    raw=json.loads((HERE/'engine/scenarios.json').read_text());core={r['id']:r for r in raw}
    assert all(not card(r)['has_approval'] for r in raw if r['id'].startswith('aarav_'))
    assert core['aarav_base']['gap_no_action']==month12(3000)['gap_paise']==1577915
    assert core['aarav_base']['projected_no_action']==11652085
    assert core['aarav_base']['debt_only_gap']==959315
    assert core['aarav_base']['target']==120000*105*105//100
    assert core['aarav_price']['target']==120000*110*105//100
    # Independent sums for official scenarios, including partial-year interest.
    for name,r in core.items():
        if not name.startswith('aarav_'):continue
        money=[0 if name=='aarav_job' and m in (12,13) else 3000 for m in range(1,25)]
        end=F(40000)
        for y in [0,1]:
            end=end*F('1.03')+sum(z*(1+F(11-i,400)) for i,z in enumerate(money[y*12:y*12+12]))
        assert r['projected_no_action']==paise(end)
        assert r['gap_no_action']==r['target']-paise(end)
    assert core['kabir_change']['stress_no_action']==(47000+5*3000+20000*85//100)*100
    assert core['kabir_change']['stress_approved']==(57000+5*3000+10000*85//100)*100
    assert core['kabir_hold']['stress_no_action']==(47000+5*3000+1500+20000*85//100)*100
    assert extension(13,4297)['margin_paise']<0<=extension(13,4298)['margin_paise']
    assert [extension(m)['margin_paise'] for m in [13,14,15]]==[246835,92710,-61040]
    assert extension(13,advance=3000)['margin_paise']==246085
    assert trial(8,0)['stop'] and not trial(7,0)['stop']
    extra={'scope':'Fictional independent UI examples only. Never merge into the original Aarav path. Amounts are integer paise.',
           'S05':{'month_12_options':[month12(n) for n in [0,700,3000]]},
           'S04_S06':actual_month12(700,user_confirmed=True),
           'S06_S07_confirmed_new_cap_only':{'reset':'12 intact deposits and a separately confirmed limit of INR 4,500','compare':[extension(m) for m in [13,14,15]]},
           'S08':trial(8,0),'S04_dealer_slides_only':extension(13,advance=3000)}
    (HERE/'fictional-examples.json').write_text(json.dumps(extra,indent=2)+'\n')
    print('All seven Aarav reference rows reconciled. Kabir, conditional budget, trial and single booking checked.')
if __name__=='__main__':main()
