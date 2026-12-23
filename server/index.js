import '../assets/arena.js';
import '../assets/sky.js';
import '../assets/rescue.js';
import '../assets/yarn.js';
import '../assets/dungeon.js';
import {toyState,toyAction} from './toys.js';
import {social} from './social.js';
import {standings,racer} from './standings.js';
import {roofLobby,roofSample,roofClock,leaveRoof} from './roof-race.js';
import {kingdomVisits} from './kingdom.js';
import { parkState, signUp } from './park.js';
import { createServer } from 'node:http';
import { readFile,stat } from 'node:fs/promises';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
const compress=promisify(gzip);
const compressed=new Map();
import { randomBytes, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

// Practice and every bridge use independent simulations inside the same social room.
const games=new Map([['dungeon',Hollow],['arena',PillowArena],['sky',SkyCourse],['yarn',YarnRally],['rescue',CloudRescue]]);
function roundFor(ws){
  const scene=ws.player.scene,[kind,road]=scene.split(':');
  if(!games.has(kind))return;
  const rounds=ws.room.rounds??=new Map();
  if(!rounds.has(scene)){
    const index=road===undefined?-1:Number(road);
    rounds.set(scene,{kind,road:index,state:games.get(kind).create(Date.now(),index)});
  }
  return rounds.get(scene);
}

const root = new URL('../', import.meta.url);
const assets = new Map([['/', ['index.html', 'text/html']], ['/index.html', ['index.html', 'text/html']], ['/online.js', ['online.js', 'text/javascript']], ['/online.css', ['online.css', 'text/css']]]);
for(let i=0;i<=6;i++)assets.set('/assets/plaza'+i+'.webp',['assets/plaza'+i+'.webp','image/webp']);
for (const [path, type] of [['hud.css','text/css'],['hud.js','text/javascript'],['premium.css', 'text/css'], ['premium.js', 'text/javascript'], ['premium-world.js', 'text/javascript'], ['assets/kingdom-dawn.png', 'image/png']]) assets.set('/' + path, [path, type]);
assets.set('/assets/kingdom-dawn.webp',['assets/kingdom-dawn.webp','image/webp']);
assets.set('/assets/adventure.js', ['assets/adventure.js','text/javascript']);
assets.set('/assets/fredoka.woff2', ['assets/fredoka.woff2','font/woff2']);
for(const name of ['dungeon','dungeonClient','journeys','yarn','yarnClient','rescue','rescueClient','sky','skyClient','arena','arenaClient','exploration','play','social','voice','voice-input','city','routes','realm','venues','roof-challenges'])assets.set('/assets/'+name+'.js',['assets/'+name+'.js','text/javascript']);
assets.set('/scene3d.js', ['scene3d.js', 'text/javascript']);
assets.set('/assets/geist-latin.woff2', ['assets/geist-latin.woff2', 'font/woff2']);
assets.set('/assets/estate-world.js',['assets/estate-world.js','text/javascript']);
assets.set('/assets/estate.js', ['assets/estate.js', 'text/javascript']);
const clean = (v, max) => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, '').trim().slice(0, max) : '';
const integer = (v, max) => Number.isInteger(v) && v >= 0 && v <= max ? v : 0;
const avatarMax = { f: 5, h: 5, c: 43, b: 2, g: 1, s: 85, p: 9, e: 2, m: 2, n: 1, a: 5, t: 3 };

