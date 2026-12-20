from playwright.sync_api import sync_playwright
from urllib.request import urlopen
from pathlib import Path
import zipfile
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in [390,320,1320]:
  t=b.new_page(viewport={'width':w,'height':844},is_mobile=w<600,has_touch=True,permissions=['clipboard-read','clipboard-write'])
  t.on('pageerror',lambda e:print('ERROR',e));t.set_default_timeout(5000)
  t.goto('http://localhost:3000/unyo/instagram/')
  t.wait_for_function("document.querySelector('video').readyState>=1")
  print(w,t.evaluate("document.querySelector('video').duration"),t.evaluate("document.body.scrollWidth"))
  if w==390:
   t.screenshot(path='/tmp/unyo390.png')
   for j in range(8):t.tap('#next')
   assert 'Final' in t.locator('#slide').get_attribute('src')
   t.tap('[data-copy="1"]')
   assert 'Pipa' in t.evaluate('navigator.clipboard.readText()')
   for url in set(t.evaluate('[...document.querySelectorAll("a[download]")].map(a=>a.href)')):
    with urlopen(url) as r:assert r.status==200 and int(r.headers['Content-Length'])>0
   with t.expect_download() as d:t.tap('header a')
   z=zipfile.ZipFile(d.value.path())
   assert len(z.namelist())==23 and not z.testzip()
   print('Downloads verificados')
  t.close()
 b.close()
