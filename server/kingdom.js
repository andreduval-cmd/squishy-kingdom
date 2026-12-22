import {toyState,toyAction} from './toys.js';
import {racer} from './standings.js';
import {WebSocketServer,WebSocket} from 'ws';
import {randomBytes,randomUUID} from 'node:crypto';
export function validKingdom(v){
 if(!Array.isArray(v)||v.length>6)return false;
 const ids=new Set();
 for(const b of v){if(!b||!Number.isInteger(b.slot)||b.slot<0||b.slot>5||ids.has(b.slot)||!Number.isInteger(b.kind)||b.kind<1||b.kind>4||!Number.isInteger(b.level)||b.level<1||b.level>3||![b.x,b.z].every(n=>Number.isInteger(n)&&n>=-10&&n<=10))return false;ids.add(b.slot);if(Math.abs(b.x)<3&&b.z>7)return false;}
 return !v.some((a,i)=>v.slice(i+1).some(b=>Math.abs(a.x-b.x)<3&&Math.abs(a.z-b.z)<3));
}
export function kingdomVisits(server){
 const wss=new WebSocketServer({noServer:true,maxPayload:4096}),rooms=new Map();
 const send=(ws,msg)=>{if(ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536)ws.send(JSON.stringify(msg));};
 const snapshot=r=>{const msg={type:'state',toys:toyState(r,true).estate,layout:r.layout,players:[...r.members].map(w=>w.player)};for(const w of r.members)send(w,msg);};
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/kingdom-visits')return;
  let allowed=!req.headers.origin;try{allowed||=new URL(req.headers.origin).host===req.headers.host||(process.env.ALLOWED_ORIGINS||'').split(',').includes(req.headers.origin);}catch{}
  if(!allowed||wss.clients.size>=200||[...wss.clients].filter(w=>w.ip===req.socket.remoteAddress).length>=12){socket.destroy();return;}
  wss.handleUpgrade(req,socket,head,w=>wss.emit('connection',w,req));
 });
 wss.on('connection',(ws,req)=>{
  ws.racer=racer(req);ws.ip=req.socket.remoteAddress;ws.born=Date.now();ws.alive=true;ws.count=0;ws.window=Date.now();ws.on('error',()=>{});ws.on('pong',()=>ws.alive=true);
  ws.on('message',raw=>{let m;try{m=JSON.parse(raw);}catch{return;}if(!m||typeof m!=='object'||Array.isArray(m))return;const now=Date.now();if(now-ws.window>1000){ws.window=now;ws.count=0;}if(++ws.count>30){ws.close(1008,'Rate limit');return;}
   if(!ws.room){
    if(!['host','visit'].includes(m.type))return;
    let r;
    if(m.type==='host'){if(rooms.size>=60||!validKingdom(m.layout))return send(ws,{type:'error',message:'Unable to host this layout.'});const code=randomBytes(8).toString('hex');r={code,owner:ws,members:new Set(),layout:m.layout};rooms.set(code,r);}
    else r=rooms.get(m.code);
    if(!r)return send(ws,{type:'error',message:'This kingdom is offline. Ask your friend to open it and send a new invite.'});
    if(r.members.size>=12)return send(ws,{type:'error',message:'This kingdom is full.'});
    ws.room=r;r.members.add(ws);ws.player={id:randomUUID(),name:typeof m.name==='string'?m.name.replace(/[\p{Cc}\p{Cf}]/gu,'').slice(0,20):'Visitor',x:[0,2,-2][(r.members.size-1)%3],z:10-Math.floor((r.members.size-1)/3)*.8,color:/^#[0-9a-f]{6}$/i.test(m.color)?m.color:'#e4b4cf',shape:Number.isInteger(m.shape)&&m.shape>=0&&m.shape<=9?m.shape:1};
    const bounds={p:9,f:5,h:5,b:2,e:2,m:2,n:1,a:5,t:3,g:1};ws.player.avatar=Object.fromEntries(Object.entries(bounds).map(([k,max])=>[k,Number.isInteger(m.avatar?.[k])&&m.avatar[k]>=0&&m.avatar[k]<=max?m.avatar[k]:0]));
    send(ws,{type:'joined',code:r.code,id:ws.player.id,owner:r.owner===ws,spawn:{x:ws.player.x,z:ws.player.z}});snapshot(r);return;
   }
   const r=ws.room;
   if(m.type==='toy'){toyAction(ws,m,true);snapshot(r);return}

   if(m.type==='layout'){if(r.owner!==ws)return send(ws,{type:'error',message:'Only the owner can build here.'});if(!validKingdom(m.layout))return send(ws,{type:'error',message:'Buildings must stay on the island without overlapping.'});r.layout=m.layout;snapshot(r);}
   if(m.type==='move'&&Number.isFinite(m.x)&&Number.isFinite(m.z)){ws.player.pose=PlayToys.pose(m.pose);ws.player.lift=Number.isFinite(m.lift)?Math.max(0,Math.min(12,m.lift)):0;ws.player.x=Math.max(-11.5,Math.min(11.5,m.x));ws.player.z=Math.max(-11.5,Math.min(11.5,m.z));snapshot(r);}
  });
  ws.on('close',()=>{const r=ws.room;if(!r)return;r.members.delete(ws);if(r.owner===ws){rooms.delete(r.code);for(const guest of r.members){send(guest,{type:'closed',message:'The host has left. This visit has ended.'});guest.room=null;guest.close();}}else snapshot(r);});
 });
 const heartbeat=setInterval(()=>{for(const w of wss.clients){if(!w.alive||!w.room&&Date.now()-w.born>15000){w.terminate();continue;}w.alive=false;w.ping();}},15000);
 return {rooms,async close(){clearInterval(heartbeat);for(const w of wss.clients)w.terminate();await new Promise(r=>wss.close(r));}};
}