export function createGameServer({ maxPlayers = 24, roomTTL = 600000 } = {}) {
  const rooms = new Map();
  const scores=standings(process.env.ROOF_DB);

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    if(path==='/'||path==='/index.html')racer(req,res);
    if(path==='/roof-board'){
      const key=racer(req);
      const query=new URL(req.url,'http://localhost').searchParams;
      const zone=Number(query.get('zone')),course=Number(query.get('course'));
      const reply=(status,data)=>{
        res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'private, no-store'});
        res.end(JSON.stringify(data));
      };
      if(!key)return reply(401,{});
      if(req.method==='GET'&&Number.isInteger(zone)&&zone>=-1&&zone<=8&&[0,1].includes(course))
        return reply(200,scores.board(key,zone,course,query.get('period')==='all',Date.now()));
      if(req.method==='POST'&&req.headers['x-roof-claim']==='1'&&query.has('tier')){
        const loot=scores.claim(key,Number(query.get('week')),Number(query.get('tier')),Date.now());
        return reply(loot?200:409,{loot});
      }
      return reply(400,{});
    }
    if (path === '/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: true })); return; }
    const page=path==='/'||path==='/index.html';
    // A same-origin viewport lets the browser map touches into a sideways game.
    const mobile=page&&(req.headers['sec-ch-ua-mobile']==='?1'||
      /Android|iPhone|iPod|iPad|Mobile/i.test(req.headers['user-agent']||''));
    const shell=mobile&&!new URL(req.url,'http://localhost').searchParams.has('_game');
    res.setHeader('Vary',page?'User-Agent, Sec-CH-UA-Mobile, Accept-Encoding':'Accept-Encoding');
    const asset = shell?['assets/mobile.html','text/html']:assets.get(path);
    if (!asset || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404); res.end('Not found'); return; }
    try {
      const file=new URL(asset[0],root),info=await stat(file);
      const zip=asset[1].startsWith('text/')&&info.size>1024&&
        (req.headers['accept-encoding']||'').split(',').some(v=>v.trim()==='gzip');
      const tag='W/"'+info.size+'-'+info.mtimeMs+'-'+Number(zip)+'"';
      res.setHeader('ETag',tag);
      res.setHeader('Cache-Control',page?'private, no-cache':'no-cache');
      if(req.headers['if-none-match']===tag){res.writeHead(304);res.end();return}
      let data;
      if(zip){
        res.setHeader('Content-Encoding','gzip');
        if(compressed.get(asset[0])?.tag!==tag){
          const bytes=readFile(file).then(raw=>compress(raw)).catch(error=>{compressed.delete(asset[0]);throw error});
          compressed.set(asset[0],{tag,bytes});
        }
        data=await compressed.get(asset[0]).bytes;
      }else data=await readFile(file);
      res.writeHead(200, { 'Content-Length':data.length, 'Content-Type': `${asset[1]}; charset=utf-8`, 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch { res.writeHead(500); res.end('Unable to load game'); }
  });
  const visits=kingdomVisits(server);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: false });
  server.on('upgrade', (req, socket, head) => {
    if(req.url==='/kingdom-visits')return;
    // Browser clients must originate from this deployment. Explicit origins support reverse proxies.
    const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').filter(Boolean);
    let originOK = !req.headers.origin;
    try { originOK ||= new URL(req.headers.origin).host === req.headers.host || allowed.includes(req.headers.origin); } catch {}
    const sameIP = [...wss.clients].filter(c => c.ip === req.socket.remoteAddress).length;
    if (req.url !== '/multiplayer' || !originOK || sameIP >= 12 || wss.clients.size >= 1000) { socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); socket.destroy(); return; }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  });
  const send = (ws, data) => { if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 65536) ws.send(JSON.stringify(data)); };
  const broadcast = (room, data) => { for (const ws of room.players) send(ws, data); };
  const contacts=social(process.env.ROOF_DB,send,visits);
  // Each socket is in at most one voice channel. Only party members
  // receive its invite code. Nearby voice uses the last game positions.
  function volume(a,b,now){
    if(!a.voice||a.voice!==b.voice)return 0;
    if(a.voice!=='nearby')return 1;
    const p=a.player,q=b.player;
    if(!a.positionAt||!b.positionAt||now-a.positionAt>2000||now-b.positionAt>2000||
       p.scene==='inside'||p.scene!==q.scene||p.zone!==q.zone)return 0;
    const distance=Math.hypot(p.x-q.x,p.y-q.y,(p.lift||0)-(q.lift||0));
    // Full volume through 3 world units, smooth falloff to zero at 12.
    const t=Math.max(0,Math.min(1,(300-distance)/225));
    return t*t*(3-2*t);
  }
  function roster(room,now=Date.now()){
    const active=[...room.players].filter(p=>p.voice);
    for(const ws of active){
      const members=active.filter(p=>p===ws||volume(ws,p,now)>0)
        .map(p=>({id:p.id,name:p.player.name,mic:p.mic}));
      const code=ws.voice==='nearby'?null:ws.voice;
      const packet=JSON.stringify({type:'voice',code,members});
      if(ws.lastRoster!==packet&&ws.readyState===WebSocket.OPEN&&ws.bufferedAmount<65536){
        ws.send(packet);ws.lastRoster=packet;
      }
    }
  }
  function voiceControl(ws,msg){
    const room=ws.room;
    if(!room)return;
    const error=message=>send(ws,{type:'voice',error:message});
    if(msg.action==='join'&&!ws.voice){
      const players=[...room.players];
      if(msg.channel==='invite'){
        const invite=contacts.take(ws,msg.code,'party');
        if(!invite)return error('This invitation is no longer active.');
        const destination=invite.host.room;
        if([...destination.players].filter(p=>p.voice===invite.code).length>=8)return error('This party is full.');
        if(destination!==room){
          if(destination.players.size>=maxPlayers)return error('Your friend’s room is full.');
          leaveRoof(room,ws.id);room.players.delete(ws);room.emptySince=Date.now();
          broadcast(room,{type:'left',id:ws.id,name:ws.player.name});
          ws.room=destination;destination.players.add(ws);
          if(destination.public)ws.player.name='Jelly '+ws.id.slice(0,5);
          ws.positionAt=0;
          send(ws,{type:'joined',switched:true,id:ws.id,public:destination.public,code:destination.public?null:destination.id});
          broadcast(destination,{type:'arrived',id:ws.id,name:ws.player.name});
          contacts.roomChanged(room);contacts.roomChanged(destination);
        }
        ws.voice=invite.code;
      }else if(msg.channel==='nearby')ws.voice='nearby';
      else if(msg.channel==='create'){
        do{ws.voice=randomBytes(5).toString('hex')}while(players.some(p=>p!==ws&&p.voice===ws.voice));
      }else if(msg.channel==='party'){
        const code=typeof msg.code==='string'?msg.code.trim().toLowerCase():'';
        const party=players.filter(p=>p.voice===code);
        if(!/^[a-f0-9]{10}$/.test(code)||!party.length)return error('Check the party code and join the same game room.');
        if(party.length>=8)return error('This party is full.');
        ws.voice=code;
      }else return error('Refresh the game to choose a voice channel.');
      ws.lastRoster=null;ws.mic=false;
    }else if(msg.action==='leave'&&ws.voice){
      ws.voice=null;ws.mic=false;ws.lastRoster=null;
    }else if(msg.action==='mic'&&ws.voice&&typeof msg.on==='boolean'&&ws.mic!==msg.on){
      ws.mic=msg.on;
    }else return;
    roster(ws.room);
  }
  function voiceFrame(ws,raw,now){
    if(!ws.room||!ws.voice||!ws.mic||raw.length!==1280)return;
    if(now-(ws.voiceWindow||0)>=1000){ws.voiceWindow=now;ws.frames=0}
    if(++ws.frames>30)return;
    // UUID, little-endian gain, then 40 ms of 16 kHz mono PCM16.
    for(const peer of ws.room.players){
      if(peer===ws||peer.readyState!==WebSocket.OPEN||peer.bufferedAmount>=16384)continue;
      const gain=Math.round(volume(ws,peer,now)*65535);
      if(!gain)continue;
      const packet=Buffer.allocUnsafe(1318);
      packet.write(ws.id,0,36,'ascii');packet.writeUInt16LE(gain,36);raw.copy(packet,38);
      peer.send(packet);
    }
  }
  function leave(ws) {
    const room = ws.room;
    if (!room) return;
    leaveRoof(room,ws.id);
    room.players.delete(ws); contacts.presence(ws,false); room.emptySince = Date.now(); ws.room = null;
    if(ws.voice)roster(room);
    broadcast(room, { type: 'left', id: ws.id, name: ws.player.name });
  }
  wss.on('connection', (ws, req) => {
    ws.racer=racer(req);
    ws.id = randomUUID(); ws.ip = req.socket.remoteAddress; ws.alive = true;
    ws.windowStart = Date.now(); ws.messages = 0; ws.lastChat = 0;
    ws.on('error', () => {});
    ws.on('pong', () => { ws.alive = true; });
    ws.on('close', () => leave(ws));
    ws.on('message', (raw, binary) => {
      const now = Date.now();
      if (now - ws.windowStart >= 1000) { ws.messages = 0; ws.windowStart = now; }
      if(binary){
        if(now-(ws.binaryWindow||0)>=1000){ws.binaryWindow=now;ws.binaryCount=0}
        if(++ws.binaryCount>50)return ws.close(1008,'Too many audio frames');
        return voiceFrame(ws,raw,now);
      }
      if (++ws.messages > 40) { ws.close(1008, 'Too many messages'); return; }
      let msg;
      try { msg = JSON.parse(raw.toString()); if (!msg || typeof msg !== 'object') throw Error(); } catch { send(ws, { type: 'error', message: 'Invalid message' }); return; }
      if(msg.type==='cart'&&ws.room&&ws.player.scene.split(':')[0]==='dungeon'){
        const scene=ws.player.scene,s=ws.room.rounds?.get(scene)?.state;
        if(s){
          Hollow.step(s,now);
          const prize=Hollow.action(s,ws.id,msg.action,now);
          if(prize)send(ws,{type:'dungeonWin',scene,...prize});
        }
        return;
      }
      if(msg.type==='flight'&&ws.room&&ws.player.scene.split(':')[0]==='rescue'){
        const s=ws.room.rounds?.get(ws.player.scene)?.state;
        if(s&&now-ws.positionAt<1000)CloudRescue.input(s,ws.id,msg.action,0,now);
        return;
      }
      if(msg.type==='toy'&&ws.room){
        const p=ws.player;
        if(msg.action==='impact'&&p.scene==='world'&&!p.ride&&!p.passenger&&
           p.pose?.kind==='impact'&&p.lift<20&&now-ws.positionAt<500){
          const [x,y]=KingdomRoutes.finds(p.zone)[3],q=KingdomRoutes.local(p.zone,p);
          const hatches=ws.room.hatches??={};
          if(Math.hypot(q.x-x,q.y-y)<=64&&!(hatches[p.zone]>now)){
            hatches[p.zone]=now+120000;
            broadcast(ws.room,{type:'hatch',zone:p.zone,until:hatches[p.zone],now});
          }
        }
        return toyAction(ws,msg);
      }
      if(msg.type==='social')return contacts.handle(ws,msg);
      if(msg.type==='voice')return voiceControl(ws,msg);
      if (msg.type === 'join') {
        if (ws.room) { send(ws, { type: 'error', message: 'Already joined' }); return; }
        let room;
        if (msg.mode === 'public') {
          room = [...rooms.values()].find(r => r.public && r.players.size < maxPlayers);
          if (!room) { const id = randomUUID(); room = { id, public: true, players: new Set(), emptySince: now }; rooms.set(id, room); }
        } else if (msg.mode === 'create') {
          if (rooms.size >= 200) { send(ws, { type: 'error', message: 'Server is full. Try later.' }); return; }
          const id = randomBytes(6).toString('hex'); room = { id, public: false, players: new Set(), emptySince: now }; rooms.set(id, room);
        } else if (msg.mode === 'private' && typeof msg.code === 'string') {
          room = rooms.get(msg.code.toLowerCase());
          if (room?.public) room = null;
        }
        if (!room) { send(ws, { type: 'error', message: 'Room not found. Ask your friend for a new invite.' }); return; }
        if (room.players.size >= maxPlayers) { send(ws, { type: 'error', message: 'Room is full.' }); return; }
        ws.player = { id: ws.id, name: room.public ? 'Jelly '+ws.id.slice(0,5) : clean(msg.name, 20) || 'Mochi', x: 400, y: 505, avatar: {}, scene: 'world', zone:-1, moving: false };
        ws.room = room; room.players.add(ws);
        send(ws, { type: 'joined', id: ws.id, code: room.public ? null : room.id, public: room.public });
        broadcast(room, { type: 'arrived', id: ws.id, name: ws.player.name });
        contacts.presence(ws,true);
      } else if (msg.type === 'state' && ws.room) {
        if (!Number.isFinite(msg.x) || !Number.isFinite(msg.y)) return;
        ws.positionAt=now;
        const legacy=typeof msg.scene==='string'&&/^park[0-5]$/.test(msg.scene);
        const world=legacy||msg.scene==='world';
        const point=legacy?KingdomRoutes.global(+msg.scene.at(-1),msg):msg;
        ws.player.x=Math.max(14,Math.min(world?4190:1146,point.x));
        ws.player.y=Math.max(14,Math.min(world?2935:1546,point.y));
        ws.player.scene=world?'world':typeof msg.scene==='string'&&/^(?:(?:dungeon|yarn|rescue|sky|arena)(?::(?:[0-9]|1[0-2]))?|vault[0-9]|house(?:[0-9]|10)|venue[0-8]-[0-3])$/.test(msg.scene)?msg.scene:'inside';
        ws.player.zone=world?KingdomRoutes.region(ws.player.x,ws.player.y):-1;
        ws.player.moving = msg.moving === true;
        ws.player.pose=PlayToys.pose(msg.pose);
        ws.player.squish = msg.squish === true;
        const source = msg.avatar && typeof msg.avatar === 'object' ? msg.avatar : {};
        ws.player.avatar = Object.fromEntries(Object.entries(avatarMax).map(([key, max]) => [key, integer(source[key], max)]));
        if(world)ws.room.lanterns|=KingdomRoutes.beacons(ws.player.x,ws.player.y);
        parkState(ws.room,ws.player,msg,now,integer);
        const run=roundFor(ws);
        if(run){
          const player={...ws.player,scene:run.kind};
          if(run.kind==='dungeon')Hollow.sample(run.state,player,now);
          if(run.kind==='yarn')YarnRally.contact(run.state,{...player,guiding:msg.guiding===true},now);
          if(run.kind==='rescue'){
            CloudRescue.join(run.state,ws.id);
            CloudRescue.input(run.state,ws.id,'steer',msg.steer,now);
          }
          if(run.kind==='sky'){
            const win=SkyCourse.sample(run.state,player,now);
            if(win)send(ws,{type:'skyWin',scene:ws.player.scene,...win});
          }
        }
        const prize=roofSample(ws.room,ws.player,msg,now);
        if(prize){
          const race=ws.room.roof;
          const rivals=[...ws.room.players].filter(peer=>race.players[peer.id]).map(peer=>peer.racer);
          scores.record(ws.racer,race,ws.player,prize,rivals,now);
          send(ws,prize);
        }
      } else if(msg.type==='roofRace'&&ws.room){
        if(msg.action==='join'&&ws.racer&&[...ws.room.players].some(peer=>peer!==ws&&peer.racer===ws.racer&&ws.room.roof?.players[peer.id])){
          send(ws,{type:'roofError',message:'This browser is already in the race.'});return;
        }
        const message=roofLobby(ws.room,ws.player,msg,now);
        if(message)send(ws,{type:'roofError',message});
      } else if(msg.type==='race'&&ws.room){
        signUp(ws.room,ws.player,now);
      } else if (msg.type === 'chat' && ws.room) {
        if (now - ws.lastChat < 1000) { send(ws, { type: 'error', message: 'Please wait a second between messages.' }); return; }
        const text = clean(msg.text, 160);
        if (!text || (ws.room.public&&!globalThis.KingdomRoutes.phrases.includes(text))) return;
        ws.lastChat = now;
        broadcast(ws.room, { type: 'chat', id: ws.id, name: ws.player.name, text });
      }
    });
  });
  const tick = setInterval(() => {
    for (const [id, room] of rooms) {
      if (!room.players.size) { if (Date.now() - room.emptySince > roomTTL) rooms.delete(id); continue; }
      for(const park of Object.values(room.parks||{})){
        if(park.race)for(const id of Object.keys(park.race.runners)){
          if(![...room.players].some(ws=>ws.id===id&&room.parks['park'+ws.player.zone]===park))delete park.race.runners[id];
        }
      }
      roster(room);
      roofClock(room,Date.now());
      const toys=toyState(room),now=Date.now();
      for(const [scene,run] of room.rounds||[]){
        const present=new Map([...room.players].filter(w=>w.player.scene===scene&&now-w.positionAt<3000).map(w=>[w.id,w]));
        if(!present.size){room.rounds.delete(scene);continue}
        const {state:s,kind}=run;
        for(const id in s.players)if(!present.has(id)){
          if(kind==='rescue')CloudRescue.leave(s,id);
          else delete s.players[id];
        }
        const pay=(id,prize)=>send(present.get(id),{type:kind==='yarn'?'yarnWin':'rescuePay',scene,...prize});
        if(kind==='dungeon'){
          Hollow.step(s,now);
          for(const [id,ws] of present){
            const u=s.players[id];
            if(u?.stage===2){
              const pos=Hollow.cart(u,now);
              Object.assign(ws.player,{x:pos.x,y:pos.y,lift:pos.z,pose:pos.pose});
            }
          }
        }
        if(kind==='yarn')YarnRally.step(s,now,pay);
        if(kind==='rescue'){
          CloudRescue.step(s,now,pay);
          for(const [id,ws] of present)if(s.players[id]){
            const pos=CloudRescue.pose(s.players[id],now);
            Object.assign(ws.player,{x:pos.x,y:pos.y,lift:pos.z,pose:pos.pose});
          }
        }
        if(kind==='arena'){
          if(s.end&&now-s.end>=12000)run.state=PillowArena.create(now,run.road);
          else if(!s.end){
            PillowArena.step(s,now,[...present.values()].map(w=>w.player),toys[scene]||[]);
            if(s.end)for(const [id,peer] of present)if(s.players[id]?.hits)send(peer,{type:'arenaWin',scene,start:s.start});
          }
        }
      }
      const snapshot={type:'snapshot',hatches:room.hatches,toys,roof:room.roof,lanterns:room.lanterns||0,parks:room.parks,now,players:[...room.players].map(ws=>ws.player)};
      for(const ws of room.players){
        const scene=ws.player.scene,run=room.rounds?.get(scene);
        send(ws,run?{...snapshot,scene,[run.kind]:run.state}:snapshot);
      }
    }
  }, 100);
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive || (!ws.room && Date.now() - ws.windowStart > 15000)) { ws.terminate(); continue; }
      ws.alive = false; ws.ping();
    }
  }, 15000);
  return {
    server, rooms,
    async close() { await visits.close(); clearInterval(tick); clearInterval(heartbeat); for (const ws of wss.clients) ws.terminate(); await new Promise(resolve => wss.close(resolve)); await new Promise(resolve => server.close(resolve)); contacts.close(); scores.close(); }
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const game = createGameServer();
  game.server.listen(Number(process.env.PORT) || 3000, process.env.HOST || '0.0.0.0', () => console.log(`Squishy Kingdom listening on port ${game.server.address().port}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await game.close(); process.exit(0); });
}
