import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);


for(const sel of ['#playMenu','[data-tool=treasure-trail]','#yarn-open','#yarn-join'])await p.tap(sel);
const before=await p.evaluate(()=>estate.cargo.slice());
for(let i=1;i<=3;i++){
  await p.waitForFunction(()=>$('wgo').textContent.startsWith('Dash'));
  await p.tap('#context');
  try{await p.waitForFunction(i=>room.solo.gate===i,i,{timeout:10000})}
  catch(e){console.log(await p.evaluate(()=>[room.solo,room.p,tricks.pose]),errors);throw e}
}
assert.deepEqual(await p.evaluate(()=>estate.cargo),[before[0],before[1]+10,before[2]+3]);
assert.deepEqual(errors,[]);
console.log('Solo touchscreen dashes and personal payout passed');
}finally{await browser.close();await game.close()}
