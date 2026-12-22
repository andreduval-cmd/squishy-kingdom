import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/yarn.js';

const game=YarnRally;
const player=(id,more={})=>({id,x:90,y:500,lift:0,scene:'yarn',pose:{kind:'ram',t:.3},...more});

test('only nearby, grounded players can hit and one dash cannot double score',()=>{
  const s=game.create(10000);
  for(const more of [{scene:'world'},{x:350},{lift:40},{ride:1},{pose:{kind:'ram',t:.1}}])
    game.contact(s,player('a',more),10000);
  assert.equal(s.hit,0);
  game.contact(s,player('a'),10010);
  game.contact(s,player('a'),10250);
  assert.equal(s.players.a.hits,1);
  assert.ok(s.vx>0&&s.vy<0);
});

test('airborne slams and slower hand pushes are distinct and rails bounce the ball',()=>{
  const s=game.create(10000);
  game.contact(s,player('a',{pose:null,x:105,moving:true}),10001);
  assert.equal(s.kind,'push');
  game.contact(s,player('a',{lift:53}),10500);
  game.contact(s,player('a',{x:144,y:545,pose:{kind:'impact'}}),10600);
  assert.equal(s.kind,'impact');
  game.step(s,10900,assert.fail);
  assert.ok(s.wall&&s.vy>0&&s.y>=423);
});

test('only contributors get one payout after three ordered goals and rounds reset',()=>{
  const s=game.create(10000),paid=[];
  game.contact(s,player('spectator',{x:400}),10000);
  let now=10000;
  for(let i=0;i<3;i++){
    game.contact(s,player(i===1?'b':'a',{x:s.x-50,y:s.y}),now);
    for(let j=0;j<25;j++)game.step(s,now+=100,(id,prize)=>paid.push([id,prize.team]));
    assert.equal(s.gate,i+1);
  }
  assert.deepEqual(paid,[['a',true],['b',true]]);
  game.step(s,now+12000,assert.fail);
  assert.equal(s.gate,0);assert.deepEqual(s.players,{});
});
