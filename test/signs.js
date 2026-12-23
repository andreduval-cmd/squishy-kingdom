import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
const game=createGameServer();
await new Promise(r=>game.server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const phase=process.argv[2]||'after',dir='test-results/signs';
await mkdir(dir,{recursive:true});
try{
for(const [width,height] of [[390,844],[1440,900]]){
 const errors=[];
 const p=await browser.newPage({viewport:{width,height},hasTouch:width===390});
 p.setDefaultTimeout(8000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{localStorage.sqTut='1'});
 await p.goto(process.env.TEST_BASE_URL||'http://127.0.0.1:'+game.server.address().port);
 const shot=async name=>{await p.waitForTimeout(470);await p.screenshot({path:dir+'/'+phase+'-'+width+'-'+name+'.png'})};
 await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');closeModal()});
 await p.waitForFunction(()=>window.Squishy3D?.ready);
 await p.waitForTimeout(600);
 await shot('plaza');
 await p.evaluate(()=>{Object.assign(WS.p,{x:140,y:516});Squishy3D.resetLook()});
 await p.waitForTimeout(900);await shot('shop');
 await p.evaluate(()=>{startTrip(0,true);parkSpot(615,226);Squishy3D.resetLook()});
 await shot('city');
 assert.equal(await p.locator('#districtArrival').isVisible(),true);
 assert.match(await p.locator('#districtArrival').innerText(),/New Squish City/);
 await p.waitForTimeout(2600);await shot('settled');assert.equal(await p.locator('#districtArrival').isVisible(),false);
 await p.evaluate(()=>{endTrip();closeModal();joinSky()});await shot('course');
 assert.equal(await p.evaluate(()=>Squishy3D.diagnostics.visibleTags),0);
 if(errors.length)throw Error(errors.join(','));
 await p.close();
}
}finally{await browser.close();await game.close()}
