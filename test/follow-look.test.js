import test from 'node:test';
import assert from 'node:assert/strict';
import {FollowLook,turnBody,cameraSpeed} from '../src/followLook.js';

test('swipes ease to the same heading at different frame rates without overshooting',()=>{
  for(const fps of [24,60,120]){
    const look=new FollowLook();
    look.drag(-.9*390/Math.PI,-600,390);
    assert.equal(look.yaw,0);
    for(let i=0;i<fps*2;i++){
      const previous=look.yaw;
      look.update(1/fps,0,null,false);
      assert.ok(look.yaw>=previous && look.yaw<=.9);
      assert.ok(look.yaw-previous<=7/fps+.00001);
    }
    assert.ok(Math.abs(look.yaw-.9)<.001);
    assert.ok(look.pitch<=1.22);
  }
});
test('guided turns take the short way around north and yield to manual input',()=>{
  const look=new FollowLook();
  look.goal=look.yaw=2*Math.PI-.02;
  look.update(.03,0,.02,false);
  assert.ok(look.yaw>2*Math.PI-.02);
  look.drag(90,0,390);
  for(let i=0;i<30;i++)look.update(1/60,0,1.5,false);
  assert.ok(look.yaw<6);
});

test('sideways and reverse input turn the plush while keeping the camera bearing',()=>{
  for(const fps of [24,60,120])for(const offset of [-Math.PI/2,Math.PI/2,Math.PI]){
    const look=new FollowLook();
    for(let i=0;i<fps*2;i++){
      const heading=look.movementYaw(true,false,false)+offset;
      assert.equal(heading,offset);
      const previous=look.yaw;
      look.update(1/fps,0,look.follow(heading,1/fps),false);
      assert.ok(Math.abs(look.yaw-previous)<=3.6/fps+1e-6);
    }
    assert.equal(look.yaw,0);
    look.movementYaw(false);
    assert.equal(look.movementYaw(true),look.yaw);
  }
});
test('free look breaks the steering lock and reduced motion skips automatic turns',()=>{
  const look=new FollowLook();
  look.movementYaw(true);
  look.update(.1,0,1,true);
  assert.equal(look.yaw,0);
  look.drag(100,0,390);
  look.update(.1,0,1,false);
  assert.ok(look.yaw<0);
  assert.equal(look.movementYaw(true),look.yaw);
});

test('quarter-width swipes settle to the chosen gain in either view',()=>{
  for(const width of [390,1280])for(const first of [true,false])for(const gain of [.5,1,2]){
    cameraSpeed(gain);
    const look=new FollowLook();look.reset(first);
    look.drag(width/4,20,width,first);
    for(let i=0;i<100;i++)look.update(1/60,0,null,false);
    assert.ok(Math.abs(look.yaw+Math.PI/4*gain)<.001);
    assert.ok(Math.abs(look.pitch-look.tilt)<.001);
  }
  cameraSpeed(1);
});
test('reverse turns stay under 450 degrees per second and forward tracking lags',()=>{
  for(const fps of [24,60,120]){
    const look=new FollowLook();
    let angle=0;
    for(let i=0;i<fps;i++){
      const next=turnBody(angle,Math.PI,1/fps);
      assert.ok(next>=angle&&next-angle<=2.5*Math.PI/fps+1e-6);
      angle=next;
      look.movementYaw(true,false,true);
      look.update(1/fps,0,look.follow(Math.PI/4,1/fps),false);
      if(i===0)assert.ok(look.yaw>0&&look.yaw<.16);
    }
    assert.ok(Math.PI-angle<.001);
    assert.ok(Math.abs(look.yaw-Math.PI/4)<.005);
  }
});
