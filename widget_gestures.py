"""Arrasto por toque real no centro do widget, sem usar a alça."""
def drag_body(t,source):
    touch=t.context.new_cdp_session(t)
    first=t.locator(source).first
    first.evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
    t.wait_for_timeout(480)
    key=first.get_attribute('data-widget')
    box=first.bounding_box()
    x,y=box['x']+box['width']*.51,box['y']+box['height']*.52
    def point(event,points):
        touch.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
    point('touchStart',[{'x':x,'y':y}])
    t.wait_for_selector('.lifted',timeout=1900)
    assert t.locator('.lifted').get_attribute('data-key')==key
    other=t.locator('.hlist .miniWidget').nth(1).bounding_box()
    point('touchMove',[{'x':other['x']+other['width']*.48,'y':other['y']+30}])
    t.wait_for_timeout(140)
    point('touchEnd',[])
    t.wait_for_timeout(380)
    assert t.locator('.hlist .miniWidget').first.get_attribute('data-key')!=key
    print('Arraste pelo corpo OK',key)
