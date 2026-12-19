import test from 'node:test';import assert from 'node:assert/strict';import {WebSocket} from 'ws';import {createGameServer} from '../server/index.js';
const pause=()=>new Promise(r=>setTimeout(r,30));
async function peer(url){const ws=new WebSocket(url);ws.messages=[];ws.on('message',d=>ws.messages.push(JSON.parse(d)));await new Promise((r,j)=>{ws.once('open',r);ws.once('error',j)});return ws;}
async function wait(ws,type){for(let i=0;i<100;i++){const n=ws.messages.findIndex(m=>m.type===type);if(n>=0)return ws.messages.splice(n,1)[0];await pause();}throw Error('Missing '+type);}
test('kingdom visits isolate layouts, reject guest edits and end when host leaves',async()=>{const g=createGameServer();await new Promise(r=>g.server.listen(0,'127.0.0.1',r));const url=`ws://127.0.0.1:${g.server.address().port}/kingdom-visits`;let a,b,c;try{
 a=await peer(url);a.send(JSON.stringify({type:'host',layout:[{slot:0,kind:1,level:1,x:-7,z:-5}],name:'Host'}));const host=await wait(a,'joined');b=await peer(url);b.send(JSON.stringify({type:'visit',code:host.code,name:'Friend'}));await wait(b,'joined');assert.equal((await wait(b,'state')).layout[0].x,-7);
 b.send(JSON.stringify({type:'layout',layout:[]}));assert.match((await wait(b,'error')).message,/owner/);a.send(JSON.stringify({type:'layout',layout:[{slot:0,kind:1,level:1,x:4,z:-5}]}));let state;do{state=await wait(b,'state');}while(state.layout[0].x!==4);assert.equal(state.layout.length,1);
 a.send(JSON.stringify({type:'layout',layout:[{slot:0,kind:1,level:1,x:0,z:10}]}));assert.match((await wait(a,'error')).message,/overlapping/);
 a.send(JSON.stringify({type:'move',x:0,z:9,lift:1.25}));
 assert.equal((await wait(b,'state')).players.find(player=>player.id===host.id).lift,1.25);
 c=await peer(url);c.send(JSON.stringify({type:'visit',code:'not-a-code'}));assert.match((await wait(c,'error')).message,/offline/);a.close();await wait(b,'closed');
 }finally{a?.terminate();b?.terminate();c?.terminate();await g.close();}});
