from playwright.sync_api import sync_playwright
import uuid
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
 t.set_default_timeout(3200)
 t.on('pageerror',lambda e: print('ERROR',e,flush=True))
 def hit(a):t.locator('dialog [data-act='+a+']' if t.locator('dialog[open]').count() else '[data-act='+a+']').first.tap()
 def fill(k,v):t.fill('dialog [name='+k+']',v)
 def save():t.tap('dialog form button')
 def synced():t.wait_for_function('!pending && !writing')
 email=uuid.uuid4().hex+'@example.org'
 pw=uuid.uuid4().hex
 t.goto('http://localhost:3010/app/#financas')
 def register(mail):
  t.wait_for_selector('[data-v=register]')
  t.tap('[data-v=register]');fill('email',mail);fill('name','Bia');fill('password',pw);save()
  code=t.inner_text('.backup');hit('close');return code
 code=register(email)
 print('registered')
 assert t.evaluate('dueDate("2028-01-31","2028-02")')=='2028-02-29'
 assert t.inner_text('main h1')=='Finanças'
 hit('bill');fill('name','Aluguel');fill('amount','1500');save()
 hit('pay');save();synced()
 assert t.evaluate('state.money.length===1&&projected(date.slice(0,7)).length===0')
 t.tap('#logo');t.tap('.toolbox [data-v="0"]');hit('chat')
 fill('name','Acho que torci o braço');save()
 t.wait_for_selector('[data-act=visit]');t.screenshot(path='/tmp/care.png')
 hit('visit');fill('time','16:00');fill('amount','180');save();synced()
 assert t.evaluate('state.tasks.length===1 && state.money.length===1 && state.bills.length===2')
 t.reload();t.wait_for_selector('.toolbox');t.tap('.toolbox [data-v="1"]');t.tap('[data-act=section][data-v="2"]')
 t.screenshot(path='/tmp/finance.png')
 assert 'Consulta médica' in t.inner_text('.workspace')
 t.tap('[data-act=section][data-v="1"]')
 assert 'Moradia' in t.inner_text('.workspace')
 t.select_option('#swapAgent','2')
 t.locator('.subnav button').last.tap()
 hit('project');fill('name','Novo curso');save();synced()
 hit('profile');hit('logout')
 register('other'+email)
 assert t.evaluate('state.tasks.length===0 && !state.money.length && !state.projects')
 hit('profile');hit('logout')
 t.tap('dialog [data-v=login]');t.tap('[data-v=recover]')
 fill('email',email);fill('password',uuid.uuid4().hex);fill('code',code);save()
 t.wait_for_selector('.backup');hit('close')
 assert t.evaluate('state.tasks.length===1 && state.projects[0].name==="Novo curso"')
 hit('profile');hit('logout')
 t.tap('dialog [data-v=login]');fill('email','other'+email);fill('password',pw);save()
 t.wait_for_selector('#sync')
 for i in [3,4,5]:
  t.tap(f'.pile [data-v="{i}"]');hit('special')
  if i==3:
   fill('fixed','3000');fill('price','30');fill('cost','10');save()
   assert '150 un.' in t.inner_text('#result')
   hit('close')
  elif i==4:
   fill('name','Inglês');fill('exam',t.evaluate('shift(day(),8)'));save();save();synced()
   assert t.evaluate('state.tasks.length===3')
   t.tap('#logo')
  else:
   fill('name','Praia');fill('budget','120');save();save();synced()
   assert t.evaluate('state.tasks.length===4')
 print('ok')
