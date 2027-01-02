"""Estudos: revisão, plano de prova, matérias, IA (respostas falsas), simulado, redação, conversa. public/ em localhost:3010. W=320 testa tela estreita."""
import os, re
from playwright.sync_api import sync_playwright
url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
EVIL = '<img src=x onerror=window.hack=1>"&'
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    ctx = b.new_context(timezone_id='America/Sao_Paulo', viewport={'width': int(os.getenv('W', 375)), 'height': 760}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t = ctx.new_page(); t.set_default_timeout(5000); errs = []; t.on('pageerror', lambda e: errs.append(str(e))); t.route('https://**/*', lambda r: r.abort())
    t.goto(url); ev = t.evaluate
    def test(x, why=None): assert ev(x), why or x
    def fits(): test("(()=>{const e=dlg.open?dlg:document.documentElement;return e.scrollWidth<=e.clientWidth+1})()", 'passa da largura: ' + ev("dlg.open?dlg.innerText.slice(0,80):'tela '+Desk.tab"))
    def run(a, v=''): ev("([a,v])=>{Desk.run(a,v)}", [a, v]); fits()
    def submit(): ev("dlg.querySelector('form').requestSubmit()")
    def text(x): test("dlg.innerText.includes(%r)" % x, 'faltou: ' + x + ' em ' + ev('dlg.innerText.slice(0,300)'))
    def open_(tab=0, extra=''): ev("()=>{if(dlg.open)dlg.close();" + extra + ";Desk.open(4,'replaceState',day()," + str(tab) + ")}"); fits()
    def grade(n): t.locator('.pFront').click(); t.locator('.pGrade button').nth(n).click()
    t.locator('.skipIntro').tap(); t.locator('[data-act="guest"]').last.tap()
    ev("()=>{state=fresh('Alex');state.setup={study:true};flush=async()=>{};save()}")
    for i in range(7): open_(i)
    test("Desk.modules[4].tabs.join()==='Hoje,Materiais,Cartões,Provas,Praticar,Matérias,Evolução'&&Desk.modules[4].tool.tab===4")
    for a in ['pipaCreate', 'pipaDoubt', 'pipaTeach', 'pipaEssay', 'pipaQuiz', 'pipaReading', 'pipaTimetable', 'pipaAsk']: run(a); text('Entre na sua conta')
    print('OK · vazio e sem conta')

    # Cartões antigos continuam de onde estavam; revisão em uma folha só
    open_(0, "state.cards=[{topic:'Bio',question:'P1',answer:'R1',next:shift(day(),-2),step:3},{topic:'Bio',question:'P2',answer:'R2',next:day(),step:0},{topic:'Bio',question:'P3',answer:'R3',next:shift(day(),9),step:4}]")
    test("Pipa.due().length===2&&Pipa.due()[0].question==='P1'"); run('reviewCard'); test("document.querySelector('.pFront strong').textContent==='P1'"); test("document.querySelectorAll('.pGrade button:disabled').length===4&&!$('#pUndo').offsetParent&&!$('#pWhy').offsetParent")
    grade(0); test("state.cards[0].next===day()&&state.cards[0].miss===1&&state.cards[0].s>0"); test("document.querySelector('.pFront strong').textContent==='P2'")
    grade(2); test("state.reviews[day()].join()==='1,0,1,0,1'"); test("document.querySelector('.pFront strong').textContent==='P1'", 'errado volta na mesma sessão')
    t.locator('#pUndo').click(); test("document.querySelector('.pFront strong').textContent==='P2'&&state.reviews[day()].join()==='1,0,0,0,0'&&!state.cards[1].s")
    grade(3); grade(2); text('Revisão concluída'); text('1 lembrado'); fits(); test("state.cards.every(c=>c.next>day())")
    t.locator('.pMiss button').nth(1).click(); test("state.cards[0].why===1"); t.locator('.pMiss button').nth(1).click(); test("state.cards[0].why===undefined"); t.locator('.pMiss button').nth(1).click()
    # A sincronização troca o objeto inteiro no meio da sessão
    open_(2, "state.cards[2].next=day()"); run('reviewCard'); ev("state=JSON.parse(JSON.stringify(state))"); grade(2); test("state.cards[2].last===day()")
    ev("dlg.close()"); run('reviewCard', 'extra'); before = ev("JSON.stringify(state.cards)"); grade(0); assert ev("JSON.stringify(state.cards)") == before, 'prática não mexe no agendamento'
    # Novos por dia
    open_(0, "state.cards=Array.from({length:40},(_,i)=>({question:'N'+i,answer:'x'+i,next:day(),step:0}));state.reviews={}"); test("Pipa.due().length===15"); ev("Inbox.open()"); ev("dlg.close()"); run('reviewCard', '3'); grade(2); grade(2); grade(2); test("Pipa.due().length===12")
    print('OK · revisão')

    # Trazer e levar
    open_(2, 'state.cards=[]'); run('cardImport'); t.fill('[name=list]', 'mitose\tduas células\nmeiose\tquatro células\nmitose\trepetida'); text('3 cartões encontrados'); t.fill('[name=topic]', EVIL); submit(); test("state.cards.length===2"); fits()
    test("Estudo.parse(Estudo.csv(state.cards)).length===2"); run('makeCard'); t.fill('[name=name]', 'Mitose'); t.fill('[name=answer]', 'x'); submit(); test("state.cards.length===2", 'pergunta repetida')
    t.fill('[name=name]', EVIL); submit(); test("state.cards.length===3"); cid = ev('state.cards[2].id'); run('cardOpen', cid); run('editCard', cid); submit(); test("state.cards[2].question===%r" % EVIL); open_(2); run('reviewCard'); ev("dlg.close()"); run('dropCard', cid); test("state.cards.length===2"); t.locator('#toast button').first.click(); test("state.cards.length===3")
    test('!window.hack')
    print('OK · cartões')

    # Prova: assuntos, dificuldade, plano, refazer
    open_(3, "state.cards=[];state.tasks=[]"); run('exam'); ex = ev('shift(day(),30)'); t.fill('[name=name]', 'P1 ' + EVIL); t.fill('[name=subject]', 'Cálculo'); ev("d=>{dlg.querySelector('[name=date]').value=d}", ex); t.fill('[name=minutes]', '60'); submit(); fits()
    t.fill('[name=list]', '1. Limites\n- Derivadas\nRegra da cadeia\nLimites\n' + EVIL); submit(); fits(); test("dlg.querySelectorAll('.pTopics button').length===4")
    days = ev("dlg.querySelector('#pPlanHero p').textContent"); t.locator('.pTopics button').first.click(); test("dlg.querySelector('.pTopics em').textContent==='Difícil'"); t.locator('.pTopics button').first.click(); t.locator('.pTopics button').first.click(); test("dlg.querySelector('.pTopics em').textContent==='Já sei'"); assert ev("dlg.querySelector('#pPlanHero p').textContent") != days
    t.locator('.pTopics button').first.click(); t.locator('#pStore').click(); fits(); test("state.tasks.filter(t=>t.exam).length===1&&state.tasks.length>4&&state.tasks.every(t=>t.exam||t.date<%r&&t.date>=day())" % ex)
    test("Pipa.examFor('calculo')===%r" % ex); eid = ev("state.tasks.find(t=>t.exam).examId"); run('examOpen', eid); t.locator('.pSeenList .pCheck').first.click(); test("dlg.querySelector('#pSeen').textContent.startsWith('1 de 4')"); t.locator('.pSeenList .pCheck').first.click(); test("dlg.querySelector('#pSeen').textContent.startsWith('0 de 4')"); t.locator('.pSeenList .pCheck').first.click()
    ev("()=>{const a=state.tasks.filter(t=>t.examId&&!t.exam&&!t.done);a[0].date=shift(day(),-3);a[1].date=shift(day(),-2);save()}"); open_(3); test("main.innerText.includes('2 dias ficaram para trás')")
    n = ev("state.tasks.filter(t=>t.done).length"); run('examReplan', eid); test("state.tasks.filter(t=>!t.done&&!t.exam).every(t=>t.date>=day())"); assert ev("state.tasks.filter(t=>t.done).length") == n
    test("!state.tasks.some(t=>!t.done&&t.subs?.some(s=>s.t==='Estudar Limites'))", 'assunto visto não volta como novo'); test("new Set(state.tasks.filter(t=>!t.exam&&!t.done).map(t=>t.date)).size===state.tasks.filter(t=>!t.exam&&!t.done).length")
    run('exam', eid); submit(); submit(); t.locator('#pStore').click(); test("state.tasks.filter(t=>t.exam).length===1", 'editar não duplica')
    open_(0); test("main.querySelector('.pNow')"); ev("()=>{state.tasks.push({name:'Prova · Antiga',exam:true,agent:4,date:shift(day(),-4),done:false});save()}"); open_(3); t.locator('[data-act=examDone]').first.click(); t.fill('[name=score]', '7,5'); submit(); test("state.tasks.at(-1).score===7.5&&state.tasks.at(-1).done")
    run('examDrop', eid); t.locator('[data-act=gestureYes]').click(); test("!state.tasks.some(t=>t.examId===%r&&!t.done)" % eid)
    # ENEM traz lista inicial
    run('exam'); t.fill('[name=name]', 'ENEM 2027'); ev("dlg.querySelector('[name=date]').value=shift(day(),300)"); submit(); t.locator('#pEnem').click(); submit(); test("dlg.querySelectorAll('.pTopics button').length>20"); fits(); t.locator('#pStore').click(); test("state.tasks.length<320")
    # Números fazem parte do assunto; concluir pela rotina vale ao editar; gravação que falha não deixa resto
    open_(3, 'state.tasks=[]'); run('exam'); t.fill('[name=name]', 'P2'); ev("dlg.querySelector('[name=date]').value=shift(day(),20)"); submit(); t.fill('[name=list]', '2ª Guerra Mundial\n3D e projeções\n1822: Independência\n1.2 Funções\n4) Logaritmo'); submit(); test("[...dlg.querySelectorAll('.pTopics span')].map(x=>x.textContent).join('|')==='2ª Guerra Mundial|3D e projeções|1822: Independência|Funções|Logaritmo'")
    ev("()=>{window.realSave=save;save=()=>false}"); [t.locator('#pStore').click() for _ in range(3)]; test('state.tasks.length===0', 'sem espaço, nada fica pela metade'); ev('()=>{save=realSave}'); t.locator('#pStore').click(); test('state.tasks.filter(t=>t.exam).length===1')
    ev("()=>{const t=state.tasks.find(t=>t.subs?.some(s=>s.t==='Estudar Logaritmo'));t.subs.forEach(s=>s.done=true);t.done=true;save()}"); run('exam', ev("state.tasks.find(t=>t.exam).examId")); submit(); submit(); t.locator('#pStore').click(); test("!state.tasks.some(t=>!t.done&&t.subs?.some(s=>s.t==='Estudar Logaritmo'))")
    run('exam'); t.fill('[name=name]', 'Já'); ev("dlg.querySelector('[name=date]').value=shift(day(),1)"); submit(); t.fill('[name=list]', 'Um'); submit(); test("!/revis|erros/.test(dlg.querySelector('#pPlanHero p').textContent)"); ev('dlg.close()')
    test('!window.hack'); print('OK · provas')

    # Matérias
    open_(5, "state.tasks=[];state.subjects=[];state.cards=[{topic:'Física',question:'a',answer:'b',next:day(),step:0}]"); run('subjectNew'); t.fill('[name=name]', 'Física'); t.fill('[name=pass]', '7'); t.fill('[name=classes]', '40'); submit(); test("state.subjects.length===1&&state.subjects[0].pass===7")
    run('gradeNew', 'Física'); t.fill('[name=name]', 'P1'); t.fill('[name=v]', '6'); submit(); run('gradeNew', 'Física'); t.fill('[name=name]', 'P2'); submit(); text('Precisa de 8'); fits()
    for _ in range(11): t.locator('.pStep button').last.click()
    test("state.subjects[0].missed===11"); text('Passou do limite de 10'); t.locator('.pStep button').first.click(); text('Você está no limite')
    run('slotNew', 'Física'); ev("()=>{dlg.querySelector('[name=w'+new Date().getDay()+']').checked=true}"); submit(); open_(0); test("main.innerText.includes('Aulas de hoje')"); t.locator('[data-act=classOff]').click(); test("state.subjects[0].missed===11&&state.subjects[0].off.length===1"); t.locator('[data-act=classOff]').click(); test("state.subjects[0].missed===10")
    run('subjectEdit', 'Física'); t.fill('[name=name]', EVIL); submit(); test("state.cards[0].topic===%r&&state.subjects.length===1" % EVIL); open_(5); t.locator('.pSub').first.click(); text('Faltas'); fits(); open_(6); open_(2); test('!window.hack')
    # Apagar aula ou avaliação tem volta; renomear alcança tudo; filtro antigo não prende a lista
    ev("()=>{state.subjects=[{id:'k',name:'Bio',pass:6,slots:[{d:1,from:'08:00'}],grades:[{id:'n',n:'P1',v:5.99,w:1},{id:'m',n:'P2',v:6,w:1}]}];state.questions=[{id:'q',topic:'Bio',q:'?',options:['a','b','c'],right:0}];state.cards=[{id:'c1',topic:'Bio',question:'a',answer:'b',next:day(),step:0,why:1}];save()}"); run('subject', 'Bio'); text('Média 5,99'); run('slotDrop', 'k|0'); test("!state.subjects[0].slots.length"); t.locator('#toast button').first.click(); test("state.subjects[0].slots.length===1"); run('gradeDrop', 'k|n'); t.locator('#toast button').first.click(); test("state.subjects[0].grades.length===2")
    open_(2); run('cardFilter', 'Bio'); run('subjectEdit', 'Bio'); t.fill('[name=name]', 'Biologia'); submit(); test("state.questions[0].topic==='Biologia'&&main.querySelectorAll('.pCards .workRow').length===1"); run('cardFilter', '?'); ev("()=>{delete state.cards[0].why;render(false)}"); test("main.querySelectorAll('.pCards .workRow').length===1")
    print('OK · matérias')

    # Sessão de estudo
    open_(0, "state.subjects=[];state.cards=[{id:'z',topic:'História',question:'Quem?',answer:'Eu',next:shift(day(),4),s:6,d:5,last:day()}];state.sessions=[]"); run('studyStart', ev("Pipa.session(25,'História')")); test("state.timer.study==='História'"); t.locator('#pPause').click(); test("state.timer.end===0"); t.locator('#pPause').click(); ev("state.timer.end-=12*60000"); t.locator('#pEnd').click(); test("state.sessions.at(-1).minutes===12&&state.sessions.at(-1).study==='História'&&!state.timer"); text('12 min'); t.locator('#pQuick').click(); test("document.querySelector('.pFront')"); ev('dlg.close()')
    run('studyStart', ev("Pipa.session(10,'História')")); ev("state.timer.end=Date.now()-1000"); t.wait_for_timeout(900); test("state.sessions.length===2&&state.sessions[1].study==='História'"); text('Sessão concluída'); ev('dlg.close()')
    open_(6); test("main.innerText.includes('22 min')"); run('studyLog'); t.fill('[name=topic]', 'História'); t.fill('[name=minutes]', '60'); submit(); test("Pipa.minutes(Pipa.last(7),'historia')===82")
    # Nome com código ou barra vertical, e prova que já passou
    open_(0, "state.timer=null;delete state.timer"); ev("n=>Desk.run('studyStart',Pipa.session(25,n))", EVIL); test('!window.hack'); ev("()=>{delete state.timer;dlg.close();Desk.run('studyStart',Pipa.session(25,'Física A|B'))}"); test("state.timer.study==='Física A|B'&&!state.timer.examId"); ev("()=>{delete state.timer;dlg.close()}")
    open_(0, "state.cards=[];state.tasks=[{name:'Prova · P1',exam:true,examId:'v',agent:4,subject:'Bio',date:shift(day(),-3),done:false,topics:[{t:'A',level:1}]},{name:'Estudar para P1',examId:'v',agent:4,date:shift(day(),-4),done:false,duration:30,subs:[{t:'Estudar A',done:false}]}]"); test("!main.innerText.includes('Estudar A')&&!/em -/.test(main.innerText)")
    run('examDone', 'v'); ev("state=JSON.parse(JSON.stringify(state))"); t.fill('[name=score]', '8'); t.fill('[name=weight]', '3'); submit(); test("state.tasks.length===1&&state.tasks[0].done&&state.tasks[0].score===8&&state.subjects.find(s=>s.name==='Bio').grades[0].w===3")
    run('examDone', 'v'); test("dlg.querySelector('[name=weight]').value==='3'"); t.fill('[name=score]', ''); submit(); test("state.tasks[0].score===undefined&&!state.subjects.find(s=>s.name==='Bio').grades.length")
    print('OK · tempo')

    # IA com respostas falsas
    ev("""()=>{user={id:'u1',email:'a@b.c'};window.sent=[];window.evil=%r;window.fail=0
     window.R={material:{titulo:'Divisão '+evil,materia:'Biologia',resumo:['Um '+evil,'Dois'],aviso:'',left:3,cartoes:[{q:'C1 '+evil,a:'A1',from:'trecho '+evil,page:2},{q:'C2',a:'A2',from:'',page:0}],questoes:[{q:'Q1 '+evil,options:['a'+evil,'b','c','d'],right:1,why:'porque '+evil,from:''}]},
      questoes:{questoes:[0,1,2].map(i=>({q:'Nova '+i,options:['a','b','c','d','e'],right:i,why:'pq'}))},duvida:{enunciado:evil,assunto:evil,materia:'Mat',pista:'pista '+evil,passos:[{t:evil,x:'x1'},{t:'',x:'x2'}],resposta:'42 '+evil,certeza:'baixa',erro:evil,cartao:{q:'ideia?',a:'sim'}},
      ensinar:{fala:evil,certo:['um'],faltou:[{t:'f'+evil,q:'fq?',a:'fa'}],confuso:[{said:evil,better:evil}],pergunta:evil},explicar:{simples:evil,exemplo:'e',gancho:''},leitura:{resumo:evil,passo:evil,pontos:[{titulo:evil,texto:evil},{titulo:'b',texto:'b'}]},
      redacao:{texto:'lido '+evil,linhas:20,five:[160,120,80,120,40].map(v=>({v,why:evil,next:evil})),plan:[['Agente',true],['Ação',false],['Meio',false],['Finalidade',true],['Detalhamento',false]],zero:'',trechos:[{before:evil,after:evil,why:evil}],forte:evil,proximo:evil,aviso:''},
      edital:{prova:'X',data:'',assuntos:[{t:'Tópico '+evil,s:''},{t:'Dois',s:''}],aviso:''},horario:{aulas:[{s:'Química',d:2,from:'08:00',to:'10:00',room:evil},{s:'Química',d:4,from:'08:00',to:'',room:''}],aviso:''},perguntar:{resposta:'r '+evil,achou:true,fontes:[1]}}
     call=async(path,o)=>{if(!path.includes('/estudos'))throw 500;sent.push(o.body);if(fail){const e=fail;fail=0;throw e}if(window.slow)await new Promise(r=>setTimeout(r,slow));return JSON.parse(JSON.stringify(R[o.body.mode]))}}""" % EVIL)
    open_(1, "state.cards=[];state.questions=[];state.memory={notes:[],share:false}"); run('pipaCreate'); text('Usar a IA nos estudos?'); test('sent.length===0'); t.locator('#pAllow').click(); test("state.memory.studyChat===day()"); text('De onde vem o assunto?'); fits()
    run('pipaFrom', 'texto'); t.fill('[name=text]', 'curto'); ev("dlg.querySelector('form').noValidate=true"); submit(); test('sent.length===0'); t.fill('[name=text]', 'A mitose é a divisão celular que gera duas células iguais entre si e à célula original.'); submit(); t.wait_for_selector('.pItem'); fits()
    test("sent[0].mode==='material'&&sent[0].cards===10&&sent[0].count===3&&sent[0].level==='Escola'"); text('Restam 3 pedidos'); test("$('#pKeep').textContent==='Guardar 2 cartões e 1 questão'"); t.locator('.pTick').nth(1).click(); test("$('#pKeep').textContent==='Guardar 1 cartão e 1 questão'")
    t.locator('.pEdit').first.click(); t.locator('.pItem textarea').nth(1).fill('Resposta corrigida'); t.locator('#pKeep').click(); test("state.cards.length===1&&state.cards[0].answer==='Resposta corrigida'&&state.cards[0].topic==='Biologia'&&state.questions.length===1&&state.digests.length===1"); fits()
    t.locator('#pFirst').click(); t.locator('.pFront').click(); t.locator('#pWhy').click(); t.wait_for_selector('.pExplain'); fits(); ev('dlg.close()')
    # Erro mantém o texto e permite repetir
    run('pipaFrom', 'tema'); t.fill('[name=name]', 'Tema'); ev('window.fail=503'); submit(); t.wait_for_selector('#pRetry'); text('ocupada'); t.locator('#pRetry').click(); test("dlg.querySelector('[name=name]').value==='Tema'")
    # Fechou antes da resposta: nada reabre sozinho
    ev('window.slow=300'); submit(); t.wait_for_timeout(60); ev('dlg.close()'); t.wait_for_timeout(500); test('!dlg.open'); ev('window.slow=0')
    # Fotos
    shot = ev("()=>{const c=document.createElement('canvas');c.width=600;c.height=800;c.getContext('2d').fillRect(0,0,600,800);return c.toDataURL('image/png').split(',')[1]}"); import base64; png = base64.b64decode(shot); one = {'name': 'a.png', 'mimeType': 'image/png', 'buffer': png}
    run('pipaFrom', 'foto'); t.set_input_files('#pPick', [one, one]); t.wait_for_selector('.pShots'); test("document.querySelectorAll('.pShots img').length===2"); fits(); t.locator('.pShots figure button').first.click(); test("document.querySelectorAll('.pShots img').length===1"); ev("$('#pGo').requestSubmit()"); t.wait_for_selector('.pItem'); test("sent.at(-1).images.length===1&&/^[A-Za-z0-9+/=]+$/.test(sent.at(-1).images[0])")
    print('OK · criar')
    # Dúvida: a resposta não aparece antes dos passos
    run('pipaDoubt'); t.fill('[name=text]', 'quanto é?'); submit(); t.wait_for_selector('.pHint1'); test("!dlg.innerText.includes('42')"); t.locator('#pNext').click(); test("!dlg.innerText.includes('42')"); t.locator('#pNext').click(); t.locator('#pNext').click(); text('42'); text('pouca certeza'); fits(); t.locator('#pCardIt').click(); test("state.cards.at(-1).question==='ideia?'")
    run('pipaDoubt'); t.fill('[name=text]', 'dúvida comprida'); ev('window.fail=503'); submit(); t.locator('#pRetry').click(); test("dlg.querySelector('[name=text]').value==='dúvida comprida'"); ev('dlg.close()')
    # Fechou durante a espera: o material pronto espera a conferência
    run('pipaFrom', 'tema'); t.fill('[name=name]', 'Atraso'); ev('window.slow=200'); submit(); t.wait_for_timeout(50); ev('dlg.close()'); t.wait_for_timeout(400); ev('window.slow=0'); test('!dlg.open'); open_(1); t.locator('[data-act=pipaWaiting]').click(); text('Confira e guarde'); ev('dlg.close()')
    run('pipaDoubt'); t.fill('[name=text]', 'de novo'); submit(); t.wait_for_selector('#pGot'); t.locator('#pGot').click(); text('42'); fits()
    run('pipaTeach', 'Biologia'); t.fill('[name=text]', 'a célula se divide em duas partes'); submit(); t.wait_for_selector('#pGaps'); text('1 de 2 ideias'); fits(); t.locator('#pGaps').click(); test("state.cards.at(-1).question==='fq?'"); test("sent.at(-1).lines.length>0")
    # Simulado: some e volta, e erro vira caderno
    run('pipaQuiz', '{"topic":"Biologia"}'); t.fill('[name=name]', 'Células'); submit(); t.wait_for_selector('.pOptions'); fits(); t.locator('.pOptions button').nth(3).click(); test("document.querySelectorAll('.pOptions .wrong').length===1&&document.querySelectorAll('.pOptions .right').length===1&&state.drill.picks.length===1"); ev('dlg.close()')
    open_(4); test("main.innerText.includes('Simulado aberto')"); run('drillGo'); text('2 de 3'); t.locator('.pOptions button').nth(1).click(); t.locator('#pGoOn').click(); t.locator('.pOptions button').nth(2).click(); t.locator('#pGoOn').click(); text('2 de 3'); text('67%'); fits(); test("state.quizzes.at(-1).correct===2&&!state.drill&&state.questions.find(q=>q.q==='Nova 0').no===1")
    k = ev('state.cards.length'); t.locator('[data-miss]').nth(2).click(); test("state.cards.length===%d&&state.cards.at(-1).why===2" % (k + 1)); t.locator('[data-miss]').nth(1).click(); test("state.cards.length===%d&&state.cards.at(-1).why===1" % (k + 1)); open_(2); run('pipaErrors'); test("main.querySelectorAll('.pCards .workRow').length===1"); open_(6); open_(4); run('quizInfo', '0'); fits(); run('quizBank'); ev('dlg.close()')
    ev("()=>{state.cards=[{question:'1',answer:'um',next:shift(day(),9),s:20,d:5,last:day()},{question:'2',answer:'dois',next:shift(day(),9),s:20,d:5,last:day()}];delete state.drill}"); run('quizSetup'); submit(); i = ev("state.drill.items[0].right"); t.locator('.pOptions button').nth(1 - i).click(); t.locator('#pGoOn').click(); i = ev("state.drill.items[1].right"); t.locator('.pOptions button').nth(i).click(); t.locator('#pGoOn').click(); test("state.cards.filter(c=>c.next===day()).length===1", 'errado no simulado volta hoje')
    ev('dlg.close()'); run('quizTrial'); [(t.locator('.pOptions button').first.click(), t.locator('#pGoOn').click()) for _ in range(3)]; text('sem salvar nota'); test('state.quizzes.length===2')
    print('OK · praticar')
    # Redação
    run('pipaEssay'); t.fill('[name=name]', 'Tema ' + EVIL); t.fill('[name=text]', 'palavra ' * 60); text('60 palavras'); text('zera'); submit(); t.wait_for_selector('.pEssay'); text('520'); text('Estimativa de treino'); fits(); test("state.essays.length===1&&state.essays[0].total===520"); t.locator('#pRedo').click(); test("dlg.querySelector('[name=text]').value.startsWith('palavra')")
    ev("R.redacao.zero='Fuga ao tema'"); submit(); t.wait_for_selector('.pWarn'); test("state.essays[1].total===0"); open_(4); run('essayList'); fits(); run('essayDrop', ev('state.essays[1].id')); test('state.essays.length===1')
    ev("()=>{R.redacao.zero='';window.slow=200}"); run('pipaEssay'); t.fill('[name=name]', 'Depois'); t.fill('[name=text]', 'texto ' * 60); submit(); t.wait_for_timeout(50); test("state.essayDraft.theme==='Depois'"); ev('dlg.close()'); t.wait_for_timeout(450); ev('window.slow=0'); test("state.essays.at(-1).theme==='Depois'&&!state.essayDraft&&!dlg.open")
    # Edital, grade e leitura
    run('exam'); t.fill('[name=name]', 'Concurso'); ev("dlg.querySelector('[name=date]').value=shift(day(),40)"); submit(); t.fill('[name=list]', 'Meu assunto'); t.locator('#pRead').click(); t.fill('[name=text]', 'Conteúdo programático: a, b, c'); submit(); t.wait_for_selector('[name=list]'); test("dlg.querySelector('[name=list]').value.split('\\n').length===3"); submit(); fits(); ev('dlg.close()')
    run('pipaTimetable'); t.set_input_files('#pPick', [one]); t.wait_for_selector('#pGo'); ev("$('#pGo').requestSubmit()"); t.wait_for_selector('#pKeepGrid'); t.locator('.pCheck').last.click(); t.locator('#pKeepGrid').click(); test("state.subjects.find(s=>s.name==='Química').slots.length===1"); run('pipaReading'); t.wait_for_selector('.pBigText'); fits(); test("sent.at(-1).lines.every(l=>!l.includes('Nova 0'))")
    # Perguntar ao material guardado neste aparelho
    ev("async()=>{await Library.add(new File(['A mitose tem quatro fases: prófase, metáfase, anáfase e telófase. '+'x '.repeat(40)],'bio.txt'))}"); open_(1); t.wait_for_timeout(300); test("main.innerText.includes('bio.txt')"); run('pipaAsk'); t.wait_for_selector('[name=name]'); t.fill('[name=name]', 'fases da mitose'); submit(); t.wait_for_selector('.pAnswer'); text('bio.txt'); fits(); test("sent.at(-1).passages[0].includes('metáfase')")
    did = ev("Library.list().then(l=>l[0].id)"); ev("id=>{Desk.run('pipaDoc',id)}", did); t.wait_for_selector('[name=cards]'); fits()
    test('!window.hack', 'texto da IA ou da pessoa virou código'); print('OK · redação, edital, grade e material')

    # Conversa
    open_(0, "state.subjects=[{id:'s',name:'História',pass:6}];state.tasks=[];state.sessions=[];state.cards=[]")
    def say(x): return ev("x=>PipaIA.read(x)?.map(m=>m.cact)||null", x)
    assert say('estudei 40 min de história')[0] | {} == {'type': 'estudo', 'value': 40, 'text': 'História', 'date': ev('day()'), 'agent': 4}
    assert say('ontem estudei história por 1h30')[0]['value'] == 90 and say('ontem estudei história por 1h30')[0]['date'] == ev('shift(day(),-1)')
    c = say('cria um cartão de história: quem foi Zumbi? líder de Palmares')[0]; assert c['q'] == 'Quem foi Zumbi?' and c['a'] == 'Líder de Palmares' and c['topic'] == 'História', c
    c = say('tenho prova de química orgânica amanhã às 10h')[0]; assert c['name'] == 'Química orgânica' and c['date'] == ev('shift(day(),1)') and c['time'] == '10:00', c
    c = say('tenho prova de história dia 20 e preciso revisar a era Vargas'); assert c and c[0]['name'] == 'História', c
    assert say('faltei na aula de história')[0]['name'] == 'História' and say('tirei 7,5 na prova de história')[0]['value'] == 7.5
    for x in ['quanto estudei essa semana?', 'faltei no trabalho', 'tirei uma foto', 'tirei 2 dias de folga', 'estudei muito', 'comprei uma prova', 'gastei 40 em história em quadrinhos', 'tirei 5 reais da carteira', 'tenho teste de covid amanhã', 'tenho avaliação da nutricionista amanhã às 10h',
              'tirei 8 horas de sono', 'tirei 7 de pressão', 'tirei 5 pontos da mão', 'minha filha tem prova de matemática amanhã', 'criar cartão de crédito: Nubank - vence dia 10', 'não estudei 30 min de história', 'não tenho prova de história amanhã', 'estudei 40 min de história e gastei 20 reais no almoço', 'estudei 2h de história, tomei dipirona 500 mg', 'tem prova do vestido sábado', 'o João tirei 5']: assert not say(x), (x, say(x))
    ev("chat(0)")
    for x in ['tenho teste de inglês amanhã', 'tirei 7 na prova de esforço', 'faltei na aula de yoga']: assert not say(x), ('Vivi', x, say(x))
    assert say('estudei 20 min de história')[0]['value'] == 20; ev('dlg.close()'); t.wait_for_timeout(200); test('talk===-1')
    year = ev("day().slice(0,4)")
    for x, k, v in [('prova de química dia 20', 'name', 'Química'), ('tenho prova dia 20 de matemática', 'name', 'Matemática'), ('vou fazer prova de física na sexta às 8h', 'time', '08:00'), ('tenho prova de matemática dia 20 de março', 'date', year + '-03-20'), ('tenho prova de inglês 15/08 às 14:30', 'time', '14:30'), ('estudei duas horas de química', 'value', 120), ('estudei 2 horas e meia de química', 'value', 150),
                    ('estudei 1,5h de química', 'value', 90), ('estudei matemática por uma hora', 'text', 'Matemática'), ('estudei 90 minutos de matemática hoje de manhã', 'text', 'Matemática'), ('tirei nota 8 em história', 'value', 8), ('faltei hoje em história', 'name', 'História'), ('estudei meia hora', 'value', 30), ('revisei história por 20 min', 'value', 20)]:
        c = say(x); assert c and c[0][k] == v, (x, k, v, c)
    ev("chat(4)"); fits(); test("dlg.querySelector('[data-act=pipaDoubt]')"); t.fill('.compose input', 'estudei 40 min de história'); ev("dlg.querySelector('.compose').requestSubmit()"); t.locator('[data-act=care-ok]').click(); test("state.sessions.at(-1).minutes===40"); t.locator('[data-act=care-undo]').click(); test("!state.sessions?.length")
    test("PipaIA.context(4).length>0&&PipaIA.context(0).length===0"); ev("delete state.memory.studyChat"); test("PipaIA.context(4).length===0")
    test('!window.hack'); assert not errs, errs; print('OK · conversa'); b.close()
print('Estudos: tudo certo em', os.getenv('W', 375), 'px')
