import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { createGameServer } from '../server/index.js';

async function fixture(t) {
  const game = createGameServer();
  await new Promise(resolve => game.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${game.server.address().port}`;
  t.after(() => game.close());
  async function client() {
    const ws = new WebSocket(base.replace('http', 'ws') + '/multiplayer');
    const messages = []; const waiters = [];
    const audio=[];
    ws.on('message', (data,binary) => {
      if(binary){audio.push(data);return}
      const msg = JSON.parse(data); messages.push(msg);
      for (const waiter of [...waiters]) if (waiter.predicate(msg)) { clearTimeout(waiter.timer); waiters.splice(waiters.indexOf(waiter), 1); waiter.resolve(msg); }
    });
    await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', reject); });
    return { ws, messages, audio, send: msg => ws.send(JSON.stringify(msg)), next: predicate => new Promise((resolve, reject) => {
      const waiter = { predicate, resolve }; waiter.timer = setTimeout(() => { waiters.splice(waiters.indexOf(waiter), 1); reject(Error('Message timeout')); }, 3000); waiters.push(waiter);
    }) };
  }
  return { game, base, client };
}

test('serves only game assets and health; denies arbitrary files and origins', async t => {
  const { base } = await fixture(t);
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(base + '/online.js')).status, 200);
  assert.equal((await fetch(base + '/assets/geist-latin.woff2')).headers.get('content-type').split(';')[0], 'font/woff2');
  assert.deepEqual(await (await fetch(base + '/health')).json(), { ok: true });
  assert.equal((await fetch(base + '/server/index.js')).status, 404);
  assert.equal((await fetch(base + '/.git/config')).status, 404);
  const ws = new WebSocket(base.replace('http', 'ws') + '/multiplayer', { origin: 'https://example.invalid' });
  await new Promise(resolve => ws.once('error', resolve));
});

test('two real peers share presence, validated movement, chat and departure', async t => {
  const { client } = await fixture(t);
  const a = await client(), b = await client();
  let joined = a.next(m => m.type === 'joined'); a.send({ type: 'join', mode: 'public', name: 'Alice' }); const alice = await joined;
  joined = b.next(m => m.type === 'joined'); b.send({ type: 'join', mode: 'public', name: 'Bob' }); await joined;
  let snap = b.next(m => m.type === 'snapshot' && m.players.length === 2); await snap;
  snap = b.next(m => m.type === 'snapshot' && m.players.some(p => p.id === alice.id && p.x === 500));
  a.send({ type: 'state', x: 500, y: -100, avatar: { c: 43, p: 9999, n: 'bad' }, scene: 'world', moving: true, squish: true });
  const player = (await snap).players.find(p => p.id === alice.id);
  assert.equal(player.y, 14); assert.equal(player.avatar.c, 43); assert.equal(player.avatar.p, 0); assert.equal(player.avatar.n, 0);
  assert.equal(player.squish,true);
  const chat = b.next(m => m.type === 'chat'); a.send({ type: 'chat', text: 'Hello!' }); assert.equal((await chat).text, 'Hello!');
  const limited = a.next(m => m.type === 'error'); a.send({ type: 'chat', text: 'too fast' }); assert.match((await limited).message, /wait/);
  const left = b.next(m => m.type === 'left'); a.ws.close(); assert.equal((await left).id, alice.id);
});

test('invite rooms isolate peers, survive reconnect and reject bad codes', async t => {
  const { client } = await fixture(t);
  const host = await client(), friend = await client(), stranger = await client();
  let joined = host.next(m => m.type === 'joined'); host.send({ type: 'join', mode: 'create', name: 'Host' }); const { code } = await joined;
  assert.match(code, /^[a-f0-9]{12}$/);
  joined = friend.next(m => m.type === 'joined'); friend.send({ type: 'join', mode: 'private', code, name: 'Friend' }); await joined;
  joined = stranger.next(m => m.type === 'joined'); stranger.send({ type: 'join', mode: 'public' }); await joined;
  const snapshot = await stranger.next(m => m.type === 'snapshot'); assert.equal(snapshot.players.length, 1);
  const chat = friend.next(m => m.type === 'chat'); host.send({ type: 'chat', text: 'Friends only' }); await chat;
  assert.ok(!stranger.messages.some(m => m.type === 'chat'));
  const left = friend.next(m => m.type === 'left'); host.ws.close(); await left;
  const returning = await client(); joined = returning.next(m => m.type === 'joined'); returning.send({ type: 'join', mode: 'private', code }); assert.equal((await joined).code, code);
  const invalid = await client(); const error = invalid.next(m => m.type === 'error'); invalid.send({ type: 'join', mode: 'private', code: 'ffffffffffff' }); assert.match((await error).message, /not found/);
  invalid.ws.send('{'); assert.equal((await invalid.next(m => m.type === 'error')).message, 'Invalid message');
});

test('room capacity rejects extra private peers and splits public rooms', async t => {
  const game = createGameServer({ maxPlayers: 1 });
  await new Promise(resolve => game.server.listen(0, '127.0.0.1', resolve)); t.after(() => game.close());
  const url = `ws://127.0.0.1:${game.server.address().port}/multiplayer`;
  async function join(mode, code) {
    const ws = new WebSocket(url); await new Promise(resolve => ws.once('open', resolve));
    const response = new Promise(resolve => ws.once('message', data => resolve(JSON.parse(data)))); ws.send(JSON.stringify({ type: 'join', mode, code })); return response;
  }
  const host = await join('create'); const denied = await join('private', host.code); assert.equal(denied.type, 'error');
  await join('public'); await join('public'); assert.equal(game.rooms.size, 3);
});

