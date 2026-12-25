"""Run against a local npm start. Use CHROME to select a Chromium binary."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, sys
root=Path(__file__).parent.parent
url=os.getenv('ORIGIN','http://127.0.0.1:4091')
shots=os.getenv('SNAPS')
def run(browser,width):
    p=browser.new_page(viewport={'width':width,'height':815 if width<900 else 900})
    p.set_default_timeout(3200)
    errors=[]; routes=set(); seen=set(); cases=set(); actions=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def response(r):
        if r.status>=400: errors.append(str(r.status)+' '+r.url)
        if '/api/' in r.url: routes.add(r.url.split('/')[-1])
    p.on('response',response)
    def inspect_request(req):
        if '/api/' in req.url:
            if any(word in (req.post_data or '').lower() for word in ['laptop','camera','course fees','i want to buy','my office']): errors.append('goal label or note sent to API')
    p.on('request',inspect_request)
    def check():
        p.wait_for_function("!!document.querySelector('main')&&!document.body.classList.contains('checking')")
        assert not errors, errors
        assert p.locator('.modeTabs button[aria-pressed=true]').count()==1
        if p.locator('[data-a="myPlan"][aria-pressed="true"]').count():
            visible=p.locator('body').inner_text().lower()
            for unwanted in ('aarav','bike','kabir','motorcycle','on-road','auto ride'):
                assert unwanted not in visible,unwanted
        seen.add(p.locator('main').get_attribute('class').split()[0])
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1 && [...document.querySelectorAll('dialog[open],table,.task,.actions,.line')].every(e=>e.scrollWidth<=e.clientWidth+2)"),'overflow '+str(p.evaluate("""[...document.querySelectorAll('dialog[open],table,.task,.actions,.line')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.scrollWidth,e.clientWidth,e.innerText.slice(0,70)])"""))
    def snap(name):
        if shots and width in (390,1366):
            p.screenshot(path=f'{shots}/{width}-{name}.png',full_page=True)
    def click(*names):
        for n in names:
            actions.append(n)
            selector=n if n.startswith('#') else f'[data-a="{n}"]'
            if p.locator('dialog[open]').count(): selector='dialog '+selector
            p.locator(selector).first.click()
            if n.startswith('demo-'):cases.add(n[5:])
            check()
    def write(n,v): p.locator('#'+n).fill(str(v))
    def expect(*texts):
        actual=p.locator('body').inner_text()
        for s in texts: assert s in actual,(s,actual)
    def absent(*names):
        for n in names: assert not p.locator(f'[data-a="{n}"]:visible').count(),n
    def fresh(name='Camera',held=40000):
        click('manual')
        for k,v in dict(goalName=name,price=120000,months=24,held=held,monthly=3000).items():write(k,v)
        p.locator('.riskBox summary').click()
    def demo(n): click('examples','demo-'+n)
    def reset(): click('reset','resetNow')
    try:
        p.goto(url); check();snap('entry')
        absent('examples')
        assert not p.locator('#note').input_value()
        expect('My plan','Judge demo')
        write('note','My own course fees')
        click('judgeDemo');expect('Aarav’s bike','₹15,779','Try One Bad Month','₹1,32,300');snap('demo')
        click('allocation');expect('₹15,779','₹40,000','₹3,000');click('home','actual');expect('Month 1 ·')
        click('close','bad')
        expect('₹700 fits today');click('timing-after');expect('₹3,000 fits today');snap('demo-payday')
        click('myPlan')
        assert p.locator('#note').input_value()=='My own course fees'
        click('judgeDemo');expect('₹3,000 fits today')
        click('reset','resetNow');expect('Aarav’s bike','Try One Bad Month')
        click('myPlan');assert p.locator('#note').input_value()=='My own course fees'
        write('note','')
        click('voice','hi','next1')
        assert p.locator('#goalName').input_value()=='Laptop'
        assert p.locator('#months').input_value()=='12'
        for n in ('held','monthly'): assert not p.locator('#'+n).input_value()
        reset()
        write('note','I want to buy a laptop for ₹65,000 in 12 months. I have saved ₹15,000. I can save ₹4,500 per month.')
        expect('Laptop','₹65,000','₹15,000','₹4,500')
        click('next1');write('monthly',4900);click('judgeDemo','examples','demo-debt','myPlan')
        assert p.locator('#monthly').input_value()=='4900'
        write('monthly',4500);click('next2');expect('Check whether')
        click('fee-unsure','#reserve','next2');absent('save')
        click('confirm','fee-yes','next2')
        expect('₹70,192.50','₹68,250','Laptop')
        click('compare');absent('chooseSplit');click('close','save','allocation','home')
        p.reload();p.wait_for_selector('.s4');check();expect('Plan restored','Laptop')
        previous=p.evaluate('JSON.stringify(sessionStorage)')
        click('judgeDemo','reset','resetNow','bad','remind','actual','actual-700','record')
        expect('₹2,369','₹4,492','₹18,148.15')
        click('myPlan');expect('Laptop','₹4,500','₹70,192.50')
        assert previous==p.evaluate('JSON.stringify(sessionStorage)')
        click('bad');expect('Month 1','₹4,500')
        assert not p.locator('#free').input_value()
        write('free',2600);write('family',2000);write('refund',1500)
        click('side-before','refund-included','applyBad');expect('₹600 fits today','Already in balance');snap('payday')
        click('timing-after');expect('₹2,600 fits today')
        click('timing-before','checkedDeposit')
        assert p.locator('#actualAmount').input_value()=='600'
        click('record');expect('₹3,900 lower','Laptop','Month 1');snap('recover')
        click('limit');write('limit',5000);click('#agreed','confirmLimit')
        expect('Month 2','₹5,000')
        click('reviewLimit');expect('from month 2','Laptop');snap('review')
        click('approve');expect('₹5,000','Laptop','Simulation updated')
        click('rides');expect('₹5,000');write('cost',700);write('priority',3600);click('checkFuture')
        expect('₹700 left each month','Laptop');snap('future')
        click('advance');expect('Payment preview','Laptop','₹15,600')
        click('bill','#funds','billcheck','paid','collected');expect('Goal complete','Laptop');snap('receipt')
        click('exitPreview');expect('Month 1 of 12','₹15,600','Laptop')
        p.reload();p.wait_for_selector('.s4');check();expect('Month 1 of 12','Laptop','₹5,000')
        reset();click('manual');write('goalName','Course fees');write('price',12000);write('months',6);write('held',1000);write('monthly',2000)
        click('fee-yes','#reserve','next2','save')
        for i in range(6):
            click('actual','actual-2000','record')
        expect('Payment date','Course fees')
        click('bill');write('bill',13500);click('#funds','billcheck');absent('paid')
        click('bill');write('bill',12500);click('#funds','billcheck','paid','collected');expect('Goal complete','Course fees')
        p.reload();p.wait_for_selector('.s4');check();expect('Goal complete','Course fees')
        reset();write('note','I want to save ₹80,000 for a camera in 18 months.');click('next1')
        assert p.locator('#goalName').input_value()=='Camera'
        write('held',0);write('monthly',2600);click('fee-yes','#reserve','next2','save','advance','bill','#funds','billcheck')
        absent('paid');expect('short at the deadline')
        click('exitPreview');expect('Camera','₹2,600')
        assert len(seen)==8,seen
        print('USER FLOW PASS',width,'px',len(actions),'clicks',sorted(seen),flush=True)
        p.goto(url+'?review=1&case=aarav');p.wait_for_selector('.s4');check()
        expect('Aarav’s bike','Try One Bad Month','₹15,779')
        assert not p.locator('dialog[open]').count()
        click('bad','myPlan');expect('Camera','₹2,600')
        assert 'review=' not in p.url
        p.goto(url+'?review=1');p.wait_for_selector('dialog[open]');check();click('demo-bad')
        expect('₹700 fits today','₹18,148.15','₹18,869.15')
        click('timing-after');expect('₹3,000 fits today')
        click('timing-before','remind','actual','actual-700','record')
        expect('₹2,369','₹3,195','₹4,492','₹18,148.15')
        click('extra');write('extra',2300);click('extra-2','reviewExtra');expect('Confirm the amount')
        click('#cleared','reviewExtra','decline');expect('Change declined','₹18,148')
        click('recovery','extra');write('extra',2300);click('extra-2','#cleared','reviewExtra','approve')
        expect('₹15,779','Simulation updated')
        click('rides','startRides',*['yesRide']*8)
        expect('You can stop here');click('undoRide','yesRide','moreRides','noRide','noRide','skipRides')
        click('rides','rideCosts');write('cost',5000);click('applyCosts');expect('Even the best case falls short');click('skipRides')
        demo('base');expect('₹15,779')
        demo('bad');click('badedit')
        write('monthNote','I have ₹4,100 left. I send ₹3,350 home. The ₹1,550 work refund is already included.')
        click('readNote','side-before','applyBad');expect('Confirm whether')
        click('refund-included','applyBad');expect('₹750 fits today','Already in balance')
        assert 'if cleared' not in p.locator('.task').inner_text()
        click('badedit','refund-included');write('refund',1550);click('applyBad');expect('Confirm whether')
        click('refund-pending','applyBad');expect('₹2,300 if cleared','₹750 fits today')
        for status in ['unknown','cancelled']:
            click('badedit','refund-'+status,'applyBad')
            assert 'if cleared' not in p.locator('.task').inner_text()
        click('badedit');write('monthNote','₹4,100 balance. Ghar ₹3,350. Office ka ₹1,550 balance mein hai.')
        click('readNote','side-before','refund-included','applyBad');expect('₹750 fits today')
        click('badedit','sentExample','side-after','refund-pending','applyBad');expect('₹3,000 fits today')
        click('remind','actual','actual-3000','record');expect('Month 12 recorded')
        demo('raise');click('limit');write('limit',4500);click('confirmLimit');expect('Confirm a limit')
        click('#agreed','confirmLimit','start-14')
        expect('₹927.10','₹610.40','₹2,105','Month 14 is the last start')
        click('reviewLimit','editProposal','start-15','reviewLimit');expect('₹610.40 short');click('decline');expect('Change declined')
        demo('raise');click('limit');write('limit',4500);click('#agreed','confirmLimit','start-14','reviewLimit','approve');expect('₹927','Month 13 plan')
        click('actual','actual-3000','record');expect('Month 14 plan','₹4,500')
        click('examples','advance','bill','#funds','billcheck','uncertain');expect('Check the payment first');absent('paid')
        click('bill','#funds','billcheck','paid','collected');expect('Goal complete')
        for mode,words in [('dip','Equity fell 15%'),('rally','Equity rose 25%'),('rate','Policy rates fell'),('price','₹22,079.15'),('job','Two deposits paused')]:
            demo(mode);expect(words);absent('approve')
            if mode in ('job','price'): click('recovery','keep')
            if mode=='job': click('actual','actual-3000','record');expect('Month 14 recorded')
        demo('laptop');expect('Move ₹10,000','₹1,500.00 short');snap('kabir')
        click('editProposal','k-twenty');expect('Move ₹12,500')
        click('editProposal','k-control_deeper_fall');expect('Move ₹15,000')
        click('editProposal','k-kabir_hold');expect('Keep the current split');absent('approve');click('holdKabir');expect('Allocation kept')
        demo('laptop');click('decline');expect('Change declined')
        demo('laptop');click('approve');expect('Simulation updated','₹57,000')
        demo('debt');expect('₹49,000','₹1,959.57','₹2,077.16');snap('debt')
        click('editProposal');write('part',1032);click('updateDebt');expect('Choose from')
        write('part',1031);click('updateDebt');expect('₹1,031','₹1,969');click('decline');expect('Change declined','₹2,077.16')
        demo('debt');click('approve');expect('₹1,959.57','₹49,000');click('resume');expect('Aarav’s bike');demo('base')
        click('examples','advance','bill','#funds','billcheck');expect('short at the deadline');absent('paid')
        p.goto(url);p.wait_for_selector('.s4');expect('Camera');reset();fresh(held=54000)
        click('fee-yes','#reserve','tight-full','flex-yes');write('spare',3000);write('comfort',0)
        click('next2','compare');absent('chooseSplit');click('close','confirm');write('comfort',3000)
        click('next2','compare','share-minimum');expect('₹21,093');snap('compare')
        click('chooseSplit');expect('Only continue')
        click('#willing','chooseSplit','editProposal','compare','share-50','#willing','chooseSplit','decline')
        expect('Keep it in savings')
        click('compare','share-minimum','#willing','chooseSplit','approve','allocation');expect('₹21,093')
        click('home','actual','actual-3000','record');expect('Month 1 recorded')
        reset();fresh();click('fee-yes','#reserve','tight-zero','flex-no')
        p.locator('summary').filter(has_text='Already invested').click();write('equity',10000);write('comfort',0)
        click('next2','reduce','approve','allocation');expect('Keep it in savings')
        click('home','edit');write('monthly',3500);click('next2','approve');expect('₹3,500')
        click('price');write('quote',125000);click('confirmPrice');expect('Your revised estimate')
        reset();fresh();click('fee-yes','#reserve','next2','save','actual','actual-0','record');expect('₹0 this month')
        reset();fresh();click('fee-yes','#reserve','tight-full','flex-yes')
        write('spare',3000);write('comfort',2000);click('next2','compare','share-100');absent('chooseSplit')
        click('share-50','#willing','chooseSplit','approve','allocation');expect('₹20,000','₹1,500')
        click('home','edit');write('comfort',0);click('next2');expect('Future fund deposits')
        click('approve','allocation');expect('₹20,000','₹3,000')
        if width==390:
            reset();click('upload')
            p.locator('#imageFile').set_input_files(str(root/'scripts/listing-example.png'))
            p.wait_for_selector('text=From your screenshot',timeout=25000);check();expect('₹1,20,000')
        assert len(seen)==8 and len(cases)==10,(seen,cases)
        print('PASS',width,'px',len(actions),'clicks',sorted(seen),sorted(cases),sorted(routes),flush=True)
    except Exception:
        print('ERROR',width,actions[-8:],errors,p.locator('body').inner_text()[-780:],flush=True)
        raise
    finally: p.close()
if __name__=='__main__':
    with sync_playwright() as w:
        browser=w.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
        try:
            for width in (sys.argv[1:] or ['390','320','1366']): run(browser,int(width))
        finally: browser.close()
