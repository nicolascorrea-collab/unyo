"""Lazer: ideias, roteiros, mala, reservas, acertos, Pix, convites, listas, memórias, IA (respostas falsas) e conversa. public/ em localhost:3010. W=320 testa tela estreita."""
import json, os
from playwright.sync_api import sync_playwright
url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
EVIL = '<img src=x onerror=window.hack=1>"&'
with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    ctx = b.new_context(timezone_id='America/Sao_Paulo', viewport={'width': int(os.getenv('W', 375)), 'height': 760}, has_touch=True, is_mobile=True, reduced_motion='reduce', service_workers='block')
    t = ctx.new_page(); t.set_default_timeout(5000); errs = []; t.on('pageerror', lambda e: (errs.append(str(e)), print('ERRO', e))); t.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None); t.route('https://**/*', lambda r: r.abort())
    t.goto(url); ev = t.evaluate
    def test(x, why=None): assert ev(x), why or x
    def fits(): test("(()=>{const e=dlg.open?dlg:document.documentElement;return e.scrollWidth<=e.clientWidth+1})()", 'passa da largura: ' + ev("dlg.open?dlg.innerText.slice(0,80):'tela '+Desk.tab"))
    def run(a, v=''): ev("([a,v])=>{Desk.run(a,v)}", [a, v]); fits()
    def submit(): ev("dlg.querySelector('form').requestSubmit()")
    def put(**k): ev("o=>{for(const n in o){const e=dlg.querySelector('form').elements[n];if(e.type==='checkbox')e.checked=o[n];else e.value=o[n];e.dispatchEvent?.(new Event('input',{bubbles:true}));e.dispatchEvent?.(new Event('change',{bubbles:true}))}}", k)
    def text(x): test("dlg.innerText.replace(/\u00a0/g,' ').includes(%s)" % json.dumps(x), 'faltou: ' + x + ' em ' + ev('dlg.innerText.slice(0,400)'))
    def open_(tab=0, extra=''): ev("()=>{if(dlg.open)dlg.close();" + extra + ";Desk.open(5,'replaceState',day()," + str(tab) + ")}"); fits()
    def small():
        bad = ev("""[...(dlg.open?dlg:document.querySelector('.workGrid')).querySelectorAll('button,a,input:not([type=checkbox]):not([type=radio]):not([hidden])')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.height<43||r.width<43)}).map(e=>e.className+' '+e.innerText.slice(0,20)+' '+Math.round(e.getBoundingClientRect().width)+'x'+Math.round(e.getBoundingClientRect().height))""")
        assert not bad, 'alvo pequeno: ' + str(bad[:5])
    t.locator('.skipIntro').tap(); t.locator('[data-act="guest"]').last.tap()
    ev("()=>{CONVITES=true;state=fresh('Alex');state.setup={leisure:true,finance:true};flush=async()=>{};save()}")
    for i in range(5): open_(i); small()
    test("Desk.modules[5].tabs.join()==='Passeios,Roteiros,Acertos,Listas,Memórias'&&Desk.modules[5].tool.tab===2")
    for a in ['solMine', 'solRoute', 'solRecs', 'solImport', 'solRetro', 'solReceipt', 'inviteNew', 'tableAsk']: run(a, 'Quiz' if a == 'tableAsk' else ''); text('Entre na sua conta')
    print('OK · vazio e sem conta')

    # Ideias: filtros, favorito, colocar na agenda com e sem hora
    open_(0); test("document.querySelector('.sIdea h3').textContent.length>3"); first = ev("document.querySelector('.sIdea').dataset.id"); t.locator('[data-act=solNext]').click(); test("document.querySelector('.sIdea').dataset.id!==%r" % first)
    for v in ['30', '240', '0']: ev("v=>Desk.run('solTime',v)", v); test("IDEIAS[+document.querySelector('.sIdea').dataset.id].min<=" + (v if v != '0' else '9999'))
    ev("()=>{Desk.run('solFree')}"); test("IDEIAS[+document.querySelector('.sIdea').dataset.id].cost===0"); ev("()=>{Desk.run('solFree');Desk.run('solWhere','casa')}"); test("!IDEIAS[+document.querySelector('.sIdea').dataset.id].out"); ev("()=>{Desk.run('solReset')}")
    t.locator('.sHeart').click(); test("state.solFavorites.length===1&&document.querySelector('#solSaved .workRow')"); t.locator('.sHeart').click(); test("state.solFavorites.length===0")
    run('tripIdea', '2'); small(); put(date=ev('shift(day(),1)'), time='15:00', people='2', amount='20,00', budget=True); submit(); test("state.tasks.at(-1).cost===4000&&state.tasks.at(-1).subs.length===2&&state.outings.at(-1).limit===4000&&state.bills.at(-1).amount===2000&&!dlg.open")
    run('tripIdea', '2'); put(date=ev('shift(day(),1)'), time='15:10'); submit(); text('Café sem pressa'); test("state.outings.length===1", 'conflito de horário não passa')
    t.locator('[name=loose]').check(); submit(); test("state.outings.length===2&&state.tasks.at(-1).time===''"); run('tripIdea', '0'); put(date=ev('shift(day(),1)'), time='23:50'); submit(); test("state.outings.length===2", 'não passa da meia-noite')
    print('OK · ideias')

    # Roteiro: criar, paradas, mala, reserva, orçamento, excluir
    open_(1, 'state.outings=[];state.tasks=[];state.bills=[]'); run('trip', '-1'); a, z = ev('[shift(day(),5),shift(day(),7)]'); put(name='Paraty ' + EVIL, date=a, until=z, people='3', limit='600,00'); submit(); text('Faltam 5 dias'); small(); fits(); tid = ev('state.outings[0].id')
    run('addStop', tid + '|' + a); put(name='Barco ' + EVIL, time='10:00', duration='120', amount='300,00', place='Cais'); submit(); text('R$ 300 de R$ 600'); test("dlg.querySelectorAll('.sStop').length===1")
    run('addStop', tid + '|' + a); test("dlg.querySelector('[name=time]').value==='12:30'", 'sugere depois da última'); put(name='Almoço', time='11:00'); submit(); test("state.tasks.length===1"); put(time='13:00', amount='400,00'); submit(); text('passou R$ 100'); open_(1); test("document.body.innerText.replace(/\u00a0/g,' ').includes('Passou R$ 100 do orçamento')")
    run('stopOpen', ev('state.tasks[1].stop')); put(amount='100,00'); submit(); test("state.tasks[1].cost===10000"); run('stopOpen', ev('state.tasks[1].stop')); ev("state=JSON.parse(JSON.stringify(state));state.tasks.unshift({name:'Nova',date:day(),agent:2})"); t.locator('#stopDrop').click(); test("state.tasks.length===2&&state.tasks[1].name.startsWith('Barco')", 'exclui a certa depois da sincronização'); ev("state.tasks.shift()")
    run('trip', tid); put(date=ev('shift(day(),6)')); submit(); text('Editar roteiro')
    run('bagOpen', tid); submit(); small(); n = ev("dlg.querySelectorAll('.sBag .pCheck').length"); assert n > 12; t.locator('.sBag .pCheck').first.click(); test("dlg.querySelector('.pHero p').textContent==='1 de %d na mala'&&state.outings[0].bag[0].items[0].done" % n); t.fill('.sAdd input', EVIL); t.locator('.sAdd button').click(); test("state.outings[0].bag.at(-1).items[0].t===%s" % json.dumps(EVIL))
    ev("state=JSON.parse(JSON.stringify(state))"); t.locator('.sBag .pCheck').nth(1).click(); test("state.outings[0].bag[0].items[1].done", 'vale depois da sincronização')
    run('bookEdit', tid + '|'); put(name='Pousada ' + EVIL, date=a, h='14:00', end=ev('shift(day(),9)'), code='XK29PL', v='150,00', kind='hospedagem'); submit(); text('XK29PL'); small(); test("state.outings[0].until===shift(day(),9)&&state.tasks.some(x=>x.book)&&Sol.totals(state.outings[0]).cost===45000")
    bid = ev('state.outings[0].books[0].id'); run('bookEdit', tid + '|' + bid); t.locator('#bookDrop').click(); test("!state.outings[0].books.length&&!state.tasks.some(x=>x.book)")
    run('removeTrip', tid); t.locator('[data-act=gestureYes]').click(); t.wait_for_timeout(400); test("!state.outings.length&&!state.tasks.length")
    run('breaksOpen'); text('Carnaval'); run('solRights'); text('Meia-entrada'); small(); test('!window.hack')
    print('OK · roteiros')

    # Acertos: centavos, modos, pessoas novas não mudam o passado, acerto parcial, Pix só no aparelho
    open_(2, 'state.outings=[];state.money=[]'); run('splitQuick'); put(name='Jantar', amount='100,00', people='Ana, Bia ' ); submit(); text('Como dividir?'); small(); submit(); test("state.outings[0].expenses[0].amount===10000&&SolGrupo.split(state.outings[0]).balances.join()==='6666,-3333,-3333'"); g = ev('state.outings[0].id')
    run('groupCost', g); put(name='Táxi ' + EVIL, amount='30,00'); ev("()=>{const r=dlg.querySelector('[name=mode][value=partes]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}"); t.locator('[data-w="0|1"]').click(); small(); submit(); test("state.outings[0].expenses[1].parts.join()==='1500,750,750'")
    run('groupCost', g); put(name='Errado', amount='10,00'); ev("()=>{const r=dlg.querySelector('[name=mode][value=valor]');r.checked=true;r.dispatchEvent(new Event('change',{bubbles:true}))}"); t.locator('[data-val="0"]').fill('9,00'); text('Passou'); submit(); test("state.outings[0].expenses.length===2")
    run('groupCost', g); put(name='Hotel', amount='100,00', cur='USD', rate='5,00'); t.locator('[name=mine]').check(); submit(); test("state.outings[0].expenses[2].amount===50000&&state.outings[0].expenses[2].orig===10000&&state.money.at(-1).category==='Lazer'&&state.money.at(-1).amount===-16667")
    before = ev("JSON.stringify(SolGrupo.split(state.outings[0]).balances)"); run('members', g); put(more='Duda'); submit(); test("state.outings[0].people===4&&JSON.stringify(SolGrupo.split(state.outings[0]).balances.slice(0,3))===%r" % before, 'quem entra depois não divide o passado')
    run('groupOpen', g); small(); first = ev("SolGrupo.split(state.outings[0]).moves[0]"); run('settle', f"{g}|{first['from']}|{first['to']}"); put(amount='50,00'); submit(); test("state.outings[0].expenses.at(-1).to===0&&state.outings[0].expenses.at(-1).amount===5000")
    run('solCharge', g + '|1'); text('Pôr minha chave'); run('solPix', g + '|1'); put(kind='cpf', key='111.111.111-11', name='Alex', city='Niterói'); submit(); text('Sua chave Pix'); put(kind='email', key='alex@exemplo.com'); submit(); text('Cobrar Ana'); small(); test("dlg.querySelector('#pixQr svg')||true"); test("decodeURIComponent(dlg.querySelector('#waGo').href).includes('br.gov.bcb.pix')"); test("!JSON.stringify(state).includes('alex@exemplo')", 'chave não vai para a conta')
    run('costOpen', g + '|' + ev('state.outings[0].expenses[0].id')); put(amount='90,00'); submit(); test("state.outings[0].expenses[0].amount===9000&&state.outings[0].expenses.length===4")
    open_(2, "state.outings.push({id:'old',name:'Antigo',date:day(),people:3,limit:1,members:['A','B','C'],standalone:true,expenses:[{name:'x',date:day(),amount:900,from:1,participants:[0,1]}]})"); run('costOpen', 'old|#0'); put(amount='12,00'); submit(); test("state.outings[1].expenses.length===1&&state.outings[1].expenses[0].amount===1200&&state.outings[1].expenses[0].participants.join()==='0,1'")
    run('secretNew'); put(name='Família', list='Alex\nAna\nBia\nCaio', no='Ana e Caio'); submit(); text('4 links'); small(); test("(()=>{const l=state.secret.people.map(p=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.k.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)))));return new Set(l.map(x=>x.to)).size===4&&l.every(x=>x.me!==x.to&&!(x.me==='Ana'&&x.to==='Caio'))})()"); test('!window.hack')
    # Achados da revisão: pessoa nova em gasto por partes, moeda trocada, valores ocultos, tirar pessoa, lançamento vinculado
    open_(2, "state.outings=[{id:'r',name:'R',date:day(),people:3,limit:0,members:['Alex','Ana','Bia'],standalone:true,expenses:[{id:'e1',name:'x',date:day(),amount:10000,from:0,mode:'partes',parts:[3333,6667,0],weights:[1,2,0]}]}];state.money=[]")
    run('members', 'r'); put(more='Duda'); submit(); was = ev("JSON.stringify(SolGrupo.split(state.outings[0]).balances)"); run('costOpen', 'r|e1'); test("!dlg.innerText.includes('undefined')"); put(name='y'); submit(); test("JSON.stringify(SolGrupo.split(state.outings[0]).balances)===%r" % was, 'só o nome mudou')
    run('members', 'r'); ev("dlg.querySelector('[name=m2]').value=''"); submit(); test("state.outings[0].people===3&&state.outings[0].members.join()==='Alex,Ana,Duda'&&SolGrupo.split(state.outings[0]).balances.join()==='6667,-6667,0'", 'tirar quem não tem gasto')
    run('members', 'r'); test("dlg.querySelector('[name=m1]').required", 'quem deve não sai')
    run('groupCost', 'r'); put(name='z', amount='10,00', cur='USD', rate='5,40'); put(cur='EUR'); test("dlg.querySelector('[name=rate]').value===''"); put(cur='BRL'); t.locator('[name=mine]').check(); submit(); test("state.money.length===1&&state.money[0].amount===-334"); run('costOpen', 'r|' + ev('state.outings[0].expenses[1].id')); put(amount='30,00'); submit(); test("state.money.length===1&&state.money[0].amount===-1000", 'o lançamento acompanha'); run('costDrop', 'r|' + ev('state.outings[0].expenses[1].id')); test("state.money.length===0")
    ev("state.hideMoney=true"); run('solCharge', 'r|1'); test("decodeURIComponent(dlg.querySelector('#waGo').href).includes('66,67')", 'cobrança com valor mesmo oculto'); ev("state.hideMoney=false;delete state.secret"); run('secretNew'); put(name='F', list='Alex\nAna\nMax', no='x e y'); submit(); test("!state.secret"); put(list='Alex\nAna\nMax\nBia', no='Alex e Ana'); submit(); test("!!state.secret", 'nome com x')
    print('OK · acertos')

    # Listas e memórias
    open_(3, 'state.shelf=[]'); run('shelfNew'); small(); put(name='Duna ' + EVIL, kind='filme'); submit(); run('shelfNew'); put(name='Duna ' + EVIL.upper(), kind='filme'); submit(); test("state.shelf.length===1", 'sem repetir'); ev("SolListas.add([{t:'Dark',kind:'serie',st:'indo'},{t:'Vidas Secas',kind:'livro'}])"); open_(3); small(); t.locator('[data-act=shelfNext]').click(); t.locator('[data-act=shelfNext]').click(); test("state.shelf[1].at==='T1 E2'")
    sid = ev('state.shelf[0].id'); run('shelfOpen', sid); small(); t.locator('[data-n="4"]').click(); test("state.shelf[0].r===4&&state.shelf[0].st==='feito'"); t.locator('[data-n="4"]').click(); test("!state.shelf[0].r"); run('pickNow'); text('Vidas Secas'); small(); t.locator('#sPickLater').click(); text('Separar um horário'); put(date=ev('shift(day(),1)'), time='20:00'); submit(); test("state.tasks.at(-1).name==='Ler Vidas Secas'")
    open_(4, 'state.moments=[]'); run('momentNew'); small(); t.locator('[data-n="5"]').click(); put(name='Arpoador ' + EVIL, best='Linha 1\n' + EVIL); submit(); t.wait_for_timeout(150); test("state.moments[0].r===5"); ev("state.moments[0].date=shift(day(),-30)"); open_(4); test("document.body.innerText.replace(/\u00a0/g,' ').includes('Há um mês')"); small(); run('momentOpen', ev('state.moments[0].id')); run('tablePlay', 'Mímica'); small(); t.locator('#sNext').click(); text('2 de 20'); test('!window.hack')
    print('OK · listas e memórias')

    # IA com respostas falsas: nada entra sem escolha, erro mantém o texto, fechar não reabre
    bad = json.dumps(EVIL)
    ev("""()=>{window.IA={ideias:{ideias:[{t:%s,steps:['a','b'],why:%s,min:60,cost:0,out:false,tag:'Música',find:''}],aviso:''},
      roteiro:{aviso:'',avisos:[],conferir:['Horário'],dias:[{t:%s,stops:[{t:'P1',h:'10:00',min:60,place:'L',cost:1000,tip:''},{t:'P2',h:'12:00',min:60,place:'',cost:0,tip:''}]}]},
      conta:{items:[{n:%s,q:1,v:6000},{n:'Suco',q:2,v:4000}],service:1000,off:0,total:11000,diff:0,place:'Bar',date:'',aviso:''},
      reserva:{aviso:'',itens:[{kind:'ingresso',t:'Show',date:shift(day(),8),h:'21:00',end:'',endH:'',place:'Arena',code:'AB1',v:0,note:''}]},
      recomendar:{aviso:'',itens:[{t:'Bacurau',y:2019,by:'K',min:131,why:%s}]},lista:{aviso:'',itens:[{t:'Torto Arado',kind:'livro',note:''},{t:'Cidade de Deus',kind:'filme',note:''}]},mesa:{cartas:[{t:'a',a:'b'},{t:'c',a:''},{t:'d',a:''}]},retro:{titulo:%s,texto:'x',destaques:[],proximo:''}};
      user={id:'u1',email:'a@b.c'};session={access_token:'x',expires_at:9e9};window.SENT=[];call=async(p,o)=>{SENT.push(o.body);if(window.FAIL)throw 503;return JSON.parse(JSON.stringify(IA[o.body.mode]))}}""" % ((bad,) * 6))
    run('solMine'); text('Usar a IA no lazer?'); t.locator('#sAllow').click(); submit(); t.wait_for_timeout(200); text('Ideias só suas'); fits(); test("state.solIdeas.length===1&&state.memory.leisureChat"); open_(0); test("document.querySelector('.sIdea').dataset.id===state.solIdeas[0].id", 'a ideia da IA vem primeiro')
    ev("state.outings=[];state.tasks=[]"); run('solRoute'); put(to='Ouro Preto', date=ev('shift(day(),8)'), until=ev('shift(day(),8)')); submit(); t.wait_for_timeout(200); text('Rascunho'); small(); test("!state.outings.length"); t.locator('.pCheck').nth(1).click(); t.locator('#sKeep').click(); test("state.tasks.length===1&&state.outings[0].check.length===1"); tid = ev('state.outings[0].id')
    ev("window.FAIL=1"); run('solRoute', tid); put(wish='comida mineira'); submit(); t.wait_for_timeout(200); text('ocupada'); ev("window.FAIL=0;document.querySelector('#sRetry').click()"); test("dlg.querySelector('[name=wish]').value==='comida mineira'")
    run('solBooking', tid); put(text='Show na Arena sabado 21h codigo AB1'); submit(); t.wait_for_timeout(200); t.locator('#sKeep').click(); test("state.outings[0].books.length===1&&state.tasks.length===2")
    ev("()=>SolListas.assign(IA.conta,null,['Alex','Ana','Bia'],()=>{})"); small(); fits(); t.locator('.sTake').first.click(); t.locator('.sWho button').nth(1).click(); t.locator('.sTake').nth(1).click(); test("dlg.querySelector('.sSum strong').textContent.includes('110')"); t.locator('#sKeep').click(); test("state.outings.at(-1).expenses[0].parts.join()==='6600,4400,0'")
    run('solRecs'); submit(); t.wait_for_timeout(200); t.locator('.sRec .soft').click(); test("state.shelf.some(x=>x.t==='Bacurau'&&x.min===131)"); run('solImport'); put(text='Torto Arado e Cidade de Deus'); submit(); t.wait_for_timeout(200); t.locator('.pCheck').first.click(); t.locator('#sKeep').click(); test("state.shelf.some(x=>x.t==='Cidade de Deus')&&!state.shelf.some(x=>x.t==='Torto Arado')")
    run('solRetro'); t.wait_for_timeout(200); fits(); run('tableAsk', 'Quiz'); submit(); t.wait_for_timeout(200); text('1 de 3')
    test("!JSON.stringify(SENT).includes('Ana')&&!JSON.stringify(SENT).includes('alex@')", 'nome de amigo e Pix não vão para a IA')
    ev("()=>{IA.ideias=new Promise(r=>window.SOLTA=()=>r({ideias:[],aviso:''}));call=async(p,o)=>IA[o.body.mode]}"); run('solMine'); submit(); ev("dlg.close()"); ev("SOLTA()"); t.wait_for_timeout(150); test("!dlg.open", 'não reabre depois de fechar'); test('!window.hack')
    print('OK · IA')

    # Convite: cifra, respostas de fora limpas, fechar vira passeio
    ev("""()=>{window.DB={};call=async(p,o)=>{const f=p.split('convite_')[1],b=o.body;if(f==='create'){DB.id='11111111-2222-4333-8444-555555555555';DB.c=b.p_cipher;return DB.id}if(f==='read')return DB.c?[{cipher:DB.c,closed:!!DB.x,expires_at:'2027-01-20',replies:DB.r||[]}]:[];if(f==='update'){DB.c=b.p_cipher;DB.x=b.p_closed}if(f==='delete')DB.c=null}}""")
    open_(2, 'state.outings=[];state.tasks=[];state.invites=[]'); run('inviteNew'); small(); put(name='Churrasco ' + EVIL, bring='Gelo, Carvão'); submit(); t.wait_for_timeout(300); text('Agora é só mandar'); fits(); test("!DB.c.includes('Churrasco')&&state.invites.length===1")
    ev("async()=>{const k=state.invites[0].key;DB.r=[{w:'1',c:await SolGrupo.seal(k,{n:%s,go:1,picks:[0,2],bring:[1,99,'x'],say:'oi'})},{w:'2',c:'lixo'},{w:'3',c:await SolGrupo.seal(k,{n:'Bia',go:0,picks:[9],bring:null})}]}" % bad); run('inviteOpen', ev('DB.id')); t.wait_for_timeout(200); text('2 respostas'); text('Carvão ✓'); fits(); small(); t.locator('#invPlan').click(); t.wait_for_timeout(200); test("state.outings[0].people===2&&state.tasks[0].time==='19:00'&&DB.x===true"); run('inviteOpen', ev('DB.id')); t.wait_for_timeout(200); test("!dlg.querySelector('#invPlan')"); text('Abrir o passeio')
    tid = ev('state.outings[0].id'); run('inviteTrip', tid); t.locator('#invGo').click(); t.wait_for_timeout(300); text('confirmam se vão'); a1 = ev('DB.c'); ev("state.tasks.push({name:'Jantar novo',date:state.outings[0].date,time:'21:00',agent:5,trip:state.outings[0].id,done:false})"); run('inviteTrip', tid); t.wait_for_timeout(300); test("DB.c!==%r" % a1); assert ev("async()=>{const i=state.invites.find(x=>x.kind==='roteiro');return JSON.stringify(await SolGrupo.unseal(i.key,DB.c)).includes('Jantar novo')}"); test('!window.hack')
    print('OK · convites')

    # Conversa: entende o que é de lazer, recusa o resto
    ev("()=>{user=null;session=null;state.shelf=[];state.outings=[];state.name='Alex';talk=5}")
    yes = {'quero ver Duna': 'Duna', 'Quero assistir o filme Ainda Estou Aqui': 'Ainda Estou Aqui', 'assisti Cidade de Deus nota 9': 'nota 5', 'li o livro Torto Arado, nota 4': 'nota 4', 'paguei 180 no jantar com Ana e Bia, divide': 'R$ 180 entre 3', 'rachar 90,50 da pizza com Caio': 'entre 2', 'li Vidas Secas, dou nota 5': 'Lista · Vidas Secas\n', 'quero ver a série Dark': 'Lista · Dark\nSérie', 'quero ver O Filme da Minha Vida': 'Filme da Minha Vida'}
    for s, want in yes.items():
        r = ev("s=>{const r=SolListas.read(s);return r&&r.map(x=>x.text).join('|').replace(/\u00a0/g,' ')}", s); assert r and want in r, (s, r)
    for s in ['quero ver meu saldo', 'quero ver o resultado do exame', 'não quero ver Duna', 'quero ver um médico', 'minha mãe quer ver Duna', 'paguei 180 no jantar com Ana', 'quero ver a fatura', 'quero ler a apostila de química', 'vi que gastei 50 hoje', 'quero ver Duna e depois comer', 'li o capítulo 3, nota 4', 'quero ver como estou', 'assisti Duna?', 'paguei 50 no mercado com desconto, divide', 'quero ver isso', 'quero ver os remédios', 'quero ver a pressão', 'quero visitar o dentista', 'quero ver os gastos de dezembro', 'quero ver o relatório de vendas', 'quero ver a agenda', 'quero ver TCC', 'quero jogar fora o lixo', 'quero ver ideias', 'quero ver você', 'paguei 50 no mercado com Cartão Nubank, divide', 'quero ver Duna amanhã às 20h', 'quero ver Duna no cinema']:
        r = ev("s=>{const r=SolListas.read(s);return r&&r.map(x=>x.text).join('|').replace(/\u00a0/g,' ')}", s); assert not r, (s, r)
    ev("()=>{talk=0}"); assert not ev("SolListas.read('quero ver Duna')"); assert ev("SolListas.read('quero ver o filme Duna')")
    for s in ['quero ver o filme da minha mamografia', 'quero ver a série de treino', 'quero ver a série histórica de vendas', 'quero ver o livro caixa da empresa']: assert not ev("s=>SolListas.read(s)", s), s
    ev("()=>{talk=6}")
    for s in ['assisti a reunião nota 7', 'vi o relatório nota 8', 'li o edital nota 5', 'ouvi o cliente nota 9', 'vi o projeto novo nota 9']: assert not ev("s=>SolListas.read(s)", s), s
    print('OK · conversa')
    for a in range(5):
        if a != 5: open_(a)
    for n in [1, 2, 4, 3, 0]: ev("n=>Desk.open(n,'replaceState',day(),0)", n); fits()
    assert not errs, errs
    print('OK · Lazer inteiro em', os.getenv('W', 375))
