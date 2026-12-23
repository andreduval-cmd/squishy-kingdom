import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adaptiveResolution} from '../src/mobileRender.js';
import {createGameServer} from '../server/index.js';

test('mobile resolution drops on slow frames and recovers gradually',t=>{
  const doc=Object.getOwnPropertyDescriptor(globalThis,'document');
  globalThis.document={hidden:false};
  t.after(()=>{if(doc)Object.defineProperty(globalThis,'document',doc);else delete globalThis.document});
  let ratio=1.25,time=0;
  const sample=adaptiveResolution({getPixelRatio:()=>ratio,setPixelRatio:v=>ratio=v},1.25);
  const run=(fps,n)=>{for(let i=0;i<n;i++)sample(time+=1/fps,844,390)};
  run(20,200);assert.equal(ratio,.75);
  run(60,240);assert.ok(ratio>.75&&ratio<1.25);
  run(60,1200);assert.equal(ratio,1.25);
  document.hidden=true;run(10,40);assert.equal(ratio,1.25);
});

test('phone viewport and full game load separately, and compressed assets revalidate',async t=>{
  const game=createGameServer();
  t.after(()=>game.close());
  await new Promise(resolve=>game.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+game.server.address().port;
  const headers={'user-agent':'Android Mobile','accept-encoding':'gzip'};
  const shell=await fetch(base+'/?room=abc',{headers});
  assert.match(await shell.text(),/id="kingdom-game"/);
  const gamePage=await fetch(base+'/?room=abc&_game=1',{headers});
  assert.match(await gamePage.text(),/id="wstage"/);
  const js=await fetch(base+'/scene3d.js',{headers});
  assert.equal(js.headers.get('content-encoding'),'gzip');
  const length=Number(js.headers.get('content-length'));
  assert.ok(length>0&&length<(await js.arrayBuffer()).byteLength);
  assert.equal((await fetch(base+'/scene3d.js',{headers:{...headers,'if-none-match':js.headers.get('etag')}})).status,304);
});
