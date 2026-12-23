
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { createGameServer } from '../server/index.js';
const game = createGameServer();
await new Promise(resolve => game.server.listen(0, '127.0.0.1', resolve));
const base = process.env.TEST_BASE_URL || `http://127.0.0.1:${game.server.address().port}`;
const browser = await chromium.launch({ headless: true, executablePath:process.env.CHROMIUM_PATH || undefined, channel: process.env.BROWSER_CHANNEL || undefined, args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-webgl','--ignore-gpu-blocklist'] });
const errors = [];
let pages=[];
try {
  const contexts = await Promise.all([0, 1].map(() => browser.newContext({ viewport: { width: 844, height: 390 } })));
  for (const context of contexts) { context.setDefaultTimeout(25000); await context.addInitScript(() => { localStorage.sqTut = '1'; }); }
  const a = await contexts[0].newPage(), b = await contexts[1].newPage();
  pages=[a,b];
  for (const page of [a, b]) {
    page.on('pageerror', error => { errors.push(error.message); console.error('Browser error:',error.message); });
    page.on('console', message => { if(message.type()==='warning' && message.text().includes('3D renderer unavailable')) console.warn(message.text()); });
    await page.goto(base); await page.waitForFunction(() => typeof ONLINE !== 'undefined');

    const code=page===a?'':await a.evaluate(()=>ONLINE.code);
    await page.evaluate(code=>{
      looked=1;ld=dayN();hg=HD?.key||0;playerName=code?'Pip':'Mochi';
      enter('priv',code);clearTimeout(daily);closeModal();
    },code);
    await page.waitForFunction(()=>ONLINE.code&&Squishy3D.ready);
  }
  await a.click('#playMenu');await a.click('[data-tool=roof-runs]');
  await a.getByText('Race friends · Golden hop',{exact:true}).click();
  await a.waitForSelector('#race-start');
  assert.ok(await a.isDisabled('#race-start'));
  await b.waitForFunction(()=>roofRace);
  await b.click('#playMenu');await b.click('[data-tool=roof-runs]');
  await b.click('#race-join');
  await a.click('#race-start');
  await Promise.all(pages.map(page=>page.waitForFunction(()=>roofQuest?.race&&raceFrozen())));
  console.log('Both players staged');
  await a.evaluate(()=>document.querySelector('#world [data-jump]').click());
  assert.equal(await a.evaluate(()=>WS.z||0),0);
  await Promise.all(pages.map(page=>page.waitForFunction(()=>roofQuest?.race&&!raceFrozen())));
  for(const page of pages){
    await page.bringToFront();
    await page.evaluate(()=>{
      // Drive the normal fixed-step movement loop and release before each roof edge.
      const step=wstep;
      wstep=()=>{
        if(roofQuest?.race){
          WS.k={u:!roofQuest.next&&WS.p.y>390,r:roofQuest.next===1&&WS.p.x<640};
        }else WS.k={};
        step();
      };
      document.querySelector('#world [data-jump]').click();
    });
    await page.waitForFunction(()=>!roofQuest,null,{timeout:22000});
    console.log(await page.locator('#modal').innerText());
    assert.deepEqual(await page.evaluate(()=>estate.cargo),page===a?[8,4,5]:[8,4,2]);
    assert.ok((await page.locator('#modal').innerText()).includes(page===a?'Place #1':'Place #2'));
  }
  await a.bringToFront();
  await a.getByRole('button',{name:/Leaderboard/}).click();
  await a.waitForFunction(()=>document.querySelectorAll('#score-results tbody tr').length===2);
  assert.match(await a.locator('.my-score').innerText(),/Mochi/);
  assert.equal(await a.locator('.my-score td').last().innerText(),'1');
  assert.equal(await a.locator('.race-award button:enabled').count(),2);
  await a.locator('.race-award button').first().click();
  await a.waitForFunction(()=>estate.stock[0]===8);
  await a.selectOption('#score-period','all');
  await a.waitForFunction(()=>document.querySelectorAll('#score-results tbody tr').length===2);
  await a.reload();
  await a.waitForFunction(()=>typeof estate!=='undefined');
  assert.deepEqual(await a.evaluate(()=>estate.stock),[8,4,1]);
  await a.evaluate(()=>{enter('solo');clearTimeout(daily);closeModal();showRaceBoard()});
  await a.waitForFunction(()=>document.querySelectorAll('#score-results tbody tr').length===2);
  assert.equal(await a.locator('.race-award button').first().innerText(),'Claimed');
  await a.screenshot({path:'test-results/weekly-board.png'});
  console.log('PASS weekly and all-time standings, prize delivered once, reload persistence');
  assert.deepEqual(errors,[]);
  console.log('PASS friend lobby, countdown, two finishes, exclusive bonus and normal payout');
} catch(e){
  for(const p of pages) console.log(await p.evaluate(()=>[ONLINE.connected,roofRace,roofQuest?.next,WS.p,WS.z,document.querySelector('#modal').innerText.slice(0,140)]));
  throw e;
}finally{await browser.close();await game.close();}
