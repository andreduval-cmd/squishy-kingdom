import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);


const screenshot=async name=>{
  await p.waitForTimeout(700);
  assert.equal(await p.evaluate(()=>$('wstage').clientWidth===innerWidth&&$('wstage').clientHeight===innerHeight),true);
  await p.screenshot({path:'test-results/'+name+'.png'});
};
const hall=async i=>{
  await p.locator('#hall-nav button').nth(i).click();
  await p.waitForFunction(i=>room.area===i&&!room.moveTo,i);
};
const initial=await p.evaluate(()=>{visitHouse(2);return [coins,...estate.cargo]});
await screenshot('main-hall');
// A continuous right input should travel straight through the hall while
// the character turns across the frame and the camera keeps its bearing.
await p.keyboard.down('d');
await p.waitForFunction(()=>room.p.x>=520);
await p.keyboard.up('d');
await p.waitForFunction(()=>Math.cos(Squishy3D.diagnostics.facing-Math.PI/2)>.98);
assert.ok(Math.abs(await p.evaluate(()=>Squishy3D.angle))<.03);
const framing=await p.evaluate(()=>{
  const {p}=room,view=Squishy3D;
  return [view.diagnostics.chasing,p.y,view.project(p.x,p.y,1).x/innerWidth,
    Math.cos(view.diagnostics.facing-view.angle)];
});
assert.equal(framing[0],true);
assert.ok(Math.abs(framing[1]-579)<1);
assert.ok(Math.abs(framing[2]-.5)<.025);
assert.ok(Math.abs(framing[3])<.21);
await p.screenshot({path:'test-results/follow-turn.png'});
await hall(0);
await screenshot('crystals');
for(let i=0;i<4;i++){
  // Turn to see each new gem, including those behind the player.
  await p.evaluate(()=>{
    const [x,y]=room.gems[room.orderGems[room.gemCount]];
    const delta=Math.atan2(room.p.x-x,room.p.y-y)-Squishy3D.angle;
    Squishy3D.orbit(-Math.atan2(Math.sin(delta),Math.cos(delta))*$('wstage').clientWidth/Math.PI,0);
  });
  await p.waitForTimeout(1450);
  const point=await p.evaluate(()=>Squishy3D.project(...room.gems[room.orderGems[room.gemCount]],1.2));
  await p.touchscreen.tap(point.x,point.y);
  await p.waitForFunction(i=>room.gemCount>i,i,{timeout:12000});
}
await hall(2);
await screenshot('springs');
for(let i=0;i<3;i++){
  await p.evaluate(i=>{const [x,y]=room.drums[i];destination={x,y,life:180}},i);
  await p.waitForFunction(i=>Math.hypot(room.p.x-room.drums[i][0],room.p.y-room.drums[i][1])<15&&!room.z,i,{timeout:12000});
  await p.click('#world [data-jump]');
  await p.waitForFunction(i=>room.drumCount>i,i,{timeout:10000});
}
// Passive income continues while exploring.
assert.ok(await p.evaluate(()=>coins)>=initial[0]+50);
assert.deepEqual(await p.evaluate(()=>[...estate.cargo]),initial.slice(1).map((n,i)=>n+[6,4,2][i]));
await hall(1);
await p.click('#retreat');
assert.equal(await p.isVisible('#hall-nav'),false);
await p.setViewportSize({width:1280,height:800});
await p.evaluate(()=>{startTrip(0,true);visitVenue(0)});
await screenshot('venue-hall');
await p.setViewportSize({width:390,height:844});
await hall(0);
await screenshot('portrait-hall');
await p.click('#retreat');
assert.equal(await p.evaluate(()=>!room&&!!expedition),true);
assert.deepEqual(errors,[]);
console.log('Full viewport, both bonus challenges, loot and exits passed');
}catch(e){console.log(errors,await p.evaluate(()=>[room?.area,room?.p,destination,room?.moveTo]));throw e}
finally{await browser.close();await game.close()}
