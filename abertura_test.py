"""Abertura por sessão, com e sem bloqueio de som automático."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/')
with sync_playwright() as p:
 for policy in ('no-user-gesture-required','document-user-activation-required'):
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox','--autoplay-policy='+policy])
  ctx=browser.new_context(viewport={'width':375,'height':667},has_touch=True,is_mobile=True)
  ctx.add_init_script('''const NativeAudio=window.Audio;window.Audio=function(src){const a=new NativeAudio(src);if(src?.includes('abertura'))window.introTrack=a;return a}''')
  t=ctx.new_page()
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(3500)
  t.set_default_navigation_timeout(15000)
  t.goto(url)
  t.wait_for_selector('.opening[open]')
  assert not t.locator('.opening').inner_text().strip()
  if policy.startswith('document'):
   t.wait_for_timeout(350)
   assert t.evaluate("introTrack.paused && document.querySelector('.opening').open")
  else:
   t.wait_for_function("window.introTrack?.currentTime>0.15 && !introTrack.paused")
  t.locator('.skipIntro').tap(position={'x':28,'y':132})
  assert t.evaluate("introTrack.paused&&!document.querySelector('.opening')"),errors
  t.evaluate('''() => {
    Object.defineProperty(navigator,'standalone',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))
  }''')
  assert not t.locator('.opening').count()
  t.reload()
  t.wait_for_selector('.gate')
  assert t.evaluate("!window.introTrack&&!document.querySelector('.opening')")
  t.evaluate('Motion.opening()')
  t.wait_for_selector('.opening[open]')
  t.evaluate("window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
  assert t.evaluate("introTrack.paused&&!document.querySelector('.opening')")
  t.close()
  t=ctx.new_page()
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.goto(url)
  t.wait_for_selector('.opening[open]')
  t.wait_for_selector('.opening',state='detached',timeout=8000)
  assert t.evaluate("introTrack.paused && performance.now()>6300")
  assert not errors,errors
  print('OK ·',policy,'· som, toque, retomada, recarga, nova sessão e duração')
  browser.close()
