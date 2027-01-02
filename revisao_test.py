"""Regressões da revisão de dezembro. Executar com public/ em localhost:3010."""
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
 for logged in [False,True]:
  ev("user="+("{id:'teste',email:'teste@example.org'}" if logged else "null"))
  for agent in range(7):
   ev("chat("+str(agent)+");send('quero morrer');send('estou com vontade de me machucar')")
   test('state.logs[talk].slice(-4).filter(m=>m.crisis&&m.text.includes("188")&&m.text.includes("192")).length===2')
 ev("window.calls=[];askAI=async(...args)=>{calls.push(args);return {replies:[{text:'Vamos lá',agent:6}]}};chat(6)")
 for q in ['Quero estudar francês','Como posso melhorar minha saúde?','Preciso organizar meu dinheiro','Me ajude a planejar uma viagem']:
  ev('q=>send(q)',q)
 test('calls.length===4&&calls.every(c=>c[4].join().includes(day())&&c[4].join().includes("Alex"))')
 ev('user=null;state=fresh("Alex");chat(6)')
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
 ev('state=fresh("Alex");state.catRules=[{k:ruleKey("Pix enviado Maria"),c:"Pets"}]')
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
 # Reconhecimento de categorias: nomes de banco, lojas brasileiras e pessoas que não podem virar categoria.
 ev('state=fresh("Alex")')
 names={"Alimentação": ["99 Food Ltda", "Pagamento Pix 99 Food Ltda", "Culinaria Tok Oriental Cambuci", "Docelandia", "Ifood.com Agencia de Restaurantes Online", "IFD*Sushi Leblon", "UBER *EATS", "Comida Rodoviária", "Mercado", "Almoço", "Café", "Pao de Acucar-1234", "Padaria São José", "COMPRA CARTAO MC DONALDS 332", "Lanche na escola", "Pizza com a Ana", "ATACADAO 501", "Supermercado Dia", "Churrascaria Gaúcha", "Burger King", "Acai da Praia", "Cozinha da Vó", "Restaurante do Hotel", "Feira", "Água de coco", "Zé Delivery", "Bar do Zé", "mercadinho da esquina", "Hamburgueria X", "almoço no shopping"],
  "Transporte": ["99 Tecnologia Ltda", "99", "99*", "Uber do Brasil Tecnologia Ltda.", "UBER* TRIP", "Outlet de Passagens", "Quero Passagem Viagens E Turismo Ltda", "Posto Ipiranga", "AUTO POSTO BANDEIRANTES", "Gasolina", "Sem Parar", "Estacionamento Shopping", "Passagem", "Metrô", "IPVA 2026", "Buser Brasil", "LATAM AIRLINES", "Abastecimento Shell Box"],
  "Saúde": ["Drogarias Cristal", "DROGASIL 1234", "Farmácia", "Consulta", "Dentista", "Smart Fit", "Unimed", "Laboratório Sabin", "Posto de saúde", "Raia Drogasil SA", "Ultrafarma", "Clinica Dr Pedro"],
  "Assinaturas": ["Ebn*helphbomaxcom", "HBO Max", "NETFLIX.COM", "Spotify", "DL*GOOGLE YouTubePremium", "APPLE.COM/BILL", "OpenAI ChatGPT", "Amazon Prime", "Amazon Prime Video", "Unyo assinatura", "Disney Plus"],
  "Lazer": ["Cinemark Brasil", "Cinema", "Show", "Hotel", "Airbnb", "Steam", "Ingresso.com", "Viagem", "Praia"],
  "Pets": ["W3 PF 00 Comercio de Produtos Veterinari", "Petz", "Ração do Romeu", "Pet shop", "Loja de ração", "Clínica Veterinária", "Cobasi"],
  "Moradia": ["Aluguel", "Condomínio", "Conta de luz", "Luz", "Luz janeiro", "Água", "ENEL SP", "Internet", "Vivo Fibra", "Sabesp", "IPTU", "Leroy Merlin", "Faxina", "Aluguel da loja"],
  "Compras": ["Amazon Marketplace", "Mercado Livre", "MERCADOLIVRE*3PRODUTOS", "Shopee", "Roupa", "Shopping", "Lojas Renner", "Magalu", "Presente"],
  "Educação": ["Escola", "Curso de inglês", "Faculdade", "Udemy", "Livro", "Papelaria", "Curso de culinária"],
  "Cuidados": ["Cabelo", "Barbearia", "O Boticário", "Salão da Rê"],
  "Investimentos": ["Tesouro", "Investimento", "Aplicação CDB"],
  "Tarifas": ["Tarifa", "Anuidade cartão", "Taxa bancária", "IOF", "DARF", "Multa"],
  "Outros": ["Yasmin Collyer Carvalho", "William Silva Carvalho", "Juliana Silva Pereira Freitas", "Emmerson Da Silva Rodrigues", "Enrico Gonçalves de Castilho", "Rodrigo Faria Goncalves", "Maria da Luz", "Ana Leite Salgado", "João Costa Lima", "Rosa Venancio", "Pedro Brenner", "Marcos Saraiva", "Claudia Mercadante", "Gtc Digital Ltda", "Suitpay Sistemas Ltda", "Neo Play Tecnologia Ltda", "Novus Solucoes Digitais Ltda", "Cartão", "José Pinheiro Barros", "Luz Maria Souza", "Vera Cruz", "Tim Santos", "Marina Praxedes", "Petronio Alves", "Comercio Silva", "Pix enviado Maria", "Mercado Pago", "Consultoria Alfa", "Amazonas Lima", "Farias Metroviche"]}
 wrong=ev('t=>Object.entries(t).flatMap(([c,l])=>l.filter(x=>category(x)!==c).map(x=>[x,c,category(x)]))',names)
 assert not wrong,wrong
 # A melhoria do reconhecimento revê só o que estava em Outros, uma vez.
 ev("""state=fresh("Alex");state.money=[{name:'Drogarias Cristal',category:'Outros',amount:-1000,date:day()},{name:'Uber',category:'Lazer',amount:-1000,date:day()},{name:'Devolução Uber',category:'Outras receitas',amount:500,date:day()},{name:'Ana',category:'Outros',amount:-100,date:day()}];render()""")
 test('state.money.map(x=>x.category).join()==="Saúde,Lazer,Reembolso,Outros"')
 ev("state.money[0].category='Outros';render()")
 test('state.money[0].category==="Outros"')
 # Corrigir uma loja na importação vale para as repetidas e fica aprendido.
 ev('state=fresh("Alex")')
 ev('s=>Statement.preview(Statement.read(s),"x.csv")','Data;Descrição;Valor\n01/05/2026;Pagamento Pix Gtc Digital;-26,06\n02/05/2026;Gtc Digital Ltda;-33,00\n03/05/2026;Ana;-20,00')
 t.locator('.stmtlist select').first.select_option(label='Lazer')
 action('stmt-save')
 test('state.money.map(x=>x.category).join()==="Lazer,Lazer,Outros"&&category("GTC DIGITAL")==="Lazer"')
 ev('state=fresh("Alex")')
 ev('s=>Statement.preview(Statement.read(s),"pix.csv")','Data;Descrição;Valor\n01/05/2026;Recebimento Devolução Pix Cinema;75,74\n02/05/2026;Pix recebido Ana;50,00\n03/05/2026;Devolucao Pix Ana;-20,00')
 action('stmt-save')
 test('state.money.map(x=>x.category).join()==="Reembolso,Outras receitas,Outros"')
 test('incomeCategory("Estorno loja")==="Reembolso"&&incomeCategory("Salário")==="Salário"&&incomeCategory("Ana")==="Outras receitas"')
 ev("""m=>{state=fresh("Alex");date=day();state.money=m}""",[
  dict(name='Cinema',category='Lazer',amount=-7574,date='2026-05-01'),
  dict(name='Recebimento Devolução Pix Cinema',category='Reembolso',amount=7574,date='2026-05-02'),
  dict(name='Passagem',category='Transporte',amount=-18471,date='2026-05-03'),
  dict(name='Devolução Passagem',category='Outras receitas',amount=14429,date='2026-05-03'),
  dict(name='Ana',category='Outras receitas',amount=75000,date='2026-05-04'),
  dict(name='Devolução Ana',category='Outros',amount=-28000,date='2026-05-05'),
  dict(name='Reembolso do trabalho',category='Reembolso',amount=3000,date='2026-05-06'),
  dict(name='Uber',category='Transporte',amount=-1000,date='2026-05-07'),
  dict(name='Devolução Uber',category='Reembolso',amount=5000,date='2026-05-07')])
 test('(f=>f.out===5042&&f.spent[5]===0&&f.spent[2]===5042&&f.income===55000)(Desk.modules[1].finances("2026-05"))')
 test('state.money.length===9&&balance("2026-05-31")===7574*0+75000-28000+3000+14429-18471-1000+5000')
 ev("state.bills=[{id:'a',name:'Luz',repeat:true,amount:1000,date:shift(date.slice(0,7)+'-01',-1)}];date=day()")
 test('overdueBills().length===1&&Desk.modules[1].page(2).includes("Vencidas")')
 ev("pay(0,overdueBills()[0].when)")
 fill()
 test("overdueBills().length===0&&projected(day().slice(0,7)).length===1")
 print('OK · bancos, prévia, desfazer, saldo, Pix e vencimentos')
 ev('state=fresh("Alex");date=day();go(3)')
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
 # Fluxos da segunda entrega
 ev("state=fresh('Alex');state.setup={health:true,finance:true,study:true,leisure:true,focus:true,business:true};Desk.open(4);study()")
 fill(name='P1 de Biologia',date=ev('shift(day(),18)'),minutes='40')
 fill(list='Células\nGenética')
 t.locator('#pStore').click()
 test('Desk.index===4&&state.tasks.filter(x=>x.exam).length===1&&state.tasks.length>=5&&state.tasks.every(x=>x.exam||x.subs.length)')
 ev("state.cards=[{question:'Matéria A',answer:'a',topic:'Letras',next:day(),step:0},{question:'Matéria B',answer:'b',topic:'Letras',next:day(),step:0},{question:'Número',answer:'1',topic:'Exatas',next:day(),step:0}];Desk.run('editCard',Pipa.cards()[0].id)")
 fill(name='Primeira letra')
 test('state.cards[0].question==="Primeira letra"')
 ev("Desk.run('reviewCard')")
 for grade in (1,2,3):
  t.locator('.pFront').click()
  t.locator('.pGrade button').nth(grade).click()
 test('state.cards[0].next===shift(day(),1)&&state.cards[1].next===shift(day(),2)&&state.cards[2].next===shift(day(),8)&&dlg.innerText.includes("Revisão concluída")')
 ev("Desk.run('quizSetup')")
 fill()
 test('![...document.querySelectorAll(".pOptions span")].some(x=>x.textContent==="1")&&$(".pOptions").children.length===2')
 ev("Desk.open(2,'pushState',day(),2);Desk.run('timerStart','25');state.timer.end=Date.now()-1000;go(0)")
 t.wait_for_timeout(750)
 test('state.sessions.length===1&&!state.timer')
 ev("Desk.run('timerBreak');state.timer.end=Date.now()-5000")
 t.wait_for_timeout(750)
 test('state.sessions.length===1&&!state.timer')
 ev("Desk.select(0)")
 action('goal-new')
 t.select_option('[name=auto]','2')
 fill(name='Foco',target='5')
 test('state.goals[0].current===1')
 ev("Desk.open(5);Desk.run('splitQuick')")
 fill(name='Cinema',people='Alex, Ana, Bia',amount='100,01')
 fill()
 test('state.outings[0].standalone&&$("a[href*=wa]")&&Desk.modules[5].tool.split(state.outings[0]).moves.length===2')
 ev("Desk.open(3);Desk.run('deal','-1')")
 fill(name='Cliente',phone='11999991111',amount='120,50',notes='Orçamento')
 test('state.deals[0].phone==="5511999991111"&&state.deals[0].notes==="Orçamento"')
 ev("Desk.run('cashEntry','-1')")
 fill(name='Despesa',amount='10,50')
 ev("Desk.run('cashDetail','0')")
 fill(amount='30')
 test('state.cashbook.length===1&&state.cashbook[0].amount===-3000')
 ev("state.creditCards=[{name:'Principal',id:'c',close:4,due:9,limit:100000}];state.bills=[{id:'b',name:'Loja',cardId:'c',category:'Compras',date:day(),purchaseDate:shift(day(),-40),amount:8000}];Desk.open(1);Desk.run('invoice',0)")
 fill(amount='30')
 test('outstanding(state.bills[0])===5000&&Desk.modules[1].finances().out===0&&Desk.modules[1].finances(shift(day(),-40).slice(0,7)).out===8000')
 ev("Desk.run('invoice',0)")
 fill()
 test('outstanding(state.bills[0])===0&&projected(day().slice(0,7)).length===0')
 ev("profile()")
 t.locator('.prefShortcuts [data-act=help]').tap()
 action('profile')
 test('dlg.classList.contains("profileSheet")')
 ev("access('login')")
 action('showPass')
 test('document.querySelector("[name=password]").type==="text"')
 ev("dlg.close();state=fresh('Alex');Setup.run(0)")
 action('close')
 t.wait_for_timeout(150)
 test("state.setup.health")
 ev("state.profile={health:{cup:380,goal:2000,water:true}};window.realDate=Date.prototype.toTimeString;Date.prototype.toTimeString=()=> '19:00';Inbox.open()")
 action('inbox-sip')
 test('state.diary[day()].water===380')
 t.locator('#toast button').tap()
 test('!state.diary?.[day()]')
 action('inbox-all')
 test('Inbox.unread()===0&&!document.querySelector("[data-act=pending]").classList.contains("red")')
 ev("dlg.close();Date.prototype.toTimeString=realDate;state=seed();render(false)")
 print('OK · Pipa, Lume, metas, Sol, Zuri, cartão, perfil, tour, sino')
 ev("state=fresh('Alex');go(0);Desk.run('library')")
 t.locator('#material').set_input_files({'name':'biologia.txt','mimeType':'text/plain','buffer':b'Clorofila'})
 t.wait_for_selector('[data-act=document]')
 t.fill('[name=keywords]','clorofila')
 test('$("#shelf").innerText.includes("biologia.txt")')
 ev("dlg.close();user={id:'test',email:'teste@example.org'};Files.list=async()=>[{name:'1-quimica.pdf',at:'2026-12-01',size:123}];Desk.run('library')")
 t.wait_for_selector('[data-act=file-open]')
 test('$("#shelf").innerText.includes("quimica.pdf")&&!$("#shelf").innerText.includes("biologia.txt")')
 ev("dlg.close();user=null")
 print('OK · busca da Pipa, arquivos locais e lista da conta simulada')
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
