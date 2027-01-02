"""Folha de quadros de uma tela do app: claro 390, escuro 320 e movimento quadro a quadro.

Servir public/ em localhost:3010. Exemplos:
  python quadros.py --abrir "Desk.open(0,'replaceState',day(),2)" --saida /tmp/sono.png
  python quadros.py --abrir "state.meds=[{id:'a',name:'Losartana',dose:'50 mg',times:['00:10'],start:day()}];Desk.open(0,'replaceState',day(),1)" --tocar ".careDose .careCheck" --saida /tmp/dose.png
As animações CSS e WAAPI rodam 8 vezes mais devagar para o quadro sair certo. Passos por setTimeout seguem no tempo real.
"""
import argparse, io, os
from PIL import Image
from playwright.sync_api import sync_playwright

a = argparse.ArgumentParser()
a.add_argument('--abrir', required=True, help='JavaScript que leva até a tela, com dados fictícios')
a.add_argument('--tocar', help='seletor do controle tocado; sem ele, só telas paradas')
a.add_argument('--quadros', default='0,60,120,200,300,500')
a.add_argument('--setor', default='health', help='chave de state.setup')
a.add_argument('--saida', default='/tmp/quadros.png')
a = a.parse_args()
url = os.getenv('UNYO_TEST_URL', 'http://localhost:3010/app/?exemplos=1')
SLOW, shots, errors = 8, [], []

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path': os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}), args=['--no-sandbox'])
    for width, dark in ((390, False), (320, True)):
        t = b.new_page(timezone_id='America/Sao_Paulo', viewport={'width': width, 'height': 844}, has_touch=True, is_mobile=True, service_workers='block')
        t.set_default_timeout(8000)
        t.on('pageerror', lambda e: errors.append(str(e)))
        t.route('https://**/*', lambda r: r.abort())
        t.goto(url)
        t.locator('.skipIntro').tap()
        t.locator('[data-act="guest"]').last.tap()
        t.evaluate("([setor,dark])=>{state.setup={...state.setup,[setor]:true};state.dark=dark;flush=async()=>{};save();render()}", [a.setor, dark])
        t.evaluate('()=>{' + a.abrir + '}')
        t.wait_for_timeout(1100)
        row = [t.screenshot()]
        over = t.evaluate("(()=>{const e=dlg.open?dlg:document.documentElement;return e.scrollWidth-e.clientWidth})()")
        if over > 1: errors.append(f'{width} px: passa {over} px da largura')
        if a.tocar:
            target = t.locator(a.tocar).first
            target.scroll_into_view_if_needed()
            t.wait_for_timeout(300)
            cdp = t.context.new_cdp_session(t)
            cdp.send('Animation.enable')
            cdp.send('Animation.setPlaybackRate', {'playbackRate': 1 / SLOW})
            target.tap()
            began = t.evaluate('performance.now()')
            for ms in map(int, a.quadros.split(',')):
                t.wait_for_timeout(max(0, ms * SLOW - (t.evaluate('performance.now()') - began)))
                row.append(t.screenshot())
            cdp.send('Animation.setPlaybackRate', {'playbackRate': 1})
            t.wait_for_timeout(1200)
            row.append(t.screenshot())
        shots.append(row)
        t.close()
    b.close()

W, H = 375, 812
sheet = Image.new('RGB', (W * len(shots[0]), H * 2), '#777')
for y, row in enumerate(shots):
    for x, raw in enumerate(row):
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        k = min((W - 5) / im.width, (H - 6) / im.height)
        sheet.paste(im.resize((int(im.width * k), int(im.height * k))), (W * x, H * y))
sheet.save(a.saida)
print('Folha em', a.saida, '·', 'sem erros' if not errors else errors)
