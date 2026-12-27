"""Planos, Família, Business e Zuri com um Supabase simulado (sem rede).

Rodar com public/ em localhost:3010:  python groups_test.py
"""
import json, os, uuid
from widget_gestures import drag_body
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

URL = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/')
users, states, tokens, orgs, invites = {}, {}, {}, {}, {}
pushes = []
NET = {'off': False}
uploads = []
ME = {}


def supabase(route):
    req, u = route.request, urlparse(route.request.url)
    try: body = json.loads(req.post_data) if req.post_data else {}
    except Exception: body = {}
    auth = (req.headers.get('authorization') or '').replace('Bearer ', '')
    me = users.get(tokens.get(auth))

    def reply(data, status=200):
        route.fulfill(status=status, content_type='application/json', body=json.dumps(data))

    path = u.path
    if NET['off'] and path.startswith('/rest/v1/rpc/org_'):
        return route.abort()
    if path.startswith('/storage/v1/object/sign/grupos/'):
        return reply({'signedURL': '/object/sign/grupos/x?token=t'})
    if path.startswith('/storage/v1/object/grupos/'):
        uploads.append(path); return reply({'Key': path})
    if path == '/functions/v1/assistente':
        return reply({'replies': [{'agent': 6, 'text': 'Deixei pronto para você confirmar.'}], 'plan': [], 'records': [],
                      'group': [{'to': 'family', 'kind': 'compra', 'text': 'leite, pão'}, {'to': 'family', 'kind': 'tarefa', 'text': 'Levar o lixo', 'who': 'Rita', 'when': 1}], 'left': 30})
    if path == '/functions/v1/lembretes':
        pushes.append(body); return reply({'sent': 0})
    if path == '/auth/v1/signup':
        uid = uuid.uuid4().hex
        users[uid] = {'id': uid, 'email': body['email'], 'user_metadata': body.get('data', {})}
        tok = uuid.uuid4().hex; tokens[tok] = uid
        return reply({'access_token': tok, 'refresh_token': tok, 'expires_at': 4102444800, 'user': users[uid]})
    if not me:
        return reply({'message': 'no'}, 401)
    if path == '/auth/v1/user':
        return reply(me)
    if path == '/rest/v1/members':
        return reply([{'user_id': me['id']}])
    if path == '/rest/v1/rpc/redeem_invite':
        return reply(True)
    if path == '/rest/v1/states':
        row = states.get(me['id']); return reply([row] if row else [])
    if path == '/rest/v1/rpc/save_state':
        row = states.get(me['id'], {'rev': 0})
        states[me['id']] = {'payload': body['p_state'], 'rev': row['rev'] + 1}
        return reply(row['rev'] + 1)
    kind = body.get('p_kind', 'business')
    key = (me['id'], kind)
    def view():
        o = orgs.get(ME.get(key))
        if not o: return None
        plan = o.get('plan_override') or (states.get(me['id'], {}).get('payload') or {}).get('plan') or 'free'
        role = next((m['role'] for m in o['members'] if m['id'] == me['id']), 'member')
        can = o['kind'] == 'family' or role in ('owner', 'manager') or (o['payload'].get('perms') or {}).get('money') == 'all'
        pl = o['payload'] if can else {k: v for k, v in o['payload'].items() if k not in ('cash', 'products', 'goal', 'receivables')}
        return {**o, 'payload': pl, 'me': me['id'], 'owner': o['owner_id'] == me['id'], 'plan': plan, 'role': role, 'canMoney': can}
    if path == '/rest/v1/rpc/org_load':
        return reply(view())
    if path == '/rest/v1/rpc/org_create':
        oid = uuid.uuid4().hex
        orgs[oid] = {'id': oid, 'name': body['p_name'], 'kind': kind, 'owner_id': me['id'], 'rev': 0, 'payload': {},
                     'members': [{'id': me['id'], 'name': body['p_display'], 'color': 0, 'role': 'owner'},
                                 {'id': 'outra', 'name': 'Rita', 'color': 1, 'role': 'member'}]}
        ME[key] = oid
        return reply(view())
    if path == '/rest/v1/rpc/org_save':
        o = orgs[ME[key]]
        if body['p_rev'] != o['rev']: return reply({'code': '40001'}, 409)
        o['rev'] += 1; o['payload'] = body['p_payload']
        return reply(o['rev'])
    if path == '/rest/v1/rpc/org_invite':
        return reply({'code': 'ABC123', 'expires_at': '2027-01-01T00:00:00Z'})
    return reply(None)


