"""Mobile layout regression checks. Run against the local preview."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in [390,320,430]:
  t=b.new_page(viewport={'width':width,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
  t.set_default_timeout(4000)
  t.on('pageerror',lambda e:print(e))
  t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3000/app/?exemplos=1'))
  t.wait_for_function('!!navigator.serviceWorker.controller')
  if t.locator('.skipIntro').count(): t.locator('.skipIntro').tap()
  t.tap('[data-act=guest]')
  assert t.evaluate("""async()=>{let i=new Image();i.src=document.querySelector('link[rel=apple-touch-icon]').href;await i.decode();return i.naturalWidth===180}""")
  if width==390:t.screenshot(path='/tmp/header-check.png')
  t.evaluate('scrollTo(0,300)')
  assert t.locator('header').bounding_box()['y']==0
  t.evaluate('scrollTo(0,0)')
  for mode in ['editT','editM','visit','chat']:
   t.evaluate('''mode=>{if(mode==='visit')visit();else if(mode==='chat')chat(6);else edit(mode==='editT'?'tasks':'money',-1)}''',mode)
   t.wait_for_timeout(100)
   assert t.evaluate('''()=>{dlg.scrollLeft=300;return !dlg.scrollLeft&&dlg.scrollWidth<=dlg.clientWidth&&[...dlg.querySelectorAll("input,select")].every(el=>el.getBoundingClientRect().right<=innerWidth-16)}''')
   if width==390 and mode=='editT':t.screenshot(path='/tmp/task-check.png')
   if mode=="editT":t.locator("details.moreTask summary").tap()
   for height,offset in [(407,54),(310,0)]:
    t.evaluate('''([h,y])=>{
      const fields=[...dlg.querySelectorAll('input')].filter(el=>el.getClientRects().length)
      fields[fields.length-1].focus({preventScroll:true})
      Object.defineProperties(visualViewport,{height:{value:h,configurable:true},offsetTop:{value:y,configurable:true}})
      visualViewport.dispatchEvent(new Event('resize'))
    }''',[height,offset])
    t.wait_for_timeout(100)
    rect=t.evaluate('document.activeElement.getBoundingClientRect().toJSON()')
    assert rect['top']>=offset and rect['bottom']<=height+offset+1,(width,mode,rect)
   t.evaluate('''()=>{dlg.close();delete visualViewport.height;delete visualViewport.offsetTop}''')
   t.wait_for_timeout(50)
  # Hold :active so a brief jump cannot disappear before the form opens.
  t.evaluate('state=fresh();render(false)')
  assert t.locator(".metric.vacant").count()==3
  for card in t.locator('.metric.vacant').all():
   card.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
   overview=card.locator('.overview')
   art=card.locator('.artwork')
   before=art.bounding_box()
   rect=overview.bounding_box()
   t.mouse.move(rect['x']+30,rect['y']+20)
   t.mouse.down()
   assert overview.evaluate("el=>el.matches(':active')")
   assert art.bounding_box()==before,(width,card.inner_text(),before,art.bounding_box())
   t.mouse.up()
   t.wait_for_selector('dialog[open]')
   t.evaluate('dlg.close()')
  print(width,'OK')
  t.close()
 b.close()
