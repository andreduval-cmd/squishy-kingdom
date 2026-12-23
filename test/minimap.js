import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const game=createGameServer();
await new Promise(resolve=>game.server.listen(0,'127.0.0.1',resolve));
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:'+game.server.address().port;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader','--use-angle=swiftshader'
]});
const errors=[];
async function player(name,code){
  const c=await browser.newContext({viewport:{width:844,height:390}});
  const p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(30000);
  await p.addInitScript(()=>localStorage.sqTut='1');
  await p.goto(base);
  await p.evaluate(({name,code})=>{
    looked=1;ld=dayN();hg=HD?.key||0;showSrv();$('online-name').value=name;
    enter('priv',code);clearTimeout(daily);closeModal();
  },{name,code});
  await p.waitForFunction(()=>ONLINE.connected&&ONLINE.code);

  return p;
}
try{
  const a=await player('Poppy');
  const b=await player('Mint',await a.evaluate(()=>ONLINE.code));
  const friends=async p=>{await p.click('#playMenu');await p.click('[data-tool=friends-open]')};
  const action=(p,name)=>p.locator('#friends-panel').getByRole('button',{name,exact:true}).click();
  await a.setViewportSize({width:390,height:844});
  await a.waitForSelector('#live-atlas .map-you');
  assert.equal(await a.locator('#live-atlas .map-friend').count(),0);
  await a.screenshot({path:'test-results/mini-plaza.png'});
  await friends(a);
  await action(a,'Add friend');
  await friends(b);
  await action(b,'Accept');
  await a.locator('#friends-panel').getByText('Online',{exact:true}).waitFor();
  await a.evaluate(()=>$('friends-panel').close());
  await b.evaluate(()=>{$('friends-panel').close();WS.p.x=550});
  await a.waitForSelector('#live-atlas .map-friend');
  await a.waitForTimeout(420);
  await a.screenshot({path:'test-results/mini-friend.png'});
  await a.click('#live-atlas');
  await a.waitForSelector('#modal .realmChart');
  await a.waitForTimeout(500);
  await a.screenshot({path:'test-results/mini-full.png'});
  await a.click('#gps-picker .gps-friend');
  await a.waitForFunction(()=>gpsRoute?.points.length>1);
  await b.evaluate(()=>WS.p.x=625);
  await a.waitForFunction(()=>gpsRoute?.end.x>600);
  await a.click('#live-atlas');
  await a.click('.gps-stop');
  assert.equal(await a.evaluate(()=>gpsRoute),null);
  await a.click('.gps-quest');
  await a.waitForFunction(()=>gpsRoute?.kind==='quest');
  await a.waitForTimeout(1800);
  await a.screenshot({path:'test-results/gps-trail.png'});
  await a.click('#live-atlas');
  await a.locator('.gps-building').filter({hasText:'Trade Plaza'}).click();
  await a.waitForFunction(()=>gpsRoute?.name==='Trade Plaza');
  await a.evaluate(()=>Object.assign(WS.p,{x:659,y:457}));
  await a.waitForFunction(()=>gpsRoute===null);

  await a.click('#live-atlas');
  await a.click('#modal [data-district="0"]');
  await a.locator('.gps-building').filter({hasText:'Royal Bakery'}).click();
  await a.waitForFunction(()=>gpsRoute?.zone===0&&gpsRoute.path.some(q=>q.x>1260));
  await a.evaluate(()=>{closeModal();startTrip(0,true);parkSpot(615,245)});
  await a.waitForSelector('#live-atlas[data-zone="0"] .map-quest');
  assert.equal(await a.locator('#live-atlas .map-friend').count(),0);
  assert.equal(await a.locator('#live-atlas .map-building').count(),4);
  await a.screenshot({path:'test-results/mini-city.png'});
  await b.evaluate(()=>{startTrip(0,true);parkSpot(530,247)});
  await a.waitForSelector('#live-atlas .map-friend');
  await a.setViewportSize({width:1440,height:900});
  await a.waitForTimeout(600);
  await a.click('#live-atlas');
  await a.click('#gps-picker summary');
  await a.locator('#gps-picker .map-building').nth(3).click();
  await a.waitForFunction(()=>gpsRoute?.name==='Cottage');
  await a.waitForTimeout(600);
  await a.screenshot({path:'test-results/mini-desktop.png'});
  await a.evaluate(()=>parkSpot(300,500));
  await a.waitForFunction(()=>Number(document.querySelector('#live-atlas .map-you').dataset.x)===300);
  await a.waitForFunction(()=>Math.hypot(gpsRoute.path[0].x-here().x,gpsRoute.path[0].y-here().y)<40);
  await a.setViewportSize({width:844,height:390});
  await a.waitForTimeout(500);
  await a.screenshot({path:'test-results/mini-wide.png'});
  await b.evaluate(()=>visitVenue(0));
  await a.waitForSelector('#live-atlas .map-friend',{state:'detached'});
  assert.deepEqual(errors,[]);
  console.log('Minimap, moving friend GPS, cancellation, quests, arrival, cross-city routing and detours passed');
}finally{await browser.close();await game.close()}
