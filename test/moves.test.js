import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/routes.js';
import '../assets/play.js';
import {toyState,toyAction} from '../server/toys.js';
import {RoofRun} from '../src/roofRun.js';

test('a charged launch allows one airborne jump and slam resets only on landing',()=>{
  const moves=new PlushMoves(),launches=[];
  moves.charge(false);
  moves.step(.9,false);
  moves.jump(false,(...a)=>launches.push(a));
  moves.jump(true,(...a)=>launches.push(a));
  moves.jump(true,(...a)=>launches.push(a));
  assert.deepEqual(launches,[['jump',1],['double',1]]);
  let hits=0;
  moves.dodge(true,false,0,()=>hits++);
  moves.step(.1,true,()=>hits++);
  assert.equal(moves.kind,'slam');
  moves.step(.1,false,()=>hits++);
  moves.step(.1,false,()=>hits++);
  assert.equal(hits,2);
  assert.equal(moves.kind,'impact');
});
test('climbing reaches supported roof height at different frame rates',()=>{
  for(const fps of [24,60,120]){
    const moves=new PlushMoves(),roof={id:1,x:0,z:0,w:2,d:2,h:4},r=new RoofRun([roof]);
    assert.equal(moves.mount(r,0,7),false);
    assert.ok(moves.mount(r,0,2.1));
    let pos;
    for(let i=0;i<fps*1.2;i++)moves.step(1/fps,true,()=>{},r,(...p)=>pos=p);
    assert.equal(r.rest,roof);
    assert.equal(pos[2],4);
    assert.ok(pos[1]<2);
    assert.ok(r.jump(pos[0],pos[1]));
  }
});
test('only one player can carry a toy, and disconnects release it in the correct scene',()=>{
  const room={players:new Set()};
  const player=id=>({room,player:{id,scene:'world',zone:-1,x:400,y:505}});
  const a=player('a'),b=player('b');
  room.players.add(a);room.players.add(b);
  const take={action:'take',yaw:0};
  toyAction(a,take);toyAction(b,take);
  const items=toyState(room)['world-1'];
  assert.equal(items[0].owner,'a');
  assert.ok(items.every(t=>t.owner!=='b'));
  toyAction(b,{action:'throw',yaw:0});
  assert.equal(items[0].owner,'a');
  room.players.delete(a);toyState(room);
  assert.equal(items[0].owner,null);
  b.player.x=700;toyAction(b,take);
  assert.ok(items.every(t=>!t.owner));
});
test('throws bounce and reset and ground slams launch nearby loose objects',()=>{
  const p={x:16,z:20,y:0,id:'a'},items=PlayToys.create('world-1');
  assert.ok(PlayToys.act(items,p,'take',0,0));
  assert.ok(PlayToys.act(items,p,'throw',Math.PI,0));
  PlayToys.step(items,'world-1',950);
  assert.ok(items[0].hit&&items[0].z>17.2&&items[0].flight.z>0);
  PlayToys.step(items,'world-1',13000);
  assert.equal(items[0].flight,null);
  PlayToys.act(items,p,'impact',0,14000);
  assert.ok(items[0].flight&&!items[2].flight);
});
