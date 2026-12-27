"""Toques no corpo do widget, confirmação, humor, privacidade e detalhes."""
import os
from widget_gestures import drag_body
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(**({'executable_path':os.environ['CHROMIUM']} if os.getenv('CHROMIUM') else {}),args=['--no-sandbox'])
    t = b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,service_workers='block')
    ev = t.evaluate
    errors = []
    t.on('pageerror', lambda e: errors.append(str(e)))
    t.goto(os.getenv('UNYO_TEST_URL','http://localhost:3010/app/?exemplos=1'))
    t.locator('.skipIntro').tap()
    t.locator('[data-act="guest"]').last.tap()
    t.set_default_timeout(4000)
    ev("state=seed();date=day();go(0)")
    drag_body(t,'.stats.home [data-widget]')
    drag_body(t,'.hlist .miniWidget')
    t.set_viewport_size({'width':320,'height':690})
    t.tap('[data-act=home-reset]')
    t.wait_for_timeout(400)
    assert ev("""[...document.querySelectorAll('.resetReady button')].filter(b=>b.clientWidth)
        .every(b=>b.scrollWidth<=b.clientWidth && b.getBoundingClientRect().right<=innerWidth-12)""")
    t.tap('.resetCancel')
    t.tap('[data-act=home-cancel]')
    t.tap('[data-act=quickMood][data-v="4"]')
    assert ev("document.getAnimations().some(a=>a.id==='moodPick')")
    t.tap('[data-act=moodOk]')
    assert ev('state.diary[day()].mood===4')
    ev('Desk.open(1)')
    t.tap('[data-act=hideMoney]')
    assert ev("document.getAnimations().some(a=>a.id==='privacyChange') && state.hideMoney")
    assert '••••' in t.inner_text('.workBanner strong')
    t.tap('[data-act=hideMoney]')
    assert not ev('state.hideMoney')
    t.tap('.workPanel details summary')
    t.wait_for_timeout(500)
    t.tap('.workPanel details summary')
    assert ev("""document.querySelector('details[data-closing] summary').getAnimations({subtree:true})
        .some(a=>a.transitionProperty==='rotate')""")
    t.wait_for_timeout(400)
    assert not errors, errors
    print('OK · restaurar, humor, ocultar e setas')
    b.close()
