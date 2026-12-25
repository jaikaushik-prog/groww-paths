"""Cross-check engine outputs using Decimal and cash-flow growth factors, not a monthly ledger."""
from decimal import Decimal as D
from pathlib import Path
import json
cases=json.loads((Path(__file__).resolve().parents[1]/'engine/scenarios.json').read_text())['cases']
def value(deposits,rate):
    out=D(0)
    for month,money in deposits:
        v=D(money)
        for anniversary in (12,24):
            v*=1+D(rate)*max(0,min(12,anniversary-month))/12
        out+=v
    return out
def close(a,b):
    assert abs(D(str(a))-D(str(b)))<D('0.00001'),(a,b)
bank=lambda rows:value(rows,'0.03')
fund=lambda rows:value(rows,'0.07')
rows=[(0,40000)]+[(i,3000) for i in range(1,25)]
goal=D(120000)*D('1.05')**2
for name in ('base','job','price','dip','rally','rate','raise'):
    row=cases['aarav_'+name]['result']
    actual=[(m,v) for m,v in rows if name!='job' or m not in (12,13)]
    close(row['projected'],bank(actual))
    close(row['gap'],(D(132000)*D('1.05') if name=='price' else goal)-bank(actual))
close(goal-fund(rows),'9593.15')
for m in (3,4):
    x=cases['month_four']['now' if m==3 else 'continued']
    close(fund(rows[:m+1])*D('0.035'),x['loss'])
    close(fund(rows[:m+1])+bank(rows[m+1:]),x['projected'])
for i in cases['aarav_raise']['starts']['opts']:
    close(i['gap'],goal-bank([(m,4500 if m>=i['month'] else v) for m,v in rows]))
close(bank(rows)-bank([(m,700 if m==12 else v) for m,v in rows]),2369)
for n,bill,skip in [(3639,goal,False),(2732,D(107000),True)]:
    bal=lambda v:bank([(0,40000)]+[(i,v) for i in range(2 if skip else 1,25)])
    assert bal(n-1)<bill<=bal(n)
print('PASS independent Decimal cash-flow audit, timing, stress, coverage boundaries and 12 start dates')
