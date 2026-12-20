import test from 'node:test';
import assert from 'node:assert/strict';
import {FollowLook} from '../src/followLook.js';

test('swipes ease to the same heading at different frame rates without overshooting',()=>{
  for(const fps of [24,60,120]){
    const look=new FollowLook();
    look.drag(-200,-600);
    assert.equal(look.yaw,0);
    for(let i=0;i<fps;i++){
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
  look.drag(90,0);
  for(let i=0;i<30;i++)look.update(1/60,0,1.5,false);
  assert.ok(look.yaw<6);
});

test('a held sideways or reverse input stays straight as the camera settles behind it',()=>{
  for(const fps of [24,60,120])for(const offset of [-Math.PI/2,Math.PI/2,Math.PI]){
    const look=new FollowLook();
    for(let i=0;i<fps*2;i++){
      const heading=look.movementYaw(true)+offset;
      assert.equal(heading,offset);
      const previous=look.yaw;
      look.update(1/fps,0,heading,false);
      assert.ok(Math.abs(look.yaw-previous)<=3.6/fps+1e-6);
    }
    assert.ok(Math.abs(look.yaw-offset)<.005);
    look.movementYaw(false);
    assert.equal(look.movementYaw(true),look.yaw);
  }
});
test('free look breaks the steering lock and reduced motion skips automatic turns',()=>{
  const look=new FollowLook();
  look.movementYaw(true);
  look.update(.1,0,1,true);
  assert.equal(look.yaw,0);
  look.drag(100,0);
  look.update(.1,0,1,false);
  assert.ok(look.yaw<0);
  assert.equal(look.movementYaw(true),look.yaw);
});
