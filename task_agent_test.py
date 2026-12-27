"""Seleção automática do assistente nas tarefas. Executar com public/ em localhost:3010."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1')
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':375,'height':667},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
 t.set_default_timeout(4000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://**/*',lambda route:route.abort())
 t.goto(url)
 ev=t.evaluate
 def test(code):
  assert ev(code),(code,errors)
  assert not errors,errors
 def action(act):
  t.locator('[data-act="'+act+'"]').last.tap()
 def fill(**data):
  for k,v in data.items():t.fill('dialog [name="'+k+'"]',v)
  ev("document.querySelector('#inside form').requestSubmit()")
 t.locator('.skipIntro').tap()
 action('guest')
 ev("state=fresh('Alex');state.plan='business';date=day();render();flush=async()=>{}")
 ev("edit('tasks',-1)")
 test("!dlg.querySelector('[name=agent]')")
 for name,i in [('Consulta com dentista',0),('Pagar a fatura',1),('Buscar encomenda',2),('Enviar proposta ao cliente',3),('Estudar inglês',4),('Viagem à praia',5),('Planejar a semana',6)]:
  t.fill('dialog [name=name]',name)
  t.wait_for_timeout(320)
  test(f"dlg.querySelector('.entryIcon').dataset.agent==='{i}'")
 fill(name='Revisar inglês')
 test("state.tasks.at(-1).agent===4")
 ev("edit('tasks',0)")
 fill(name='Pagar boleto')
 test("state.tasks[0].agent===1")
 test("taskAgent('Dia livre',{trip:'a'})===5 && taskAgent('Novo nome',{visit:'b'})===0 && taskAgent('Mesmo nome',{name:'Mesmo nome',agent:4})===4")
 ev("user={id:'teste'};window.testAgent=-1;askAI=async i=>{window.testAgent=i;return {plan:[]}};edit('tasks',-1)")
 t.fill('dialog [name=name]','Ir à academia')
 ev("dlg.querySelector('[data-act=planSteps]').click()")
 test('window.testAgent===0')
 b.close()
 print('OK task routing')