with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t = ctx.new_page(); t.set_default_timeout(5000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.route('https://qycbplludijvsknomyur.supabase.co/**', supabase)
    ev = t.evaluate
    def close(): ev("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
    def click(sel): t.locator(sel).first.dispatch_event('click')
    def fill(**data):
        for k, v in data.items():
            loc = t.locator(f'dialog [name="{k}"]')
            if loc.first.get_attribute("type") == "radio": t.locator(f'dialog [name="{k}"][value="{v}"]').check()
            elif loc.evaluate('e=>e.tagName') == 'SELECT': loc.select_option(v)
            else: loc.fill(v)
        ev("document.querySelector('dialog #inside form').requestSubmit()")

    t.goto(URL)
    try: t.locator('.skipIntro').tap(timeout=2500)
    except Exception: pass
    close()
    t.locator('[data-act="access"][data-v="register"]').last.dispatch_event('click')
    fill(**{k: v for k, v in {'name': 'Bia', 'email': 'bia@example.org', 'password': 'x' * 12, 'invite': 'TESTE12345'}.items() if t.locator(f'dialog [name="{k}"]').count()})
    t.wait_for_function('!!user'); close()

    # Rodapé novo
    labels = ev("[...document.querySelectorAll('nav button')].map(b=>b.textContent.trim())")
    assert labels == ['Início', 'Equipe', 'Family', 'Business', 'Rotina'], labels
    # Grátis: Família e Business mostram a vitrine; Zuri trancada
    ev('go(4)'); assert t.locator('.showcase').count() == 1, 'vitrine família'
    ev('go(5)'); assert t.locator('.showcase').count() == 1, 'vitrine business'
    ev('Desk.open(3)'); assert t.locator('.showcase').count() == 1, 'zuri trancada'
    ev('chat(3)'); assert not ev('dlg.open') or 'chat' not in ev('dlg.className'), 'chat da zuri trancado'
    close()
    print('planos grátis OK', flush=True)

    # Assina o Business (simulado): entra no financeiro
    ev("state.plan='business';state.planSince=day();state.planNext=day();Checkout.tick();save();render()")
    # Pagamento de teste: a assinatura não aparece no extrato nem nas contas fixas.
    assert not ev("(state.bills||[]).some(b=>b.id==='unyo-plan')"), 'sem conta fixa da assinatura'
    assert not ev("state.money.some(x=>String(x.ref||'').startsWith('unyo-plan:'))"), 'sem cobrança no financeiro'
    print('assinatura de teste fora do extrato OK', flush=True)

    def check_dashboard(kind, api):
        t.wait_for_timeout(520)
        if t.locator('[data-act=onb-skip]').is_visible():close()
        ev(api+".open('home')")
        before = ev('JSON.stringify('+api+'.P())')
        key = t.locator('.gw').first.get_attribute('data-widget')
        click('[data-act=grp-arrange]')
        assert ev("!dlg.open && document.body.classList.contains('arranging')")
        drag_body(t,'.hlist .miniWidget')
        click('[data-act=home-size][data-v="2x2"]')
        click('[data-act=home-save]')
        assert ev("state.dashboards."+kind+".sizes."+key) == '2x2'
        assert ev('JSON.stringify('+api+'.P())') == before
        click('[data-act=grp-arrange]')
        click('[data-act=home-reset]')
        click('[data-act=home-reset]')
        click('[data-act=home-save]')
        assert ev("!state.dashboards."+kind)
    # Família
    ev('go(4)'); t.wait_for_selector('#grp-family')
    click('[data-act="grp-create"]'); fill(org='Casa Correa', display='Bia')
    t.wait_for_function("Family.group.data&&Family.group.data.name==='Casa Correa'")
    A = "Family.group.api"
    check_dashboard("family", A)
    assert ev("[...document.querySelectorAll('nav button')].map(b=>b.textContent.trim())")[2] == 'Family'
    ev("Family.group.api.open('house')")
    ev("Family.group.api.change(p=>{const ids=Family.group.data.members.map(m=>m.id);p.tasks=['Lavar a louça','Tirar o lixo','Lavar roupa','Limpar o banheiro','Fazer o mercado'].map((name,i)=>({id:'t'+i,name,room:'Limpeza',effort:1+(i%3),repeat:i<2?'day':'week',date:day(),owner:Family.group.data.me,rotate:ids,done:false,by:Family.group.data.me,hist:[]}))},null)")
    t.wait_for_function(A+".list('tasks').length===5")
    tid = ev(A+".list('tasks')[0].id"); owner = ev(A+".list('tasks')[0].owner")
    click(f'[data-act="fam-done"][data-v="{tid}"]')
    t.wait_for_function(A+f".list('tasks')[0].date>day() && {A}.list('tasks')[0].owner!=='{owner}'")
    assert ev(A+".list('tasks')[0].hist.length")==1
    assert ev("""Shared.section(day(),true).includes('data-finished="t0"')""")
    click('[data-act="fam-task"][data-v="-1"]'); fill(name='Trocar lâmpada', effort='3')
    t.wait_for_function(A+".list('tasks').length===6")
    tid = ev(A+".list('tasks')[5].id"); click(f'[data-act="fam-done"][data-v="{tid}"]')
    t.wait_for_function(A+".list('tasks')[5].done")
    click('[data-act="fam-reward"][data-v="-1"]'); fill(name='Escolher o filme', cost='3')
    t.wait_for_function(A+".list('rewards').length===1")
    rid = ev(A+".list('rewards')[0].id")
    click(f'[data-act="fam-redeem"][data-v="{rid}"]'); t.wait_for_selector('dialog [name="who"]'); ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_function(A+".list('redeemed').length===1")
    # Hoje: divisão justa e recados
    ev("Family.group.api.open('home')")
    assert t.locator('.fairbar').count()==1
    click('[data-act="fam-note"]'); fill(text='Acabou o gás')
    t.wait_for_function(A+".list('notes').length===1")
    # Compras: corredor, quantidade, comprar de novo, fechar compra vira gasto e vai pro Nico
    ev("Family.group.api.open('shop')")
    t.fill('form[data-fam="shop"] [name="item"]', 'Item em edição')
    ev("Family.group.api.redraw()")
    assert t.input_value('form[data-fam="shop"] [name="item"]')=='Item em edição'
    for item in ['2 leite', 'Banana', 'detergente']:
        t.fill('form[data-fam="shop"] [name="item"]', item); ev("document.querySelector('form[data-fam=\"shop\"]').requestSubmit()")
        t.wait_for_function(A+f".list('shop').some(x=>x.name.toLowerCase()==='{item.split(' ')[-1].lower()}')")
    assert ev(A+".list('shop').find(x=>x.name==='leite').qty")==2 and ev(A+".list('shop').find(x=>x.name==='leite').aisle")=='Frios e laticínios'
    for x in ev(A+".list('shop').map(x=>x.id)"): click(f'[data-act="fam-shop"][data-v="{x}"]'); t.wait_for_timeout(50)
    t.wait_for_function(A+".list('shop').every(x=>x.done)")
    click('[data-act="fam-checkout"]'); fill(amount='90,00')
    t.wait_for_function(A+".list('expenses').length===1 && "+A+".list('shop').length===0")
    t.wait_for_function("state.money.some(x=>x.ref&&x.ref.startsWith('family:')&&x.amount===-4500)")  # minha parte no Nico
    assert t.locator('[data-act="fam-again"]').count()==0, 'sem atalhos de ideias'
    # Hábitos juntos
    ev("Family.group.api.open('habits')")
    for name, mode in [('Jantar juntos sem celular','together'),('Ler 10 minutos','each'),('Caminhar juntos','together')]:
        click('[data-act="fam-habit"][data-v="-1"]'); fill(name=name, mode=mode); t.wait_for_function("!dlg.open")
    t.wait_for_function(A+".list('habits').length===3")
    hid = ev(A+".list('habits')[1].id"); click(f'[data-act="fam-hmark"][data-v="{hid}"]')
    t.wait_for_function(A+f".list('habits')[1].log[day()]?.length===1")
    assert t.locator('.hgrid').count()==3
    # Conversa do grupo num hábito e numa tarefa
    hid = ev(A+".list('habits')[0].id")
    click(f'[data-act="cmt-open"][data-v="family:habits:{hid}"]')
    t.fill('dialog form[data-cmt] [name="text"]', 'Hoje às 20h?'); ev("document.querySelector('dialog form[data-cmt]').requestSubmit()")
    t.wait_for_function(A+".list('habits')[0].chat?.length===1")
    t.wait_for_selector('dialog .cmt.mine')
    close()
    # Metas
    ev("Family.group.api.open('goals')")
    click('[data-act="fam-goal"][data-v="-1"]'); fill(name='Viagem', type='money', target='1.000,00', deadline=ev('shift(day(),90)'))
    t.wait_for_function(A+".list('goals').length===1")
    gid = ev(A+".list('goals')[0].id"); click(f'[data-act="fam-give"][data-v="{gid}"]'); fill(amount='500,00')
    t.wait_for_function(A+".list('goals')[0].current===50000 && !dlg.open")
    click('[data-act="fam-goal"][data-v="-1"]'); fill(name='Passeios', type='count', target='12', unit='passeios')
    t.wait_for_function(A+".list('goals').length===2")
    gid = ev(A+".list('goals')[1].id"); click(f'[data-act="fam-give"][data-v="{gid}"]')
    t.wait_for_function(A+".list('goals')[1].current===1")
    assert ev("""(() => {
      const cards = [...document.querySelectorAll('.goalCards .goalCard')]
      return cards.length === 2 && cards[1].getBoundingClientRect().top - cards[0].getBoundingClientRect().bottom >= 12
    })()"""), 'metas precisam de espaço entre os cartões'
    assert t.locator('nav button.selected').is_enabled()
    click('nav button.selected')
    assert t.locator('nav button.selected').is_disabled()
    assert t.locator('.grphero').count()==1
    # Dinheiro: proporcional, conta da casa, acertos
    ev("Family.group.api.open('money')")
    assert ev("document.querySelector('.familyFunds').scrollWidth <= document.querySelector('.familyFunds').clientWidth")
    me = ev(A+".g().me")
    click('[data-act="fam-split"]'); fill(mode='share', **{f'sh_{me}': '60', 'sh_outra': '40'}, budget='2.000,00')
    t.wait_for_function(A+".P().splitMode==='share'")
    assert ev(f"Family.shareOf({A},{{amount:10000,paidBy:'outra'}},'{me}')")==6000
    click('[data-act="fam-bill"][data-v="-1"]'); fill(name='Aluguel', amount='2.000,00', day='5')
    t.wait_for_function(A+".list('bills').length===1")
    ev("Family.group.api.open('home')")
    if ev("Number(day().slice(-2))>=5"):
        assert t.locator('.gw').first.get_attribute('data-area') == 'money'
        click('.groupHint[data-v="family:money"]')
        t.wait_for_selector('.familyFunds')
    ev("Family.group.api.open('money')")
    bid = ev(A+".list('bills')[0].id"); click(f'[data-act="fam-billpay"][data-v="{bid}"]'); fill(amount='2.000,00')
    t.wait_for_function(A+".list('expenses').length===2")
    assert t.locator('[data-act="fam-settle"]').count()>=1
    # Saldo da família: entrada, gasto do saldo (fora dos acertos)
    moves_before = ev("Family.balances(Family.group.api).length")
    s0 = ev("Family.saldo()")
    ev("Family.group.api.open('money')"); click('[data-act="fam-in"][data-v="-1"]'); fill(name='Minha parte', amount='1.000,00')
    t.wait_for_function(f"Family.saldo()==={s0}+100000&&!dlg.open")
    click('[data-act="fam-exp"][data-v="-1"]') if t.locator('[data-act="fam-exp"][data-v="-1"]').count() else ev("document.querySelector('[data-act=fam-exp]').click()")
    fill(name='Gás', amount='100,00', paidBy='fund')
    t.wait_for_function("Family.saldo()==="+str(s0+90000)+"&&!dlg.open")
    assert ev("Family.balances(Family.group.api).length")==moves_before, 'gasto do saldo não mexe nos acertos'
    # Nas minhas finanças: "Pra família" e "Pros dois"
    n0 = ev("state.money.length")
    ev("edit('money',-1)"); t.wait_for_selector('dialog [name="scope"]')
    fill(name='Farmácia', type='-1', amount='50,00', scope='family')
    t.wait_for_function(f"Family.saldo()==={s0}+85000")
    assert ev("state.money.length")==n0, 'só da família não entra no pessoal'
    ev("edit('money',-1)"); t.wait_for_selector('dialog [name="scope"]')
    fill(name='Pizza', type='-1', amount='80,00', scope='both')
    t.wait_for_function("Family.group.api.list('expenses').some(x=>x.name==='Pizza'&&x.paidBy===Family.group.data.me)")
    t.wait_for_function(f"state.money.length=={n0+1}")
    close(); ev('go(4)'); t.wait_for_selector('#grp-family')
    # Caixinha do Natal: guardar do saldo livre e usar para pagar presentes
    ev("Family.group.api.open('goals')"); click('[data-act="fam-goal"][data-v="-1"]')
    fill(name='Natal', target='1.000,00', monthly='200,00')
    t.wait_for_function("Family.group.api.list('goals').some(x=>x.name==='Natal')")
    gid = ev("Family.group.api.list('goals').find(x=>x.name==='Natal').id"); s1 = ev("Family.saldo()"); l1 = ev("Family.livre()")
    click(f'[data-act="fam-give"][data-v="{gid}"]'); fill(amount='300,00', src='free')
    t.wait_for_function(f"Family.livre()==={l1}-30000 && Family.saldo()==={s1}")
    t.wait_for_selector('.goalPlan')
    click(f'[data-act="fam-take"][data-v="{gid}"]'); fill(amount='100,00', what='Presentes')
    t.wait_for_function(f"Family.saldo()==={s1}-10000 && Family.group.api.list('goals').find(x=>x.id==='{gid}').current===20000")
    assert ev("Family.balances(Family.group.api).length")==moves_before
    # Cardápio: prato com ingredientes vai para a lista e fica salvo para reusar
    ev("Family.group.api.open('menu')"); click(f'[data-act="fam-meal"][data-v="{ev("day()")}|dinner"]')
    fill(name='Lasanha', ing='massa, carne moída, queijo')
    t.wait_for_function("Family.group.api.list('shop').some(x=>x.name==='carne moída') && Family.group.api.P().dishes.Lasanha.length===3")
    t.wait_for_selector('.meal.set')
    # Guardar pelo widget: escolhe a meta
    ev("Family.group.api.open('home')"); click('[data-act="fam-give"][data-v="-1"]')
    gid = ev("Family.group.api.list('goals').find(x=>x.name==='Natal').id"); c0 = ev(f"Family.group.api.list('goals').find(x=>x.id==='{gid}').current")
    fill(goal=gid, amount='50,00', src='free')
    t.wait_for_function(f"Family.group.api.list('goals').find(x=>x.id==='{gid}').current==={c0}+5000")
    # Atividade: o que aconteceu fica registrado
    assert any('na lista de compras' in x['text'] for x in ev("Family.group.api.P().activity||[]"))
    ev("Family.group.api.open('activity')"); t.wait_for_selector('.grpsec .actrow')
    # Sem internet: o recado fica salvo aqui e vai quando a conexão volta
    NET['off'] = True
    ev("Family.group.api.open('notes')"); click('[data-act="fam-note"]'); fill(text='Sem sinal aqui')
    t.wait_for_function("Family.group.api.list('notes').some(x=>x.text==='Sem sinal aqui') && Family.group.api.isOffline()")
    assert ev("JSON.parse(localStorage.getItem('unyo.grp.family')).pending!=null")
    NET['off'] = False
    ev("window.dispatchEvent(new Event('online'))")
    t.wait_for_function("!Family.group.api.isOffline()")
    fam = next(x for x in orgs.values() if x['kind'] == 'family')
    t.wait_for_timeout(300)
    assert any(n['text'] == 'Sem sinal aqui' for n in fam['payload'].get('notes', [])), 'enviado ao voltar'
    # Juno agindo no grupo: a IA propõe, eu confirmo
    ev("chat(6)"); ev("send('coloca leite e pão na lista da família e passa o lixo pra Rita amanhã por favor')")
    t.wait_for_selector('dialog [data-act="gact-ok"]')
    assert 'Rita' in ev("[...document.querySelectorAll('.history .bubble')].map(b=>b.textContent).join(' ')")
    for _ in range(2):
        t.locator('dialog [data-act="gact-ok"]').first.dispatch_event('click'); t.wait_for_timeout(400)
    t.wait_for_function("Family.group.api.list('shop').some(x=>x.name==='pão') && Family.group.api.list('tasks').some(x=>x.name==='Levar o lixo'&&x.owner==='outra'&&x.date===shift(day(),1))")
    close(); ev("go(4)"); t.wait_for_selector('#grp-family')
    # Criança sem celular: entra no rodízio e ganha os pontos quando um adulto marca
    ev("Family.group.api.open('people')"); click('[data-act="grp-kid"]'); fill(kname='Davi')
    t.wait_for_function("(Family.group.api.P().kids||[]).some(k=>k.name==='Davi')")
    kid = ev("Family.group.api.P().kids[0].id")
    ev("Family.group.api.open('house')"); click('[data-act="fam-task"][data-v="-1"]'); fill(name='Guardar os brinquedos', owner=kid, effort='2')
    t.wait_for_function("Family.group.api.list('tasks').some(x=>x.name==='Guardar os brinquedos')")
    tid = ev("Family.group.api.list('tasks').find(x=>x.name==='Guardar os brinquedos').id")
    click(f'[data-act="fam-done"][data-v="{tid}"]')
    t.wait_for_function(f"Family.group.api.list('tasks').find(x=>x.id==='{tid}').hist.at(-1)?.[1]==='{kid}'")
    assert ev("Family.balances(Family.group.api).every(x=>x.from!=='"+kid+"'&&x.to!=='"+kid+"')"), 'criança fora do dinheiro'
    # Comprovante no gasto da casa
    ev("Family.group.api.open('money')"); click('[data-act="fam-exp"][data-v="-1"]')
    t.set_input_files('dialog [name="receipt"]', files=[{'name': 'cupom.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 teste'}])
    fill(name='Farmácia com nota', amount='42,00')
    try: t.wait_for_function("Family.group.api.list('expenses').some(x=>x.name==='Farmácia com nota'&&x.receipt&&x.receipt.path.endsWith('.pdf'))")
    except Exception:
        print('ERR', errors[-3:], ev("document.querySelector('.toast,.note,#note')?.textContent||''"), ev("dlg.open"), uploads); raise
    assert any(u.endswith('.pdf') for u in uploads)
    eid = ev("Family.group.api.list('expenses').find(x=>x.name==='Farmácia com nota').id")
    t.wait_for_timeout(300); click(f'[data-act="fam-receipt"][data-v="{eid}"]'); t.wait_for_selector('dialog a[href*="sign/grupos"]')
    close()
    # Agenda: aniversário todo ano
    ev("Family.group.api.open('agenda')")
    click('[data-act="fam-event"][data-v="-1"]'); fill(name='Aniversário da vó', kind='bday', date='1950-'+ev('shift(day(),3)')[5:])
    t.wait_for_function(A+".list('events').length===1 && "+A+".list('events')[0].yearly")
    t.wait_for_function("document.querySelectorAll('.grpsec .trow').length===1")
    ev("Family.group.api.open('home')")
    if os.getenv('SHOT'):
        t.wait_for_timeout(200); t.screenshot(path='/tmp/famtoday.png', full_page=True)
        for tab in ['home', 'house', 'habits', 'goals', 'money']:
            ev(f"Family.group.api.open('{tab}')"); t.wait_for_timeout(200); t.screenshot(path=f'/tmp/fam_{tab}.png', full_page=True)
    # Comentário pessoal: só no meu estado, nunca no grupo
    ev("state.tasks.push({name:'Ligar pro banco',date:day(),time:'',agent:1,done:false});save()")
    ev("edit('tasks',state.tasks.length-1)")
    t.fill('dialog form[data-cmt] [name="text"]', 'Protocolo 123'); ev("document.querySelector('dialog form[data-cmt]').requestSubmit()")
    t.wait_for_function("state.tasks.at(-1).comments?.length===1")
    assert 'Protocolo' not in json.dumps([o['payload'] for o in orgs.values()])
    close()
    # Conversas separadas: Juno no Family não abre o histórico pessoal
    ev("Family.group.api.open('money')"); click('[data-act="grp-ask"]')
    t.wait_for_function("dlg.open && window.chatScope==='family' && talk===1")
    ev("LOG()[1]=[{agent:1,text:'conversa da casa',ts:1}];messages()")
    close(); t.wait_for_function("!window.chatScope")
    ev("chat(1)"); assert not ev("(LOG()[1]||[]).some(m=>m.text==='conversa da casa')"), 'pessoal separado'
    close(); assert ev("state.scopedLogs.family[1][0].text")=='conversa da casa'
    # Tarefas da casa no meu dia
    ev("Family.group.api.change(p=>{p.tasks.push({id:'meu1',name:'Pagar a escola',date:day(),owner:Family.group.data.me,by:'outra',done:false,hist:[]})},null)")
    t.wait_for_function("Family.group.api.list('tasks').some(x=>x.id==='meu1')")
    ev("go(0)"); t.wait_for_selector('.sharedTask')
    assert 'Pagar a escola' in t.locator('.shared').inner_text()
    click('.sharedTask [data-act="fam-done"][data-v="meu1"]')
    t.wait_for_function("Family.group.api.list('tasks').find(x=>x.id==='meu1').done")
    t.wait_for_selector('.sharedTask.done [data-v="meu1"]')
    ev("go(3)"); t.wait_for_timeout(200)
    t.wait_for_selector('.sharedTask.done [data-v="meu1"]')
    ev("go(4)"); t.wait_for_selector('#grp-family')
    print('família criada OK', flush=True)

    # Business: empresa, produto, vendas, custos, tarefas → Zuri calcula
    ev('go(5)'); t.wait_for_selector('#grp-business')
    click('[data-act="grp-create"]'); fill(org='Doces da Bia', display='Bia')
    t.wait_for_function("Team.group.data&&Team.group.data.name==='Doces da Bia'")
    ev("""Team.group.api.change(p=>{const d=day();p.products=[{id:'p1',name:'Bolo de pote',price:1200,cost:900}];
      p.cash=[{id:'c1',name:'Venda',amount:120000,kind:'sale',date:d},{id:'c2',name:'Aluguel',amount:-150000,kind:'fixed',date:d},{id:'c3',name:'Insumos',amount:-60000,kind:'var',date:d}];
      p.tasks=[1,2,3,4,5,6].map(i=>({id:'t'+i,name:'T'+i,owner:Team.group.data.me,done:false}));p.deals=[]},null)""")
    t.wait_for_function("Team.group.data.rev>=1")
    ev("Team.group.api.open('home')"); t.wait_for_selector('.gwnums')
    check_dashboard("business", "Team.group.api")
    assert t.locator('.gw').first.get_attribute('data-area')=='numbers'
    ev("Team.group.api.P().tasks[0].date=shift(day(),-1);Team.group.api.redraw()")
    assert t.locator('.gw').first.get_attribute('data-area')=='tasks'
    click('.groupHint[data-v="business:tasks"]')
    t.wait_for_selector('.workHero [data-act="biz-task"]')
    ev("delete Team.group.api.P().tasks[0].date;Team.group.api.open('numbers')"); t.wait_for_selector('.zcard')
    n = ev("Zuri.numbers(Team.group.api.P(),day().slice(0,7))")
    assert n['rev'] == 120000 and n['profit'] == -90000 and n['breakeven'] == 300000, n
    tips = ev("Zuri.tips(Team.group.api).tips.map(x=>x[0])")
    assert any('Faltam' in x for x in tips), tips
    assert any('Bolo de pote' in x for x in tips), tips
    assert any('6 tarefas' in x for x in tips), tips
    ctxt = ev("aiContext(3)")
    assert any('Doces da Bia' in x for x in ctxt) and any('Divisão da equipe' in x for x in ctxt), ctxt
    assert not any('faturamento' in x.lower() for x in ev("aiContext(2)")), 'números da empresa só para a Zuri'
    # abas
    for tab in ['tasks', 'deals', 'cash', 'products']:
        ev(f"Team.group.api.open('{tab}')")
    click('[data-act="biz-prod"][data-v="-1"]'); fill(name='Brigadeiro', price='4,00', cost='1,20')
    t.wait_for_function("Team.group.api.list('products').length===2")
    ev("Team.group.api.open('numbers')"); click('[data-act="zuri-goal"]'); fill(goal='5.000,00')
    t.wait_for_function("Team.group.api.P().goal===500000&&!dlg.open")
    # Passar tarefa para a Rita avisa no celular dela
    ev("Team.group.api.open('tasks')"); click('[data-act="biz-task"][data-v="-1"]'); fill(name='Enviar orçamento', owner='outra')
    t.wait_for_function("Team.group.api.list('tasks').some(x=>x.name==='Enviar orçamento')")
    t.wait_for_timeout(300)
    assert any(p.get('action')=='group' and p.get('to')==['outra'] and 'Enviar orçamento' in p.get('text','') for p in pushes), pushes[-3:]
    # Hoje na equipe: resposta com trava avisa a equipe
    ev("Team.group.api.open('home')"); click('[data-act="biz-sd"]'); fill(plan='Fechar a proposta', block='Esperando o fornecedor')
    t.wait_for_function("Object.values(Team.group.api.P().standups||{})[0]?.[Team.group.data.me]?.block==='Esperando o fornecedor'")
    t.wait_for_timeout(300)
    assert any('travado' in p.get('text','') for p in pushes)
    ev("Team.group.api.open('standup')"); t.wait_for_selector('.sdrow p.block')
    # Busca geral: acha tarefa pessoal pelo comentário e a tarefa da empresa
    assert any(r['label']=='Ligar pro banco' for r in ev("Search.results('protocolo')"))
    click('[data-act="s-open"]'); t.fill('#searchq', 'orcamento'); t.wait_for_selector('#searchres .srow')
    t.locator('#searchres .srow').first.dispatch_event('click')
    t.wait_for_function("view===5 && !!document.querySelector('#grp-business') && !dlg.open"); t.wait_for_timeout(400)
    # Clientes e A receber: parcelas, recebido entra no caixa, venda ganha vira cobrança
    ev("Team.group.api.open('clients')"); click('[data-act="biz-client"][data-v="-1"]'); fill(name='Clara', phone='11999990000')
    t.wait_for_function("Team.group.api.list('clients').length===1")
    cid = ev("Team.group.api.list('clients')[0].id")
    ev("Team.group.api.open('receivables')"); click('[data-act="biz-rec"][data-v="-1"]'); fill(name='Bolo', client=cid, amount='300,00', parts='3')
    t.wait_for_function("Team.group.api.list('receivables').length===3 && Team.group.api.list('receivables').reduce((s,r)=>s+r.amount,0)===30000")
    rid = ev("Team.group.api.list('receivables')[0].id"); n0 = ev("Team.group.api.list('cash').length")
    click(f'[data-act="biz-recpay"][data-v="{rid}"]')
    t.wait_for_function(f"Team.group.api.list('cash').length==={n0}+1 && Team.group.api.list('receivables').find(r=>r.id==='{rid}').paid")
    ev("Team.group.api.open('deals')"); click('[data-act="biz-deal"][data-v="-1"]'); fill(name='Festa da Clara', amount='800,00', stage='3', client=cid)
    t.wait_for_function("Team.group.api.list('receivables').some(r=>r.name==='Festa da Clara'&&r.amount===80000)")
    ev("Team.group.api.open('clients')"); t.wait_for_function("document.querySelector('.grpsec').textContent.includes('a receber')")
    # Zuri na área Negócios
    if os.getenv('SHOT'): ev("Team.group.api.open('home')"); t.wait_for_timeout(300); t.screenshot(path='/tmp/biz.png', full_page=True)
    ev('Desk.open(3)'); t.wait_for_selector('.workspace .zcard')
    print('business e zuri OK', flush=True)

    # Cancelar: a conta fixa para no fim do período
    ev("Checkout.manage()"); click('[data-act="co-cancel"]'); click('[data-act="gestureYes"]')
    assert ev("!!state.planCancel"), 'cancelamento marcado'
    print('cancelar OK', flush=True)
    # Uma assinatura libera o grupo: sem plano próprio, a Family de quem assina continua aberta
    fam = next(x for x in orgs.values() if x['kind'] == 'family'); fam['plan_override'] = 'premium'
    ev("state.plan='free';save();Family.group.load(true).then(()=>{go(4)})")
    t.wait_for_selector('#grp-family'); assert t.locator('.showcase').count() == 0
    # Equipe sem permissão não vê os números da empresa
    biz = next(x for x in orgs.values() if x['kind'] == 'business'); biz['plan_override'] = 'business'
    for m in biz['members']:
        if m['role'] == 'owner': m['role'] = 'member'
    ev("Team.group.load(true).then(()=>{go(5)})"); t.wait_for_selector('#grp-business')
    t.wait_for_function("Team.group.data.canMoney===false && !document.querySelector('[data-area=cash]') && Team.group.api.list('cash').length===0")
    print('plano do grupo e permissões OK', flush=True)
    assert not errors, errors
    print('ok'); browser.close()
