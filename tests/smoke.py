"""Offline browser checks. Run with Python, Playwright and Chromium installed."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
game = Path(__file__).resolve().parents[1] / 'index.html'
p = sync_playwright().start()
b = p.chromium.launch(executable_path=shutil.which('chromium'))

def fresh_game():
    page = b.new_page(viewport=dict(width=390, height=844))
    page.set_default_timeout(5000)
    page.route('**/*', lambda route: route.fulfill(path=game, content_type='text/html') if route.request.url == 'http://localhost:3000/' else route.abort())
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto('http://localhost:3000/', wait_until='domcontentloaded')
    return page
errors = []
t = fresh_game()
ev = t.evaluate
click = t.click
click('#go')
assert ev("BOX.every(b=>Math.abs(odds(b).reduce((a,v)=>a+v,0)-100)<1e-8)")
ev('()=>{let old=coins;for(let i=0;i<10;i++)document.querySelector(\'.buddy\').click();if(coins-old!==35)throw Error("squeeze")}')
click('.activity')
for n in range(3):
    if n:
        click('text=Play again')
    memory = {}
    # Remember each face, including mismatches, until the board is clear.
    while t.locator('.pair:enabled').count():
        avail = ev('[...document.querySelectorAll(".pair")].flatMap((x,i)=>x.disabled?[]:[i])')
        a = next((i for i in avail if i not in memory), avail[0])

        def flip(i):
            return ev('i=>{let c=document.querySelectorAll(".pair")[i];c.click();return c.textContent}', i)
        memory[a] = flip(a)
        other = [i for i in avail if i != a]
        k = next((i for i in other if memory.get(i) == memory[a]), next((i for i in other if i not in memory), other[0]))
        memory[k] = flip(k)
        if memory[k] != memory[a]:
            t.wait_for_function('[...document.querySelectorAll(".pair:enabled")].every(x=>x.textContent==="★")')
assert ev('owned.length===2&&puzzles===3')
click('#modal .ghost')
click('text=Daily gift')
click('text=Claim Day')
click('[data-tab=boxes]')
click('[data-box="0"]')
click('text=Yay!')
assert ev('owned.length===3')
click('[data-tab=trade]')
click('[data-sell]', strict=False)
click('text=Keep')
assert ev('owned.length===3')
click('[data-trade]')
click('#confirmSwap')
ev('saveNow()')
t.reload()
click('#go')
assert ev("BOX.every(b=>Math.abs(odds(b).reduce((a,v)=>a+v,0)-100)<1e-8)")
assert ev('st===1&&puzzles===3&&owned.length===3')
ev('()=>{let x=atob(encode()).split(".");x[0]=14;applyCode(btoa(x.slice(0,39).join(".")));if(puzzles||owned.length!==3)throw Error("v14")}')
for width, height in [(320, 568), (390, 844), (1024, 768)]:
    t.set_viewport_size(dict(width=width, height=height))
    for tab in ['home', 'trade', 'boxes', 'coll', 'hall', 'world']:
        click('[data-tab=' + tab + ']')
        if tab == 'world':
            if width == 320:
                t.wait_for_selector('.x-tut')
                t.keyboard.press('Escape')
            t.wait_for_timeout(150)
        if ev('[document.querySelector(".x-top"),$("main"),document.querySelector(".x-tabs")].some(x=>x.scrollWidth>x.clientWidth+2)'):
            raise AssertionError(("overflow",width,tab))
ev('fStart(GB.b[0])')
click('#frun')
for i in [0, 1]:
    ev('i=>{busy=true;enterTower(i)}', i)
    t.wait_for_timeout(250)
    ev('exitTower()')
print('errors', errors[:5])
assert not errors, errors
print('PASS')
t.close()
t = fresh_game()
click = t.click
ev = t.evaluate
click('#go')
assert ev("BOX.every(b=>Math.abs(odds(b).reduce((a,v)=>a+v,0)-100)<1e-8)")
click('#gear')
click('text=Villagers on')
click('text=Done')
click('[data-tab=world]')
t.wait_for_selector('.x-tut')
t.keyboard.press('Escape')
click('#map')
click('#modal .activity')
ev('()=>{while(DLG)dnext()}')
assert ev('QS===1')
click('#map')
click('#modal .activity:nth-child(4)')
t.wait_for_function('document.getElementById("wgo").textContent.includes("Sail")')
click('#wgo')
assert ev('BT.on')
click('#map')
click('#modal .activity:nth-child(7)')
t.wait_for_function('document.getElementById("wgo").textContent.includes("ASMR")')
click('#wgo')
t.wait_for_timeout(300)
assert ev('A.zen')
ev("()=>{for(let n=0;n<2000;n++){zfloor(n);zstep();if(n<25||n%37===0)zdraw()}}")
ev("()=>{zfloor(0);A.n=A.need;zchk();A.t=A.done+151;zdraw()}")
assert ev("A.fn===1 && TK[0]===1")
click('[data-fl=x]')
assert ev('!A')
ev('()=>{QM=127;QS=2;talkPrism();while(DLG)dnext()}')
click('#tgo')
assert ev('FT.tm.length===3')
t.wait_for_timeout(250)
ev('bWin()')
click('#fback')
ev('()=>{while(DLG)dnext();enterKg();while(DLG)dnext()}')
assert ev('QR && QK && owned.length===2')
click('#kback')
click('[data-tab=home]')
ev('()=>{for(let i=0;i<8;i++)add(12);checkLeague()}')
assert ev('league===1')
click('#modal button')
ev('()=>{for(let i=0;i<10;i++)add(16);DONE=2;checkLeague()}')
assert ev('league===2')
click('#modal button')
ev('saveNow()')
t.reload()
assert ev("QR && QK && league===2 && srv==='solo'")
print('errors', errors[:6])
assert not errors, errors
print('PASS')
b.close()
p.stop()
