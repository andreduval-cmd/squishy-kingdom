import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/arena.js';
import '../assets/play.js';

test('shared hits, falling stomps, recovery and the locked boss',()=>{
  const a=PillowArena.create(10000);
  const p={id:'one',x:263,y:500,lift:45},q={id:'two',x:583,y:500,lift:0,pose:{kind:'impact'}};
  const tick=t=>PillowArena.step(a,t,[p,q],[]);
  tick(10000);
  assert.deepEqual(a.foes.map(e=>e.hp),[2,2,5]);
  p.lift=15;tick(10100);
  assert.equal(a.players.one.bounce,10100);
  q.x=263;tick(10200);
  assert.equal(a.foes[0].hp,1);
  tick(10800);
  assert.equal(a.foes[0].hp,0);
  assert.equal(a.players.two.hits,1);
  assert.equal(a.bossAt,0);
});
test('shockwaves flatten grounded players and spare jumping players',()=>{
  const a=PillowArena.create(10000);
  a.foes[0].hp=a.foes[1].hp=0;a.bossAt=11000;
  PillowArena.step(a,13900,[],[]);
  assert.ok(a.wave);
  const p={x:a.wave.x-84,y:a.wave.y};
  PillowArena.step(a,14300,[{...p,id:'jump',lift:36},{...p,id:'ground',lift:0}],[]);
  assert.equal(a.players.ground.bonk,14300);
  assert.equal(a.players.jump.bonk,0);
});
test('one thrown toy scores once and cannot credit a player who left',()=>{
  const a=PillowArena.create(10000),p={id:'one',x:100,y:500,lift:0};
  const t={x:263/25,z:20,y:1,flight:{start:10000,by:p.id,x:8,z:0}};
  PillowArena.step(a,10000,[p],[t]);
  assert.equal(a.players.one.hits,1);
  assert.equal(t.flight.by,null);
  assert.ok(t.flight.x<0);
  t.flight.by=p.id;
  PillowArena.step(a,11700,[],[t]);
  assert.equal(a.foes[0].hp,1);
});
