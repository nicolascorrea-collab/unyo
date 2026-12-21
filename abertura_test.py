"""Abertura em visitas consecutivas, com e sem bloqueio de som automático."""
import os
from playwright.sync_api import sync_playwright
url=os.getenv('UNYO_TEST_URL','http://localhost:3010/app/')
with sync_playwright() as p:
 for policy in ('no-user-gesture-required','document-user-activation-required'):
  browser=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox','--autoplay-policy='+policy])
  t=browser.new_page(viewport={'width':375,'height':667},has_touch=True,is_mobile=True)
  errors=[]
  t.on('pageerror',lambda e:errors.append(str(e)))
  t.set_default_timeout(3500)
  t.set_default_navigation_timeout(15000)
  t.add_init_script('''const NativeAudio=window.Audio;window.Audio=function(src){const a=new NativeAudio(src);if(src?.includes('abertura'))window.introTrack=a;return a}''')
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
  t.reload()
  t.wait_for_selector('.opening[open]')
  t.wait_for_selector('.opening',state='detached',timeout=8000)
  assert t.evaluate("introTrack.paused && performance.now()>6300")
  assert not errors,errors
  print('OK ·',policy,'· som, toque para pular, reabertura e duração')
  browser.close()
