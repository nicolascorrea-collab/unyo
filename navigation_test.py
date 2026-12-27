"""Navegação e metas em telas pequenas, sem chamadas à IA."""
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
    ev("window.firstTab=document.querySelector('nav button');state.seed=true;Plans.has=()=>true;render()")
    ev('state.heroCompact=false')
    arrivals="main.getAnimations({subtree:true}).filter(a=>a.id==='teamArrival')"
    for compact,count in [(True,3),(False,7)]:
        ev("compact=>{state.heroCompact=compact;go(1);go(0);go(3);go(0)}",compact)
        assert ev(arrivals+".length")==count
        assert not t.locator(".opening").count()
        ev(arrivals+".forEach(a=>a.finish());render(false)")
        assert ev(arrivals+".length")==0
    ev("state.quiet=true;go(1);go(0)")
    assert ev(arrivals+".length")==0
    ev("state.quiet=false;render(false)")
    # A tinta cobre a tela sem mudar a posição ou reiniciar a abertura.
    t.locator('[data-act=theme]').tap()
    t.wait_for_function("document.getAnimations().some(a=>a.animationName==='pourTheme')")
    t.wait_for_function("!document.documentElement.classList.contains('painting')")
    assert ev("state.dark && document.body.classList.contains('dark')")
    ev("profile()")
    t.locator('[data-pref=dark]').tap()
    t.wait_for_function("document.getAnimations().some(a=>a.animationName==='pourTheme')")
    t.wait_for_function("!document.documentElement.classList.contains('painting')")
    assert ev("dlg.open && !state.dark && !document.body.classList.contains('dark')")
    ev("dlg.close()")
    gestures={1:'meetEyes',4:'familyLean',5:'followChart',3:'lumeCheck',0:'lookAround'}
    for tab in [1,4,5,3,0]:
        t.locator(f'nav button[data-v="{tab}"]').tap()
        assert ev("view")==tab
        loops=ev("""main.getAnimations({subtree:true}).filter(a=>a.startTime===0).map(a=>a.animationName)""")
        assert gestures[tab] in loops,(tab,loops)
        if tab in (4,5):
            # Um redesenho com novos dados deve continuar o traço da casa ou da seta.
            trace="main.getAnimations({subtree:true}).filter(a=>a.animationName==='traceScene').map(a=>a.startTime)"
            started=ev(trace)
            assert len(started)==2 and all(v is not None for v in started)
            t.wait_for_timeout(85)
            ev("render(false)")
            assert all(abs(a-b)<0.01 for a,b in zip(started,ev(trace),strict=True))
            assert ('liftRoof' if tab==4 else 'risePoint') in loops
        gesture={0:'winkHome',1:'partnerNod',4:'familyBeat',5:'growColumn',3:'tickDay'}[tab]
        assert ev("name=>[...document.querySelectorAll('nav .selected .tabArt *')].some(e=>getComputedStyle(e).animationName===name)",gesture)
        assert ev("""[...main.querySelectorAll('.hero,.areaTile,.showcase,.weekday,.gw,.list')]
            .every(el=>!el.getAnimations().some(a=>a.effect.getKeyframes().some(k=>'translate' in k||'opacity' in k)))""")
        assert ev("""() => {
          const old=main.firstElementChild, current=document.querySelector('nav [aria-current=page]')
          if (!current?.disabled || !firstTab.isConnected) return false
          for(let i=0;i<20;i++) current.dispatchEvent(new MouseEvent('click',{bubbles:true}))
          return old===main.firstElementChild
        }""")
    ev("state.goals=Array.from({length:7},(_,agent)=>({agent,id:'g'+agent,name:'Uma viagem de férias em família',unit:agent===1?'money':'x',current:1200,target:2200,step:100,until:shift(day(),20)}))")
    for width in [390,320]:
        t.set_viewport_size({'width':width,'height':760})
        ev("state.dark="+str(width==320).lower())
        for agent in range(7):
            ev("i=>Desk.open(i)",agent)
            assert t.locator('nav button.selected').is_enabled()
            assert t.locator('.goalCard').count()==1,agent
            assert ev("""[...document.querySelectorAll('.goalCard,.workScale,.workBanner,.workNumber,.goalFoot')].every(el=>el.scrollWidth<=el.clientWidth+1)"""), (agent,width)
            if agent==5:
                assert t.locator('main .tide').count()==2 and not t.locator('.tripScene').count()
            if os.getenv('SHOT') and agent in [0,1]:
                for sel in ['.goals','.workBanner' if agent==1 else '.workNumber']:
                    t.locator(sel).first.evaluate("el=>el.scrollIntoView({block:'center'})")
                    t.wait_for_timeout(550)
                    t.screenshot(path=f'/tmp/screen{agent}{sel}{width}.png')
        t.locator('nav button.selected').tap()
        assert ev('Desk.index===-1 && view===1')
        ev("chat(6)")
        assert ev('''() => {
          const audio=dlg.querySelector('.top .listen').getBoundingClientRect()
          const title=dlg.querySelector('#title').getBoundingClientRect()
          return audio.width>=44 && audio.height>=44 && title.right<=audio.left+1 && dlg.scrollWidth<=dlg.clientWidth
        }'''),width
        ev("dlg.close()")
    for kind in ['habits','tasks','money']:
        ev("kind=>edit(kind,-1)",kind)
        assert ev("dlg.scrollWidth<=dlg.clientWidth && dlg.querySelectorAll('.entryIcon').length===1"), kind
        if kind=='tasks':
            t.wait_for_timeout(420)
            for scroll in [0,10000]:
                ev("y=>dlg.scrollTop=y",scroll)
                assert ev("dlg.getBoundingClientRect().bottom-dlg.querySelector('.entrySave button').getBoundingClientRect().bottom >= 20")
    t.fill('dialog [name=amount]', 'R$ 10,50')
    t.fill('dialog [name=name]', 'Mercado teste')
    t.locator('.entrySave button').tap()
    assert ev("state.money.some(x=>x.name==='Mercado teste'&&x.amount===-1050)")
    before=ev("state.diary[day()]?.water||0")
    ev("Tracker.waterSheet()")
    t.locator('[data-ml="300"]').tap()
    assert t.locator('dialog [name=ml]').input_value()=='300'
    t.fill('dialog [name=ml]', '275')
    assert not t.locator('.wchips .on').count()
    t.get_by_text('Registrar 275 ml', exact=True).tap()
    assert ev("state.diary[day()].water")==before+275
    t.route('https://**/*', lambda route: route.abort())
    ev("user={id:'teste'};chat(6);showMode(day());showMode(null)")
    assert t.locator('.sim').inner_text()=='Não envie dados sensíveis'
    # O perfil mantém a posição da busca mesmo ao filtrar para uma única opção.
    ev("dlg.close();user=null;state=fresh('Alex');date=day();go(0);profile()")
    search=t.locator('.prefSearch input')
    t.wait_for_function('!dlg.getAnimations().length')
    y=search.bounding_box()['y']
    search.fill('animacoes')
    assert t.locator('.prow:visible').count()==1
    assert abs(search.bounding_box()['y']-y)<2
    search.fill('inexistente')
    assert t.locator('.noPrefs').is_visible()
    search.fill('')
    t.locator('.prefShortcuts [data-act=homeEdit]').tap()
    assert t.locator('.hlist').is_visible()
    t.locator('[data-act=home-cancel]').tap()
    assert t.locator('.prefSearch').is_visible()
    ev("dlg.close();chat(6)")
    examples=t.locator('.promptList button')
    examples.first.tap()
    assert ev("dlg.querySelector('.compose input').value===prompts[6][0]&&!state.logs[6]?.length")
    t.fill('.compose input','Rascunho')
    examples.last.tap()
    assert t.input_value('.compose input')=='Rascunho'
    ev("dlg.close();state.tasks=[{name:'Reunião',date:day(),time:'13:30'}]")
    for hour,action in [('09:00','logSleep'),('12:00','editT'),('13:31','sip'),('20:00','dayClose')]:
        assert ev("([h,act])=>Home.focus(new Date(day()+'T'+h)).includes('data-act=\"'+act+'\"')",[hour,action])
    ev("state.home.on=[]")
    assert not ev("Home.focus(new Date(day()+'T12:00'))")
    ev("delete state.home;date=shift(day(),1)")
    assert not ev('Home.focus()')
    print('OK · busca do perfil, atalhos, rascunhos e prioridades do dia')
    ev("user=null;dlg.close()")
    ev('''() => {
      state=fresh('Alex');date=day()
      state.tasks=[{name:'Ler',date}]
      state.habits=[{name:'Alongar',days:[]}]
      state.diary={[date]:{water:250}}
      go(0)
    }''')
    meters='''.dial circle+circle,.columns i,.t-water .tbar i'''
    def change_meters(done):
        return ev('''([done,selectors])=>{
          state.tasks[0].done=done
          state.habits[0].days=done?[date]:[]
          state.diary[date].water=done?500:250
          render(false)
          return [...main.querySelectorAll(selectors)].flatMap(el=>el.getAnimations().map(a=>a.effect.getKeyframes()[0]))
        }''',[done,meters])
    frames=change_meters(True)
    assert len(frames)==3 and any(f.get('width')=='12.5%' for f in frames),frames
    assert any(f.get('width')=='25%' for f in change_meters(False))
    assert not change_meters(False)
    bell="document.querySelector('#tools [data-act=pending] svg').getAnimations().length"
    ev("state.tasks.push({name:'Pendência 1',date});render(false)")
    assert ev(bell)==1
    ev("render(false)")
    assert ev(bell)==0
    ev("state.tasks.at(-1).name='Pendência 2';render(false)")
    assert ev(bell)==1
    t.emulate_media(reduced_motion='reduce')
    assert not change_meters(True)
    assert ev("getComputedStyle(document.querySelector('#logo .face')).animationName==='none'")
    ev("go(4)")
    assert ev("document.querySelectorAll('.groupArt .inkline').length===2 && [...document.querySelectorAll('nav .tabArt *, .groupArt .inkline')].every(e=>getComputedStyle(e).animationName==='none')")
    ev("go(0)")
    assert ev(arrivals+".length")==0
    ev("document.querySelector('[data-act=theme]').click()")
    assert ev("!document.documentElement.classList.contains('painting') && state.dark===document.body.classList.contains('dark')")
    assert not errors, errors
    print('OK · rodapé, toques repetidos, movimento reduzido e sete áreas em 320 e 390 px')
    b.close()
