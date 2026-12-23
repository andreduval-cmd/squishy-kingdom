import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);
const migration=await p.evaluate(()=>{
  estate.crossings=Array(13).fill(0);estate.crossings[5]=2;
  const legacy=estateCheck(structuredClone(estate)).crossings[5];
  estate.hollowRoutes=true;
  const current=estateCheck(structuredClone(estate)).crossings[5];
  relocate({x:1760,y:973});bridgeEntry({x:1760,y:1040});
  return [legacy,current,room?.id];
});
assert.deepEqual(migration,[3,2,'dungeon:5']);
const tap=async text=>{
  await p.waitForFunction(t=>$('wgo').textContent.startsWith(t),text,{timeout:10000});
  await p.tap('#context');
};
for(const label of ['Find rune 1','Slam rune 1','Find rune 2','Slam rune 2','Squeeze','Board','Jump rail 1','Jump rail 2',
  'Find seal 1','Slam seal 1','Find seal 2','Slam seal 2','Find seal 3','Slam seal 3','Find chest','Open chest','Enter '])await tap(label);
await p.waitForFunction(()=>!room&&zoneNow()===5&&routeOpen(5));
assert.deepEqual(errors,[]);
console.log('Solo touch dungeon, save migration and bridge unlock passed');
}catch(e){console.log(await p.evaluate(()=>[room?.p,room?.solo,$('wgo').textContent]),errors);throw e}
finally{await browser.close();await game.close()}
