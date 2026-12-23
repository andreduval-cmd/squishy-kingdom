import {DatabaseSync} from 'node:sqlite';
import {randomUUID} from 'node:crypto';

// Browser credentials never leave the server. A friendship has its own
// opaque ID, independent of each player's short-lived multiplayer ID.
export function social(path=':memory:',send,visits,clock=Date.now){
  const db=new DatabaseSync(path);
  db.exec(`CREATE TABLE IF NOT EXISTS contacts(
    id TEXT PRIMARY KEY, sender TEXT, recipient TEXT, senderName TEXT, recipientName TEXT,
    accepted INTEGER DEFAULT 0, UNIQUE(sender,recipient));
    CREATE INDEX IF NOT EXISTS incoming ON contacts(recipient);`);
  const list=db.prepare('SELECT * FROM contacts WHERE sender=? OR recipient=?');
  const create=db.prepare('INSERT INTO contacts VALUES(?,?,?,?,?,0)');
  const accept=db.prepare('UPDATE contacts SET accepted=1 WHERE id=?');
  const remove=db.prepare('DELETE FROM contacts WHERE id=?');
  const sessions=new Map(),invites=new Map();
  const other=(row,key)=>row.sender===key?row.recipient:row.sender;
  const name=(row,key)=>row.sender===key?row.recipientName:row.senderName;
  const notice=(ws,text)=>send(ws,{type:'socialNote',text});
  const valid=i=>i.expires>clock()&&i.host.room&&
    (i.kind==='party'?i.host.voice===i.code:visits.rooms.get(i.code)?.owner.racer===i.host.racer);
  function refresh(key){
    const sockets=sessions.get(key);
    if(!sockets)return;
    const rows=list.all(key,key);
    const pending=[...invites.values()].filter(i=>i.to===key&&valid(i))
      .map(({id,kind,fromName})=>({id,kind,name:fromName}));
    for(const ws of sockets){
      const players=[...ws.room.players].filter(p=>p.racer&&p.racer!==key);
      const contacts=rows.map(row=>{
        const peer=other(row,key);
        return {id:row.id,name:name(row,key),status:row.accepted?'friend':row.sender===key?'sent':'received',
          online:!!row.accepted&&sessions.has(peer)};
      });
      const nearby=players.filter(p=>!rows.some(row=>other(row,key)===p.racer))
        .map(p=>({id:p.id,name:p.player.name}));
      // Only identify accepted friends among peers already visible in this room.
      const accepted=new Set(rows.filter(row=>row.accepted).map(row=>other(row,key)));
      const friendIds=players.filter(p=>accepted.has(p.racer)).map(p=>p.id);
      send(ws,{type:'social',contacts,nearby,friendIds,invites:pending});
    }
  }
  function roomChanged(room){
    for(const key of new Set([...room.players].map(p=>p.racer)))refresh(key);
  }
  function presence(ws,on){
    const key=ws.racer;
    if(!key)return;
    const group=sessions.get(key)||new Set();
    if(on){group.add(ws);sessions.set(key,group)}
    else{
      group.delete(ws);
      if(!group.size)sessions.delete(key);
      for(const [id,i] of invites)if(i.host===ws){invites.delete(id);refresh(i.to)}
    }
    roomChanged(ws.room);
    for(const row of list.all(key,key))if(row.accepted)refresh(other(row,key));
  }
  function take(ws,id,kind){
    const i=invites.get(id);
    if(!i||i.to!==ws.racer||i.kind!==kind)return;
    invites.delete(id);refresh(i.to);
    if(valid(i))return i;
  }
  function handle(ws,msg){
    const key=ws.racer;
    if(!key||!ws.room)return;
    const now=clock();
    if(now-(ws.socialTime||0)>5000){ws.socialTime=now;ws.socialCount=0}
    if(++ws.socialCount>15)return notice(ws,'Please wait before trying again.');
    if(msg.action==='dismiss'||msg.action==='visit'){
      const invite=invites.get(msg.id);
      if(!invite||invite.to!==key)return notice(ws,'That invitation has expired.');
      if(msg.action==='dismiss'){invites.delete(msg.id);refresh(key);return}
      const i=take(ws,msg.id,'kingdom');
      return i?send(ws,{type:'visitFriend',code:i.code}):notice(ws,'This kingdom is no longer open.');
    }
    const rows=list.all(key,key);
    if(msg.action==='request'){
      const p=[...ws.room.players].find(p=>p.id===msg.id);
      if(!p?.racer||p.racer===key)return notice(ws,'Player unavailable.');
      if(rows.some(r=>other(r,key)===p.racer))return refresh(key);
      if(rows.length>=100||list.all(p.racer,p.racer).length>=100)return notice(ws,'Friend list full.');
      create.run(randomUUID(),key,p.racer,ws.player.name,p.player.name);
      refresh(key);refresh(p.racer);return;
    }
    const row=rows.find(r=>r.id===msg.id);
    if(!row)return notice(ws,'That request is no longer available.');
    const peer=other(row,key);
    if(msg.action==='accept'&&row.recipient===key&&!row.accepted)accept.run(row.id);
    else if(msg.action==='remove'){
      remove.run(row.id);
      for(const [id,i] of invites)if(i.contact===row.id)invites.delete(id);
    }else if(row.accepted&&['party','kingdom'].includes(msg.action)){
      if(!sessions.has(peer))return notice(ws,'Your friend is offline.');
      const kind=msg.action,code=kind==='party'?ws.voice:msg.code;
      if(kind==='party'?(!code||code==='nearby'):(!code||visits.rooms.get(code)?.owner.racer!==key))
        return notice(ws,'Open your party or kingdom first.');
      for(const [id,i] of invites)if(i.contact===row.id&&i.to===peer&&i.kind===kind){
        if(valid(i)&&i.code===code)return notice(ws,'Invitation already sent.');
        invites.delete(id);
      }
      const id=randomUUID();
      invites.set(id,{id,contact:row.id,kind,code,host:ws,to:peer,fromName:name(row,peer),expires:now+120000});
      notice(ws,'Invitation sent to '+name(row,key)+'.');
    }else return;
    refresh(key);refresh(peer);
  }
  const timer=setInterval(()=>{
    for(const [id,i] of invites)if(!valid(i)){invites.delete(id);refresh(i.to)}
  },2000);
  return {presence,roomChanged,handle,take,close(){clearInterval(timer);db.close()}};
}
