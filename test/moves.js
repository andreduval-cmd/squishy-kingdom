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
  await b.evaluate(()=>{
    window.seen={};
    function samples(){
      const p=Squishy3D.diagnostics.peerMoves[0];
      if(p?.kind)seen[p.kind]=true;
      if(p?.carry)seen.carry=true;
      if(p?.height>1)seen.height=true;
      requestAnimationFrame(samples);
    }
    samples();
  });
  const saw=async key=>{
    try{await b.waitForFunction(k=>seen[k],key,{timeout:8500})}
    catch(e){console.log(key,await b.evaluate(()=>seen),await a.evaluate(()=>[WS.p,WS.z,tricks.pose]));throw e}
  };
  // Step away from Mint's Talk radius to target the ball.
  await a.evaluate(()=>{WS.p.x=440});
  await a.waitForFunction(()=>$('context').dataset.text==='Grab');
  await a.click('#context');
  await saw('carry');
  await a.screenshot({path:'test-results/carry.png'});
  await a.keyboard.press('f');
  await saw('throw');
  await b.waitForFunction(()=>ONLINE.toys['world-1'][0].flight);
  await a.keyboard.down('Space');
  await saw('charge');
  await a.waitForFunction(()=>tricks.pose?.t>=.9);
  await a.keyboard.up('Space');
  await saw('boost');await saw('height');
  await a.keyboard.press('Space');
  await saw('double');
  await a.keyboard.press('r');
  await saw('impact');
  await a.waitForFunction(()=>WS.z===0);
  for(const sprint of [false,true]){
    await a.evaluate(()=>{Object.assign(WS.p,{x:400,y:505});WS.vx=WS.vy=0;Squishy3D.resetLook()});
    if(sprint)await a.keyboard.down('Shift');
    await a.keyboard.press('r');await saw(sprint?'slide':'roll');
    await a.waitForFunction(()=>!tricks.cool);await a.keyboard.up('Shift');
  }
  await a.evaluate(()=>{Object.assign(WS.p,{x:400,y:449});WS.vx=WS.vy=0});
  await a.keyboard.press('c');
  await saw('climb');
  await a.waitForFunction(()=>WS.roofRun?.rest?.id==='League');
  await b.waitForFunction(()=>Squishy3D.diagnostics.peerMoves[0]?.height>3.8);
  console.log('Remote poses and height',await b.evaluate(()=>seen));
  await a.evaluate(()=>{
    estate.tutorialSkipped=true;estate.tutorialComplete=true;
    estate.plots=[1,0,0,0,0,0];estate.levels=[1,0,0,0,0,0];
    estate.positions=[[0,6],[0,-2],[6,6],[6,-4],[-6,6],[-6,-4]];
    enterEstateWorld();
  });
  await a.click('[data-invite]');
  await a.waitForFunction(()=>estateWorldSession.invite);
  const invite=await a.evaluate(()=>new URL(estateWorldSession.invite).searchParams.get('kingdom'));
  await b.evaluate(code=>enterEstateWorld(code),invite);
  await b.waitForFunction(()=>estateWorldSession.peers===1);
  await b.click('.estate-world [data-grab]');
  await b.waitForFunction(()=>estateWorldSession.holding);
  await a.waitForFunction(()=>estateWorldSession.peerMoves[0]?.carry);
  await b.click('.estate-world [data-grab]');
  await a.waitForFunction(()=>!estateWorldSession.peerMoves[0]?.carry);
  await a.keyboard.down('w');
  await a.waitForFunction(()=>estateWorldSession.position.z<8.55);
  await a.keyboard.up('w');
  await a.click('.estate-world [data-climb]');
  await b.waitForFunction(()=>estateWorldSession.peerMoves[0]?.height>2);
  assert.equal(await a.evaluate(()=>estateWorldSession.owner),true);
  console.log('Kingdom guest pickup and throw, host climb passed');
  assert.deepEqual(errors,[]);
}finally{await browser.close();await game.close()}
