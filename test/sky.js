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
    await p.click('#playMenu');await p.click('[data-tool=treasure-trail]');await p.click('#sky-open');await p.click('#sky-join');
    await p.waitForFunction(()=>ONLINE.sky?.players[ONLINE.id]&&room.sky);
  };
  const go=async(p,n)=>{
    await p.waitForFunction(n=>room.pad===n-1&&!room.z&&ONLINE.sky.players[ONLINE.id].pad===n-1,n);
    await p.click('#context');
    await p.waitForFunction(n=>ONLINE.sky.players[ONLINE.id].pad===n,n,{timeout:6500});
  };
  const state=p=>p.evaluate(()=>[room?.p,room?.z,room?.pad,ONLINE.sky,$('wgo').textContent]);
  await enter(a);await enter(b);
  await b.waitForFunction(()=>allPeers().length===1);
  const before=await a.evaluate(()=>estate.cargo.slice());
  await b.evaluate(()=>{window.seen=new Set();setInterval(()=>{const kind=Squishy3D.diagnostics.peerMoves[0]?.kind;if(kind)seen.add(kind)},30)});
  try{
    await a.screenshot({path:'test-results/sky.png'});
    await a.keyboard.down('w');await a.waitForFunction(()=>tricks.kind==='rescue');await a.keyboard.up('w');
    await a.waitForTimeout(500);
    for(let n=1;n<=3;n++)await Promise.all([go(a,n),go(b,n)]);
    await a.screenshot({path:'test-results/switches.png'});
    await a.click('#context');await b.waitForFunction(()=>ONLINE.sky.pressed.some(Boolean));
    await b.waitForFunction(()=>$('wgo').textContent.includes(ONLINE.sky.pressed[0]?'pink':'blue'));
    await b.click('#context');await a.waitForFunction(()=>ONLINE.sky.open);
    await a.waitForTimeout(650);
    for(let n=4;n<=5;n++)await Promise.all([go(a,n),go(b,n)]);
    for(const p of [a,b])await p.waitForFunction(()=>room.done&&paidSky===ONLINE.sky.start);
    assert.deepEqual(await a.evaluate(()=>estate.cargo),[before[0],before[1]+8,before[2]+5]);
    console.log(await b.evaluate(()=>[...seen]));
    assert.ok(await b.evaluate(()=>seen.has('spring')&&seen.has('balance')));
    await a.click('#retreat');await a.waitForFunction(()=>!room);
    assert.deepEqual(errors,[]);
    console.log('Shared switches, recovery, remote spring and landing, team reward and exit passed');
  }catch(e){console.log(await state(a),await state(b),errors);throw e}
}finally{await browser.close();await game.close()}