test('city race gates, shared fort, ride consent and region isolation', async t=>{
  const {client}=await fixture(t), a=await client(), b=await client();
  const enter=async(c,mode,code)=>{
    const joined=c.next(m=>m.type==='joined'); c.send({type:'join',mode,code});return joined;
  };
  const host=await enter(a,'create'), friend=await enter(b,'private',host.code);
  const state=(c,x,y,data={})=>c.send({type:'state',x,y,scene:'park0',...data});
  const snap=check=>b.next(m=>m.type==='snapshot'&&check(m));
  state(a,400,615,{ride:1,share:true});
  await snap(m=>m.players.some(u=>u.share));
  state(b,414,615,{passenger:host.id});
  await snap(m=>m.players.some(u=>u.passenger===host.id));
  state(b,414,615,{passenger:host.id,scene:'park1'});
  await snap(m=>m.players.some(u=>u.id===friend.id&&u.scene==='world'&&u.zone===1&&!u.passenger));
  state(b,400,615);a.send({type:'race'});b.send({type:'race'});
  const round=await snap(m=>Object.keys(m.parks?.park0?.race?.runners||{}).length===2);
  assert.equal(round.parks.park0.race.runners[host.id].next,1);
  KingdomRoutes.pillows.forEach(([x,y],i)=>state(i%2?a:b,x,y,{build:true}));
  const built=await snap(m=>m.parks?.park0.fort===15);
  assert.equal(built.parks.park0.round,1);
  assert.equal(built.parks.park1.fort,0);
});

test('race validates ordered checkpoints and records elapsed time',async()=>{
  const {parkState,signUp}=await import('../server/park.js');
  const p={id:'driver',scene:'world',zone:0,x:400,y:615},room={players:new Set()};
  const step=(q,now)=>{Object.assign(p,KingdomRoutes.global(0,{x:q[0],y:q[1]}));parkState(room,p,{},now,()=>0)};
  const course=KingdomRoutes.course;
  step(course[0],10);signUp(room,p,20);
  const r=room.parks.park0.race.runners.driver;
  step(course[1],30);step(course[3],9000);assert.equal(r.next,1);
  course.slice(1).forEach((q,i)=>step(q,10000+i*1000));
  assert.equal(r.time,8980);
});

test('a shared outdoor room keeps passengers and lanterns through a bridge crossing',async t=>{
  const {client}=await fixture(t);
  const driver=await client(),passenger=await client();
  const joined=driver.next(m=>m.type==='joined');
  driver.send({type:'join',mode:'create'});
  const host=await joined;
  const accepted=passenger.next(m=>m.type==='joined');
  passenger.send({type:'join',mode:'private',code:host.code});
  const friend=await accepted;
  for(const x of [1240,1270,1410]){
    const snapshot=passenger.next(m=>m.type==='snapshot'&&m.players.some(p=>p.id===friend.id&&p.x===x+10));
    driver.send({type:'state',scene:'world',x,y:505,ride:1,share:true});
    await driver.next(m=>m.type==='snapshot'&&m.players.some(p=>p.id===host.id&&p.x===x));
    passenger.send({type:'state',scene:'world',x:x+10,y:505,passenger:host.id});
    const msg=await snapshot;
    assert.equal(msg.lanterns,1);
    assert.equal(msg.players.find(p=>p.id===friend.id).passenger,host.id);
    assert.ok(msg.players.every(p=>p.scene==='world'&&p.zone===(x<1260?-1:0)));
  }
});

test('southern bridges and cities share coordinates and lanterns with friends',async t=>{
  const {client}=await fixture(t);
  const driver=await client(),friend=await client();
  const joined=driver.next(m=>m.type==='joined');
  driver.send({type:'join',mode:'create'});
  const host=await joined;
  const accepted=friend.next(m=>m.type==='joined');
  friend.send({type:'join',mode:'private',code:host.code});
  await accepted;
  let lanterns=0;
  for(const [i,road] of KingdomRoutes.roads.entries()){
    const [a,b,c,d,,zone]=road;
    for(const [x,y] of [[(a+c)/2,(b+d)/2],[c,d]]){
      const snapshot=friend.next(m=>m.type==='snapshot'&&m.players.some(p=>p.id===host.id&&p.x===x&&p.y===y));
      driver.send({type:'state',scene:'world',x,y,ride:1});
      const msg=await snapshot;
      lanterns|=1<<i;
      assert.equal(msg.lanterns,lanterns);
      if(x===c&&y===d)assert.equal(msg.players.find(p=>p.id===host.id).zone,zone);
    }
  }
  assert.equal(lanterns,8191);
});


