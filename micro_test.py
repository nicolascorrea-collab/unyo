"""Aberturas interrompidas e leituras dos cartões do Início."""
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
    assert ev("""async()=>{
        for(let i=0;i<4;i++){
            document.querySelector('#tools [data-act=profile]').click()
            if(i<3)dlg.close()
        }
        await Promise.resolve()
        return dlg.getAnimations().filter(a=>a.id==='unfold').length===1
    }""")
    t.wait_for_timeout(500)
    assert ev('dlg.open')
    ev("dlg.close();edit('tasks',-1)")
    assert ev("""dlg.getAnimations().some(a=>a.id==='formRise' &&
        a.effect.getKeyframes().every(f=>f.transform.startsWith('translateY')&&!f.clipPath))""")
    t.wait_for_timeout(80)
    ev('Continuity.dismiss()')
    t.wait_for_timeout(340)
    assert ev('!dlg.open')
    ev("""state.diary[shift(day(),-1)]={water:250};render(false)
        window.waterCard=document.querySelector('[data-widget=water]')
        waterCard.scrollIntoView({behavior:'instant',block:'center'})""")
    t.wait_for_timeout(400)
    ev('Continuity.changeDay(shift(day(),-1))')
    assert ev("waterCard.getAnimations({subtree:true}).some(a=>a.id==='readingIn') && !!waterCard.querySelector('.oldReading')")
    ev('Continuity.changeDay(day());Continuity.changeDay(shift(day(),-1))')
    t.wait_for_timeout(480)
    assert ev("waterCard.isConnected && !document.querySelector('.oldReading') && date===shift(day(),-1)")
    ev("state.quiet=true;edit('tasks',-1)")
    assert ev("dlg.open&&!dlg.getAnimations().some(a=>a.id==='formRise')")
    assert not errors, errors
    print('OK · perfil, formulário interrompido, datas rápidas e movimento reduzido')
    b.close()
