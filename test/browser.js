import { checkVenues } from './venues.js';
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
  const contexts = await Promise.all([0, 1].map(() => browser.newContext({ viewport: { width: 1280, height: 900 } })));
  for (const context of contexts) { context.setDefaultTimeout(45000); await context.addInitScript(() => { localStorage.sqTut = '1'; }); }
  const a = await contexts[0].newPage(), b = await contexts[1].newPage();
  pages=[a,b];
  for (const page of [a, b]) {
    page.on('pageerror', error => { errors.push(error.message); console.error('Browser error:',error.message); });
    page.on('console', message => { if(message.type()==='warning' && message.text().includes('3D renderer unavailable')) console.warn(message.text()); });
    await page.goto(base); await page.waitForFunction(() => typeof ONLINE !== 'undefined');
    if (page === a) {
      await page.screenshot({ path: 'test-results/title-desktop.png', fullPage: true });
      await page.setViewportSize({ width:390, height:844 });
      await page.screenshot({ path:'test-results/title-mobile.png', fullPage:true });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.setViewportSize({ width:1280, height:900 });
    }
    await page.evaluate(() => { looked = 1; ld = dayN(); hg = HD?.key || 0; showSrv(); });
  }
  // Browser QA stays in an isolated invite room, including against the live host.
  await a.locator('#online-name').fill('Alice'); await a.evaluate(() => enter('priv'));
  await a.waitForFunction(() => ONLINE.connected && ONLINE.code);
  const initialRoom = await a.evaluate(() => ONLINE.code);
  await b.locator('#online-name').fill('Bob'); await b.evaluate(code => enter('priv',code),initialRoom);
  await a.waitForFunction(() => LB.p.some(p => p.label === 'Bob'));
  await b.waitForFunction(() => LB.p.some(p => p.label === 'Alice'));
  console.log('Room connected; initializing 3D rendering.');
  for(const page of [a,b]) { await page.bringToFront(); await page.waitForFunction(() => window.Squishy3D?.ready && Squishy3D.diagnostics.frame > 2); }
  await a.bringToFront();
  console.log('3D rendering ready in both browsers.');
  const projection = await a.evaluate(() => { const point=Squishy3D.project(WS.p.x,WS.p.y);const back=Squishy3D.unproject(point.x,point.y);return Math.hypot(back.x-WS.p.x,back.y-WS.p.y); });
  assert.ok(projection < .01, '3D ground hit testing matches world coordinates');
  const zoom = await a.evaluate(() => Squishy3D.diagnostics.zoom);
  await a.click('#playMenu');await a.click('[data-tool=world-zoom-in]'); assert.ok((await a.evaluate(() => Squishy3D.diagnostics.zoom)) > zoom);
  await a.click('[data-tool=world-zoom-out]');await a.click('#hudClose');
  await a.evaluate(()=>document.activeElement.blur());await a.keyboard.down('q');
  await a.waitForFunction(() => Squishy3D.diagnostics.localSquash > .12);
  await b.waitForFunction(() => LB.p.some(p => p.label === 'Alice' && p.squish));
  await a.keyboard.up('q'); await a.waitForFunction(() => Math.abs(Squishy3D.diagnostics.localSquash) < .035);
  await a.evaluate(() => { WS.p.x=400; WS.p.y=450; WS.vx=WS.vy=0; });
  await a.keyboard.down('ArrowUp'); await a.waitForFunction(() => WS.p.y < 447); await a.waitForFunction(() => Squishy3D.diagnostics.buildingSquash > .025); await a.keyboard.up('ArrowUp');
  assert.ok(await a.evaluate(() => WS.p.y >= 444), '3D building collision follows existing world geometry');
  await a.waitForFunction(() => WS.near?.n.includes('League'));
  await a.locator('#context').click(); await a.waitForFunction(() => room?.id === 'house3');
  await b.waitForFunction(() => LB.p.some(p => p.scene === 'house3'));
  await a.locator('#context').click(); await a.waitForFunction(() => tab === 'hall');
  await a.evaluate(() => setTab('world'));
  await a.evaluate(() => { WS.p.x = 450; av.c = 14; });
  await b.waitForFunction(() => LB.p.some(p => p.label === 'Alice' && p.tx === 450 && p.c === 14));
  await a.evaluate(() => setTab('home'));
  assert.equal(await a.locator('#world').isVisible(), false);
  await a.screenshot({ path:'test-results/collection-desktop.png', fullPage:true });
  await b.waitForFunction(() => LB.p.find(p => p.label === 'Alice')?.scene === 'inside');
  await a.evaluate(() => setTab('world'));
  await b.waitForFunction(() => LB.p.find(p => p.label === 'Alice')?.scene === 'world');
  // Daily reward can open after entering; close it before testing ordinary UI input.
  await a.evaluate(() => { clearTimeout(daily); closeModal(); });
  for(const p of [a,b]){await p.click('#playMenu');await p.click('[data-tool=Chat]')}
  await a.locator('#online-message').fill('<img src=x onerror=alert(1)>');
  await a.locator('#online-form button').click();
  await b.locator('#online-log').getByText('Alice: <img src=x onerror=alert(1)>', { exact: true }).waitFor();
  assert.equal(await b.locator('#online-log img').count(), 0);
  for(const p of [a,b])await p.click('#hudChatClose');
  await a.evaluate(() => { saveNow(); });
  const save = await a.evaluate(() => localStorage.sqSave); assert.ok(save);
  await a.evaluate(() => { ONLINE.socket.close(); });
  await a.waitForFunction(() => ONLINE.connected && LB.p.some(p => p.label === 'Bob'));
  await b.evaluate(() => enter('solo'));
  await a.waitForFunction(() => LB.p.length === 0);
  assert.equal(await b.locator('.online-panel').isVisible(), false);
  // Private invite round trip through real UI.
  await a.evaluate(() => enter('priv'));
  await a.waitForFunction(() => ONLINE.connected && ONLINE.code);
  const code = await a.evaluate(() => ONLINE.code);
  await b.evaluate(() => showSrv()); await b.locator('#online-code').fill(code); await b.getByRole('button', { name: 'Join room code', exact: true }).click();
  await b.waitForFunction(() => ONLINE.connected && LB.p.length === 1);
  await a.waitForFunction(() => LB.p.length === 1);
  // Test continuous traversal on an already cleared road. journeys.js covers first entry.
  for(const p of [a,b])await p.evaluate(()=>estate.crossings=KingdomRoutes.trails.map(t=>t.length));
  await a.evaluate(()=>relocate({x:1240,y:505},{ride:1}));
  await b.evaluate(()=>relocate({x:1280,y:505},{ride:0}));
  await a.waitForFunction(()=>ONLINE.lanterns===1);
  await a.waitForFunction(()=>allPeers().some(p=>p.zone===0&&p.tx===1280));
  await b.waitForFunction(()=>allPeers().some(p=>p.zone===-1&&p.tx===1240));
  await a.evaluate(()=>{WS.k={r:true}});
  await a.waitForFunction(()=>zoneNow()===0);
  await a.evaluate(()=>{WS.k={}});
  assert.equal(await a.evaluate(()=>rideState().ride),1);
  await b.waitForFunction(()=>allPeers().some(p=>p.zone===0&&p.ride===1));
  // Both players enter the city in the same invite room.
  await a.evaluate(()=>startTrip(0));await b.evaluate(()=>startTrip(0));
  await a.waitForFunction(()=>LB.p.some(p=>p.scene==='world'&&p.zone===0&&p.ride===1));
  await a.evaluate(()=>expedition.share=true);
  await b.waitForFunction(()=>LB.p.some(p=>p.share));
  await b.evaluate(()=>boardRide(LB.p[0].id));
  await a.waitForFunction(()=>LB.p.some(p=>p.passenger===ONLINE.id));
  await b.evaluate(()=>expedition.passenger=null);
  for(const page of [a,b])await page.evaluate(()=>fortQuest());
  for(let i=0;i<4;i++){
    await (i%2?a:b).evaluate(i=>parkSpot(...blocks[i]),i);
    await a.waitForFunction(i=>ONLINE.parks.park0.fort>>i&1,i);
  }
  await b.waitForFunction(()=>ONLINE.parks.park0.fort===15);
  for(const page of [a,b])await page.evaluate(()=>{startTrip(8,true);parkSpot(615,182);wstep()});
  await a.click('#context');
  await b.keyboard.press('e');
  await a.waitForFunction(()=>room?.id==='venue8-0'&&allPeers().some(p=>p.scene===room.id));
  await b.waitForFunction(()=>room?.id==='venue8-0'&&allPeers().length===1);
  await b.click('#retreat');
  await a.waitForFunction(()=>!allPeers().length);
  await a.keyboard.press('m');
  for(const page of [a,b])await page.evaluate(()=>{endTrip();closeModal()});
  // Mobile layout and save reload.
  await b.bringToFront();
  await b.setViewportSize({ width: 390, height: 844 });
  await b.screenshot({ path: 'test-results/mobile.png', fullPage: true });
  assert.equal(await b.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await a.bringToFront(); await a.screenshot({ path: 'test-results/multiplayer.png', fullPage: true });
  console.log('3D interactions passed; checking saved progress in a fresh browser session.');
  const restored = await browser.newContext({ storageState: await contexts[0].storageState() });
  await a.close();await b.close();pages=[];
  restored.setDefaultTimeout(45000);
  const restoredPage = await restored.newPage(); restoredPage.on('pageerror', e => errors.push(e.message));
  pages=[restoredPage];await restoredPage.goto(base);
  await restoredPage.waitForFunction(() => typeof ONLINE !== 'undefined');
  assert.ok((await restoredPage.locator('#go').textContent()).includes('Continue'));
  await restoredPage.locator('#go').click();
  await restoredPage.click('#playMenu');await restoredPage.click('#hudSheet [data-tab=home]');
  await restoredPage.locator('.buddy').waitFor();
  assert.equal(await restoredPage.evaluate(() => ONLINE.connected),false);
  await restoredPage.locator('.activity').first().click();
  assert.equal(await restoredPage.locator('.pair').count(),6);
  await restoredPage.locator('#modal .ghost').click();
  await restoredPage.locator('.x-tabs [data-tab=world]').click();
  await restoredPage.click('#playMenu');await restoredPage.click('[data-tool=map]');
  await restoredPage.locator('#modal .activity').nth(3).click();
  await restoredPage.waitForFunction(() => WS.near?.n.includes('Sail'));
  // Travel with pointer input, then check the camera and each authored level.
  await restoredPage.evaluate(() => visitHouse(2));
  const stage = restoredPage.locator('#wcv');
  const area = await stage.boundingBox();
  const mouse = restoredPage.mouse;
  await restoredPage.waitForFunction(() => Squishy3D.ready && !busy);
  await restoredPage.click('#playMenu');await restoredPage.click('[data-tool=viewMode]');
  assert.equal(await restoredPage.locator('#viewMode').textContent(),'3rd person');
  const angle = await restoredPage.evaluate(() => Squishy3D.angle);
  await mouse.move(area.x+area.width*.5,area.y+area.height*.5);
  await mouse.down();
  await mouse.move(area.x+area.width*.6,area.y+area.height*.5,{steps:4});
  await mouse.up();
  assert.notEqual(await restoredPage.evaluate(() => Squishy3D.angle),angle);
  await restoredPage.keyboard.press('v');
  assert.equal(await restoredPage.locator('#viewMode').textContent(),'1st person');
  await restoredPage.evaluate(() => Squishy3D.resetLook());
  await restoredPage.evaluate(() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
  const point=await restoredPage.evaluate(() => Squishy3D.project(...pads[0]));
  await mouse.click(point.x,point.y);
  await restoredPage.waitForFunction(() => room.score===1);
  for(let level=0;level<6;level++){
    const result=await restoredPage.evaluate(()=>{
      WS.vx=WS.vy=0;destination=null;
      if(room.kind===2){
        WS.k={u:true};
        for(let tick=0;tick<110&&!room.done;tick++) wstep();
      }else{
        const route=room.kind?room.notes:room.lights;
        for(const pad of route.slice(room.score)){
          [room.p.x,room.p.y]=pads[pad];wstep();
        }
      }
      return [starsWon,room.done];
    });
    assert.deepEqual(result,[level+1,true]);
    if(level<5)await restoredPage.locator('#modal .x-btn').first().click();
  }
  assert.deepEqual(await restoredPage.evaluate(()=>{
    const code=encode();applyCode(code);
    const won=starsWon,old=atob(code).split('.');old.pop();old[0]='20';
    const legacy=old.slice();
    legacy[0]='18';legacy[legacy.length-1]='400-505-1-2-3-3-3-2-4-255';
    applyCode(btoa(legacy.join('.')));
    if(routeSteps.join()!=='2,3,3,3,2,4,0,0,0'||personalLights!==255)throw Error('v18 migration');
    old.pop();old[0]='17';applyCode(btoa(old.join('.')));if(starsWon!==6)throw Error('v17 migration');old.pop();old[0]='16';applyCode(btoa(old.join('.')));if(starsWon!==6)throw Error("v16 migration");old.pop();old[0]='15';applyCode(btoa(old.join('.')));
    return [won,starsWon];
  }),[6,0]);
  console.log('PASS: mouse travel, camera rotation, all six star challenges, v16 saves and v15 migration.');
  await restoredPage.evaluate(()=>{leaveHouse();closeModal();estate.crossings=KingdomRoutes.trails.map(t=>t.length)});
  await restoredPage.locator('#live-atlas').click();
  await restoredPage.getByText('New Squish City',{exact:true}).first().click();
  const crossings=await restoredPage.evaluate(()=>{
    const route=[];
    for(const zone of [0,1,2,3,4,5,6,7,8,3,4,7,6,5,0,1,4,5,0,-1]){
      if(!roadPlan)guideTo(zone);
      let max=0,frames=0;
      while(roadPlan&&frames++<2400){
        const before=here();wstep();const point=here();
        max=Math.max(max,Math.hypot(point.x-before.x,point.y-before.y));
      }
      if(max>6||frames>=2400||zone!==zoneNow())throw Error('Bad crossing '+zone+' at '+JSON.stringify(here()));
      route.push(zone);
    }
    return route;
  });
  assert.equal(crossings.length,20);
  const priorXP=await restoredPage.evaluate(()=>passport[0]);
  const passportData=await restoredPage.evaluate(()=>{
    for(let n=0;n<6;n++){
      startTrip(n);const t=expedition;
      for(const pt of t.route){
        destination={x:pt[0],y:pt[1],life:300};
        for(let i=0;i<200&&t.route[t.index]===pt&&t.mode==='quest';i++)wstep();
      }
      if(t.mode!=='tour')throw Error('Route failed '+n);
    }
    applyCode(encode());return [passport[0],passport[1]];
  });
  assert.deepEqual(passportData,[priorXP+1800,63]);
  await restoredPage.evaluate(()=>{
    const prior=passport[0];closeModal();rescue();
    const paths=[[0,1,2,5,8],[0,3,4,1,2,5,8],[0,1,2,5,4,3,6,7,8]];
    for(const path of paths){
      for(const [j,i] of path.entries()){
        const tile=document.querySelectorAll('.pipeBoard button')[i];
        const want=[i===0?3:[-3,1,3,-1].indexOf(path[j-1]-i),i===8?1:[-3,1,3,-1].indexOf(path[j+1]-i)];
        for(let n=0;n<4&&!tile.disabled;n++){
          const text=tile.getAttribute('aria-label');
          if(want.every(v=>text.includes(['up','right','down','left'][v])))break;
          tile.click();
        }
      }
      if($('pipeNext').disabled)throw Error('Broken pipe route');
      $('pipeNext').click();
    }
    if(passport[0]!==prior+200)throw Error('Missing rescue reward');
  });
  await restoredPage.evaluate(()=>closeModal());
  await restoredPage.click('#playMenu');await restoredPage.click('[data-tool=wideView]');
  await restoredPage.waitForFunction(()=>$('wstage').clientWidth===innerWidth&&$('wstage').clientHeight===innerHeight);
  await restoredPage.click('#playMenu');await restoredPage.click('[data-tool=wideView]');
  assert.deepEqual(await restoredPage.evaluate(()=>{
    const initial=passport[0];
    for(let zone=6;zone<=8;zone++){
      startTrip(zone,true);
      for(const [x,y] of expedition.route){parkSpot(x,y);wstep()}
      if(zone===6){
        for(const n of [3,6,3]){
          for(let i=0;i<n;i++)document.querySelector('[aria-label="Forward one hour"]').click();
          $('chime').click();
        }
      }else if(zone===7){
        document.querySelectorAll('.mailLane button').forEach(b=>b.click());
      }else{
        if(!document.querySelector('.challenge-8'))throw Error('Missing spring');
        // Reaching the spring alone must not award a stamp.
        if(passport[1]!==255)throw Error('Premature stamp');
      }
    }
    return [passport[1],passport[0]-initial];
  }),[255,600]);
  await restoredPage.evaluate(()=>{
    const tiles=[...document.querySelectorAll('.challenge-8 button')];
    return new Promise(resolve=>{
      const play=()=>{
        const left=tiles.filter(b=>!b.disabled);
        if(!left.length)return resolve();
        left[0].click();
        const next=left.find((b,i)=>i&&b.dataset.seen===left[0].textContent)||left.find((b,i)=>i&&!b.dataset.seen);
        next.click();next.dataset.seen=next.textContent;
        setTimeout(play,next.disabled?0:1020);
      };
      play();
    });
  });
  assert.equal(await restoredPage.evaluate(()=>{applyCode(encode());return passport[1]}),511);
  console.log('PASS: shared rides, collaborative fort, nine travel stamps and three rescue circuits.');
  await restoredPage.evaluate(()=>closeModal());
  assert.equal(await restoredPage.evaluate(checkVenues),2**36-1);
  console.log('PASS: all 36 indoor adventures, private room presence, exits and v19 saves.');
  assert.deepEqual(errors, []);
  console.log('PASS: independent browsers: 3D rendering, soft squish synchronization, collision/doors, presence, movement, avatars, scenes, safe chat, reconnect, solo, invites, mobile, save reload.');
} catch(error) {
  console.error(error.stack || error);
  for(let i=0;i<pages.length;i++) { try { await pages[i].screenshot({path:`test-results/failure-${i}.png`,timeout:10000}); } catch {} }
  throw error;
} finally { await browser.close(); await game.close(); }
