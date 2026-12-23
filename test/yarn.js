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
  const enter=async p=>{
    await p.click('#playMenu');await p.click('[data-tool=treasure-trail]');await p.click('#yarn-open');await p.click('#yarn-join');
    await p.waitForFunction(()=>ONLINE.yarn?.players[ONLINE.id]&&room.yarn);
  };
  await enter(a);await enter(b);
  await b.waitForFunction(()=>allPeers().length===1);
  const before=await a.evaluate(()=>estate.cargo.slice());
  await b.evaluate(()=>{window.seen=new Set();setInterval(()=>{const k=Squishy3D.diagnostics.peerMoves[0]?.kind;if(k)seen.add(k)},25)});
  await a.screenshot({path:'test-results/yarn.png'});
  const goal=async(p,n)=>{
    await p.waitForFunction(()=>$('wgo').textContent.startsWith('Dash'));
    await p.click('#context');
    try{await p.waitForFunction(n=>ONLINE.yarn.gate>=n,n,{timeout:9500})}
    catch(e){console.log(await p.evaluate(()=>[room.p,room.chase,tricks.pose,ONLINE.yarn,$('wgo').textContent]),errors);throw e}
  };
  await goal(a,1);
  await b.screenshot({path:'test-results/yarn2.png'});
  await goal(b,2);await goal(a,3);
  for(const p of [a,b]){
    await p.waitForFunction(()=>yarnPaid===ONLINE.yarn.start);
    assert.deepEqual(await p.evaluate(()=>estate.cargo),[before[0],before[1]+10,before[2]+5]);
  }
  assert.ok(await b.evaluate(()=>seen.has('ram')));
  await a.click('#retreat');await a.waitForFunction(()=>!room);
  await b.click('#retreat');
  await b.waitForFunction(()=>!ONLINE.yarn);
  await enter(a);await enter(b);
  await a.keyboard.press('Space');
  await a.waitForFunction(()=>room.z>26);
  await a.keyboard.press('r');
  await b.waitForFunction(()=>ONLINE.yarn.kind==='impact',null,{timeout:6000});
  await b.waitForFunction(()=>ONLINE.yarn.x>200);
  await a.keyboard.down('w');
  try{await b.waitForFunction(()=>ONLINE.yarn.kind==='push',null,{timeout:7500})}
  finally{await a.keyboard.up('w')}
  console.log('Remote slam and walking push passed');
  assert.deepEqual(errors,[]);
  console.log('Alternating dashes, three shared gates, remote ram and both rewards passed');
}finally{await browser.close();await game.close()}
