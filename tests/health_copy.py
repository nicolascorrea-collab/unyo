"""Cópia protegida entre dois navegadores isolados. Apenas dados fictícios."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.webkit.launch(executable_path=p.webkit.executable_path) if os.getenv('WEBKIT') else p.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-sandbox'])
    def page():
        t = browser.new_page(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,reduced_motion='reduce',service_workers='block')
        t.set_default_timeout(5000)
        t.route('https://**/*',lambda route:route.abort())
        t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1'))
        t.locator('.skipIntro').tap()
        t.locator('[data-act=guest]').last.tap()
        t.evaluate("state=fresh('Alex');state.setup={health:true};Desk.open(0,'replaceState',day(),7)")
        return t
    t=page()
    def submit():
        assert t.evaluate('dlg.scrollWidth<=dlg.clientWidth+1')
        t.evaluate("dlg.querySelector('form').requestSubmit()")
    t.evaluate("Desk.run('historyManual')")
    for k,v in dict(collected='2024-12-20',marker='Ferro',reading='37,5',unit='µg/dL',lo='50',hi='150').items():
        t.fill('[name='+k+']',v)
    submit()
    t.check('#labReview input')
    submit()
    t.tap('[data-act=labCopy][data-v=write]')
    password='Teste local unyo 2026'
    t.fill('[name=secret]',password)
    t.fill('[name=again]',password)
    submit()
    with t.expect_download() as download:
        t.locator('#labDownload').click()
    blob=download.value.path().read_bytes()
    assert b'Ferro' not in blob and password.encode() not in blob
    t=page()
    def restore(secret):
        t.evaluate("document.querySelector('[data-act=labCopy][data-v=read]').closest('details').open=true")
        t.tap('[data-act=labCopy][data-v=read]')
        t.set_input_files('[name=archive]',dict(name='teste.unyo',mimeType='application/octet-stream',buffer=blob))
        t.fill('[name=secret]',secret)
        submit()
    restore('Outra senha de teste')
    t.wait_for_function("!document.querySelector('#labTransfer').dataset.saving")
    assert not t.locator('.labHistory').count()
    t.fill('[name=secret]',password)
    submit()
    t.wait_for_selector('#labReview')
    assert not t.locator('.labHistory').count()
    t.check('#labReview input')
    submit()
    assert '37,5' in t.inner_text('.labHistory')
    restore(password)
    t.wait_for_selector('text=Nenhum resultado novo')
    assert t.locator('.labHistory').count()==1
    assert t.evaluate("!JSON.stringify(state).includes('Ferro')")
    print('OK · cópia entre navegadores, senha incorreta, revisão e duplicatas')
