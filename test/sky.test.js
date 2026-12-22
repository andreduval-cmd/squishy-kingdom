import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/sky.js';

function run(){
  const s=SkyCourse.create(1000);
  let now=1000;
  const sample=(id,i,lift=0,y)=>{
    now+=250;
    return SkyCourse.sample(s,{scene:'sky',id,x:SkyCourse.pads[i][0],y:y??SkyCourse.y(i,now),lift},now);
  };
  const jump=(id,i)=>{sample(id,i-1,40);return sample(id,i)};
  return {s,sample,jump};
}
test('sky crossing requires a jump and the correct sequence of landings',()=>{
  const {s,sample,jump}=run();
  sample('a',0);sample('a',1);sample('a',2,60);sample('a',3);
  assert.equal(s.players.a.pad,0);
  sample('a',0);
  jump('a',1);jump('a',2);jump('a',3);jump('a',4);
  assert.equal(s.players.a.pad,3);
  assert.ok(s.spring);
  sample('a',3,0,447);sample('a',3,0,553);
  assert.ok(s.open);
  jump('a',4);assert.deepEqual(jump('a',5),{start:1000,team:false});
  assert.equal(sample('a',5),undefined);
});
test('switches are shared within the room but rewards and checkpoints are individual',()=>{
  const {s,sample,jump}=run();
  for(const id of ['a','b']){
    sample(id,0);
    for(let i=1;i<=3;i++)jump(id,i);
  }
  sample('a',3,0,447);sample('b',3,0,447);assert.equal(s.open,0);
  sample('b',3,0,553);
  assert.ok(s.open);
  assert.equal(SkyCourse.create(2000).open,0);
  for(const id of ['a','b']){
    jump(id,4);assert.equal(jump(id,5).team,true);
    assert.equal(sample(id,5),undefined);
  }
});
