"""Tema inicial, primeiro quadro e área superior simulada. Sem emulação da UI nativa do iOS."""
import os
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

url = os.getenv('UNYO_TEST_URL','http://localhost:3000/app/')
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':393,'height':852},device_scale_factor=2,is_mobile=True,has_touch=True,service_workers='block')
    for dark in (True, False):
        t=ctx.new_page()
        t.set_default_timeout(5000)
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.add_init_script("""Object.defineProperty(navigator,'standalone',{value:true})""")
        def inset(route):
            source=Path('public'+urlparse(route.request.url).path).read_text()
            route.fulfill(content_type='text/css',body=source.replace('env(safe-area-inset-top)','59px'))
        t.route('**/*.css',inset)
        t.goto(url)
        t.wait_for_selector('.opening[open]')
        t.tap('.skipIntro')
        t.evaluate("""dark=>{state.dark=dark;save();render(false);sessionStorage.removeItem('unyo.intro.played')}""",dark)
        t.route('**/app.js',lambda route:route.fulfill(content_type='application/javascript',body="window.earlyTheme=document.documentElement.dataset.theme;"+Path('public/app/app.js').read_text()))
        t.reload()
        t.wait_for_selector('.opening[open] canvas')
        t.wait_for_timeout(250)
        assert t.evaluate('window.earlyTheme')==('dark' if dark else 'light')
        assert t.locator('meta[name="theme-color"]').get_attribute('content')==('#151519' if dark else '#fafaf8')
        assert t.locator('meta[name="apple-mobile-web-app-status-bar-style"]').get_attribute('content')==('black-translucent' if dark else 'default')
        t.evaluate("document.querySelector('header').classList.add('pageScrolled')")
        assert t.evaluate("getComputedStyle(document.querySelector('header')).paddingTop")== '59px'
        assert t.locator('.opening canvas').bounding_box()['y']==0
        rgb=t.evaluate("""()=>{const c=document.querySelector('.opening canvas');return Array.from(c.getContext('2d').getImageData(4,4,1,1).data)}""")
        assert rgb==([21,21,25,255] if dark else [250,250,248,255]),rgb
        t.tap('.skipIntro')
        assert not errors,errors
        print('OK ·', 'escuro' if dark else 'claro', '· tema inicial, área de 59 px e canvas')
        t.close()
    b.close()
