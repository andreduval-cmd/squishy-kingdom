import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,MeshBasicMaterial} from 'three';
import {fadeBuilding} from '../src/visibility.js';
import {FollowLook,headingDelta} from '../src/followLook.js';

test('Only the obstructing building fades, including trim, and its original materials return',()=>{
  const group=new Group(),wall=new Mesh(),trim=new Mesh(),neighbor=new Mesh();
  const shared=wall.material;
  neighbor.material=shared;wall.castShadow=true;
  group.add(wall,trim);
  const first=fadeBuilding(group,true,1/60);
  assert.ok(first>0.12&&first<1);
  assert.equal(trim.material.opacity,first);
  assert.equal(neighbor.material.opacity,1);
  assert.equal(wall.material.depthWrite,false);
  assert.equal(group.visible,true);
  const paint=new MeshBasicMaterial({color:0x44ddbb});
  trim.material=paint;
  for(let i=0;i<45;i++)fadeBuilding(group,true,1/60);
  assert.ok(wall.material.opacity<.15);
  for(let i=0;i<45;i++)fadeBuilding(group,false,1/60);
  assert.equal(wall.material,shared);
  assert.equal(trim.material,paint);
  assert.equal(wall.castShadow,true);
});

test('Recenter takes the short arc, levels pitch and keeps the steering axis',()=>{
  const look=new FollowLook();
  look.yaw=look.goal=Math.PI-.4;
  look.pitch=look.tilt=1.1;
  const steering=look.movementYaw(true);
  look.recenter(.2);
  for(let i=0;i<65;i++)look.update(1/60,0,0,false);
  assert.ok(Math.abs(headingDelta(.2+Math.PI,look.yaw))<.005);
  assert.ok(Math.abs(look.pitch-.67)<.005);
  assert.equal(look.movementYaw(true),steering);
});
