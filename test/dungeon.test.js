import test from 'node:test';
import assert from 'node:assert/strict';
import '../assets/dungeon.js';
import '../assets/routes.js';

test('shared stars, individual minecart retries and one chest per rider',()=>{
  const s=Hollow.create(100);
  const sample=(id,[x,y],now,kind,lift=0)=>Hollow.sample(s,{scene:'dungeon',id,x,y,lift,pose:{kind}},now);
  const slam=(id,point,t)=>{sample(id,point,t,'slam',45);sample(id,point,t+100,'impact')};
  sample('a',Hollow.runes[0],200,'impact');
  assert.equal(s.runes[0],null);
  slam('a',Hollow.runes[0],300);
  slam('b',Hollow.runes[1],500);
  assert.equal(s.open,600);
  for(const id of ['a','b']){
    sample(id,[445,500],650);
    Hollow.action(s,id,'board',660);
    assert.equal(s.players[id].stage,0);
    sample(id,[351,500],800,'squeeze');
    sample(id,[445,500],1000);
    Hollow.action(s,id,'board',1100);
    Hollow.action(s,id,'hop',1200);
    assert.equal(Hollow.cart(s.players[id],2750).z,68);
  }
  Hollow.action(s,'a','hop',3400);
  Hollow.step(s,6500);
  assert.equal(s.players.a.stage,3);
  assert.equal(s.players.b.stage,1);
  sample('a',[1050,500],6600);
  assert.equal(Hollow.action(s,'a','claim',6601),undefined);
  Hollow.seals.forEach((point,i)=>slam('a',point,7000+i*300));
  for(const id of ['a','b'])sample(id,[1050,500],8200);
  assert.equal(Hollow.action(s,'b','claim',8300),undefined);
  assert.deepEqual(Hollow.action(s,'a','claim',8300),{start:100,team:true});
  assert.equal(Hollow.action(s,'a','claim',8500),undefined);
});

test('dungeons are the final checkpoint on five distinct bridges',()=>{
  assert.deepEqual(KingdomRoutes.trails.flatMap((v,i)=>v.at(-1)==='dungeon'?[i]:[]),[2,5,7,10,12]);
});
