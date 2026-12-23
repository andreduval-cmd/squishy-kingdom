import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const game=createGameServer();
await new Promise(resolve=>game.server.listen(0,'127.0.0.1',resolve));
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:'+game.server.address().port;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[
  '--enable-unsafe-swiftshader','--use-angle=swiftshader'
]});
const errors=[];
async function player(name,code){
  const c=await browser.newContext({viewport:{width:844,height:390}});
  const p=await c.newPage();
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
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

  for(const p of [a,b])await p.waitForFunction(()=>Squishy3D.ready&&allPeers().length===1);
  const shot=name=>a.screenshot({path:'test-results/treasure-'+name+'.png'});
  const failures=await a.evaluate(()=>{
    const failed=[];
    for(let zone=-1;zone<9;zone++)atlasRoads.finds(zone).forEach(([x,y],i)=>{
      if(!roadPath(atlasRoads.global(zone,{x:400,y:500}),atlasRoads.global(zone,{x:x-14,y:y+21})))failed.push([zone,i]);
    });
    return failed;
  });
  console.log('Unreachable',failures);
  const prompt=async(p,text)=>{
    try{await p.waitForFunction(s=>$('wgo').textContent===s,text,{timeout:12000})}
    catch(e){console.log(text,await p.evaluate(()=>[$('wgo').textContent,WS.p,WS.z,tricks.pose,room,ONLINE.hatches,roadPlan]));throw e}
  };
  const go=async(p,text)=>{await prompt(p,text);await p.click('#context')};
  const place=(p,i)=>p.evaluate(i=>{
    const [x,y]=atlasRoads.finds(-1)[i];
    Object.assign(WS.p,{x,y:y+22});WS.vx=WS.vy=0;WS.k={};destination=roadPlan=null;Squishy3D.resetLook();
  },i);

  await a.click('#playMenu');await a.click('[data-tool=treasure-trail]');await shot('guide');await a.click('[data-find="0"]');
  await prompt(a,'Open chest');
  const before=await a.evaluate(()=>[coins,...estate.cargo]);
  await a.click('#context');
  assert.ok(await a.evaluate(()=>coins)>=before[0]+45);
  assert.deepEqual(await a.evaluate(()=>estate.cargo),before.slice(1).map((n,i)=>n+[2,2,1][i]));
  for(const [i,label] of [[1,'Harvest cotton'],[2,'Dig for crystals'],[4,'Take sugar rush'],[5,'Take cloud spring']]){
    await place(a,i);await go(a,label);
    assert.ok(await a.evaluate(i=>readyIn(i)>0&&(i<4||hasBoost(i)),i));
  }
  console.log('Trail rewards passed');
  await place(a,3);await place(b,3);await prompt(a,'Jump, then Slam');await shot('crate');
  await a.keyboard.press('Space');await a.waitForFunction(()=>WS.z>10);await a.keyboard.press('r');
  await go(a,'Enter hidden passage');await go(b,'Enter hidden passage');
  await a.waitForFunction(()=>room?.vault&&allPeers().some(p=>p.scene===room.id));
  await shot('vault');
  await go(a,'Follow the glow');await a.waitForFunction(()=>room.score===1);
  await go(a,'Follow the glow');await go(a,'Jump for the star');await a.waitForFunction(()=>room.score===2);
  await go(a,'Follow the glow');await a.waitForFunction(()=>room.score===3);
  await go(a,'Walk to chest');await go(a,'Open vault chest');
  await go(a,'Return outside');
  assert.ok(await a.evaluate(()=>!room&&readyIn(6)>0));
  assert.ok(await b.evaluate(()=>room.vault&&!readyIn(6)));
  assert.ok(await a.evaluate(()=>estateCheck(JSON.parse(atob(atob(encode()).split('.').at(-1)))).finds[6]>Date.now()));
  await a.evaluate(()=>relocate(atlasRoads.global(2,{x:400,y:500})));
  await a.click('#playMenu');await a.click('[data-tool=treasure-trail]');await a.click('[data-find="3"]');
  await go(a,'Jump, then Slam');
  await a.waitForFunction(()=>expedition.z>10);await a.keyboard.press('r');
  await go(a,'Enter hidden passage');
  assert.equal(await a.evaluate(()=>room.id),'vault3');
  await a.click('#retreat');
  assert.ok(await a.evaluate(()=>!room&&zoneNow()===2&&passageOpen()));
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
  console.log('Shared passage, vault puzzle and personal loot passed');
}finally{await browser.close();await game.close()}
