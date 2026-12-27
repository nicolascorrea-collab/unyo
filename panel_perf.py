"""Mede quatro aberturas por painel em Chromium. Rodar sem outros testes em paralelo."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
    t = b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
    ev = t.evaluate
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1'))
    t.locator('.skipIntro').tap()
    t.locator('[data-act="guest"]').last.tap()
    t.set_default_timeout(4000)
    ev("state=seed();date=day();go(0)")
    t.wait_for_timeout(900)
    c=t.context.new_cdp_session(t)
    c.send('Performance.enable')
    def stats():
        d={m['name']:m['value'] for m in c.send('Performance.getMetrics')['metrics']}
        return [d['LayoutCount'],d['RecalcStyleCount'],(d['LayoutDuration']+d['RecalcStyleDuration'])*1000,d['ScriptDuration']*1000]
    print("Painel | [layouts, estilos, layout + estilo (ms), scripts (ms)] | maior intervalo (ms) | intervalos acima de 25 ms")
    for a in ['profile','pending','s-open']*4:
        before=stats()
        ms=ev("""async a=>{const times=[];let last=await new Promise(requestAnimationFrame)
        document.querySelector('#tools [data-act='+a+']').click()
        const started=last
        while(last-started<395){const now=await new Promise(requestAnimationFrame);times.push(now-last);last=now}
        return times}""",a)
        assert ev("dlg.open")
        print(a,[round(y-x,1) for x,y in zip(before,stats())],round(max(ms)),sum(x>25 for x in ms))
        ev('Continuity.dismiss()')
        t.wait_for_function('!dlg.open')
        t.wait_for_timeout(240)
    assert not errors,errors
