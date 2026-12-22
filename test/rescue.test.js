import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/rescue.js';

const c=CloudRescue;
test('chicks are exclusive to one carrier and abandoned flights release their chick',()=>{
  const s=c.create(10000);
  for(const id of ['a','b','c','d']){
    c.join(s,id);c.input(s,id,'launch',0,10000);
  }
  assert.deepEqual(s.chicks.map(x=>x.by),['a','b','c']);
  assert.equal(s.players.d.phase,'idle');
  c.leave(s,'b');c.input(s,'d','launch',0,11000);
  assert.equal(s.chicks[1].by,'d');
  const rewards=[];
  c.step(s,18200,(id,p)=>rewards.push([id,p]));
  c.step(s,18400,()=>assert.fail('duplicate'));
  assert.equal(rewards.length,6);
  assert.ok(rewards.every(([id,p])=>id!=='b'&&(!p.finish||p.team)));
  c.step(s,30200,()=>assert.fail('duplicate'));
  assert.deepEqual(s.chicks,[null,null,null]);
  assert.equal(s.players.a.phase,'idle');
});
test('ring scoring uses the crossing instant, not a later steering or lift sample',()=>{
  const s=c.create(10000),p=c.join(s,'a');
  c.input(s,'a','launch',0,10000);
  c.input(s,'a','flap',0,13450);
  c.input(s,'a','flap',0,13650);
  assert.equal(p.flap,13450);
  assert.ok(c.pose(p,13900).z>75);
  for(let t=14000;t<=14900;t+=100)c.input(s,'a','steer',1,t);
  c.input(s,'a','steer',0,14901);
  let prize;
  c.step(s,17200,(_,value)=>prize=value);
  assert.equal(prize.rings,3);
  assert.equal(p.mask,7);
  assert.equal(c.pose(p,17200).z,0);
});
test('solo rescue requires three deliveries and rejects premature relaunches',()=>{
  const s=c.create(10000),p=c.join(s,'p'),paid=[];
  for(let i=0;i<3;i++){
    const t=10000+i*10000;
    c.input(s,'p','launch',0,t);c.input(s,'p','launch',0,t+300);
    c.step(s,t+7200,(_,r)=>paid.push(r));
    if(i<2){
      c.input(s,'p','launch',0,t+7800);
      assert.equal(p.phase,'home');
      c.input(s,'p','return',0,t+7900);
      c.step(s,t+9900,()=>assert.fail('return reward'));
    }
  }
  assert.equal(paid.length,4);assert.equal(paid[3].team,false);
});