test('nearby audio falls off with distance and stays in the same scene and room',async t=>{
  const {client}=await fixture(t);
  async function player(mode='public'){
    const p=await client();
    const ready=p.next(m=>m.type==='joined');
    p.send({type:'join',mode});
    Object.assign(p,await ready);
    return p;
  }
  const a=await player(),b=await player(),silent=await player(),other=await player('create');
  const frame=Buffer.alloc(1280,37);
  const voice=(p,action,on)=>p.send({type:'voice',channel:'nearby',action,on});
  const move=(p,x,scene='world')=>p.send({type:'state',x,y:500,scene});
  for(const p of [b,silent,other]){
    move(p,400);
    if(p===silent)continue;
    const joined=p.next(m=>m.type==='voice');
    voice(p,'join');await joined;
  }
  move(a,400);a.ws.send(frame);
  voice(a,'join');a.ws.send(frame);
  voice(a,'mic',true);a.ws.send(Buffer.alloc(64));a.ws.send(frame);
  move(a,590);a.ws.send(frame);
  move(a,700);a.ws.send(frame);
  move(a,400,'house1');a.ws.send(frame);
  move(a,400);voice(a,'mic',false);a.ws.send(frame);
  const done=b.next(m=>m.type==='voice'&&m.members.length===1);
  voice(a,'leave');a.ws.send(frame);await done;
  assert.equal(b.audio.length,2);
  assert.equal(b.audio[0].subarray(0,36).toString(),a.id);
  assert.equal(b.audio[0].readUInt16LE(36),65535);
  assert.ok(Math.abs(b.audio[1].readUInt16LE(36)/65535-.5)<.03);
  assert.deepEqual(b.audio[0].subarray(38),frame);
  for(const p of [a,other,silent])assert.equal(p.audio.length,0);
  assert.ok(!silent.messages.some(m=>m.type==='voice'));
});

test('party codes isolate audio across channels, travel and separate game rooms',async t=>{
  const {client}=await fixture(t);
  async function player(code){
    const p=await client(),ready=p.next(m=>m.type==='joined');
    p.send({type:'join',mode:code?'private':'create',code});
    Object.assign(p,await ready);return p;
  }
  const a=await player(),b=await player(a.code),c=await player(a.code),d=await player();
  async function join(p,channel,code){
    const done=p.next(m=>m.type==='voice');
    p.send({type:'voice',action:'join',channel,code});return done;
  }
  const {code}=await join(a,'create');
  assert.match(code,/^[a-f0-9]{10}$/);
  assert.ok((await join(d,'party',code)).error);
  assert.ok((await join(c,'party','bad')).error);
  assert.equal((await join(c,'nearby')).code,null);
  assert.equal((await join(b,'party',code)).members.length,2);
  a.send({type:'state',x:750,y:420,scene:'house2'});
  b.send({type:'state',x:30,y:90,scene:'world'});
  a.send({type:'voice',action:'mic',on:true});
  a.ws.send(Buffer.alloc(1280,1));
  const done=b.next(m=>m.type==='voice'&&m.members.length===1);
  a.send({type:'voice',action:'leave'});await done;
  assert.equal(b.audio.length,1);
  assert.equal(b.audio[0].readUInt16LE(36),65535);
  assert.equal(c.audio.length+d.audio.length,0);
  assert.ok(!c.messages.some(m=>m.code===code));
  b.send({type:'voice',action:'leave'});
  assert.ok((await join(b,'party',code)).error);
});

test('bridge activities isolate practice sessions and other roads in one room',async t=>{
  const {client}=await fixture(t);
  const group=[];
  for(const scene of ['sky:0','sky:0','sky:2','sky']){
    const p=await client(),joined=p.next(m=>m.type==='joined');
    p.send({type:'join',mode:'public'});
    const {id}=await joined;
    p.send({type:'state',scene,x:90,y:500});
    group.push({p,id,scene});
  }
  for(const {p,id,scene} of group){
    const snap=await p.next(m=>m.scene===scene&&m.sky?.players[id]);
    assert.equal(Object.keys(snap.sky.players).length,scene==='sky:0'?2:1);
    assert.equal(snap.sky.road,Number(scene.split(':')[1]??-1));
  }
});

test('all bridges have distinct stage sequences and unlock bidirectionally',()=>{
  const {roads,trails}=KingdomRoutes;
  assert.equal(trails.length,roads.length);
  assert.equal(new Set(trails.map(t=>t.join())).size,roads.length);
  for(const [i,[,,,,a,b]] of roads.entries()){
    const flags=Array(roads.length).fill(0);
    flags[i]=trails[i].length-1;
    assert.ok(!KingdomRoutes.connected(a,b,flags));
    flags[i]++;
    assert.ok(KingdomRoutes.connected(b,a,flags));
    assert.equal(KingdomRoutes.bridge(b,a),i);
  }
});
