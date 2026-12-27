"""Editor, máscaras e sino em sessão de demonstração, sem serviços externos."""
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
    def tap(act):
        t.locator(f'[data-act="{act}"]').first.tap()
    ev('state=seed();date=day();go(0);scrollTo(0,400)')
    t.wait_for_selector('nav.cruise')
    ev('scrollTo(0,0)')
    t.wait_for_selector('nav.cruise',state='detached')
    ev('Home.customize("tasks")')
    corner=t.locator('[data-key=tasks] .corner')
    ev("document.querySelector('[data-key=tasks]').scrollIntoView({behavior:'instant',block:'center'})")
    t.wait_for_timeout(480)
    pos=corner.bounding_box()
    x,y=pos['x']+20,pos['y']+20
    t.mouse.move(x,y)
    t.mouse.down()
    t.mouse.move(x,y+83,steps=9)
    t.wait_for_timeout(60)
    assert t.locator('.resizing').get_attribute('data-size')=='2x2'
    t.mouse.up()
    assert t.locator('[data-key=tasks]').get_attribute('data-size')=='2x2'
    tap('home-cancel')
    ev('Home.customize()')
    handle=t.locator('.grip').first
    handle.hover()
    t.mouse.down()
    target=t.locator('.miniWidget').nth(1).bounding_box()
    t.mouse.move(target['x']+30,target['y']+50,steps=15)
    t.wait_for_timeout(80)
    t.mouse.up()
    assert t.locator('.hlist .miniWidget').first.get_attribute('data-key')=='water'
    t.locator('[data-act=home-size][data-v="2x2"]').tap()
    tap('home-save')
    assert ev('state.home.sizes.tasks')=='2x2'
    ev('Home.customize()')
    tap('home-remove')
    tap('home-gallery')
    t.locator('.widgetIndex [data-v=water]').tap()
    tap('home-save')
    assert ev('Home.order().at(-1)')=='water'
    print('OK · barra, arraste, tamanho, remoção e galeria')
    ev("edit('money',-1)")
    amount=t.locator('.entryMoney input')
    amount.press_sequentially('45000')
    assert amount.input_value()=='45.000',amount.input_value()
    amount.press('Backspace')
    assert amount.input_value()=='4.500'
    amount.blur()
    assert amount.input_value()=='4.500,00'
    for v,n in [('R$ 10,50','10,50'),('12.50','12,50'),('100000','100.000,00')]:
        amount.fill(v)
        amount.blur()
        assert amount.input_value()==n,amount.input_value()
    t.fill('#inside [name=name]','Mercado')
    assert 'Alimentação' in t.locator('#inside select[name=category] option').first.inner_text()
    assert not t.locator('.quickDates,.fieldSteps:has-text("Hoje")').count()
    t.fill('#inside [name=date]',ev('shift(day(),-1)'))
    assert ev("dlg.querySelector('[name=date]').value===shift(day(),-1)")
    ev("""modal('Teste',field('CPF','cpf')+field('Telefone','phone')+field('Peso','weight','','number','inputmode="decimal"'))""")
    for name,v,n in [('cpf','12345678901','123.456.789-01'),('phone','11999999999','(11) 99999-9999'),('weight','72,5','72,5')]:
        box=t.locator(f'#inside [name={name}]')
        box.press_sequentially(v)
        box.blur()
        assert box.input_value()==n,box.input_value()
    print('OK · reais, categoria, data, CPF, celular e peso')
    ev("state.cards=[{next:day(),question:'Exemplo'}];Inbox.open()")
    tap('inbox-settings')
    t.locator('.bellPrefs input[value=more]').tap()
    t.locator('.bellPrefs input[value=fun]').tap()
    t.locator('.bellPrefs summary').tap()
    t.locator('.bellPrefs [name=finance]').tap()
    t.locator('.bellPrefs button.primary').tap()
    assert ev("state.inbox.prefs.finance===false")
    assert t.locator('[data-act=inbox-go][data-v^="study:"]').count()
    assert t.locator('[data-act=inbox-go][data-v^="guide:"]').count()
    t.locator('.readChip').first.tap()
    t.wait_for_selector('.ncard:not(.new)')
    assert not errors,errors
    print('OK · preferências, avisos contextuais e leitura')
    # Conta e IA simuladas. A simples abertura do sino não envia mensagens.
    ev("""window.asked=[];user={id:'simulado'};flush=()=>{};askAI=async(i,msg)=>{
      asked.push([i,msg]);return {replies:[{agent:6,text:'Vamos começar.'}]}
    };Inbox.open()""")
    assert ev('asked.length')==0
    t.locator('[data-act=inbox-go][data-v^="guide:"]').tap()
    t.wait_for_function('asked.length===1')
    assert ev('asked[0][0]===6&&asked[0][1].includes("Divertido")')
    assert not errors,errors
    print('OK · Juno apenas por solicitação')
