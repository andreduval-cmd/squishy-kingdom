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
    await p.click('#playMenu');await p.click('[data-tool=treasure-trail]');await p.click('#rescue-open');await p.click('#rescue-join');
    await p.waitForFunction(()=>ONLINE.rescue?.players[ONLINE.id]&&room.rescue);
  };
  await enter(a);await enter(b);
  const before=await a.evaluate(()=>estate.cargo.slice());
  await b.evaluate(()=>{window.seen=new Set();setInterval(()=>{const k=Squishy3D.diagnostics.peerMoves[0]?.kind;if(k)seen.add(k)},30)});
  const fly=async p=>{await p.waitForFunction(()=>$('wgo').textContent.startsWith('Launch'));await p.click('#context')};
  await Promise.all([fly(a),fly(b)]);
  await a.waitForFunction(()=>room.z>22);
  await a.screenshot({path:'test-results/rescue.png'});
  assert.equal(await a.evaluate(()=>ONLINE.rescue.chicks.filter(Boolean).length),2);
  await a.keyboard.down('d');await a.waitForTimeout(380);await a.keyboard.up('d');
  await a.click('#context');
  await a.waitForFunction(()=>room.z>77);
  await a.screenshot({path:'test-results/flap.png'});
  await b.waitForFunction(()=>ONLINE.rescue.chicks.filter(c=>c?.land).length===2);
  await b.waitForTimeout(730);
  await a.click('#context');await fly(a);
  await b.waitForFunction(()=>ONLINE.rescue.end);
  assert.deepEqual(await a.evaluate(()=>estate.cargo),[before[0],before[1]+6,before[2]+5]);
  assert.equal(await b.evaluate(()=>estate.cargo[2]),before[2]+5);
  console.log(await b.evaluate(()=>[...seen]));
  assert.ok(await b.evaluate(()=>['glide','flap','nest','swoop'].every(k=>seen.has(k))));
  await a.click('#retreat');await a.waitForFunction(()=>!room);
  assert.deepEqual(errors,[]);
  console.log('Shared flock, lift, remote poses, return flight and team payout passed');
}finally{await browser.close();await game.close()}
