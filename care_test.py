"""Saúde: remédios, humor, medidas, evolução, consultas e treinos. Executar com public/ em localhost:3010."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1')
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':375,'height':760},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
 t.set_default_timeout(4000)
 t.clock.set_fixed_time('2026-12-28T12:30:00-03:00')
 errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://**/*',lambda r:r.abort());t.goto(url)
 ev=t.evaluate
 def test(code):
  assert ev(code),(code,errors)
  assert not errors,errors
 def run(act,v=0):ev("([a,v])=>Desk.run(a,v)",[act,v])
 def send(**data):
  for k,v in data.items():
   e=t.locator('dialog [name="'+k+'"]').first
   if e.get_attribute('type') in('radio','checkbox'):t.locator('dialog [name="'+k+'"][value="'+str(v)+'"]').check(force=True)
   else:
    if not e.is_visible():ev("document.querySelectorAll('dialog details').forEach(d=>d.open=true)")
    e.fill(str(v))
  ev("document.querySelector('#inside form').requestSubmit()")
 t.locator('.skipIntro').tap();t.locator('[data-act="guest"]').last.tap()
 ev("state=fresh('Alex');state.setup={health:true};state.profile={health:{wake:'07:00',sleep:'23:00',goal:2000}};date=day();Desk.open(0)")
 # Remédios: horários, estoque, desfazer, pular, dias e histórico
 run('med','');send(name='Losartana',dose='50 mg',count=2,stock=5)
 test("state.meds.length===1&&state.meds[0].times.join()==='08:00,20:00'&&Care.daysLeft(state.meds[0])===2")
 ev("dlg.open&&dlg.close();Desk.open(0)")
 assert 'Losartana' in t.inner_text('.careNext'),t.inner_text('.careNext')
 t.locator('.careNext .action').first.tap()
 test("state.meds[0].stock===4&&Care.dosesOn(day())[0].status==='taken'")
 t.locator('#toast button').tap()
 test("state.meds[0].stock===5&&!Care.dosesOn(day())[0].status")
 ev("Desk.run('dose',state.meds[0].id+'|08:00|taken');Desk.run('dose',state.meds[0].id+'|08:00|skip')")
 test("state.meds[0].stock===5&&Care.adherence([day()]).due===1&&Care.adherence([day()]).taken===0")
 ev("Desk.select(1)");test("document.querySelector('.careLow h2').textContent==='Losartana acaba em 2 dias'")
 run('refill',ev("state.meds[0].id"));send(amount='45,90')
 test("state.tasks.at(-1).name==='Comprar Losartana'&&state.bills.at(-1).amount===4590&&!document.querySelector('.careLow')")
 ev("state.meds[0].days=[(new Date(day()+'T12:00').getDay()+1)%7]");test("Care.dosesOn(day()).length===0&&Care.dosesOn(shift(day(),1)).length===2")
 ev("state.profile.health.card={allergies:'Dipirona, poeira'}");run('med','');send(name='Dipirona Gotas',count=0)
 t.wait_for_selector('text=Confira antes de tomar');ev("dlg.close()")
 # Humor com motivos; sono com meta e noite escolhida
 run('moodSheet',ev('day()'));send(mood=3,t0=0,t5=5,note='Dia bom')
 test("(e=>e.mood===3&&e.tags.join()==='Trabalho,Exercício'&&e.note==='Dia bom')(state.diary[day()])")
 run('logSleep');send(on=ev('shift(day(),-1)'),bed='23:00',wake='05:00',rest=0)
 test("(e=>e.sleep===6&&e.rest===0)(state.diary[shift(day(),-1)])&&state.diary[day()].sleep===undefined")
 test("Care.sleepGoal()===8&&Care.sleepText(6).startsWith('Menos')&&Care.sleepText(7.5).startsWith('Dentro')")
 # Bebidas, medidas e sintomas
 run('sip');send(drink=1,ml=200);test("state.diary[day()].water===200&&state.diary[day()].sips[0][2]===1")
 run('measure','pressure');send(v=80,v2=120);test("dlg.open&&!state.measures");send(v=121,v2=79);test("Care.measureText(state.measures[0])==='121 por 79 mmHg'")
 run('measure','weight');send(v='78,4');test("state.profile.health.weight===78.4&&Care.measures('weight').length===1")
 run('symptom');send(other='Dor no peito');t.wait_for_selector('a[href="tel:192"]');ev("dlg.close()")
 test("state.diary[day()].symptoms[0].name==='Dor no peito'")
 run('meal','');send(type=1,text='Arroz e feijão',kcal=520);test("state.diary[day()].meals.length===1&&Food.kcal(day())===520")
 run('meal',0);send(kcal=480);test("state.diary[day()].meals.length===1&&Food.kcal(day())===480")
 # Referência de calorias: conta conhecida, com proteção para quem não deve receber número
 test("Food.target({sex:1,age:30,height:180,activity:0,goal:0},80)===2300&&Food.target({sex:0,age:25,height:160,activity:0,goal:1},45)===1650-0*1||Food.target({sex:0,age:25,height:160,activity:0,goal:1},45)===Food.target({sex:0,age:25,height:160,activity:0,goal:0},45)")
 test("Food.target({sex:0,age:60,height:150,activity:0,goal:1},50)>=1300&&Food.target({sex:0,age:16,height:160,activity:0,goal:1},60)===null&&Food.target({sex:0,age:30,height:160,care:true},60)===null&&Food.lowest(170)===54")
 run('foodGoal');send(goal=1,sex=1,age=30,height=180,weight='85',activity=1);t.wait_for_selector('text=Cerca de');test("Food.target()>1800&&Food.target()<2500");ev("dlg.close()")
 run('foodGoal');send(aim=50);test("dlg.open&&Care.health().weightGoal===undefined");ev("dlg.close()")
 # Treinos entram no movimento do dia, sem contar duas vezes
 ev("state.diary[day()].move=10");run('quickWorkout');send(kind=0,fast=45);test("Care.movement(day())===55&&state.diary[day()].move===10")
 run('quickWorkout');send(kind=2,fast=30);t.wait_for_selector('.lastSet',state='attached');send(name='Agachamento',sets=3,reps=10,load='42,5')
 test("state.tasks.at(-1).sets[0].load===42.5&&Desk.modules[0].tool.progress(Desk.week(day())).minutes===75");ev("dlg.close()")
 # Ciclo: escondido até ligar; previsão pelos próprios registros
 test("!Care.health().cycle")
 ev("for(const n of [58,57,29,28,27])(state.diary[shift(day(),-n)]??={}).flow=2")
 test("Care.cycle().starts.length===2&&Care.cycle().length===29&&Care.cycle().next===shift(day(),0)")
 # Descobertas só com dados suficientes
 test("Care.discoveries().need>0")
 ev("for(let i=1;i<31;i++)state.diary[shift(day(),-i)]={sleep:i%2?8:5,mood:i%2?4:1}")
 test("Care.discoveries().need===0&&Care.discoveries().list[0].text.includes('7 horas')&&Care.discoveries().list[0].days>=30")
 # Consulta: preparar, registrar e marcar retorno
 ev("state.tasks.push({name:'Cardiologista',date:day(),time:'09:00',visit:'v1',agent:0,done:false})")
 run('visitSheet',ev("state.tasks.length-1"));send(place='Dra. Paula',ask='Trocar horário?',said='Manter',back=ev('shift(day(),30)'))
 test("state.tasks.at(-2).said==='Manter'&&state.tasks.at(-1).name==='Retorno · Cardiologista'&&state.tasks.at(-1).date===shift(day(),30)")
 run('vaccine','');send(name='Gripe',next=ev('shift(day(),365)'));test("state.vaccines.length===1&&state.tasks.filter(x=>x.vaccine).length===1")
 test("(r=>r.includes('Alergias: Dipirona')&&r.includes('Losartana')&&r.includes('121 por 79')&&r.includes('Dor no peito'))(Care.report())")
 # Saldo no fim do mês explica de onde vem
 ev("state.money=[{name:'A',amount:58272,date:day()},{name:'B',amount:75000,date:shift(day(),1)},{name:'C',amount:-74117,date:shift(day(),1)}];state.bills=[];date=day();Desk.open(1)")
 assert 'No fim do mês deve ficar' in t.inner_text('.workBanner')
 t.locator('.bannerLink').tap();assert '591,55' in t.inner_text('dialog .total');ev("dlg.close()")
 # Conversa: frases simples no aparelho, IA com autorização, cartões, editar e desfazer
 ev("dlg.open&&dlg.close();state.logs={};state.meds=[{id:'x',name:'Losartana',times:['08:00','20:00'],start:day()}];state.doses={};state.measures=[];state.diary={};state.menu=null;state.memory={notes:[],share:false};chat(0)")
 def say(text):ev("x=>send(x)",text)
 def last():return ev("LOG()[talk].at(-1).text")
 for text,want in(('pesei 78,4 kg','Peso · 78,4 kg'),('minha pressão deu 12 por 8','Pressão · 120 por 80 mmHg'),('glicose 98','Glicose · 98 mg/dL'),('tomei a losartana','Tomei Losartana das 08:00'),('me lembre de tomar vitamina D às 8h e 20h','Remédio · Vitamina D · 08:00, 20:00'),('almocei arroz, feijão e frango','Almoço · arroz, feijão e frango')):
  say(text);assert last()==want,(text,last())
  t.locator('[data-act=care-ok]').last.tap();assert last().startswith('Salvo'),last()
 test("Care.measures('weight')[0].v===78.4&&Care.measures('pressure')[0].v2===80&&state.doses[day()]['x 08:00']==='taken'&&state.meds.length===2&&state.diary[day()].meals[0].type===1")
 t.locator('[data-act=care-undo]').last.tap();test("!state.diary[day()]?.meals");t.locator('[data-act=care-no]').last.tap()
 say('estou com dor no peito');assert '192' in last()
 test("CareAI.read('estou com 30 reais')===null&&CareAI.read('quero emagrecer')===null&&CareAI.read('tomei 2 copos de água')===null")
 ev("user={id:'u'};flush=async()=>{};window.asked=[];askAI=async(...a)=>{asked.push(a);return {replies:[{agent:0,text:'Deixei pronto.'}],left:30,care:[{type:'refeicao',meal:0,text:'Pão com ovo',kcal:320},{type:'humor',value:4,text:'dormi bem'},{type:'peso',value:9999},{type:'nada'},{type:'cardapio',items:[{meal:1,text:'Arroz, feijão e peixe',kcal:600},{meal:3,text:'Omelete',kcal:350}]}]}};0")
 say('comi pão com ovo e estou bem');test("asked.length===0&&!!LOG()[0].at(-1).consent")
 t.locator('[data-act=care-yes]').last.tap();t.wait_for_function("asked.length===1&&LOG()[0].filter(m=>m.cact).length===3")
 test("asked[0][1]==='comi pão com ovo e estou bem'&&asked[0][4].some(x=>x.startsWith('Remédios: Losartana'))")
 t.locator('[data-act=care-all]').tap();test("Food.kcal(day())===320&&state.diary[day()].mood===3&&state.menu.items.length===2&&LOG()[0].filter(m=>m.cact).map(m=>m.agent+m.cact.type).join()==='2comprar'")
 t.locator('[data-act=care-see]').last.tap();t.locator('[data-act=menuEat]').first.tap();test("Food.kcal(day())===920&&state.menu.items[0].done")
 ev("dlg.open&&dlg.close();Care.own().food={care:true}");test("Food.kcal(day())===920&&!Food.numbers()&&CareAI.context(0)[0].startsWith('Não fale em calorias')&&CareAI.context(1).length===0")
 # Passagem de bastão: Lume cuida do horário e Nico do custo, só quando faz sentido
 ev("state.memory.healthChat=day();state.tasks=[{name:'Reunião',date:shift(day(),2),time:'10:00',done:false,agent:2}];state.bills=[];state.logs={};chat(0);LOG()[0]=CareAI.bubbles([{type:'consulta',text:'Dermatologista',date:shift(day(),2),time:'10:15'}]);messages()")
 t.locator('[data-act=care-ok]').tap();test("LOG()[0].slice(-2).map(m=>m.agent).join()==='2,1'&&LOG()[0].at(-2).text.includes('Reunião')")
 t.locator('[data-act=care-ok]').last.tap();send(amount='250,00');test("state.bills[0].amount===25000&&state.bills[0].id===state.tasks[1].visit&&state.bills[0].category==='Saúde'")
 ev("chat(0)");t.locator('[data-act=care-ok]').last.tap();send(time='15:00');test("state.tasks[1].time==='15:00'")
 test("CareAI.handoff({type:'consulta',text:'Doação de sangue',date:shift(day(),3),time:'09:00'}).length===0&&CareAI.handoff({type:'peso',value:80}).length===0")
 # Só assunto de saúde pede autorização nas outras conversas
 ev("delete state.memory.healthChat");test("CareAI.gate('por onde começar? quero dormir melhor e um lugar para comemorar',LOG()[6]??=[])===true");ev("chat(6);CareAI.gate('quero emagrecer',LOG()[6]??=[])");test("!!LOG()[6].at(-1).consent")
 ev("user=null;Care.own().food={sex:1,age:30,height:180,activity:1,goal:0};Care.own().weight=80")
 # Todas as telas e folhas cabem em telas pequenas, no claro e no escuro
 for w in(320,390):
  t.set_viewport_size({'width':w,'height':760})
  for dark in(False,True):
   ev("d=>{state.dark=d;state.profile.health.cycle=true}",dark)
   for tab in range(5):
    ev("n=>Desk.open(0,'pushState',day(),n)",tab);assert ev("document.documentElement.scrollWidth<=innerWidth"),(w,dark,tab)
   for act,v in(('careMore',0),('measureMenu',0),('med',''),('moodSheet',ev('day()')),('cycleSheet',0),('emergency',0),('emergencyEdit',0),('doctor',0),('daySheet',ev('day()')),('meal',''),('foodSheet',0),('foodGoal',0),('symptom',0),('quickWorkout',0),('breathe',0),('logSleep',0),('sip',0),('setupHealth',0)):
    ev("dlg.open&&dlg.close()");run(act,v);assert ev("dlg.open&&dlg.scrollWidth<=dlg.clientWidth+1"),(w,dark,act)
   ev("dlg.close()")
 assert not errors,errors
 print('OK · conversa, alimentação, remédios, humor, sono, medidas, sintomas, ciclo, descobertas, consultas, vacinas, treinos e saldo do fim do mês')
 b.close()
