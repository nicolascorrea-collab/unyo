"""Test connected features through the mobile UI, using only example data."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, reduced_motion='reduce')
    page.set_default_timeout(5500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    ev = page.evaluate

    def act(action, v=None):
        selector = f'[data-act="{action}"]'
        if v is not None:
            selector += f'[data-v="{v}"]'
        # A folha pode ainda estar fechando com animação: procura na folha aberta e na tela.
        page.wait_for_selector(f'dialog[open] {selector}, main {selector}', state='attached')
        el = page.locator(f'dialog[open] {selector}, main {selector}').first
        # Clique direto: os movimentos da interface não atrasam o teste.
        el.dispatch_event('click')
        page.wait_for_timeout(120)

    def submit(**fields):
        for key, val in fields.items():
            el = page.locator(f'dialog [name="{key}"]')
            if el.evaluate("el=>el.tagName==='SELECT'"):
                el.select_option(str(val))
            else:
                el.fill(str(val))
        page.evaluate("(document.querySelector('dialog #inside form')?.requestSubmit||document.querySelector('[data-act=gestureYes]')?.click).call(document.querySelector('dialog #inside form')||document.querySelector('[data-act=gestureYes]'))")

    def tool(i):
        ev(f'Desk.open({i})')
        page.locator('.subnav button').last.tap()
        assert ev('Desk.index') == i and ev('Desk.tab===Desk.modules[Desk.index].tool.tab')

    url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
    page.goto(url)
    try: page.locator('.skipIntro').tap(timeout=3000)
    except Exception: pass
    page.locator('[data-act=guest]').last.tap()
    page.evaluate("Plans.has=()=>true;render()")  # a Zuri vem com o Business
    page.goto(url.split('#')[0]+'#juno/3')
    try: page.locator('.skipIntro').tap(timeout=3000)
    except Exception: pass
    page.wait_for_function('!!navigator.serviceWorker.controller')
    assert ev("Desk.tab===3")
    page.tap('#logo')
    act('summary')
    act('weeklyReport')
    assert ev("Desk.index===6 && Desk.tab===3")
    ev("state=fresh();render(false)")
    today, tomorrow, nextweek = ev("[day(),shift(day(),1),shift(day(),8)]")
    assert ev('interpret("Gastei 50 no cartão de crédito")[0].tool===1')
    assert ev('interpret("Recebi 500 no caixa da empresa")[0].tool===3')
    tool(2)
    act('project', -1)
    submit(name='Loja', date=nextweek)
    act('step', 0)
    submit(name='Revisar materiais', date=tomorrow, time='13:30', duration=45, interval=2, count=2)
    assert ev('state.tasks.length===2 && state.tasks[1].project===state.projects[0].id')
    act('finishTask', 0)
    assert ev('state.tasks[0].done')
    print('Projetos OK')
    tool(0)
    act('workout')
    submit(name='Treino', date=tomorrow, time='14:00', interval=2, count=2)
    assert ev("dlg.open && state.tasks.length===2")
    submit(time='15:00')
    assert ev('state.tasks.length===4 && state.tasks[2].workout')
    act('exerciseGoal')
    submit(goal=90)
    act('finishTask', 2)
    assert ev('Desk.modules[0].tool.progress(Desk.week(date)).minutes===30')
    assert ev('Desk.modules[6].tool.report(Desk.week(date)).training.minutes===30')
    print('Treinos e agenda OK')
    tool(1)
    act('creditCard', -1)
    submit(name='Pessoal', limit='2.000,00', close=20, due=31)
    act('charge', 0)
    submit(name='Livros', total='500,02', date='2028-01-20', count=3)
    submit()
    assert ev('state.bills.map(b=>b.date).join()==="2028-01-31,2028-02-29,2028-03-31"')
    assert ev('state.bills.map(b=>b.amount).join()==="16668,16667,16667"')
    act('charge', 0)
    submit(name='Curso', total='20,00', date='2027-12-21')
    submit()
    assert ev('state.money.length===0 && projected("2028-01").length===2')
    act('invoice', 0)
    submit()
    assert ev('balance(day())===-18668&&projected("2028-01").length===0')
    assert ev('Desk.modules[1].tool.invoice(state.creditCards[0],"2028-01").used===33334')
    act('cardPart', 0)
    act('reversePart', 0)
    submit()
    assert ev('balance(day())===-2000 && projected("2028-01").length===1')
    act('section', 2)
    page.locator('main [data-act="billSettle"]').first.dispatch_event('click')
    submit()
    assert ev('state.money.filter(m=>m.ref).length>=1')
    assert ev('Desk.modules[1].tool.schedule({close:25,due:5},"2028-11-26",700,1)[0].date==="2029-01-05"')
    print('Faturas e estorno OK')
    tool(3)
    act('section', 0)
    act('deal', -1)
    submit(name='Site', amount='500', stage=3)
    act('section', 3)
    act('receipt', 0)
    submit()
    act('cashEntry', -1)
    submit(name='Servidor', amount='100')
    # Recebimento da venda "Site" e a saída "Servidor" entram no caixa da empresa.
    assert ev('!Desk.modules[3].tool.pending().some(x=>x.name==="Site")')
    assert ev('(state.cashbook||[]).some(x=>x.name==="Servidor")'), ev('JSON.stringify(state.cashbook)')
    act('cashDetail', 0)
    submit()
    assert ev('!dlg.open')
    print('Caixa e recebimento OK')
    tool(5)
    act('trip', -1)
    submit(name='Praia', people=3, limit='500')
    n = ev('Desk.modules[5].plans().indexOf(state.outings.at(-1))')
    act('members', n)
    submit(person1='Ana',person2='Bia')
    act('groupCost', n)
    submit(name='Almoço', amount='100', **{'from':1})
    split = 'Desk.modules[5].tool.split(state.outings.at(-1))'
    assert ev(split+'.balances.join()==="-3334,6667,-3333"')
    act('settle',f'{n},0')
    submit(amount='10')
    assert ev(split+'.moves[0].amount===2334')
    for _ in range(2):
        act('settle',f'{n},0')
        submit()
    assert ev(split+'.moves.length===0')
    print('Acertos OK')
    tool(4)
    before = ev('JSON.stringify([state.quizzes||null,state.cards||null])')
    act('quizTrial')
    for _ in range(3):
        page.locator('.answers button').first.tap()
        page.tap('#advanceQuiz')
    assert ev('JSON.stringify([state.quizzes||null,state.cards||null])') == before
    act('close')
    for question, answer in [('Quanto é 1+1?', '2'), ('Quanto é 1+2?', '3')]:
        act('makeCard')
        submit(name=question, answer=answer, topic='Matemática')
    ev('state.cards=state.cards.filter(c=>c.topic==="Matemática");state.cards.forEach(c=>c.next=shift(day(),10))')
    act('quizSetup')
    submit(topic=1, count=2)
    for i in range(2):
        correct='2' if '1+1' in page.inner_text('dialog h3') else '3'
        page.get_by_text(correct if i==0 else ('2' if correct=='3' else '3'),exact=True).last.tap()
        page.tap('#advanceQuiz')
    assert ev('state.quizzes.at(-1).correct===1 && state.cards.filter(c=>c.next===shift(day(),1)).length===1')
    act('close')
    print('Simulado e revisão OK')
    tool(6)
    assert '%' in page.inner_text('main')
    assert page.locator('.weekResult').count()>=1
    act('weekShift',-1)
    assert ev('date===shift(day(),-7)')
    act('weekShift',0)
    act('reportLink','4,4')
    assert ev('Desk.index===4 && Desk.tab===4')
    act('chat',4)
    submit(name='Como está a minha fatura?')
    act('tool',1)
    assert ev('Desk.index===1 && Desk.tab===4')
    page.context.set_offline(True)
    page.reload()
    page.wait_for_selector('.plastic')
    assert ev('state.quizzes.length>=1 && state.outings.at(-1).expenses.length===4')
    for w in (320, 390, 800, 1200):
        page.set_viewport_size({'width': w, 'height': 844})
        # Verify populated screens as well as examples in the regular mobile tests.
        issues = ev('''() => {
            const overflows = []
            for(const [i,m] of Desk.modules.entries()){
                for(let j=0; j<m.tabs.length; j++){
                    Desk.open(i,'replaceState',day(),j)
                    for(const el of document.querySelectorAll('body,.subnav,.workGrid,.workPanel,.workRow,.weekResult,.toolTask')){
                        if(el.scrollWidth>el.clientWidth+1)overflows.push([i,j,el.className])
                    }
                }
            }
            return overflows
        }''')
        assert not issues, (w,issues)
    assert not errors, errors
    print('Balanço, chat e offline OK')
    browser.close()
