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
