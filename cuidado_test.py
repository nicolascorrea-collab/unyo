"""Avisar alguém se eu esquecer, com um Supabase simulado. Servir public/ e definir UNYO_TEST_URL se a porta não for 3010."""
import json, os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1')
BIA,ANA,LEO=['00000000-0000-0000-0000-00000000000'+str(n) for n in (1,2,3)]
server={'org':None,'down':False,'saved':None}
def family(*people):
 return {'id':'casa','name':'Casa','kind':'family','rev':0,'payload':{'kids':[{'id':'kid_1','name':'Davi','color':3}]},'me':BIA,'owner':True,'plan':'premium','role':'owner','canMoney':True,
  'members':[{'id':i,'name':n,'color':c,'role':'member'} for c,(i,n) in enumerate([(BIA,'Bia Souza'),*people])]}
def supabase(r):
 path=urlparse(r.request.url).path
 reply=lambda data:r.fulfill(status=200,content_type='application/json',body=json.dumps(data))
 if path.endswith('/rpc/org_load'):
  if server['down']:return r.abort()
  return reply(server['org'] if json.loads(r.request.post_data)['p_kind']=='family' else None)
 if path.endswith('/rpc/save_state'):
  server['saved']=json.loads(r.request.post_data)['p_state'];return reply(1)
 r.abort()
with sync_playwright() as p:
 b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
 t=b.new_page(timezone_id='America/Sao_Paulo',viewport={'width':375,'height':760},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
 t.set_default_timeout(4000);errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://**/*',supabase);t.goto(url);ev=t.evaluate
 def test(code):assert ev(code) and not errors,(code,errors,ev("dlg.open?dlg.innerText:main.innerText")[:600])
 if not ev("typeof CareBuddy!=='undefined'"):t.add_script_tag(url=ev("new URL('cuidado.js',location.href).href"))
 t.locator('.skipIntro').tap();t.locator('[data-act="guest"]').last.tap()
 ev("state=fresh('Bia');state.setup={health:true};state.profile={health:{}};state.meds=[{id:'m',name:'Losartana',times:['08:00','23:10'],start:day()}];date=day();Desk.open(0,'pushState',day(),1)")
 # A linha pode ainda não estar em Remédios: nesse caso o teste a coloca na tela.
 def row():
  ev("dlg.open&&dlg.close();Desk.open(0,'replaceState',day(),1);if(!document.querySelector('[data-act=buddy]'))document.querySelector('.workGrid').insertAdjacentHTML('beforeend','<section class=workPanel>'+CareBuddy.row()+'</section>')")
  return t.locator('.workGrid [data-act=buddy]')
 def text(s):t.wait_for_function("s=>dlg.open&&dlg.innerText.includes(s)",arg=s)
 # Sem conta
 assert 'Avisar alguém se eu esquecer' in row().inner_text()
 row().tap();text('Entre na sua conta');test("!!dlg.querySelector('[data-act=access]')")
 # Sem Family, sem conexão e sozinha na Family
 ev("id=>{dlg.close();session={access_token:'t',refresh_token:'t',expires_at:4102444800};user={id,email:'bia@example.org'}}",BIA)
 row().tap();text('Crie ou entre em uma Family');t.locator('dialog [data-act=buddyFamily]').tap();test("!dlg.open&&view===4")
 server['down']=True;row().tap();text('Confira a conexão')
 server.update(down=False,org=family());t.locator('dialog [data-act=buddy]').tap();text('Convide alguém');test("!!dlg.querySelector('[data-act=grp-invite]')")
 # Escolher: só contas do grupo, sem a própria pessoa nem crianças sem celular
 server['org']=family((ANA,'Ana Lima'),(LEO,'Leo'));ev("Family.group.load(true)")
 row().tap();text('Quem recebe')
 test("[...dlg.querySelectorAll('[name=who]+span')].map(x=>x.textContent).join()==='Ana,Leo'&&!dlg.querySelector('[name=who]:checked')&&dlg.querySelector('[name=after]:checked').value==='60'")
 test("dlg.innerText.includes('não serve para urgência')&&dlg.innerText.includes('lembretes')&&!/[—·]/.test(dlg.innerText)&&dlg.querySelector('#buddyLate').textContent.includes('23:10')")
 ev("dlg.querySelector('form').requestSubmit()");test("dlg.open&&!state.profile.health.buddy")
 t.locator('dialog [name=who][value="'+ANA+'"]').check(force=True)
 t.locator('dialog [name=after][value="30"]').check(force=True);test("dlg.querySelector('#buddyLate').hidden")
 t.locator('dialog [name=after][value="60"]').check(force=True)
 for w in (320,390):
  for dark in (False,True):
   t.set_viewport_size({'width':w,'height':700});ev("d=>{document.body.classList.toggle('dark',d)}",dark);test("dlg.scrollWidth<=dlg.clientWidth+1")
 if os.getenv('SHOT'):t.screenshot(path=os.environ['SHOT'])
 ev("document.body.classList.remove('dark');dlg.querySelector('form').requestSubmit()")
 assert ev("state.profile.health.buddy")=={'user':ANA,'name':'Ana','after':60}
 assert 'Ana recebe um aviso após 1 h' in row().inner_text()
 t.wait_for_timeout(200);assert server['saved']['profile']['health']['buddy']['user']==ANA
 # Desligar na hora, com desfazer, mesmo sem conexão com a Family
 row().tap();text('Quem recebe');t.locator('dialog [data-act=buddyOff]').tap();test("!dlg.open&&!state.profile.health.buddy")
 t.locator('#toast button').tap();test("state.profile.health.buddy.name==='Ana'")
 # Quem saiu da Family deixa de aparecer como ligado
 server['org']=family((LEO,'Leo'));ev("Family.group.load(true)")
 assert 'Ana não está mais na sua Family' in row().inner_text()
 row().tap();text('Quem recebe');test("!dlg.innerText.includes('Ana')&&!!dlg.querySelector('[data-act=buddyOff]')")
 # Nomes e estados estranhos não quebram a tela
 server['org']=family((LEO,'<img src=x onerror=alert(1)>'));ev("Family.group.load(true)")
 ev("id=>{state.profile.health.buddy={user:id,name:'<b>x</b>',after:'?'}}",LEO);assert 'após 1 h' in row().inner_text()
 row().tap();text('Quem recebe');test("!dlg.querySelector('fieldset img')");ev("dlg.close()")
 for v in ('7','"x"','[]','{}','null'):ev("v=>{state.profile.health.buddy=v}",json.loads(v));assert 'Avisar alguém' in row().inner_text()
 assert not errors,errors
 print('OK · aviso para alguém da Family: conta, grupo, escolha, tempo, desligar e saída do grupo')
 b.close()
