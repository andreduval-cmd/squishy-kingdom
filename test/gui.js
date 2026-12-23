import {chromium} from 'playwright';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
const game=createGameServer();
await new Promise(r=>game.server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const phase=Number(process.argv[2]||4),dir='test-results/gui';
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
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('#vista img')).every(i=>i.complete&&i.naturalWidth));
 await shot('title');
 await p.evaluate(()=>$('story').scrollIntoView({behavior:'instant'}));await shot('story');
 await p.evaluate(()=>$('vista').scrollIntoView({behavior:'instant'}));
 await p.click('#gopriv');await shot('friends');
 await p.evaluate(()=>closeModal());
 await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal()});
 await p.waitForFunction(()=>window.Squishy3D?.ready);
 await p.waitForTimeout(800);
 await shot('world');
 if(phase)await p.click('#playMenu');
 await shot('menu');
 if(phase)await p.click('#hudClose');
 for(const tab of ['home','boxes','coll','hall','trade']){
   await p.evaluate(t=>setTab(t),tab);await shot(tab);if(phase>=3&&tab==='boxes')await p.locator('#coach button').click();
 }
 await p.evaluate(()=>{setTab('world');closeModal();joinSky()});await shot('course');if(phase>=3){await p.locator('#coach button').click();await shot('race')}
 await p.evaluate(()=>{leaveHouse();tutor()});await shot('tutorial');
 if(phase>=4){
   await p.locator('#coach button').first().click();
   await p.evaluate(()=>{coins+=25;estate.cargo[2]+=3;renderTop()});
   await p.waitForTimeout(215);await p.screenshot({path:dir+'/'+phase+'-'+width+'-payout.png'});
   await p.evaluate(()=>{window.puffsSeen=false;new MutationObserver(()=>{if(document.querySelector('.puff'))puffsSeen=true}).observe(document.body,{childList:true})});
   await p.locator('#world [data-jump]').click();
   await p.waitForFunction(()=>puffsSeen);
   await p.click('#live-atlas');await shot('atlas');await p.evaluate(()=>closeModal());
   await p.click('#playMenu');await p.click('[data-tool=treasure-trail]');await shot('treasure');
   await p.evaluate(()=>closeModal());
 }
 if(errors.length)throw Error(errors.join(','));
 await p.close();
}
}finally{await browser.close();await game.close()}
