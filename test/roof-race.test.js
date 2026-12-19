import test from 'node:test';
import assert from 'node:assert/strict';
import {roofLobby,roofClock,roofSample,leaveRoof} from '../server/roof-race.js';

function setup(index=0,zone=-1){
  const room={public:false};
  const players=['one','two'].map(id=>({id,name:id,zone,scene:'world',lift:0}));
  const [a,b]=players;
  const cmd=(p,action)=>roofLobby(room,p,{action,id:room.roof?.id,index},10);
  assert.ok(roofLobby({public:true},a,{action:'create',index},0));
  assert.equal(cmd(a,'create'),undefined);
  assert.ok(cmd(a,'start'));
  cmd(b,'join');
  assert.ok(cmd(b,'start'));
  cmd(a,'start');
  const r=room.roof;
  function sample(p,t,x,y,lift,checkpoint){
    Object.assign(p,KingdomRoutes.global(zone,{x,y}),{lift});
    return roofSample(room,p,{roofId:checkpoint==null?null:r.id,checkpoint},r.start+t);
  }
  for(const p of players)sample(p,-500,zone<0?400:185,zone<0?505:185,0);
  return {room,r,a,b,sample};
}
test('one bonus, no repeated payout, independent finishers and cleanup',()=>{
  const {room,r,a,b,sample}=setup();
  for(const p of [a,b]){
    sample(p,500,400,405,145);
    sample(p,1050,400,375,99,0);
    sample(p,1650,520,370,220);
  }
  const win=sample(b,2500,660,370,99,1);
  assert.deepEqual([win.place,win.bonusCoins,win.bonusCrystals],[1,50,3]);
  assert.equal(sample(b,2501,660,370,99,1),undefined);
  const second=sample(a,2600,660,370,99,1);
  assert.deepEqual([second.place,second.bonusCoins,second.bonusCrystals],[2,0,0]);
  roofClock(room,r.start+2700);roofClock(room,r.start+7000);
  assert.equal(room.roof,null);
});
test('early, wrong roof, ground contact and disconnected racers cannot win',()=>{
  const {room,r,a,b,sample}=setup();
  sample(a,-100,400,375,99,0);
  assert.equal(r.players.one.next,0);
  sample(a,0,400,505,0);
  sample(a,400,400,375,160);
  sample(a,1000,660,370,99,0);
  assert.ok(r.players.one.out);
  sample(b,400,400,375,155);
  sample(b,1400,400,505,0);
  assert.ok(r.players.two.out);
  leaveRoof(room,a.id);
  assert.equal(room.roof,null);
});
test('city circuit requires all four checkpoints in the correct city',()=>{
  const {a,b,r,sample}=setup(1,6);
  b.zone=0;
  sample(b,1000,185,98,81,0);
  assert.ok(r.players.two.out);
  for(const [i,[x,y]] of [[185,98],[615,98],[615,699],[185,699]].entries()){
    sample(a,500+1600*i,x,y,155);
    const result=sample(a,1000+1600*i,x,y,81,i);
    assert.equal(result?.place,i===3?1:undefined);
  }
});
