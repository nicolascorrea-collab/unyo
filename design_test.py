"""Movimento do calendário, abertura do Juno e resistência idêntica por gesto."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
    t=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
    t.set_default_timeout(5000)
    ev=t.evaluate
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1'))
    t.locator('.skipIntro').tap()
    t.locator('[data-act=guest]').last.tap()
    ev('state=seed();go(0);date=day();render(false)')
    touch=t.context.new_cdp_session(t)
    distances=[]
    for act,layer in [('profile','#inside'),('pending','.noticeScroll'),('s-open','#searchres'),('summary','#brief'),('chat','.history')]:
        t.tap(('.heroActions ' if act in ['summary','chat'] else '#tools ')+f'[data-act="{act}"]')
        if act in ['summary','chat']:
            assert ev("""dlg.getAnimations().some(a=>a.id==='sheetIn'&&a.effect.getKeyframes().every(f=>f.clipPath.startsWith('circle(')))""")
        t.wait_for_timeout(490)
        el=t.locator(layer)
        el.evaluate("n=>{n.scrollTop=0;dlg.scrollTop=0}")
        pos=el.bounding_box()
        y=max(370 if act=='profile' else 270,pos['y']+40)
        if y>pos['y']+pos['height']-10:
            y=pos['y']+pos['height']/2
        for i in range(6):
            touch.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[{'x':93,'y':y+i*20}]})
        t.wait_for_timeout(90)
        distance=el.evaluate("n=>parseFloat(n.style.translate.split(' ')[1])||0")
        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        print(act,distance)
        if act=='pending':
            assert distance==0 and el.evaluate("n=>getComputedStyle(n).overscrollBehaviorY")=="contain"
            ev('Continuity.dismiss()');t.wait_for_function('!dlg.open')
            continue
        assert 0<distance<=32,act
        distances.append(distance)
        t.wait_for_timeout(420)
        assert not el.evaluate('n=>n.style.translate')
        ev('Continuity.dismiss()')
        t.wait_for_function('!dlg.open')
    assert max(distances)-min(distances)<1
    for w in [390,320]:
        t.set_viewport_size({'width':w,'height':740})
        ev("""date='2026-12-21';go(3);render(false)
            window.strip=main.querySelector('.weekdays')
            window.fill=()=>getComputedStyle(strip,'::before')""")
        t.wait_for_timeout(520)
        ev("strip.lastElementChild.click()")
        t.wait_for_timeout(110)
        assert ev('parseFloat(fill().left)>0 && parseFloat(fill().left)<strip.lastElementChild.offsetLeft')
        ev('strip.children[2].click()')
        t.wait_for_timeout(630)
        assert ev("""Math.abs(parseFloat(fill().left)-strip.children[2].offsetLeft)<1 &&
            Math.abs(parseFloat(fill().width)-strip.children[2].offsetWidth)<1 &&
            strip.scrollWidth<=strip.clientWidth+1""")
        ev("main.querySelector('[data-act=shift][data-v=\"7\"]').click()")
        assert ev("strip.getAnimations({subtree:true}).filter(a=>a.id==='weekStep').length===7 && date==='2026-12-30'")
        t.wait_for_timeout(450)
        ev("state.quiet=true;render(false);Continuity.changeDay(shift(date,-7))")
        assert ev("!main.getAnimations({subtree:true}).some(a=>a.id==='weekStep')")
        ev('state.quiet=false')
    ev("state.dark=true;Desk.open(1)")
    t.wait_for_timeout(450)
    ev('window.coverNode=main.querySelector(".workHero");Desk.select(1)')
    t.wait_for_timeout(95)
    assert ev("""coverNode.isConnected&&
        getComputedStyle(main.querySelector('.slidingFill')).backgroundColor!=='rgba(0, 0, 0, 0)'""")
    ev('Desk.select(0)')
    t.wait_for_timeout(670)
    assert ev("""main.querySelector('.workHero:not([inert])')!==null &&
        !main.querySelector('.gliding,.slidingFill')""")
    ev('Desk.select(1);Desk.select(2)')
    t.wait_for_timeout(680)
    assert ev("coverNode.isConnected && !main.querySelector('.slidingFill,.gliding') && Desk.tab===2")
    assert not errors,errors
    print('OK · seleção, inversão, semanas e capa do agente')
    b.close()
