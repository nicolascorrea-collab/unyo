"""Transições e resistência da Home em um viewport móvel, sem serviços externos."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
    t = b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
    t.set_default_timeout(4500)
    ev = t.evaluate
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1'))
    t.locator('.skipIntro').tap()
    t.locator('[data-act="guest"]').last.tap()
    ev('state=seed();date=day();go(0)')
    t.wait_for_timeout(750)
    # O retorno nas bordas fica a cargo do aparelho em todas as abas.
    for view in (0,1,3,4,5):
        ev('v=>go(v)',view)
        assert ev("getComputedStyle(document.documentElement).overscrollBehaviorY")=='contain'
        assert not ev('main.style.translate')
    assert ev("getComputedStyle(dlg).overscrollBehaviorY")=='contain'
    ev('go(0)');t.wait_for_timeout(600)
    touch=t.context.new_cdp_session(t)
    def drag(sign):
        ev('sign=>scrollTo({top:sign>0?0:document.documentElement.scrollHeight,behavior:"instant"})',sign)
        t.wait_for_timeout(520)
        bars='["header","nav"].map(s=>document.querySelector(s).getBoundingClientRect().top)'
        start=ev(bars)
        for i in range(6):
            touch.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[{'x':95,'y':410+sign*i*23}]})
        t.wait_for_timeout(50)
        distance=ev("parseFloat(main.style.translate.split(' ')[1])||0")
        assert ev(bars)==start
        touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        t.wait_for_timeout(420)
        assert not ev('main.style.translate')
        return distance
    for sign in [1,-1]:
        distance=drag(sign)
        assert distance==0,distance
    assert ev("getComputedStyle(document.querySelector('header .bar'),'::after').bottom")=='8px'
    print('OK · rolagem nativa nas duas pontas e barras fixas')

    t.tap('nav [data-v="3"]')
    assert ev("main.getAnimations().some(a=>a.id==='pageIn')")
    for sign in [1,-1]:
        t.tap(f'[data-act=shift][data-v="{sign}"]')
        assert ev("""s=>main.getAnimations({subtree:true}).some(a=>a.id==='dateLabel'&&s*parseFloat(a.effect.getKeyframes()[0].translate)>0)""",sign)
    assert ev('date===day()')
    t.wait_for_timeout(400)
    for act in ['profile','pending','s-open']:
        t.tap(f'#tools [data-act="{act}"]')
        assert ev("""dlg.getAnimations().some(a=>a.id==='sheetIn'&&
            a.effect.getKeyframes().every(k=>!k.clipPath)&&a.effect.getTiming().duration<=360)
            &&getComputedStyle(dlg).clipPath==='none'""")
        t.wait_for_timeout(530)
        assert ev("""getComputedStyle(document.querySelector('#logo .face')).animationPlayState==='paused' &&
            getComputedStyle(dlg.querySelector('.face svg')).animationPlayState==='running'""")
        if act=='s-open':
            ev("document.querySelector('.findFilters').style.width='220px'")
            t.wait_for_selector('.findFilters.fadeEnd')
            ev("document.querySelector('.findFilters').scrollLeft=1000")
            t.wait_for_selector('.findFilters.fadeStart:not(.fadeEnd)')
        t.tap('dialog [data-act=close]')
        t.wait_for_function('!dlg.open')
        assert ev("getComputedStyle(document.querySelector('#logo .face')).animationPlayState==='running'")
    ev('''()=>{document.querySelector('#tools [data-act="s-open"]').click()
        queueMicrotask(()=>{const a=dlg.getAnimations().find(a=>a.id==='sheetIn')
          a.pause();a.currentTime=95;Continuity.dismiss()})}''')
    t.wait_for_function('!dlg.open')
    print('OK · Rotina, direção das datas, perfil, busca e máscaras de rolagem')
    ev("state.tasks=[{name:'Trocar lâmpada',date:day(),done:false}];render(false)")
    track=t.locator('.dayLists .swipeTrack').first
    track.scroll_into_view_if_needed()
    def reveal():
        track.evaluate('(row)=>row.scrollTo({left:200,behavior:"instant"})')
        t.wait_for_timeout(320)
        assert track.evaluate('''r=>{const title=r.querySelector('.rowTitle').getBoundingClientRect()
            return title.left>=r.getBoundingClientRect().left && title.right<=r.querySelector('.swipeDanger').getBoundingClientRect().left}''')
        track.locator('.swipeDanger').tap()
    reveal()
    assert ev("state.tasks.length===0 && !dlg.open")
    t.wait_for_selector('.gestureGhost',state='detached')
    t.tap('#toast button')
    assert ev('state.tasks[0].name')=='Trocar lâmpada'
    print('OK · gesto lateral, excluir na hora e desfazer')
    ev('state.quiet=true;go(0)')
    ev('Continuity.changeDay(shift(date,1))')
    assert not ev("main.getAnimations({subtree:true}).some(a=>['dateStep','edgeReturn','pageIn'].includes(a.id))")
    assert not errors,errors
    print('OK · movimento reduzido')
    b.close()
