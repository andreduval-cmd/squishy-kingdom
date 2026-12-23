import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);

await p.click('#playMenu');await p.click('[data-tool=roof-runs]');
await p.getByText('Start Golden hop',{exact:true}).click();
const initial=await p.evaluate(()=>({coins,cargo:[...estate.cargo]}));
await p.waitForTimeout(650);
await p.screenshot({path:'test-results/roof-start.png'});
await p.click('#world [data-jump]');
await p.keyboard.down('w');
await p.waitForFunction(()=>WS.p.y<398,null,{timeout:6500});
await p.keyboard.up('w');
await p.waitForFunction(()=>WS.roofRun?.last?.id==='League',null,{timeout:6500});
await p.keyboard.down('d');
await p.waitForFunction(()=>WS.p.x>622,null,{timeout:6500});
await p.keyboard.up('d');
await p.getByText('Golden hop complete!',{exact:true}).waitFor({timeout:9000});
const won=await p.evaluate(()=>({coins,cargo:[...estate.cargo],save:encode()}));
assert.ok(won.coins>=initial.coins+50);
assert.deepEqual(won.cargo,[8,4,2]);
await p.getByText('Keep exploring',{exact:true}).click();
await p.waitForFunction(()=>WS.roofRun?.rest?.id==='Trade',null,{timeout:9000});
assert.deepEqual(await p.evaluate(()=>estate.cargo),won.cargo);
await p.screenshot({path:'test-results/trade-roof.png'});
console.log('League Hall to Trade Plaza passed');
await p.evaluate(()=>{startTrip(0,true);Object.assign(expedition.p,{x:185,y:185});expedition.ride=0;expedition.mode='tour';closeModal();Squishy3D.resetLook();});
await p.click('#world [data-jump]');
await p.keyboard.down('w');
await p.waitForFunction(()=>expedition.p.y<130,null,{timeout:6500});
await p.keyboard.up('w');
await p.waitForFunction(()=>expedition.roofRun?.rest?.id===1,null,{timeout:9000});
console.log('City rooftop passed');
// Step the same simulation deterministically to check a failed run, restart and four pickups.
await p.click('#playMenu');await p.click('[data-tool=roof-runs]');
await p.getByText('Start Crystal circuit',{exact:true}).click();
await p.evaluate(()=>{
  const t=expedition;
  window.landOn=(x,y)=>{
    if(!t.roofRun?.active)rooftopJump(t);
    const r=t.roofRun;
    for(let i=0;i<200;i++){
      if(r.height>4){t.p.x=x;t.p.y=y}
      r.step(t.p.x/25,t.p.y/25,1/60);
      if(r.pause||!r.active)return;
    }
    throw Error('No landing');
  };
  landOn(185,98);
  while(t.roofRun.pause)t.roofRun.step(185/25,98/25,1/60);
  landOn(400,400);
  roofTick();
});
await p.getByText('Try again',{exact:true}).click();
assert.deepEqual(await p.evaluate(()=>estate.cargo),won.cargo);
await p.evaluate(()=>{
  for(const stop of roofQuest.stops){
    const r=expedition.roofRun;
    while(r?.pause)r.step(expedition.p.x/25,expedition.p.y/25,1/60);
    landOn(stop.x,stop.y);
  }
});
await p.getByText('Crystal circuit complete!',{exact:true}).waitFor({timeout:5000});
assert.deepEqual(await p.evaluate(()=>estate.cargo),[26,14,6]);
await p.reload();
await p.waitForFunction(()=>typeof estate!=='undefined');
assert.deepEqual(await p.evaluate(()=>estate.cargo),[26,14,6]);
await p.evaluate(()=>{enter('solo');clearTimeout(daily);closeModal();enterEstateWorld();});
await p.locator('[data-guide-skip]').click();
await p.locator('[data-bank]').click();
await p.selectOption('[data-kind]','3');
await p.click('[data-place]');
await p.evaluate(()=>estateWorldSession.place({x:5,z:2}));
assert.equal(await p.evaluate(()=>estate.plots[0]),3);
assert.deepEqual(await p.evaluate(()=>estate.stock),[20,12,2]);
await p.click('[data-exit]');
console.log('Miss, retry, city circuit, reload, bank and workshop passed');
await p.evaluate(()=>{estate.plots=[1,1,0,0,0,0];estate.levels=[1,1,0,0,0,0];estate.positions=[[0,6],[0,-2],[6,6],[6,-4],[-6,6],[-6,-4]];enterEstateWorld();});
await p.click('.estate-world [data-jump]');
await p.keyboard.down('w');
await p.waitForFunction(()=>estateWorldSession.roof===0,null,{timeout:6500});
await p.waitForFunction(()=>estateWorldSession.position.z< -1,null,{timeout:6500});
await p.keyboard.up('w');
await p.waitForFunction(()=>estateWorldSession.roof===1,null,{timeout:7000});
assert.deepEqual(errors,[]);
console.log('Two cottage chain passed');
} catch(e){console.log(e.message);console.log(await p.evaluate(()=>[here(),WS.z,WS.roofRun?.last,expedition?.p,estateWorldSession?.position,estateWorldSession?.height,estateWorldSession?.roof]));throw e;}finally{await browser.close();await game.close();}
