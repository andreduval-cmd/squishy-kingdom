import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createGameServer} from '../server/index.js';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
const game=createGameServer();
await new Promise(resolve=>game.server.listen(0,'127.0.0.1',resolve));
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:'+game.server.address().port;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,args:[
  '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--enable-unsafe-swiftshader','--use-angle=swiftshader'
]});
const errors=[];
async function player(name,code){
  const c=await browser.newContext({viewport:{width:844,height:390}});
  const p=await c.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(30000);
  await p.addInitScript(()=>localStorage.sqTut='1');
  await p.goto(base);
  await p.evaluate(({name,code})=>{
    looked=1;ld=dayN();hg=HD?.key||0;showSrv();$('online-name').value=name;
    enter('priv',code);clearTimeout(daily);closeModal();
  },{name,code});
  await p.waitForFunction(()=>ONLINE.connected&&ONLINE.code);
  await p.evaluate(()=>visitHouse(2));
  await p.click('#playMenu');await p.click('[data-tool=voice-open]');
  if(!code)await p.screenshot({path:'test-results/voice-options.png'});
  await p.click('#voice-join');
  await p.waitForFunction(()=>ONLINE.voice.joined);
  assert.equal(await p.evaluate(()=>!!ONLINE.voice.stream),false);
  return p;
}
try{
  const a=await player('Poppy');
  const b=await player('Mint',await a.evaluate(()=>ONLINE.code));
  await b.waitForFunction(()=>ONLINE.voice.peers.size===1);
  await b.evaluate(()=>{
    const v=ONLINE.voice;
    const meter=v.context.createAnalyser();
    [...v.peers.values()][0].gain.connect(meter);
    window.level=()=>{const values=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(values);return Math.max(...values)};
  });
  await a.click('#voice-mic');
  await a.waitForFunction(()=>ONLINE.voice.stream?.active);
  await b.waitForFunction(()=>level()>.01);
  await b.screenshot({path:'test-results/voice.png'});
  await b.getByRole('button',{name:'Mute Poppy',exact:true}).click();
  await b.waitForTimeout(600);
  assert.equal(await b.evaluate(()=>level()),0);
  await b.getByRole('button',{name:'Unmute Poppy'}).click();
  await b.waitForFunction(()=>level()>.01);
  await a.evaluate(()=>{window.track=ONLINE.voice.stream.getTracks()[0];room.p.x=590});
  await b.waitForFunction(()=>{const g=[...ONLINE.voice.peers.values()][0]?.gain.gain.value;return g>.42&&g<.55});
  await a.evaluate(()=>room.p.x=750);
  await b.waitForFunction(()=>ONLINE.voice.peers.size===0);
  await b.waitForTimeout(250);
  assert.equal(await b.evaluate(()=>level()),0);
  await a.evaluate(()=>room.p.x=400);
  await b.waitForFunction(()=>[...ONLINE.voice.peers.values()][0]?.level===1);
  await a.click('#voice-mic');
  assert.equal(await a.evaluate(()=>track.readyState),'ended');
  await b.waitForFunction(()=>![...ONLINE.voice.peers.values()][0].mic);
  await b.click('#voice-mic');
  await b.waitForFunction(()=>ONLINE.voice.stream?.active);
  await a.waitForFunction(()=>[...ONLINE.voice.peers.values()][0].next>0);
  await a.click('#voice-leave');
  await a.click('#voice-create');
  await a.waitForFunction(()=>ONLINE.voice.partyCode);
  const party=await a.evaluate(()=>ONLINE.voice.partyCode);
  await b.waitForFunction(()=>!ONLINE.voice.peers.size);
  await b.evaluate(()=>window.track=ONLINE.voice.stream.getTracks()[0]);
  await b.click('#voice-leave');
  assert.equal(await b.evaluate(()=>track.readyState),'ended');
  await b.fill('#voice-code',party);
  await b.click('#voice-form button');
  await b.waitForFunction(()=>ONLINE.voice.joined&&ONLINE.voice.peers.size===1);
  assert.equal(await b.evaluate(()=>!!ONLINE.voice.stream),false);
  await a.evaluate(()=>leaveHouse());
  await b.click('#voice-mic');
  await a.waitForFunction(()=>[...ONLINE.voice.peers.values()][0]?.level===1);
  await b.evaluate(()=>{
    window.track=ONLINE.voice.stream.getTracks()[0];
    Object.defineProperty(document,'hidden',{configurable:true,value:true});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await b.waitForFunction(()=>track.readyState==='ended'&&ONLINE.voice.context.state==='suspended');
  assert.equal(await b.evaluate(()=>ONLINE.voice.partyCode),party);
  await b.evaluate(()=>{
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await b.waitForFunction(()=>ONLINE.voice.context.state==='running'&&!ONLINE.voice.stream);
  await b.click('#voice-mic');
  await b.waitForFunction(()=>ONLINE.voice.stream?.active);
  await b.evaluate(()=>{window.track=ONLINE.voice.stream.getTracks()[0];ONLINE.disconnect()});
  assert.equal(await b.evaluate(()=>track.readyState),'ended');
  await a.waitForFunction(()=>!ONLINE.voice.peers.size);
  await a.click('#voice-leave');
  assert.equal(await a.evaluate(()=>ONLINE.voice.context),null);
  assert.deepEqual(errors,[]);
  console.log('Proximity gain, cutoff, two-way audio, mute, party switching, cross-scene voice and disconnect passed');
}finally{await browser.close();await game.close()}
