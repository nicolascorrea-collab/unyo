"""Mudanças de período preservam a página, o foco e os filtros."""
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
    ev("""state=seed();go(0);state.tasks=[{name:'Agora',date:day()},{name:'Depois',date:shift(day(),1)}];render(false)
    window.hold=(selectors)=>{window.kept=selectors.map(s=>document.querySelector(s))}
    window.stable=()=>kept.every(el=>el?.isConnected)
    window.originalRender=render;window.renders=0;render=(...args)=>{renders++;return originalRender(...args)}""")
    for view in [0,3]:
        ev("""v=>{go(v);date=day();render(false);renders=0
        hold(['header','#tools button','.dates','.dayLists',v?'.planner':'.toolbox',v?'.weekdays':'.hero'])
        const btn=document.querySelector('.dates [data-v="1"]');btn.focus();btn.click()}""",view)
        assert ev("stable()&&renders===0&&document.activeElement.dataset.act==='shift'&&date===shift(day(),1)")
        assert 'Depois' in t.inner_text('.dayLists') and 'Agora' not in t.inner_text('.dayLists')
        ev('Continuity.changeDay(day())')
        assert ev('stable()&&renders===0')
    ev("Desk.open(2);renders=0;hold(['header','.workHero','.period','.subnav','.workGrid'])")
    ev("Desk.run('lumeDate','1')")
    assert ev("stable()&&renders===0&&date===shift(day(),1)")
    assert 'Depois' in t.inner_text('.workGrid')
    ev("Desk.open(1);renders=0;hold(['header','.workNav','.swapBtn','.subnav']);Desk.select(1)")
    assert ev('stable()&&renders===0')
    t.fill('#ledgerSearch','Mercado')
    ev("hold(['#ledgerSearch','#ledgerFilter','.period','.workGrid']);Desk.run('period','-1')")
    assert ev("stable()&&renders===0&&document.querySelector('#ledgerSearch').value==='Mercado'")
    ev("Desk.open(0);Desk.select(2);renders=0;hold(['.workGrid','.subnav']);Desk.run('careMonth','-1')")
    assert ev("stable()&&renders===0")
    ev("Desk.run('careSpan','30');Desk.run('careMetric','mood')")
    assert ev("document.querySelectorAll('.careChart.n30').length<=1&&document.querySelector('.carePick .on').textContent==='Humor'")
    assert ev('stable()&&renders===0')
    # Mudar de uma data vazia para outra com dados durante a animação de saída.
    ev("""state.diary={};Food.add(day(),{type:1,text:'Feijão'});Food.add(shift(day(),-1),{type:0,text:'Banana'})
    Desk.select(8);renders=0;hold(['.subnav','.workGrid','.vMealWeek'])""")
    for n in (-2,-1):
        ev("n=>Desk.run('foodDay',shift(day(),n))",n)
        t.wait_for_timeout(60)
    t.wait_for_timeout(650)
    assert ev('stable()&&renders===0')
    assert t.locator('.vMeals .workRow').count()==1 and 'Banana' in t.inner_text('.vMeals')
    assert not t.locator('.vMeals .gestureGhost,.vMeals .slidingFill').count()
    ev("Desk.open(6);Desk.select(Desk.modules[6].tool.tab);renders=0;hold(['.period','.workGrid','.subnav']);Desk.run('weekShift','-1')")
    assert ev("stable()&&renders===0&&date===shift(day(),-7)")
    ev("go(0);chat(6,day());hold(['#brief','.dailyDate']);renders=0;showMode(shift(day(),1))")
    assert ev("stable()&&renders===0&&summaryDay===shift(day(),1)")
    assert not errors,errors
    print('OK · atualizações locais em Início, Rotina, Lume, Nico, Vivi e Juno')
    b.close()
