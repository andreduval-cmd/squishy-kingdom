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
  const both=fn=>Promise.all([a,b].map(fn));
  const wait=async(p,fn,time=16000)=>{
    try{await p.waitForFunction(fn,null,{timeout:time})}
    catch(e){console.log(errors,await p.evaluate(()=>[room?.id,here(),zoneNow(),crossing,room?.pad,room?.p,ONLINE.sky,ONLINE.yarn,$('wgo').textContent,roadPlan?.path.length,busy]));throw e}
  };
  await both(async p=>{
    await p.evaluate(()=>{relocate({x:1110,y:505});guideTo(0)});
    await wait(p,()=>room?.id==='sky:0'&&!!ONLINE.sky?.players[ONLINE.id]);
  });
  await a.screenshot({path:'test-results/bridge-sky.png'});
  const hop=async(p,i)=>{
    await p.waitForFunction(i=>room.pad===i-1&&!room.z&&ONLINE.sky?.players[ONLINE.id]?.pad===i-1,i);
    await p.click('#context');
    try{await p.waitForFunction(i=>ONLINE.sky?.players[ONLINE.id]?.pad===i,i,{timeout:9000})}
    catch(e){console.log(i,errors,await p.evaluate(()=>[room,ONLINE.sky,$('wgo').textContent]));throw e}
  };
  for(let i=1;i<=3;i++)await both(p=>hop(p,i));
  await a.click('#context');await wait(b,()=>ONLINE.sky.pressed.some(Boolean));
  await b.click('#context');await wait(a,()=>ONLINE.sky.open);
  for(let i=4;i<=5;i++)await both(p=>hop(p,i));
  await both(p=>wait(p,()=>crossing.won&&$('wgo').textContent.includes('Continue')));
  assert.ok(await a.evaluate(()=>estateCheck(JSON.parse(atob(atob(encode()).split('.').at(-1)))).crossings[0]===1));
  await a.click('#retreat');await wait(a,()=>!room);
  await a.evaluate(()=>guideTo(0));await b.click('#context');
  await both(p=>wait(p,()=>room?.id==='yarn:0'&&!!ONLINE.yarn?.players[ONLINE.id]));
  await b.screenshot({path:'test-results/bridge-yarn.png'});
  for(let i=1;i<=6;i++){
    const p=i%2?a:b;
    await wait(p,()=>$('wgo').textContent.startsWith('Dash'));
    await p.click('#context');
    for(let attempt=0;attempt<3;attempt++){
      try{await p.waitForFunction(i=>ONLINE.yarn.gate>=i,i,{timeout:5200});break}
      catch(e){if(attempt===2)throw e;await p.click('#context')}
    }
  }
  await both(async p=>{
    await wait(p,()=>routeOpen(0)&&$('wgo').textContent.startsWith('Enter '));
    await p.click('#context');await wait(p,()=>!room&&zoneNow()===0);
  });
  await a.evaluate(()=>{travelCity(-1);travelCity(0)});
  assert.ok(await a.evaluate(()=>zoneNow()===0&&!room&&linked(-1)&&!linked(1)));
  await a.evaluate(()=>{relocate(atlasRoads.global(0,{x:8,y:7}));wstep()});
  assert.ok(await a.evaluate(()=>estate.outposts[0]&1));
  await a.screenshot({path:'test-results/promenade.png'});
  await a.evaluate(()=>{relocate({x:1110,y:505});worldGuide()});
  await a.screenshot({path:'test-results/route-replay.png'});
  await a.locator('.route-list .replay').first().click();
  await wait(a,()=>room?.id==='sky:0'&&crossing.n===0);
  await a.click('#retreat');await wait(a,()=>!room&&routeOpen(0));
  assert.deepEqual(errors,[]);
  console.log('Two-player stage progression, checkpoint save, retreat, resume, open bridge, outskirts passed');
}finally{await browser.close();await game.close()}
