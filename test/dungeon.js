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
  const state=p=>p.evaluate(()=>[room?.p,room?.z,tricks.pose,ONLINE.dungeon,$('wgo').textContent]);
  const act=async(p,label)=>{
    await p.waitForFunction(l=>$('wgo').textContent.startsWith(l),label,{timeout:10000});
    await p.evaluate(()=>$('wgo').click());
  };
  const both=fn=>Promise.all([a,b].map(fn));
  try{
    for(const p of [a,b]){
      for(const sel of ['#playMenu','[data-tool=treasure-trail]','#dungeon-open','#dungeon-join'])await p.click(sel);
      await p.waitForFunction(()=>ONLINE.dungeon?.players[ONLINE.id]);
      await p.evaluate(()=>{
        window.beforeLoot=estate.cargo.slice();window.seen=new Set();
        setInterval(()=>seen.add(Squishy3D.diagnostics?.peerMoves?.[0]?.kind),40);
      });
    }
    await a.screenshot({path:'test-results/dungeon.png'});
    await both(async p=>{await act(p,'Find rune');await act(p,'Slam rune');await act(p,'Squeeze')});
    await act(a,'Board');
    await a.waitForFunction(()=>ONLINE.dungeon.players[ONLINE.id].crash);
    await a.screenshot({path:'test-results/rails.png'});
    await both(async p=>{await act(p,'Board');await act(p,'Jump rail 1');await act(p,'Jump rail 2')});
    await a.waitForFunction(()=>ONLINE.dungeon.awake);
    await a.screenshot({path:'test-results/guardian.png'});
    await both(async p=>{await act(p,'Find seal');await act(p,'Slam seal')});
    await a.waitForFunction(()=>ONLINE.dungeon.seals.filter(Boolean).length===2);
    await act(a,'Find seal');await act(a,'Slam seal');
    await both(async p=>{
      await act(p,'Find chest');await act(p,'Open chest');
      await p.waitForFunction(()=>paidDungeon===ONLINE.dungeon.start);
      assert.deepEqual(await p.evaluate(()=>estate.cargo.map((n,i)=>n-beforeLoot[i])),[8,5,8]);
      assert.ok(await p.evaluate(()=>seen.has('squeeze')&&seen.has('vaultHop')));
    });
    assert.deepEqual(errors,[]);
    await a.click('#retreat');await a.waitForFunction(()=>!room);
    console.log('Two-player dungeon, retry, shared seals, team loot and exit passed');
  }catch(e){console.log(await state(a),await state(b),errors);throw e}
}finally{await browser.close();await game.close()}
