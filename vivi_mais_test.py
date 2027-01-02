"""Saúde, parte 2: pessoas, adiar, injeção, medidas próprias, gestação, contrações, treino guiado, código de barras e link do médico. public/ em localhost:3010."""
import json, os, re
from playwright.sync_api import sync_playwright
url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = b.new_context(timezone_id='America/Sao_Paulo', viewport={'width': int(os.getenv('W', 375)), 'height': 760}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t = ctx.new_page(); t.set_default_timeout(5000); errs = []; t.on('pageerror', lambda e: errs.append(str(e)))
    links, prod = {}, {'mode': 'ok'}
    def net(r):
        u = r.request.url
        if '/rpc/doctor_link_create' in u:
            d = r.request.post_data_json; i = '11111111-2222-4333-8444-%012d' % len(links); links[i] = d
            return r.fulfill(status=200, content_type='application/json', body=json.dumps(i))
        if '/rpc/doctor_link_list' in u: return r.fulfill(status=200, content_type='application/json', body=json.dumps([{'id': i, 'expires_at': '2030-01-01T10:00:00Z', 'views': 1} for i in links]))
        if '/rpc/doctor_link_revoke' in u: links.pop(r.request.post_data_json['p_id'], None); return r.fulfill(status=204, body='')
        if '/rpc/doctor_link_read' in u:
            i = r.request.post_data_json['p_id']
            return r.fulfill(status=200, content_type='application/json', body=json.dumps([{'cipher': links[i]['p_cipher'], 'expires_at': '2030-01-01T10:00:00Z'}] if i in links else []))
        if 'openfoodfacts' in u:
            if prod['mode'] == 'none': return r.fulfill(status=404, content_type='application/json', body='{"status":0}')
            return r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps({'status': 1, 'product': {'product_name': 'Iogurte <b>natural</b>', 'brands': 'Marca', 'quantity': '170 g', 'serving_quantity': '170', 'nutriments': {'energy-kcal_100g': 60, 'proteins_100g': 4, 'carbohydrates_100g': 5, 'fat_100g': 3}}}))
        r.abort()
    ctx.route('https://**/*', net)
    t.goto(url); ev = t.evaluate
    def test(x, why=None):
        assert ev(x), why or x
    def fits():
        test("(()=>{const e=dlg.open?dlg:document.documentElement;return e.scrollWidth<=e.clientWidth+1})()", 'passa da largura: ' + ev("dlg.open?dlg.innerText.slice(0,80):'tela'"))
    def run(a, v=''): ev("([a,v])=>{Desk.run(a,v)}", [a, v])
    def submit(): ev("dlg.querySelector('form').requestSubmit()")
    t.locator('.skipIntro').tap(); t.locator('[data-act="guest"]').last.tap()
    ev("()=>{state=fresh('Alex');state.setup={health:true};state.profile={health:{wake:'07:00',sleep:'23:00',goal:2000,card:{allergies:'dipirona'}}};flush=async()=>{};state.meds=[{id:'a',name:'Losartana',dose:'50 mg',times:['08:00'],start:shift(day(),-3)}];Desk.open(0,'replaceState',day(),1)}")
    # Pessoas
    run('personNew'); t.fill('[name=name]', 'Mãe'); submit(); test("state.careFor.length===1&&dlg.innerText.includes('Mãe')"); fits()
    t.locator('[data-act=personMed]').tap(); test("dlg.querySelector('[name=who]:checked').value===state.careFor[0].id")
    t.fill('[name=name]', 'Dipirona'); submit(); ev("dlg.querySelector('[name=time0]').value='00:05'"); submit()
    test("state.meds.at(-1).who===state.careFor[0].id"); t.wait_for_timeout(500); test("!/alergia/.test(dlg.open?dlg.innerText:'')", 'alergia minha não vale para a mãe')
    ev("dlg.open&&dlg.close()"); test("Care.mine().length===1&&!Care.report().includes('Dipirona')&&Care.dosesOn(day()).length===2")
    test("!CareAI.context(0).join().includes('Dipirona')")
    ev("state.memory={healthChat:day(),healthScope:2}"); test("CareAI.context(0).join().includes('Losartana')&&!CareAI.context(0).join().includes('Dipirona')")
    assert t.locator('.whoPick button').count() == 3; t.locator('.whoPick button').nth(2).tap(); test("!main.querySelector('.workGrid,main').innerText.includes('Losartana')"); fits()
    run('med', ''); ev("dlg.querySelector('[name=who][value=new]').click()"); test("!dlg.querySelector('.whoNew').hidden"); t.fill('[name=name]', 'Vermífugo'); t.fill('[name=whoName]', 'Thor'); submit(); submit(); test("state.careFor.length===2&&state.meds.at(-1).who===state.careFor[1].id")
    ev("dlg.open&&dlg.close()"); run('people'); fits(); run('pharmacist', ev('state.careFor[0].id')); test("dlg.innerText.includes('Remédios · Mãe')&&!dlg.innerText.includes('Losartana')&&!dlg.innerText.includes('dipirona')")
    run('personDrop', ev('state.careFor[1].id')); t.locator('[data-act=gestureYes]').tap(); test("state.careFor.length===1&&!state.meds.some(m=>m.name==='Vermífugo')")
    print('OK · pessoas')
    # Adiar
    ev("()=>{dlg.open&&dlg.close();state.meds[0].times=['00:01'];save();Desk.run('careWho','')}"); run('snoozeSheet', 'a|00:01'); fits()
    if t.locator('.snoozeGrid button').count():
        at = t.locator('.snoozeGrid button').first.get_attribute('data-v').split('|')[2]; t.locator('.snoozeGrid button').first.tap()
        test("Care.snoozed(day(),state.meds[0],'00:01')==='" + at + "'"); test("main.innerText.includes('adiado para " + at + "')")
        ev("Desk.select(0)"); test("!main.querySelector('.careNext').innerText.includes('Losartana')||main.querySelector('.careNext').innerText.includes('Adiada')", 'dose adiada não pede agora')
        run('dose', 'a|00:01|taken'); test("!state.snoozes&&state.doses[day()]['a 00:01']==='taken'")
    run('dose', 'a|00:01|'); ev("LOG()[0]=[]")
    test("/Adiar Losartana/.test(CareAI.read('adia a losartana 5 minutos')?.[0]?.text||'')||new Date().getHours()===23")
    test("!CareAI.read('me lembra de pagar a conta em 2 horas')")
    # Adiar nunca adianta: dose futura conta a partir do horário dela, e marcar outro dia não mexe no adiamento.
    ev("()=>{dlg.open&&dlg.close();state.meds.push({id:'f',name:'Noturno',times:['23:20'],start:shift(day(),-3)});save()}"); run('snoozeSheet', 'f|23:20')
    if ev("Care.clock()<'23:10'"):
        test("[...dlg.querySelectorAll('.snoozeGrid button')].every(b=>b.dataset.v.split('|')[2]>'23:20')&&dlg.querySelectorAll('.snoozeGrid button').length===3"); run('snoozeSet', 'f|23:20|23:10'); test("!state.snoozes")
        test("!CareAI.read('me lembra do noturno daqui a 1 hora')"); test("!CareAI.read('me lembra de comprar o remédio daqui a 2 horas')")
        run('snoozeSet', 'f|23:20|23:50'); ev("Care.mark(shift(day(),-1),'f','23:20','taken')"); test("Care.snoozed(day(),state.meds.at(-1),'23:20')==='23:50'")
    ev("()=>{delete state.snoozes;state.meds.pop();state.doses={};dlg.open&&dlg.close()}")
    # De quem é: foto, cartão do chat, nomes repetidos e consulta de quem saiu da lista.
    mae = ev('state.careFor[0].id')
    run('careWho', mae); run('med', ''); test("Care.photoWho()==='" + mae + "'"); ev("dlg.querySelector('[name=who][value=\"\"]').click()"); test("Care.photoWho()===''"); ev('dlg.close()'); run('careWho', '')
    test("Care.photoWho()===undefined&&CareAI.question({type:'remedio_novo',name:'X'}).key==='who'&&!!CareAI.ACTIONS.remedio_novo.stop({name:'X',times:['08:00']})")
    test("CareAI.describe({type:'remedio_novo',name:'X',times:['08:00'],who:'" + mae + "'}).startsWith('Mãe · ')")
    ev("who=>{state.meds.push({id:'l1',name:'Losartana 50',times:['00:02'],start:day()},{id:'l2',name:'Losartana 100',times:['00:03'],start:day()},{id:'l3',name:'Losartana',times:['00:04'],start:day(),who})}", mae)
    ev("state.meds[0].name='Outro'"); test("CareAI.describe({type:'remedio_tomado',name:'Losartana p',medId:'l3',time:'00:04'})===''", 'dois meus parecidos não caem no da Mãe')
    ev("()=>{state.meds=state.meds.filter(m=>!/^l[123]$/.test(m.id));state.meds[0].name='Losartana'}")
    ev("who=>{state.careFor.push({id:'zz',name:'<img src=x onerror=window.bad=1>'});state.tasks.push({name:'Cardio',date:shift(day(),2),time:'',agent:0,visit:'v1',who:'zz',ask:'Posso parar a varfarina?'});save();render(false)}", mae); run('careWho', 'zz'); run('personDrop', 'zz'); t.locator('[data-act=gestureYes]').tap(); t.wait_for_timeout(100)
    test("!window.bad&&!Care.report().includes('varfarina')&&state.tasks.find(t=>t.visit==='v1').who==='ex'"); ev("()=>{state.tasks=state.tasks.filter(t=>t.visit!=='v1');Desk.run('careWho','')}")
    print('OK · adiar')
    # Injeção
    ev("()=>{Object.assign(state.meds[0],{sites:['barriga','coxa'],name:'Insulina'});save();render(false)}"); run('dose', 'a|00:01|taken'); test("!state.doses?.[day()]?.['a 00:01']"); fits()
    test("dlg.querySelectorAll('.spotBody button').length===4"); first = ev("dlg.querySelector('.spotBody .on').dataset.spot")
    t.locator('.spotBody button:not(.on)').last.tap(); other = ev("dlg.querySelector('.spotBody .on').dataset.spot"); assert other != first
    t.locator('dialog .primary[data-act=dose]').tap(); test("state.doses[day()]['a 00:01']==='taken'&&state.meds[0].spots[0].s==='" + other + "'"); test("Care.nextSpot(state.meds[0])!=='" + other + "'&&Care.nextSpot(state.meds[0]).split('-')[0]!=='" + other.split('-')[0] + "'")
    run('dose', 'a|00:01|'); test("state.meds[0].spots.length===0"); run('dose', 'a|00:01|taken'); t.locator('dialog .link[data-act=dose]').tap(); test("state.doses[day()]['a 00:01']==='taken'&&!state.meds[0].spots.length")
    print('OK · injeção')
    # Medida própria
    run('kindNew'); t.fill('[name=name]', 'Peso'); submit(); test("!state.measureKinds"); t.fill('[name=name]', 'Quadril'); t.fill('[name=unit]', 'cm'); submit()
    t.wait_for_selector('[name=v]'); t.fill('[name=v]', '98,5' if False else '98.5'); submit(); test("state.measures.length===1&&Care.report().includes('Quadril: 98,5 cm')")
    ev("Desk.select(6)"); test("main.innerText.includes('98,5 cm')"); fits(); run('measureBack'); test("main.innerText.includes('Quadril')"); fits()
    key = ev("Object.keys(state.measureKinds)[0]"); run('kindDrop', key); t.locator('[data-act=gestureYes]').tap(); test("!state.measureKinds&&!state.measures.length")
    test("(()=>{state.measures=[{id:'z',kind:'sumiu',v:3,date:day(),time:'00:01'}];const s=Care.measureText(state.measures[0]);state.measures=[];return s==='3'})()")
    print('OK · medida própria')
    # Gestação
    ev("Desk.select(5)"); run('babyNew'); fits(); ev("dlg.querySelector('[name=by][value=week]').click()"); t.fill('[name=week]', '24'); t.fill('[name=extra]', '3'); submit()
    test("Care.baby().week===24&&Care.baby().extra===3&&Care.baby().tri===2"); test("main.innerText.includes('24 semanas')&&Desk.tab===5"); test("!Food.numbers()"); fits()
    test("Care.report().includes('Gestação: 24 semanas e 3 dias')&&CareAI.context(0)[0].includes('grávida')")
    test("main.innerText.includes('a partir da 28ª semana')&&!main.innerText.includes('a partir da 20ª')")
    run('babyShot', 'dtpa'); submit(); test("Care.health().baby.shots.dtpa===day()&&state.vaccines.at(-1).name==='dTpa'")
    run('symptom'); t.fill('[name=other]', 'Sangramento'); submit(); test("dlg.innerText.includes('pede atendimento')"); ev('dlg.close()')
    ev("ViviMais.pressure(142,88)"); test("dlg.innerText.includes('pressão alta na gestação')"); ev('dlg.close()')
    ev("()=>{const w=[];for(let i=4;i>0;i--)w.push({s:Date.now()-i*15e4,e:Date.now()-i*15e4+45000});Care.own().baby.waves=w}"); run('waves'); test("dlg.innerText.includes('Procure a maternidade agora')"); fits()
    ev("()=>{Care.own().baby.due=shift(day(),7)}"); run('waves'); test("dlg.innerText.includes('Está na hora de ir')"); t.locator('.waveBtn').tap(); test("dlg.querySelector('.waveBtn').classList.contains('on')"); t.locator('.waveBtn').tap(); test("Care.health().baby.waves.length===5&&!!Care.health().baby.waves[4].e")
    for s, ok in (('bebê mexe pouco', 1), ('vista turva', 1), ('bebê parado', 1), ('cansaço', 0)): test("ViviMais.warnBaby('%s',1,day())===%s" % (s, 'true' if ok else 'false')); ev("dlg.open&&dlg.close()")
    ev("()=>{LOG()[0]=CareAI.read('minha pressão deu 16 por 11');chat(0)}"); t.locator('[data-act=care-ok]').tap(); t.wait_for_timeout(700); test("dlg.innerText.includes('pressão alta na gestação')"); ev('dlg.close()')
    test("CareAI.context(0).slice(0,2).every(s=>s.length<200)&&CareAI.context(0)[1].endsWith('agora')")
    for w, tri in ((13, 1), (14, 2), (27, 2), (28, 3)): test("(()=>{Care.own().baby.due=shift(day(),280-%d*7);return Care.baby().tri===%d})()" % (w, tri))
    run('babyAlert'); fits(); run('babyEnd'); t.locator('[data-v=end]').tap(); test("!Care.health().baby&&Care.health().food.care===false")
    for bad in ("due:'2020-01-01'", "due:'xx'", "due:null"): test("(()=>{Care.own().baby={%s};const r=Care.baby()===null;delete Care.own().baby;return r})()" % bad)
    print('OK · gestação e contrações')
    # Treino guiado
    ev("()=>{state.tasks.push({agent:0,name:'Treino A',date:shift(day(),-7),time:'',duration:40,done:true,workout:true,strength:true,sets:[{name:'Agachamento',sets:2,reps:10,load:50},{name:'Supino',sets:1,reps:8,load:30}]},{agent:0,name:'Treino A',date:shift(day(),-2),time:'',duration:40,done:true,workout:true,strength:true,sets:[{name:'Agachamento',sets:2,reps:10,load:55}]});save();Desk.select(4)}")
    test("main.innerText.includes('Evolução de carga')&&main.innerText.includes('+5 kg')"); fits()
    run('liveStart', ev("state.tasks.length-2")); fits(); t.locator('[data-step="load|1"]').tap(); t.locator('[data-step="load|1"]').tap(); t.locator('[data-step="load|1"]').tap()
    test("state.live.sets[0].load===57.5"); t.locator('[data-do=set]').tap(); test("state.live.sets[0].done.length===1&&!!dlg.querySelector('.timer.rest')"); fits()
    ev('dlg.close()'); test("state.live.sets.length===2"); run('live'); test("!!dlg.querySelector('.timer.rest')"); t.locator('[data-do=go]').tap(); t.locator('[data-do=set]').tap(); test("state.live.i===1")
    ev("state=JSON.parse(JSON.stringify(state))")  # sincronização troca o estado com a folha aberta
    run('liveAdd'); t.fill('[name=ex]', 'Prancha'); submit(); test("state.live.sets.length===3&&!!dlg.querySelector('.liveBox')"); t.locator('[data-do=set]').tap(); test("state.live.i===2")
    ev("state=JSON.parse(JSON.stringify(state))")
    for _ in range(3): t.locator('[data-do=set]').tap()
    test("state.live.sets[2].done.length===3"); ev("state.live.last-=864e5")
    test("dlg.innerText.includes('Tudo feito')"); t.locator('[data-do=end]').tap(); test("!state.live&&state.tasks.at(-1).duration<=11&&state.tasks.at(-1).sets.length===3&&state.tasks.at(-1).sets[0].load===57.5&&dlg.innerText.includes('Recorde')"); fits()
    ev("dlg.close()"); run('loadSheet', 'Agachamento'); test("dlg.innerText.includes('57,5 kg')"); fits(); print('OK · treino guiado')
    # Código de barras
    ev("()=>{dlg.close();Care.own().food={};Desk.select(8)}"); fits(); run('scan', ''); fits(); t.fill('[name=code]', '7891000100100'); ev("dlg.querySelector('.scanType').requestSubmit()"); test("!!dlg.querySelector('.scanType')", 'dígito errado não busca')
    t.fill('[name=code]', '7891000100103'); ev("dlg.querySelector('.scanType').requestSubmit()"); t.wait_for_selector('#scanUse'); test("dlg.innerText.includes('102 kcal')&&dlg.innerText.includes('<b>natural</b>')"); fits()
    t.locator('[data-set="100"]').tap(); test("dlg.innerText.includes('60 kcal')"); t.locator('#scanUse').tap(); test("dlg.querySelector('[name=kcal]').value==='60'&&dlg.querySelector('[name=text]').value.includes('100 g')"); ev("dlg.querySelector('[name=time]').value='00:01'"); submit(); test("Food.meals(day()).at(-1).protein===4")
    prod['mode'] = 'none'; run('scan', ''); t.fill('[name=code]', '4006381333931'); ev("dlg.querySelector('.scanType').requestSubmit()"); t.wait_for_selector('text=Ainda não está na base'); fits()
    # O leitor de verdade, com um EAN-13 desenhado.
    ev("ViviMais.script('vendor/ean.js',()=>typeof UnyoEAN==='function')")
    got = ev("""()=>{const code='7891000100103',L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'][+code[0]]
      const inv=s=>[...s].map(c=>1-c).join(''),rev=s=>[...s].reverse().join('');let bits='101';for(let i=1;i<7;i++){const l=L[+code[i]];bits+=P[i-1]==='L'?l:rev(inv(l))}bits+='01010';for(let i=7;i<13;i++)bits+=inv(L[+code[i]]);bits+='101'
      const c=document.createElement('canvas');c.width=640;c.height=200;const x=c.getContext('2d');x.fillStyle='#ddd';x.fillRect(0,0,640,200);x.translate(320,100);x.rotate(.04);x.translate(-320,-100);x.fillStyle='#222';[...bits].forEach((b,i)=>{if(b==='1')x.fillRect(80+i*5,20,5,160)})
      const d=x.getImageData(0,0,640,200).data,g=new Uint8ClampedArray(640*200);for(let i=0,j=0;j<g.length;i+=4,j++)g[j]=d[i];return UnyoEAN(g,640,200)}""")
    assert got == '7891000100103', got
    print('OK · código de barras')
    # Link do médico: cifrado de ponta a ponta
    ev("()=>{dlg.close();user={id:'u'};session={access_token:'x',expires_at:4102444800}}"); run('doctor'); t.locator('[data-act=doctorLink]').tap(); fits(); submit(); t.wait_for_selector('.linkQr svg'); fits()
    assert len(links) == 1; sent = list(links.values())[0]; assert sent['p_hours'] == 24 and re.fullmatch(r'[A-Za-z0-9_-]{40,}', sent['p_cipher']); assert 'Insulina' not in json.dumps(links)
    ev("()=>{window.copied='';Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>{copied=s}},configurable:true});Object.defineProperty(navigator,'share',{value:undefined,configurable:true})}"); ev("ViviMais&&document.querySelector('#linkSend').click()"); t.wait_for_timeout(200); link = ev('copied')
    if not link: ev("navigator.share=undefined")
    m = ctx.new_page(); m.on('pageerror', lambda e: errs.append('medico ' + str(e))); m.goto(link); m.wait_for_selector('h2'); txt = m.inner_text('main'); assert 'Alex' in txt and 'Insulina' in txt, txt[:300]
    assert m.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    if os.getenv('SHOTS'): m.screenshot(path=os.environ['SHOTS'] + '/medico.png', full_page=True)
    m.goto('about:blank'); m.goto(link[:-4] + 'AAAA'); m.wait_for_selector('text=Link incompleto')
    links.clear(); m.goto('about:blank'); m.goto(link); m.wait_for_selector('text=não vale mais'); print('OK · link do médico')
    assert not errs, errs
    b.close()
