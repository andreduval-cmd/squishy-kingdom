import {mkdir} from 'node:fs/promises';import {chromium} from 'playwright';import assert from 'node:assert/strict';import {createGameServer} from '../server/index.js';
await mkdir('test-results',{recursive:true});const game=createGameServer();await new Promise(r=>game.server.listen(0,'127.0.0.1',r));const base=process.env.TEST_BASE_URL||`http://127.0.0.1:${game.server.address().port}`;
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||undefined,headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[];let p;try{const c=await browser.newContext({hasTouch:true,viewport:{width:844,height:390}});await c.addInitScript(()=>localStorage.sqTut='1');p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.evaluate(()=>{looked=1;ld=dayN();hg=HD?.key||0;enter('solo');clearTimeout(daily);closeModal();});
await p.waitForFunction(()=>window.Squishy3D?.ready);

for(const width of [390,1280]){
  const height=width===390?844:720;
  await p.setViewportSize({width,height});
  for(const first of [false,true]){
    await p.evaluate(()=>{Squishy3D.resetLook();destination=null;WS.vx=WS.vy=0});
    if(first)await p.keyboard.press('v');
    await p.mouse.move(width*.4,height*.45);await p.mouse.down();
    await p.mouse.move(width*.4+3,height*.45);
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(()=>Squishy3D.angle),0);
    await p.mouse.move(width*.65,height*.45,{steps:6});await p.mouse.up();
    await p.waitForFunction(()=>Math.abs(Squishy3D.angle+Math.PI/4)<.01,null,{timeout:6000});
    assert.equal(await p.evaluate(()=>Squishy3D.diagnostics.chasing),!first);
    if(first)await p.keyboard.press('v');
  }
  await p.keyboard.press('v');
  await p.click('#recenter');
  await p.waitForFunction(()=>Squishy3D.diagnostics.chasing&&Math.cos(Squishy3D.angle-Squishy3D.diagnostics.facing)<-.999);
  const rect=await p.locator('#recenter').boundingBox();
  assert.ok(rect.width>=44&&rect.height>=44&&rect.x+rect.width<=width);
  assert.ok(rect.y>await p.locator('#playMenu').evaluate(b=>b.getBoundingClientRect().bottom));
  await p.click('#playMenu');await p.click('[data-tool=gear]');
  const slider=p.locator('#cameraSpeed');
  await slider.press('End');
  assert.equal(await p.evaluate(()=>Squishy3D.cameraSpeed()),2);
  await slider.press('Home');
  assert.equal(await p.evaluate(()=>Squishy3D.cameraSpeed()),.5);
  await p.evaluate(()=>{closeModal();showSet()});
  assert.equal(await slider.inputValue(),'0.5');
  for(let i=0;i<5;i++)await slider.press('ArrowRight');
  assert.equal(await p.evaluate(()=>Squishy3D.cameraSpeed()),1);
  await p.evaluate(()=>closeModal());
}
await p.setViewportSize({width:390,height:844});
await p.evaluate(()=>{Object.assign(WS.p,{x:400,y:570});Squishy3D.resetLook()});
await p.waitForFunction(()=>Squishy3D.diagnostics.buildingOpacity.some(v=>v<.15),null,{timeout:8000});
await p.screenshot({path:'test-results/transparent.png'});
await p.evaluate(()=>Squishy3D.resetLook(Math.PI/2));
await p.waitForFunction(()=>Squishy3D.diagnostics.buildingOpacity.every(v=>v===1),null,{timeout:8000});
await p.click('#recenter');
await p.waitForFunction(()=>Math.cos(Squishy3D.angle-Squishy3D.diagnostics.facing)<-.999);
const result=await p.evaluate(()=>{
  // Hold a continuous circular stick gesture on the open paving in Crown Plaza.
  Squishy3D.resetLook();destination=null;WS.k={};WS.vx=WS.vy=0;
  Object.assign(WS.p,{x:400,y:480});
  const clock=performance.now.bind(performance);
  let time=clock(),last=0,maxStep=0,min=0,max=0;
  performance.now=()=>time;
  for(let i=0;i<60;i++){
    const t=i*Math.PI/30;
    worldStick.x=.3*Math.cos(t);worldStick.y=.3*Math.sin(t);
    for(let j=0;j<3;j++)wstep();
    time+=50;wdraw();
    const yaw=Squishy3D.angle;
    maxStep=Math.max(maxStep,Math.abs(yaw-last));last=yaw;min=Math.min(min,yaw);max=Math.max(max,yaw);
  }
  performance.now=clock;worldStick.reset();
  return {maxStep,span:max-min,closure:Math.hypot(WS.p.x-400,WS.p.y-480)};
});
console.log(result);
assert.ok(result.maxStep<=.361&&result.span<.6&&result.closure<10);
await p.evaluate(()=>{startTrip(0,true);parkSpot(615,605);Squishy3D.resetLook()});
await p.waitForTimeout(900);
await p.screenshot({path:'test-results/city-fade.png'});
await p.evaluate(()=>enterEstateWorld());
await p.locator('.estate-world .camera-center').click({timeout:6000});
await p.screenshot({path:'test-results/estate-camera.png'});
await p.locator('.estate-world [data-exit]').click();
assert.deepEqual(errors,[]);
console.log('Camera gestures, recenter, building fades, estate controls and plaza circle passed');
}finally{await browser.close();await game.close()}
