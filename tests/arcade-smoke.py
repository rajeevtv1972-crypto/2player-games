"""PlayTogether catalogue plus keyboard and real mobile touch smoke tests."""
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect

BASE=os.getenv("ARCADE_URL","http://127.0.0.1:8769")
opts={"executable_path":os.getenv("CHROMIUM_PATH"),"args":["--no-sandbox"]}
if BASE.startswith("https:") and os.getenv("https_proxy"):
    proxy=urlsplit(os.environ["https_proxy"])
    opts["proxy"]={"server":proxy.scheme+"://"+proxy.netloc}

def go(page):
    r=page.goto(BASE+"/",wait_until="domcontentloaded",timeout=35000)
    assert r and r.ok
    expect(page.locator("#count")).to_have_text("9 games")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

def launch(page,id):
    page.locator(f'#game-grid [data-game="{id}"]').click()
    expect(page.locator("#game-modal")).to_be_visible()
    assert page.evaluate("mode") == id
    assert page.locator("#game-canvas").is_visible()

def close(page):
    page.locator("#close-game").click()
    expect(page.locator("#game-modal")).to_be_hidden()

def touchPoint(locator,i):
    r=locator.bounding_box()
    assert r and r["width"]>=35
    return {"x":r["x"]+r["width"]/2,"y":r["y"]+r["height"]/2,"id":i}

def pressTwo(page,cdp,b1,b2,duration=350):
    pts=[touchPoint(b1,1),touchPoint(b2,2)]
    cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":pts})
    page.wait_for_timeout(duration)
    cdp.send("Input.dispatchTouchEvent",{"type":"touchCancel","touchPoints":[]})

with sync_playwright() as w:
    browser=w.chromium.launch(**opts)
    desktop=browser.new_page(viewport={"width":1440,"height":1000},ignore_https_errors=True)
    errors=[];desktop.on("pageerror",lambda e:errors.append(str(e)))
    go(desktop)
    expect(desktop.locator(".game-card")).to_have_count(9)
    desktop.locator('[data-filter="Co-op"]').click()
    expect(desktop.locator("#count")).to_have_text("2 games")
    desktop.locator("#search").fill("air hockey")
    expect(desktop.locator("#count")).to_have_text("1 game")
    expect(desktop.locator('[data-game="hockey"]')).to_be_visible()
    desktop.locator("#search").fill("nothing here")
    expect(desktop.locator("#empty")).to_be_visible()
    desktop.locator("#show-all").click()
    expect(desktop.locator(".game-card")).to_have_count(9)
    if os.getenv("ARCADE_SNAPSHOTS"):
        desktop.locator(".hero-feature img").evaluate("img=>img.decode()")
        desktop.screenshot(path="/tmp/arcade-wide.png",full_page=True)
    for id_ in ("relay","hockey","race","arena","coop","pong","party","four","classic"):
        launch(desktop,id_)
        desktop.locator("#restart-game").click()
        close(desktop)
        expect(desktop.locator(f'[data-game="{id_}"]')).to_be_focused()
    launch(desktop,"four")
    for key in "1212121": desktop.keyboard.press(key)
    expect(desktop.locator("#party-status")).to_have_text("Player 1 wins!")
    desktop.keyboard.press("Escape")
    expect(desktop.locator("#game-modal")).to_be_hidden()
    launch(desktop,"arena")
    desktop.wait_for_timeout(800)
    before=desktop.evaluate("state.p[0].x")
    desktop.keyboard.down("d");desktop.wait_for_timeout(360);desktop.keyboard.up("d")
    assert desktop.evaluate("state.p[0].x")>before+20
    close(desktop)
    launch(desktop,"party")
    desktop.keyboard.press("a")
    expect(desktop.locator("#party-status")).to_have_text("False start! Player 2 wins.")
    desktop.locator("#restart-game").click()
    expect(desktop.locator("#party-status")).to_have_text("GO! React now.",timeout=6000)
    desktop.keyboard.press("l")
    expect(desktop.locator("#party-status")).to_contain_text("Player 2 wins")
    close(desktop)

    mobile=browser.new_page(viewport={"width":320,"height":568},has_touch=True,is_mobile=True,ignore_https_errors=True)
    mobile.on("pageerror",lambda e:errors.append(str(e)))
    go(mobile)
    if os.getenv("ARCADE_SNAPSHOTS"):
        mobile.locator(".hero-feature img").evaluate("img=>img.decode()")
        mobile.screenshot(path="/tmp/arcade-phone.png",full_page=True)
    cdp=mobile.context.new_cdp_session(mobile)
    launch(mobile,"race")
    before=mobile.evaluate("state.p.slice()")
    pressTwo(mobile,cdp,mobile.get_by_role("button",name="Player 1 left"),mobile.get_by_role("button",name="Player 2 right"))
    after=mobile.evaluate("state.p.slice()")
    assert after[0]<before[0]-12 and after[1]>before[1]+12,(before,after)
    mobile.wait_for_timeout(170)
    assert mobile.evaluate("pointers.size===0")
    assert after==mobile.evaluate("state.p.slice()")
    close(mobile)
    launch(mobile,"relay")
    expect(mobile.get_by_role("button",name="Player 1 jump")).to_be_visible()
    expect(mobile.get_by_role("button",name="Player 2 jump")).to_be_visible()
    assert mobile.locator("#game-modal").evaluate("x=>x.scrollWidth<=x.clientWidth")
    before=mobile.evaluate("extra.state.people.map(p=>p.y)")
    pressTwo(mobile,cdp,mobile.get_by_role("button",name="Player 1 jump"),mobile.get_by_role("button",name="Player 2 jump"),200)
    after=mobile.evaluate("extra.state.people.map(p=>p.y)")
    assert all(a+10<b for a,b in zip(after,before)),(before,after)
    if os.getenv("ARCADE_SNAPSHOTS"):mobile.screenshot(path="/tmp/arcade-game-phone.png")
    close(mobile)
    launch(mobile,"classic")
    board=mobile.locator("#game-canvas")
    r=board.bounding_box()
    mobile.touchscreen.tap(r["x"]+r["width"]*(240+70)/900,r["y"]+r["height"]*(60+2*140+70)/506)
    assert mobile.evaluate("state.cells[6]") == 1
    close(mobile)
    mobile.set_viewport_size({"width":667,"height":375})
    launch(mobile,"hockey")
    assert mobile.locator("#game-modal").evaluate("x=>x.scrollWidth<=x.clientWidth")
    assert mobile.get_by_role("button",name="Player 2 right").bounding_box()["y"]<375
    if os.getenv("ARCADE_SNAPSHOTS"):mobile.screenshot(path="/tmp/arcade-landscape.png")
    assert not errors,errors
    browser.close()
    print("Nine games open and reset; filters/search, board wins, reaction, keyboard, dual-touch and narrow layouts passed")
