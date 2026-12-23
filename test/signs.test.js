import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {tagPass} from '../src/signs.js';

test('the nearest three unobstructed labels share one budget and fade with distance',()=>{
  const camera=new T.PerspectiveCamera(60,1,.1,100);
  const pass=tagPass(),tags=Array.from({length:6},()=>new T.Sprite());
  function draw(distances,quiet=false){
    pass.begin(camera);
    pass.walls.push(new T.Box3(new T.Vector3(.4,-1,-3),new T.Vector3(1,1,-2)));
    tags.forEach((tag,i)=>pass.add(camera,tag,new T.Vector3(i===4?1:0,0,-4),distances[i],5,2,.5,!quiet));
    pass.finish(.1);
    return tags.map(t=>t.visible);
  }
  assert.deepEqual(draw([3,1,4,2,.5,6]),[true,true,false,true,false,false]);
  assert.ok(tags[1].scale.x>tags[0].scale.x);
  draw([4.8,1,6,2,.5,6]);
  assert.ok(tags[0].material.opacity>0&&tags[0].material.opacity<1);
  assert.ok(!draw([1,2,3,4,5,6],true).some(Boolean));
});
