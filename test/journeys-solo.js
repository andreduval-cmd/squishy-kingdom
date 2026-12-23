import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);


const shot=name=>p.screenshot({path:'test-results/'+name+'.png'});
await p.click('#live-atlas');await shot('route-map');
await p.locator('.route-list button').first().click();
await p.waitForFunction(()=>room?.id==='sky:0',null,{timeout:35000});
await p.click('#retreat');await p.waitForFunction(()=>!room);
assert.equal(await p.evaluate(()=>zoneNow()),-1);
const entries=await p.evaluate(()=>{
  const checks=[];
  for(const [i,[a,b,c,d,l,r]] of atlasRoads.roads.entries()){
    for(const dir of [1,-1]){
      const x=(a+c)/2,y=(b+d)/2,dx=dir*Math.sign(c-a),dy=dir*Math.sign(d-b);
      relocate({x:x-dx*40,y:y-dy*40});
      const start=zoneNow();
      bridgeEntry({x:x+dx*40,y:y+dy*40});
      checks.push(start===(dir===1?l:r)&&room?.id===atlasRoads.trails[i][0]+':'+i);
      leaveHouse();
    }
  }
  return checks;
});
assert.equal(entries.filter(Boolean).length,26);
await p.evaluate(()=>{relocate({x:2180,y:505});travelCity(1)});
await p.waitForFunction(()=>room?.id==='arena:1');
for(let i=0;i<55;i++){
  if(await p.evaluate(()=>crossing.won))break;
  await p.tap('#context');await p.waitForTimeout(450);
}
assert.ok(await p.evaluate(()=>crossing.won&&room.solo.waveNo===2));
await p.tap('#context');
await p.waitForFunction(()=>room?.id==='rescue:1');
for(let i=1;i<=3;i++){
  await p.waitForFunction(()=>$('wgo').textContent.startsWith('Launch'));
  await p.tap('#context');await p.keyboard.down('d');
  await p.waitForFunction(()=>room.solo.players.solo.offset>=0);
  await p.keyboard.up('d');
  if(i===1)await shot('wind');
  await p.waitForFunction(i=>room.solo.players.solo.saved===i,i,{timeout:12000});
  if(i<3){await p.waitForFunction(()=>$('wgo').textContent.startsWith('Fly back'));await p.tap('#context')}
}
await p.waitForFunction(()=>crossing.won);await p.tap('#context');
await p.waitForFunction(()=>zoneNow()===1&&!room);
assert.deepEqual(errors,[]);
console.log('Solo trip from spawn, 26 directions, jumping wave, crosswind deliveries and arrival passed');
}catch(e){console.log(errors,await p.evaluate(()=>[room?.id,room?.solo,here(),crossing,$('wgo').textContent]));throw e}
finally{await browser.close();await game.close()}
