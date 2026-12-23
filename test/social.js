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

  return p;
}
try{
  const a=await player('Poppy');
  const b=await player('Mint',await a.evaluate(()=>ONLINE.code));
  const friends=async p=>{await p.click('#playMenu');await p.click('[data-tool=friends-open]')};
  const action=(p,name)=>p.locator('#friends-panel').getByRole('button',{name,exact:true}).click();
  await friends(a);
  await action(a,'Add friend');
  await friends(b);
  await action(b,'Accept');
  await a.locator('#friends-panel').getByText('Online',{exact:true}).waitFor();
  await b.evaluate(()=>ONLINE.disconnect());
  await a.locator('#friends-panel').getByText('Offline',{exact:true}).waitFor();
  await b.reload();
  await b.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('priv');clearTimeout(daily);closeModal()});
  await b.waitForFunction(()=>ONLINE.connected&&ONLINE.friends.data?.contacts.length);
  assert.notEqual(await a.evaluate(()=>ONLINE.code),await b.evaluate(()=>ONLINE.code));
  await a.screenshot({path:'test-results/friends.png'});
  await action(a,'Invite to party');
  await friends(b);
  await action(b,'Join party');
  await b.waitForFunction(()=>ONLINE.voice.partyCode&&ONLINE.voice.peers.size===1);
  assert.equal(await a.evaluate(()=>ONLINE.code),await b.evaluate(()=>ONLINE.code));
  assert.equal(await b.evaluate(()=>!!ONLINE.voice.stream),false);
  await b.click('#voice-close');
  await action(a,'Invite to kingdom');
  await friends(b);
  await action(b,'Visit');
  await b.waitForFunction(()=>estateWorldSession?.peers===1&&!estateWorldSession.owner);
  await a.waitForFunction(()=>estateWorldSession?.peers===1&&estateWorldSession.owner);
  await a.click('[data-friends]');
  await action(a,'Remove');await action(a,'Confirm');
  await b.waitForFunction(()=>!ONLINE.friends.data.contacts.length);
  assert.deepEqual(errors,[]);
  console.log('Friend request, acceptance, offline and reload, direct cross-room party, kingdom visit and removal passed');
}finally{await browser.close();await game.close()}
