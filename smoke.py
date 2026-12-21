"""Fluxo de conta de ponta a ponta com um Supabase simulado (sem rede).

Cria conta com convite, salva dados, sai, entra de novo, confere que as contas não se misturam
e que conflito de versão é tratado. Rodar com public/ em localhost:3010:
  python smoke.py
"""
import json, os, uuid
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright

URL = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/')
users, states, members, tokens = {}, {}, set(), {}
INVITE = 'TESTE12345'


def supabase(route):
    req, u = route.request, urlparse(route.request.url)
    body = json.loads(req.post_data) if req.post_data else {}
    auth = (req.headers.get('authorization') or '').replace('Bearer ', '')
    me = users.get(tokens.get(auth))

    def reply(data, status=200):
        route.fulfill(status=status, content_type='application/json', body=json.dumps(data))

    def session(uid):
        tok = uuid.uuid4().hex
        tokens[tok] = uid
        return {'access_token': tok, 'refresh_token': tok, 'expires_at': 4102444800, 'user': users[uid]}

    path = u.path
    if path == '/auth/v1/signup':
        if any(x['email'] == body['email'] for x in users.values()):
            return reply({'error_code': 'user_already_exists'}, 422)
        uid = uuid.uuid4().hex
        users[uid] = {'id': uid, 'email': body['email'], 'password': body['password'], 'user_metadata': body.get('data', {})}
        return reply(session(uid))  # confirmação de e-mail desligada: já entra
    if path == '/auth/v1/token':
        grant = parse_qs(u.query).get('grant_type', [''])[0]
        if grant == 'refresh_token':
            uid = tokens.get(body.get('refresh_token'))
            return reply(session(uid)) if uid else reply({'error': 'invalid_grant'}, 400)
        uid = next((k for k, x in users.items() if x['email'] == body.get('email') and x['password'] == body.get('password')), None)
        return reply(session(uid)) if uid else reply({'error_code': 'invalid_credentials'}, 400)
    if path == '/auth/v1/logout':
        tokens.pop(auth, None)
        return route.fulfill(status=204, body='')
    if not me:
        return reply({'message': 'not authenticated'}, 401)
    if path == '/auth/v1/user':
        return reply(me)
    if path == '/rest/v1/members':
        return reply([{'user_id': me['id']}] if me['id'] in members else [])
    if path == '/rest/v1/rpc/redeem_invite':
        if body.get('p_code') == INVITE:
            members.add(me['id'])
            return reply(True)
        return reply(False)
    if path == '/rest/v1/states':
        row = states.get(me['id'])
        return reply([row] if row else [])
    if path == '/rest/v1/rpc/save_state':
        row = states.get(me['id'], {'rev': 0})
        if body['p_rev'] != row['rev']:
            return reply({'code': '40001', 'message': 'conflict'}, 409)
        states[me['id']] = {'payload': body['p_state'], 'rev': row['rev'] + 1}
        return reply(row['rev'] + 1)
    return reply(None)


