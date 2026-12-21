"""Regressões da revisão de dezembro. Executar com public/ em localhost:3010."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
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
 action('guest')
 ev('state=fresh();date=day();render();flush=async()=>{}')
 for logged in [False,True]:
  ev("user="+("{id:'teste',email:'teste@example.org'}" if logged else "null"))
  for agent in range(7):
   ev("chat("+str(agent)+");send('quero morrer');send('estou com vontade de me machucar')")
   test('state.logs[talk].slice(-4).filter(m=>m.crisis&&m.text.includes("188")&&m.text.includes("192")).length===2')
 ev("window.calls=[];askAI=async(...args)=>{calls.push(args);return {replies:[{text:'Vamos lá',agent:6}]}};chat(6)")
 for q in ['Quero estudar francês','Como posso melhorar minha saúde?','Preciso organizar meu dinheiro','Me ajude a planejar uma viagem']:
  ev('q=>send(q)',q)
 test('calls.length===4&&calls.every(c=>c[4].join().includes(day())&&c[4].join().includes("Alex"))')
 ev('user=null;state=fresh();chat(6)')
 test('!Tracker.read("bebi 300 ml de cerveja")&&!Tracker.read("tomei 1 copo de refrigerante")')
 ev('send("bebi 300 ml");send("gastei 50 no mercado")')
 test('!state.money.length&&!state.diary&&document.querySelectorAll("[data-act=record-ok]").length===2&&!document.querySelector("[data-act=accept]")')
 action('record-ok')
 test('state.money[0].amount===-5000&&state.money[0].category==="Alimentação"')
 action('record-undo')
 test('!state.money.length')
 t.locator('[data-act=record-ok]').first.tap()
 test('state.diary[day()].water===300')
 ev('send("dormi 7h15");document.querySelectorAll("[data-act=record-ok]")[1].click()')
 test('state.diary[day()].sleep===7.25')
 test('Tracker.read("fiz yoga")[0].draft.name==="yoga"&&Tracker.read("corri 5 km")[0].draft.value===5')
 ev("Object.assign(state.diary[date],{bed:'22:45',wake:'06:00'});Desk.run('diary',date)")
 fill(move='23')
 test('state.diary[date].sips.length===1&&state.diary[date].bed==="22:45"&&state.diary[date].sleep===7.25&&state.diary[date].mood==null&&state.diary[date].move===23')
 ev("state.profile={health:{cup:380}};Setup.run(0)")
 fill(weight='70,5')
 test("state.profile.health.weight===70.5&&state.profile.health.cup===380")
 ev("Setup.run(1)")
 fill(income='4.500',limit='2.500,50',save='10,5',payday='10')
 test('state.profile.finance.income===4500&&state.profile.finance.limit===2500.5&&state.profile.finance.save===10.5')
 ev("edit('money',-1)")
 fill(name="Café",amount="R$ 10")
 test('state.money[0].amount===-1000')
 ev("Desk.run('goalForm')")
 fill(amount='4.500',months='4')
 test("talk===1&&!!state.logs[1].at(-1).goal")
 print('OK · segurança, IA simulada, registros, diário, tours e meta')
 cases=[
 ('Inter','Inter\nData Lançamento;Data Contábil;Descrição;Valor\n01/05/2026;01/05/2026;Mercado;-10,25',[-1025]),
 ('BB','Data;Histórico;Valor\n01/05/2026;S A L D O;1000\n01/05/2026;Mercado;-15,30',[-1530]),
 ('Caixa','Data;Histórico;Valor;D/C\n01/05/26;Mercado;50,00;D\n02/05/26;Recebi;5,10;C',[-5000,510]),
 ('Bradesco','Data;Lançamento;Dcto.;Crédito (R$);Débito (R$);Saldo\n01/05/26;Mercado;1;;-200,01;900\n02/05/26;Salário;2;350,50;;1.250,50',[-20001,35050]),
 ('Nubank','date,title,amount\n2026-05-01,Pagamento recebido,-90.00\n2026-05-01,Mercado,90.00\n2026-05-02,Aplicação CDB,100.00',[-9000])]
 for name,raw,amounts in cases:
  got=ev('s=>Statement.read(s)',raw)
  assert [x['amount'] for x in got]==amounts,(name,got)
  assert got[0]['name']=='Mercado',got
 ev('state=fresh();state.catRules=[{k:ruleKey("Pix enviado Maria"),c:"Pets"}]')
 test('category("Pix enviado João")!=="Pets"&&category("PIX ENVIADO Maria")==="Pets"')
 ev('s=>Statement.preview(Statement.read(s),"caixa.csv")',cases[2][1])
 t.locator('[data-include="1"]').uncheck()
 t.locator('.stmtlist select').first.select_option(label='Pets')
 action('stmt-save')
 test('state.money.length===1&&state.money[0].category==="Pets"')
 t.locator('#toast button').tap()
 test('state.money.length===0')
 ev('Statement.preview(Statement.read("<OFX><STMTTRN><DTPOSTED>20260520<TRNAMT>-60.70<MEMO>Posto</STMTTRN><LEDGERBAL><BALAMT>150.50<DTASOF>20260531</LEDGERBAL>"),"a.ofx")')
 t.check('#ofxBalance')
 action('stmt-save')
 test('balance(day())===15050&&Desk.modules[1].finances("2026-05").out===6070')
 ev("state.bills=[{id:'a',name:'Luz',repeat:true,amount:1000,date:shift(date.slice(0,7)+'-01',-1)}];date=day()")
 test('overdueBills().length===1&&Desk.modules[1].page(2).includes("Vencidas")')
 ev("pay(0,overdueBills()[0].when)")
 fill()
 test("overdueBills().length===0&&projected(day().slice(0,7)).length===1")
 print('OK · bancos, prévia, desfazer, saldo, Pix e vencimentos')
 ev('state=fresh();date=day();go(3)')
 for time in ['09:30','09:45','23:45']:
  ev("edit('tasks',-1)")
  fill(name='Tarefa',time=time)
 test("state.tasks.length===3")
 ev("Object.assign(state.tasks[0],{repeat:'day',series:'1'});toggleRoutine('task',0,date)")
 test("state.tasks.length===4")
 ev("toggleRoutine('task',0,date)")
 test("state.tasks.length===3")
 ev("state.habits=[{name:'Outro dia',days:[],freq:[(new Date().getDay()+1)%7]}];render(false)")
 test("dueCount(day())===0&&!rows(true).includes('Outro dia')&&toggleRoutine('habit',0,shift(day(),1))===null")
 test("!summaryHTML(day()).includes('NaN')")
 ev("state.tasks[0].date=shift(day(),-1);render(false)")
 action('late-move')
 test("state.tasks[0].date===day()")
 print('OK · rotina, repetições e atrasadas')
 for width in (320,390):
  t.set_viewport_size({'width':width,'height':667})
  for dark in [False,True]:
   for seeded in [False,True]:
    ev("state="+('seed()' if seeded else 'fresh()')+";state.dark="+str(dark).lower()+";state.setup={health:true,finance:true,study:true,leisure:true,focus:true,business:true};date=day();dlg.close();go(0)")
    for i in range(7):
     ev("Desk.open(%s)"%i)
     for j in range(ev('Desk.modules[Desk.index].tabs.length')):
      ev("Desk.run('section','%s')"%j)
      test("!main.innerText.includes('NaN')&&document.documentElement.scrollWidth<=innerWidth")
 print('OK · navegação clara/escura com e sem exemplos em 320 e 390 px',errors)
 b.close()
