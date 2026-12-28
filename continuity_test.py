"""Origem e volta dos painéis, edição direta por toque e ajuda opcional da IA."""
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
    t.set_default_timeout(4500)
    t.tap('[data-act=meet][data-v="1"]')
    assert 'Nico' in t.inner_text('.greeting')
    t.tap('[data-act=access][data-v=register]')
    t.fill('#inside [name=name]','Bia')
    assert 'Bia' in t.inner_text('.authHello')
    ev("dlg.close();sessionStorage.guest=1;state=seed();go(0)")
    for act in ['profile','pending','s-open']:
        t.tap(f'#tools [data-act="{act}"]')
        assert ev("dlg.open&&dlg.getAnimations().some(a=>a.id==='sheetIn')")
        t.wait_for_timeout(490)
        if act=='profile':
            assert ev("getComputedStyle(dlg.querySelector('.pgroup summary svg')).backgroundColor==='rgba(0, 0, 0, 0)'")
        if act=='s-open':
            assert ev("document.activeElement.id!=='searchq'")
            assert ev("""()=>{dlg.style.setProperty('--visible-h','430px')
                const inside=document.querySelector('#inside').getBoundingClientRect()
                const end=dlg.getBoundingClientRect().bottom
                dlg.style.removeProperty('--visible-h')
                return inside.bottom<=431&&end>550}""")
            ev("state.money.push({name:'Teste',amount:-456789,date:day()})")
            assert ev("Search.results('4.567,89').some(x=>x.label==='Teste')")
            t.fill('#searchq','hoje')
            t.wait_for_selector('.srow')
            t.tap('[data-act=s-clear]')
            t.wait_for_selector('.findQuick')
        t.tap('dialog [data-act=close]')
        assert ev("dlg.getAnimations().some(a=>a.id==='sheetOut')")
        t.wait_for_function('!dlg.open')
    print('OK · apresentação, cadastro, perfil, sino e busca com volta à origem')
    for slim in [True,False]:
        t.tap('.heroToggle')
        assert ev("document.querySelector('.hero').parentElement.getAnimations().length>0")
        t.wait_for_timeout(590)
        assert ev("document.querySelector('main>.hero').classList.contains('slim')")==slim
    ev("state.tasks=[{name:'Ler',date:day(),done:false},{name:'Ligar',date:shift(day(),-1),done:false}];render(false)")
    t.tap('.late [data-act=late-done]')
    assert not t.locator('.late').count()
    t.tap('.dayLists [data-act=task]')
    assert t.locator('.row.done.justChecked').count()==1
    assert t.locator('#toast.taskNotice.on').count()==1
    t.tap('#toast button')
    assert not ev('state.tasks[0].done')
    print('OK · capa nos dois sentidos, atraso, conclusão visível e desfazer')
    ev("document.querySelector('[data-widget=tasks]').scrollIntoView({block:'center',behavior:'instant'})")
    t.wait_for_timeout(550)
    r=t.locator('[data-widget=tasks]').bounding_box()
    touch=t.context.new_cdp_session(t)
    touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+45,'y':r['y']+40}]})
    t.wait_for_timeout(570)
    touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    assert ev("!dlg.open && document.querySelector('.miniWidget.chosen')?.dataset.key==='tasks'")
    t.tap('[data-act=home-cancel]')
    assert not t.locator('.layoutDock').count()
    print('OK · toque prolongado abre edição sem modal')
    ev("""user={id:'mock'};askAI=async(i,prompt,h,m,c)=>{
      window.requestData=[i,prompt,h,m,c];return {plan:[{name:'Conferir os itens',kind:'task'}]}
    };edit('tasks',-1)""")
    t.fill('#inside [name=name]','Preparar a mala')
    ev("Object.defineProperty(visualViewport,'height',{configurable:true,value:395});visualViewport.dispatchEvent(new Event('resize'))")
    t.wait_for_function("dlg.hasAttribute('data-keyboard')&&dlg.style.getPropertyValue('--panel-height')&&dlg.getBoundingClientRect().bottom<=396")
    assert ev("getComputedStyle(dlg).boxShadow.includes('844px')")
    ev("delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'))")
    t.wait_for_function("!dlg.hasAttribute('data-keyboard')")
    t.tap('.moreTask summary')
    t.wait_for_timeout(120)
    ev("dlg.querySelector('.moreTask summary').click()")
    t.wait_for_timeout(85)
    ev("dlg.querySelector('.moreTask summary').click()")
    assert ev("dlg.querySelector('.moreTask').getAnimations().some(a=>a.id==='detailsFold')")
    t.tap('[data-act=planSteps]')
    assert ev("requestData[0]===2&&requestData.slice(2).flat().length===0")
    assert t.input_value('[name=st0]')=='Conferir os itens'
    assert ev("!state.tasks.some(x=>x.name==='Preparar a mala')")
    t.tap('.moreTask summary')
    t.wait_for_function("!dlg.querySelector('.moreTask').open")
    t.emulate_media(reduced_motion='reduce')
    t.tap('.moreTask summary')
    assert ev("dlg.querySelector('.moreTask').open&&!dlg.querySelector('.moreTask').getAnimations().length")
    assert not errors,errors
    print('OK · Lume, expansão reversível e movimento reduzido')
