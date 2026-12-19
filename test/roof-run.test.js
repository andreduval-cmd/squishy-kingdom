import test from 'node:test';
import assert from 'node:assert/strict';
import {RoofRun} from '../src/roofRun.js';

for(const fps of [25,60,120])test('roof chain, rest and drop at '+fps+' fps',()=>{
  let count=0;
  const a={id:0,x:0,z:0,w:2,d:2,h:4};
  const b={...a,id:1,x:10,h:4.77};
  const run=new RoofRun([a,b],()=>count++);
  assert.equal(run.jump(20,20),false);
  assert.ok(run.jump(0,4));
  assert.equal(run.canEnter(0),false);
  assert.equal(run.jump(0,4),false);
  let peak=0,x=0,z=4;
  for(let i=0;i<6*fps;i++){
    if(run.canEnter(0))z=0;
    if(run.boost)x=Math.min(10,x+10/fps);
    run.step(x,z,1/fps);
    peak=Math.max(peak,run.squash(0));
  }
  assert.ok(peak>.2);
  assert.equal(count,2);
  assert.equal(run.rest,b);
  assert.equal(run.air,0);
  for(let i=0;i<fps;i++)run.step(15,0,1/fps);
  assert.equal(run.height,0);
  assert.equal(run.active,false);
  assert.equal(run.canEnter(1),false);
});
