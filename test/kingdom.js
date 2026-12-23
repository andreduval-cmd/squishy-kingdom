import {checkVenues} from './venues.js';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
const g=createGameServer();await new Promise(r=>g.server.listen(0,'127.0.0.1',r));const b=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(60000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.sqTut='1');await p.goto(`http://127.0.0.1:${g.server.address().port}`);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});await p.locator('#live-atlas svg').waitFor();await p.locator('#live-atlas').click();await p.locator('#modal .realmChart').waitFor();await p.locator('#modal .route-list button').first().waitFor();await p.evaluate(()=>{closeModal();startTrip(8,true);});await p.waitForFunction(()=>document.querySelector('#live-atlas small').textContent==='You · '+regionName(8));
 const result=await p.evaluate(()=>{
   closeModal();estate.contract=8;estate.starterClaimed=true;estate.tutorialComplete=true;tripWin('Test completed adventure',80);closeModal();
   const cargo=[...estate.cargo];estateBank();const blocked=estate.cargo.some(Boolean)&&estate.stock.every(n=>n===0);
   parkSpot(185,615);estateBank();closeModal();
   // Earn enough supplies through completed adventures, never directly credit the storehouse.
   for(let i=0;i<3;i++){tripWin('Test completed adventure',80);closeModal();}estateBank();closeModal();
   const before=[...estate.stock];estateBuild(0,1);closeModal();const spent=before.map((n,i)=>n-estate.stock[i]);
   const code=encode();const expected=JSON.stringify(estate);applyCode(code);const restored=expected===JSON.stringify(estate);
   const legacy=atob(code).split('.');legacy.pop();legacy[0]='20';applyCode(btoa(legacy.join('.')));const migrated=estate.plots.every(n=>n===0);applyCode(code);
   showEstate();return {cargo,blocked,spent,restored,migrated,plot:estate.plots[0]};
 });assert.deepEqual(result,{cargo:[8,7,9],blocked:true,spent:[12,8,0],restored:true,migrated:true,plot:1});await p.locator('#estate-preview').waitFor();await p.screenshot({path:'test-results/my-kingdom.png'});await p.setViewportSize({width:390,height:844});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await p.screenshot({path:'test-results/my-kingdom-mobile.png'});await p.evaluate(()=>{closeModal();passport[1]=511;indoorWins=0;});assert.equal(await p.evaluate(checkVenues),2**36-1);assert.deepEqual(errors,[]);console.log('PASS: nine-city map, adventure supplies, return-home requirement, exact building costs, new/legacy saves and mobile layout.');}finally{await b.close();await g.close();}
