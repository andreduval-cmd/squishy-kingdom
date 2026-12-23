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
  const state=p=>p.evaluate(()=>[room?.p,room?.z,tricks.pose,ONLINE.arena,$('wgo').textContent]);
  const enter=async p=>{
    await p.click('#playMenu');await p.click('[data-tool=treasure-trail]');await p.click('#arena-open');await p.click('#arena-join');
    await p.waitForFunction(()=>room.arena&&ONLINE.arena?.players[ONLINE.id]);
  };
  await enter(a);await enter(b);
  await b.waitForFunction(()=>allPeers().length===1);
  await a.screenshot({path:'test-results/rumble.png'});
  const loot=()=>a.evaluate(()=>[...estate.cargo]);
  const before=await loot();
  await a.keyboard.press('f');
  await b.waitForFunction(()=>ONLINE.toys.arena.some(t=>t.owner));
  await a.keyboard.press('f');
  await b.waitForFunction(()=>ONLINE.toys.arena.some(t=>t.flight));
  await a.waitForFunction(()=>ONLINE.arena.players[ONLINE.id].hits>0,null,{timeout:5000});
  console.log('Shared toy throw hit');
  await a.evaluate(()=>{window.seen=new Set();setInterval(()=>{const kind=Squishy3D.diagnostics.peerMoves[0]?.kind;if(kind)seen.add(kind)},35)});
  try{
    for(let i=0;i<36;i++){
      if(await a.evaluate(()=>ONLINE.arena?.end))break;
      const p=i%2?a:b;
      await p.click('#context');
      await p.waitForTimeout(550);
      if(await a.evaluate(()=>ONLINE.arena?.bossAt&&!window.shot&&(window.shot=true))){await a.waitForTimeout(850);await a.screenshot({path:'test-results/tuft.png'})}
    }
    await a.waitForFunction(()=>ONLINE.arena?.end,null,{timeout:4000});
    await b.waitForFunction(()=>arenaPaid===ONLINE.arena?.start);
    assert.deepEqual(await loot(),before.map((n,i)=>n+[6,6,4][i]));
    assert.equal(await a.evaluate(()=>seen.has('rebound')),true);
    assert.deepEqual(errors,[]);
    await a.click('#retreat');await a.waitForFunction(()=>!room);
    console.log('Two-player arena cleared, remote bounce, both rewards and exit passed');
  }catch(e){console.log(await state(a),await state(b),errors);throw e}
}finally{await browser.close();await game.close()}
