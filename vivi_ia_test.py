"""Vivi com IA (simulada): foto, exame, leitura do mês, consulta, teste de 14 dias, sintomas e remédios. public/ em localhost:3010."""
import base64, json, os, sys
from playwright.sync_api import sync_playwright
url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
shots = os.getenv('SHOTS')
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6oAAAAAElFTkSuQmCC')
answer, sent = {}, []

with sync_playwright() as p:
    b = p.webkit.launch() if os.getenv('WEBKIT') else p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    t = b.new_page(timezone_id='America/Sao_Paulo', viewport={'width': int(os.getenv('W', 375)), 'height': 760}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t.set_default_timeout(4000)
    t.clock.set_fixed_time('2026-12-28T12:30:00-03:00')
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))

    def net(r):
        u = r.request.url
        if '/functions/v1/saude' in u or '/functions/v1/assistente' in u:
            sent.append(json.loads(r.request.post_data))
            a = answer['now']
            return r.fulfill(status=a.get('status', 200), content_type='application/json', body=json.dumps(a['body']))
        r.abort()
    t.route('https://**/*', net)
    t.goto(url)
    ev = t.evaluate

    def test(code):
        t.wait_for_timeout(60)
        assert ev(code), (code, ev("dlg.open?dlg.innerText:document.querySelector('main').innerText")[:900], errors)
        assert not errors, errors
        assert ev("document.documentElement.scrollWidth<=innerWidth+1&&(!dlg.open||dlg.scrollWidth<=dlg.clientWidth+1)"), 'sobra lateral'

    def run(act, v=''): ev("([a,v])=>Desk.run(a,v)", [act, v])
    def shot(n):
        if shots: t.wait_for_timeout(350); t.screenshot(path=f'{shots}/{n}.png')
    def send(): ev("document.querySelector('#inside form').requestSubmit()")
    def photo(kind):
        run('carePhoto', kind)
        t.locator('#viviPick').set_input_files({'name': 'f.png', 'mimeType': 'image/png', 'buffer': PNG})
        t.wait_for_selector('.viviPhoto canvas')

    t.locator('.skipIntro').tap(); t.locator('[data-act="guest"]').last.tap()
    base = "state=fresh('Alex');state.setup={health:true};state.profile={health:{wake:'07:00',sleep:'23:00',goal:2000}};date=day();flush=async()=>{};Desk.open(0)"
    ev(base)
    # Sem conta: explica e não abre a câmera.
    run('carePhoto', ''); test("dlg.innerText.includes('Entre na sua conta')")
    ev("dlg.close();user={id:'u1',email:'a@b.c'};session={access_token:'x',expires_at:4102444800}")
    # Permissão uma vez, com fotos e 30 dias no texto.
    run('carePhoto', ''); test("dlg.innerText.includes('fotos')&&dlg.innerText.includes('30 dias')"); shot('permissao')
    t.locator('dialog [data-act=careConsent]').tap(); t.wait_for_selector('#viviPick', state='attached'); test("CareAI.wide()")
    print('OK · conta e permissão')

    # Prato
    answer['now'] = {'body': {'tipo': 'comida', 'legivel': True, 'fala': 'Vi arroz, feijão e frango.', 'labs': [], 'care': [{'type': 'refeicao', 'text': 'Arroz, feijão e frango', 'meal': 1, 'kcal': 620, 'protein': 42, 'carbs': 70, 'fat': 16}], 'left': 20}}
    photo('comida'); shot('foto_prato'); test("!document.querySelector('canvas.paint')")
    t.locator('#viviSend').tap(); t.wait_for_selector('[data-act="care-ok"]')
    test("dlg.innerText.includes('620')&&dlg.innerText.includes('proteína 42 g')"); shot('prato_conversa')
    assert sent[-1]['mode'] == 'foto' and len(sent[-1]['image']) > 50 and 'name' not in sent[-1]
    t.locator('[data-act="care-ok"]').tap()
    test("Food.meals(day())[0].protein===42&&Food.macros(day())[1].g===70")
    test("!JSON.stringify(state).includes('base64')")
    ev("dlg.close();Desk.select(8)"); test("document.querySelector('main').querySelector('.vMacros')?.innerText.includes('42 g')"); shot('alimentacao')
    run('meal', '2026-12-28|0'); test("document.querySelector('dialog [name=protein]').value==='42'")
    ev("document.querySelector('dialog [name=protein]').value='40'"); send(); test("Food.meals(day())[0].protein===40&&Food.meals(day())[0].fat===16")
    # Quem esconde números não os recebe nem por foto.
    ev("Care.own().food={hide:true}"); photo('comida'); t.locator('#viviSend').tap(); t.wait_for_selector('[data-act="care-ok"]')
    test("!dlg.innerText.slice(dlg.innerText.lastIndexOf('Foto enviada')).includes('620')"); assert sent[-1]['hide'] is True
    ev("delete Care.own().food;state.logs={};dlg.close()")
    print('OK · foto do prato')

    # Receita: intervalo, prazo e pergunta da primeira dose; pintura cobre dados.
    answer['now'] = {'body': {'tipo': 'receita', 'legivel': True, 'fala': 'Li um remédio.', 'labs': [], 'care': [{'type': 'remedio_novo', 'name': 'Amoxicilina', 'dose': '1 cápsula de 500 mg', 'every': 8, 'days': 7, 'how': 'depois de comer', 'times': []}, {'type': 'consulta', 'text': 'Hemograma', 'date': ''}]}}
    photo('receita'); box = t.locator('.viviPhoto canvas').bounding_box()
    before = ev("document.querySelector('.viviPhoto canvas').toDataURL()")
    t.mouse.move(box['x'] + 3, box['y'] + 3); t.mouse.down(); t.mouse.move(box['x'] + box['width'] - 3, box['y'] + 3); t.mouse.up()
    assert before != ev("document.querySelector('.viviPhoto canvas').toDataURL()"); shot('cobrir')
    t.locator('#viviSend').tap(); t.wait_for_selector('.careAsk'); shot('receita_conversa')
    test("dlg.innerText.includes('a cada 8 h')&&dlg.innerText.includes('por 7 dias')&&dlg.innerText.includes('Hemograma')")
    t.locator('[data-act="care-ok"]').first.tap(); test("!state.meds?.length")  # sem a hora, não confirma
    t.locator('.careAsk [data-act="care-type"]').tap(); t.fill('.compose input', '22h'); ev("document.querySelector('.compose').requestSubmit()"); test("dlg.innerText.includes('06:00, 14:00, 22:00')")
    t.locator('.bubble:has-text("Amoxicilina") [data-act="care-ok"]').tap()
    test("state.meds[0].times.join()==='06:00,14:00,22:00'&&state.meds[0].how==='depois de comer'")
    # 7 dias de 8 em 8 h são 21 doses, a primeira às 22:00 de hoje.
    test("Array.from({length:12},(_,i)=>Care.dosesOn(shift(day(),i)).length).join()==='1,3,3,3,3,3,3,2,0,0,0,0'&&Care.dosesOn(day())[0].time==='22:00'")
    ev("window.keep=JSON.stringify(state.meds);state.logs={};state.meds=[]")
    # Uma vez por semana nunca vira todo dia.
    for how, extra in (('1 vez por semana', {}), ('', {'everyDays': 7})):
        ev("dlg.open&&dlg.close();state.logs={};state.meds=[]")
        answer['now'] = {'body': {'tipo': 'receita', 'legivel': True, 'fala': 'Li.', 'labs': [], 'care': [{'type': 'remedio_novo', 'name': 'Metotrexato', 'dose': '4 comprimidos', 'how': how, 'times': ['08:00'], **extra}]}}
        photo('receita'); t.locator('#viviSend').tap(); t.wait_for_selector('[data-act="care-ok"]'); t.locator('[data-act="care-ok"]').tap(); t.wait_for_timeout(80)
        if extra: test("state.meds[0].every===7&&Array.from({length:14},(_,i)=>Care.dosesOn(shift(day(),i)).length).filter(Boolean).length===2")
        else:
            test("!state.meds.length"); t.locator('[data-act="care-edit"]').tap(); test("document.querySelector('dialog [name=name]').value==='Metotrexato'")
    ev("dlg.close();state.logs={};state.meds=JSON.parse(keep)")
    answer['now'] = {'body': {'tipo': 'pedido', 'legivel': True, 'fala': 'Li um pedido.', 'labs': [], 'care': [{'type': 'consulta', 'text': 'Hemograma', 'date': '2026-01-02'}]}}
    photo(''); t.locator('#viviSend').tap(); t.wait_for_selector('[data-act="care-ok"]')
    t.locator('[data-act="care-ok"]').last.tap(); test("dlg.querySelector('[name=name]')?.value==='Hemograma'"); send(); test("state.tasks.some(x=>x.visit&&x.name==='Hemograma')")
    print('OK · receita, pintura e pedido')

    # Falha da rede mantém a foto e oferece tentar de novo. Foto ilegível explica.
    answer['now'] = {'status': 503, 'body': {'error': 'gemini_ocupado'}}
    photo(''); t.locator('#viviSend').tap(); t.wait_for_selector('#viviRetry'); test("dlg.innerText.includes('ocupada')"); t.locator('#viviRetry').tap(); test("!!document.querySelector('.viviPhoto canvas')")
    answer['now'] = {'body': {'tipo': 'outro', 'legivel': False, 'fala': 'A foto está tremida.', 'care': [], 'labs': []}}
    t.locator('#viviSend').tap(); t.wait_for_selector('#viviRetry'); test("dlg.innerText.includes('tremida')")
    # Laudo sem data pede a data, confere e guarda só no aparelho.
    answer['now'] = {'body': {'tipo': 'exame', 'legivel': True, 'fala': 'Li dois.', 'data': '', 'care': [], 'labs': [{'name': 'Ferritina', 'value': 12, 'unit': 'ng/mL', 'low': 30, 'high': 300, 'sample': '', 'method': ''}, {'name': 'Glicose', 'value': 90, 'unit': 'mg/dL', 'low': 70, 'high': 99, 'sample': '', 'method': ''}]}}
    ev("dlg.close();Desk.select(7)"); shot('exames')
    photo('exame'); t.locator('#viviSend').tap(); t.wait_for_selector('#viviDate'); ev("document.querySelector('#viviDate [name=date]').value='2026-12-20'"); send()
    t.wait_for_selector('#labReview'); shot('conferir'); ev("document.querySelectorAll('#labReview input').forEach(x=>x.checked=true)"); send()
    t.wait_for_selector('.labHistory'); test("document.querySelectorAll('.labHistory').length===2&&!JSON.stringify(state).includes('Ferritina')")
    answer['now'] = {'body': {'oque': 'Mostra o ferro guardado.', 'leitura': 'Está abaixo da faixa do laudo.', 'influencia': ['Alimentação'], 'perguntas': ['Preciso repetir?'], 'left': 3}}
    ev("document.querySelector('.labHistory').open=true"); t.locator('[data-local-explain]').first.tap(); test("dlg.innerText.includes('Ferritina')&&!dlg.innerText.includes('Alex')")
    t.locator('#viviExplain').tap(); t.wait_for_selector('.viviAsk'); test("dlg.innerText.includes('Restam 3')"); shot('explicar')
    assert sent[-1]['mode'] == 'exame' and 'Alex' not in json.dumps(sent[-1])
    print('OK · laudo por foto e explicação')

    # Sintomas: data, edição, exclusão e associação com o sono.
    ev(base + ";state.memory={notes:[],share:false,healthChat:day(),healthScope:2}")
    run('symptom', ''); ev("document.querySelector('dialog [name=pick]').checked=true;document.querySelector('dialog [name=date]').value='2026-12-27'"); send()
    test("state.diary['2026-12-27'].symptoms[0].name==='Dor de cabeça'")
    run('symptom', '2026-12-27|0'); ev("document.querySelector('dialog [name=level][value=\"2\"]').checked=true"); shot('sintoma'); send(); test("state.diary['2026-12-27'].symptoms.length===1&&state.diary['2026-12-27'].symptoms[0].level===2")
    run('symptomDrop', '2026-12-27|0'); test("!state.diary['2026-12-27']")
    ev("for(let i=0;i<20;i++)state.diary[shift(day(),-i)]={sleep:i%2?5.5:8,mood:i%2?1:3,...(i%2?{symptoms:[{name:'Dor de cabeça',level:1}]}:{})}")
    test("Care.symptoms(30)[0].n===10&&Care.discoveries().list.some(x=>x.text.includes('Dor de cabeça apareceu em 100%'))")
    test("CareAI.context(0).some(x=>x.includes('Últimos 30 dias · sono'))")
    ev("state.memory.healthScope=1"); test("!CareAI.context(0).some(x=>x.includes('30 dias'))"); ev("state.memory.healthScope=2")
    # Guardar uma lembrança não amplia a permissão antiga.
    ev("state.memory.healthScope=1;memory()"); ev("document.querySelector('dialog [name=note]').value='teste'"); send(); test("!CareAI.wide()&&!!state.memory.healthChat")
    ev("dlg.close();state.memory.healthScope=2"); test("CareAI.wide()")
    # Mudar o horário não apaga o que já foi marcado, e a frequência sai em todo lugar.
    ev("state.meds=[{id:'q',name:'Sete',times:['21:00'],start:shift(day(),-29)}];state.doses={};for(let i=1;i<30;i++)state.doses[shift(day(),-i)]={'q 08:00':'taken'}"); test("Care.adherence(Array.from({length:30},(_,i)=>shift(day(),-i))).taken===29")
    ev("state.meds[0].days=[1];state.meds[0].name='<img src=x onerror=boom()>'"); test("Care.report().includes('21:00, seg')"); run('restock', 'q'); test("!dlg.querySelector('img')"); ev("dlg.close();state.meds=[];state.doses={}")
    for bad in ('Comer só 800 calorias', 'Parar a fluoxetina', 'Ficar 24h só com água', 'Cortar a metformina'):
        run('trialNew', ''); ev("v=>{document.querySelector('dialog [name=name]').value=v}", bad); send(); test("!state.trial")
    run('trialNew', ''); ev("document.querySelector('dialog [name=name]').value='Cortar a cafeína depois das 15h'"); send(); test("!!state.trial"); ev("delete state.trial")
    print('OK · sintomas, permissão e frequência')

    # Leitura do mês
    answer['now'] = {'body': {'resumo': 'Você dormiu pouco em metade dos dias.', 'pontos': [{'titulo': 'Sono e dor', 'texto': 'A dor apareceu em 10 de 20 dias.'}, {'titulo': 'Humor', 'texto': 'Foi melhor nos dias com 8 h.'}], 'passo': 'Deite 20 minutos mais cedo.', 'teste': {'nome': 'Desligar o celular às 22h', 'medida': 'sono'}, 'perguntas': ['A dor tem relação com o sono?'], 'left': 10}}
    ev("Desk.select(2)"); shot('evolucao'); run('healthRead', 0); test("!!document.querySelector('#viviGo')&&!document.querySelector('.careReport').textContent.includes('Alex')")
    t.locator('#viviGo').tap(); t.wait_for_selector('.viviStep'); test("state.healthRead.pontos.length===2"); shot('leitura')
    run('trialNew', 'sugerido'); test("document.querySelector('dialog [name=name]').value.includes('celular')&&document.querySelector('dialog [name=measure]').value==='1'"); send()
    test("state.trial.measure==='sleep'")
    run('trialMark', '2026-12-28'); test("state.trial.log[day()]===1"); ev("dlg.close();Desk.select(0)"); test("document.querySelector('main').innerText.includes('Teste, dia 1 de 14')"); shot('hoje')
    ev("state.trial.start=shift(day(),-5);for(let i=0;i<6;i++){state.trial.log[shift(day(),-i)]=1;state.diary[shift(day(),-i)].sleep=8}"); run('trialSheet'); test("dlg.innerText.includes('Parece ter melhorado')"); shot('teste')
    run('trialEnd'); test("!state.trial&&state.trials.length===1")
    run('trialNew', ''); ev("document.querySelector('dialog [name=name]').value='parar de tomar o remédio'"); send(); test("!state.trial")
    run('readToVisit'); ev("document.querySelector('dialog [name=name]').value='Neuro'"); send(); test("state.tasks.find(x=>x.name==='Neuro').ask.includes('dor tem relação')")
    print('OK · leitura e teste de 14 dias')

    # Consulta: perguntas entram sem repetir nem apagar o que já havia.
    answer['now'] = {'body': {'perguntas': ['Por que sinto dor?', 'Que exame ajuda?'], 'levar': ['Lista de remédios']}}
    run('visitSheet', 0); shot('consulta'); t.locator('[data-act=visitAsk]').tap(); t.wait_for_selector('dialog [name=q0]'); shot('perguntas'); send()
    test("state.tasks[0].ask.split('\\n').length===3")
    # Remédio em dias alternados e de 8 em 8 horas.
    run('med', ''); ev("document.querySelector('dialog [name=name]').value='Exemplo'"); send()
    ev("document.querySelector('dialog [name=gap][value=\"8\"]').click()"); test("[0,1,2].map(i=>document.querySelector('dialog [name=time'+i+']').value).join()==='08:00,16:00,00:00'"); shot('horarios')
    ev("document.querySelectorAll('dialog details').forEach(d=>d.open=true);document.querySelector('dialog [name=every]').value='2'"); send()
    test("state.meds[0].every===2&&state.meds[0].times.length===3&&Care.dosesOn(day()).length===3&&Care.dosesOn(shift(day(),1)).length===0&&Care.dosesOn(shift(day(),2)).length===3")
    ev("dlg.close();state.meds.push({id:'b',name:'Outro',times:['08:00'],start:day()});Desk.select(1)"); shot('remedios')
    run('medHistory'); test("dlg.innerText.includes('doses marcadas')"); run('pharmacist'); test("dlg.innerText.includes('a cada 2 dias')"); shot('farmaceutico')
    # Excluir guarda o histórico das doses já marcadas.
    ev("dlg.close();state.doses={[day()]:{['b 08:00']:'taken'}};Desk.run('medDrop','b')"); t.locator('[data-act=gestureYes]').tap()
    test("Care.meds().length===1&&Care.allMeds().length===2&&state.doses[day()]['b 08:00']==='taken'"); run('daySheet', '2026-12-28'); test("dlg.innerText.includes('Outro')")
    # PDF do resumo: a folha impressa repete a prévia.
    ev("void(window.print=()=>{window.sheet=document.querySelector('.printSheet').innerText;dispatchEvent(new Event('afterprint'))})")
    run('doctor'); ev("window.seen=dlg.querySelector('.careReport').textContent"); run('doctorPrint'); test("sheet.includes('Alex')&&sheet.toLowerCase().includes('remédios')&&!document.querySelector('.printSheet')")
    # Medidas novas e treino repetido.
    run('measure', 'oxygen'); ev("document.querySelector('dialog [name=v]').value='97'"); send(); test("Care.measures('oxygen')[0].v===97")
    ev("state.tasks.push({agent:0,name:'Musculação',date:shift(day(),-2),time:'',duration:45,done:true,workout:true,strength:true,sets:[{name:'Agachamento',sets:3,reps:10,load:60}]})")
    run('workoutSheet', ev("state.tasks.length-1")); t.locator('dialog [data-act=workoutAgain]').tap(); test("state.tasks.at(-1).date===day()&&state.tasks.at(-1).sets[0].load===60&&state.tasks.at(-1).sets!==state.tasks.at(-2).sets")
    t.locator('dialog [data-act=rest]').tap(); test("dlg.innerText.includes('Parar')"); shot('treino')
    ev("dlg.close()"); assert not errors, errors
    print('OK · consulta, remédios, PDF, medidas e treino')
