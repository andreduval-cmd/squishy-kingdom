import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {rigPlush,animatePlush} from '../src/plushMotion.js';

function character(){
  const body=new Group();
  for(const side of [-1,1])for(const name of ['ear','arm','foot']){
    const part=new Group();part.userData[name]=side;body.add(part);
  }
  return {userData:{body,motion:rigPlush(body),spring:0,velocity:0}};
}

test('running swings opposite paws and the stride settles when stopped',()=>{
  const a=character(),m=a.userData.motion;
  let high=0,low=0;
  for(let i=0;i<90;i++){
    animatePlush(a,1/60,i/60,11,0,false,false);
    const reach=m.feet[0].position.z-m.feet[1].position.z;
    high=Math.max(high,reach);low=Math.min(low,reach);
    if(Math.abs(reach)>.55)assert.ok(reach*m.arms[0].joint.rotation.x>0);
  }
  assert.ok(high>.6&&low<-.6);
  for(let i=0;i<120;i++)animatePlush(a,1/60,i/60,0,0,false,false);
  assert.ok(Math.abs(m.ear)<.01&&Math.abs(m.arms[0].joint.rotation.x)<.01);
});

for(const fps of [24,60,120])test('airborne tuck, landing squash and recovery at '+fps+' fps',()=>{
  const a=character(),{body,motion}=a.userData;
  let low=1,high=1;
  for(let i=0;i<=fps*3;i++){
    const t=i/fps;
    animatePlush(a,1/fps,t,0,Math.max(0,8*t-8*t*t),false,false);
    if(i===fps/2){
      assert.ok(motion.feet[0].position.y>.24);
      assert.ok(motion.arms[1].joint.rotation.z>1);
    }
    if(t>=1){low=Math.min(low,body.scale.y);high=Math.max(high,body.scale.y);}
    assert.ok(Math.abs(body.scale.x*body.scale.y*body.scale.z-1)<1e-6);
  }
  assert.ok(low<.75&&high>1.055);
  assert.ok(Math.abs(body.scale.y-1)<.02);
  assert.ok(Math.abs(motion.ear)<.01);
});

test('reduced motion keeps the resting pose through a running jump',()=>{
  const a=character();
  for(const lift of [0,.3,1,.4,0,0]){
    animatePlush(a,1/30,1,9,lift,false,true);
    assert.equal(a.userData.body.scale.y,1);
    assert.equal(a.userData.motion.ears[0].joint.rotation.x+0,0);
  }
});
