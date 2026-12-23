import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const game=createGameServer();
await new Promise(r=>game.server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 for(const [width,height] of [[390,844],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(12000);
  await p.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:'+game.server.address().port);
  await p.tap('#go');
  await p.waitForTimeout(1700);
  const shot=async name=>{await p.waitForTimeout(500);await p.screenshot({path:'test-results/'+width+'-'+name+'.png'})};
  await shot('fresh');
  await p.waitForSelector('#coach:not([hidden])');
  assert.equal(await p.evaluate(()=>busy),false);
  await p.tap('#world [data-jump]');await p.waitForFunction(()=>WS.z>0);
  await p.waitForFunction(()=>WS.z===0);
  for(let i=0;i<3;i++)await p.tap('#coach button:last-child');
  const b=await p.locator('#world [data-jump]').boundingBox();
  await p.mouse.move(b.x+40,b.y+24);await p.mouse.down();await p.mouse.move(b.x+40,b.y+65);await p.mouse.up();
  await p.waitForFunction(()=>tricks.kind==='roll');
  await p.tap('#playMenu');await p.tap('#hudSheet [data-tab=coll]');
  await p.tap('[data-section=hall]');assert.equal(await p.evaluate(()=>tab),'hall');
  await p.tap('#tabBack');await p.tap('#playMenu');await p.tap('[data-tool=my-kingdom]');await shot('kingdom');
  await p.tap('#dialogBack');await p.evaluate(()=>visitHouse(3));await p.waitForFunction(()=>room);await shot('hall');
  await p.tap('#retreat');
  assert.deepEqual(errors,[]);await p.close();
  console.log(width,'first visit passed');
 }
}finally{await browser.close();await game.close()}