with sync_playwright() as p:
    browser = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    ctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t = ctx.new_page()
    t.set_default_timeout(5000)
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.route('https://qycbplludijvsknomyur.supabase.co/**', supabase)
    ev = t.evaluate

    def skip():
        try:
            t.locator('.skipIntro').tap(timeout=2500)
        except Exception:
            pass

    def fill(**data):
        for k, v in data.items():
            t.fill(f'dialog [name="{k}"]', v)
        ev("document.querySelector('dialog #inside form').requestSubmit()")

    def synced():
        t.wait_for_function('typeof pending==="undefined" || (!pending && !writing)')

    def register(email, pw, name):
        ev("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        t.locator('[data-act="access"][data-v="register"]').last.dispatch_event('click')
        fields = {k: v for k, v in {'name': name, 'email': email, 'password': pw, 'invite': INVITE}.items()
                  if t.locator(f'dialog [name="{k}"]').count()}
        fill(**fields)
        t.wait_for_function('!!user')

    def logout():
        ev('signOut()')
        t.wait_for_function('!user')

    def login(email, pw):
        ev("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        t.locator('[data-act="access"][data-v="login"]').last.dispatch_event('click')
        fill(email=email, password=pw)
        t.wait_for_function('!!user')

    t.goto(URL)
    skip()
    a, pw = uuid.uuid4().hex + '@example.org', uuid.uuid4().hex
    register(a, pw, 'Bia')
    assert ev('user.email') == a and len(members) == 1, 'cadastro com convite'
    print('cadastro OK', flush=True)

    # Primeiros passos: conta nova escolhe áreas, meta de água e o Início segue a escolha.
    t.wait_for_selector('dialog.onboard[open]')
    ev("document.querySelectorAll('dialog [name^=area_]').forEach(i=>i.checked=['area_tasks','area_health','area_finance'].includes(i.name))")
    ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_selector('dialog.onboard [name="water"]')
    assert ev("document.querySelector('dialog [name=water]:checked')") is None, 'meta de água não vem marcada'
    t.locator('dialog [name="water"][value="kg"]').dispatch_event('click')
    ev("document.querySelector('dialog [name=water][value=kg]').checked=true;document.querySelector('dialog [name=water][value=kg]').dispatchEvent(new Event('change',{bubbles:true}))")
    assert ev("!document.querySelector('dialog .onbKg').hidden")
    t.fill('dialog [name="weight"]', '80')
    ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_selector('dialog.onboard [name="payday"]')
    t.fill('dialog [name="balance"]', '1.000,00')
    ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_selector('dialog.onboard [name="task"]')
    t.fill('dialog [name="task"]', 'Comprar pão')
    ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_function("document.querySelector('dialog.onboard #title')?.textContent==='Tudo pronto'")
    ev("document.querySelector('dialog #inside form').requestSubmit()")
    t.wait_for_function('!document.querySelector("dialog").open')
    assert ev('state.profile.health.goal') == 2800, ev('state.profile.health.goal')
    assert ev('state.onboarded') is True
    assert ev("JSON.stringify(state.home.on)") == '["tasks","water","sleep","money","spend","goals","mood"]', ev("JSON.stringify(state.home.on)")
    assert ev("state.tasks.some(x=>x.name==='Comprar pão')")
    assert ev("balance(day())") == 100000, ev("balance(day())")
    ev("state.tasks=state.tasks.filter(x=>x.name!=='Comprar pão');save()")
    print('primeiros passos OK', flush=True)

    ev("state.tasks.push({name:'Pagar aluguel',date:day(),time:'',agent:1,done:false});save()")
    synced()
    assert states and states[next(iter(states))]['payload']['tasks'][-1]['name'] == 'Pagar aluguel'
    print('salvar OK', flush=True)

    logout()
    b = 'outra' + a
    register(b, pw, 'Caio')
    assert not ev("state.tasks.some(t=>t.name==='Pagar aluguel')"), 'contas não se misturam'
    print('contas separadas OK', flush=True)

    logout()
    login(a, pw)
    t.wait_for_function("state.tasks.some(t=>t.name==='Pagar aluguel')")
    print('entrar de novo OK', flush=True)

    # Outro aparelho salvou antes: o app percebe o conflito, para de salvar por cima e oferece recarregar.
    uid = next(k for k, x in users.items() if x['email'] == a)
    states[uid]['rev'] += 1
    states[uid]['payload']['tasks'].append({'name': 'Feita no outro aparelho', 'date': '2026-12-25', 'time': '', 'agent': 2, 'done': False})
    ev("state.money.push({name:'Café',amount:-900,date:day(),category:'Alimentação'});save()")
    t.wait_for_function('conflict')
    assert states[uid]['payload']['tasks'][-1]['name'] == 'Feita no outro aparelho', 'não salvou por cima'
    t.reload()
    skip()
    t.wait_for_function("!!user && state.tasks.some(t=>t.name==='Feita no outro aparelho')")
    print('conflito OK', flush=True)

    assert not errors, errors
    print('ok')
    browser.close()
