import '../assets/play.js';
function location(p,estate){
  if(estate)return {area:'estate',id:p.id,x:p.x,z:p.z,y:p.lift||0};
  if(p.scene==='inside')return null;
  const world=p.scene==='world',loc=world?KingdomRoutes.local(p.zone,p):p;
  return {area:world?'world'+p.zone:p.scene,id:p.id,x:loc.x/25,z:loc.y/25,y:(p.lift||0)/25};
}
export function toyState(room,estate=false){
  const groups=room.toys??={},now=Date.now(),present=new Map();
  for(const ws of estate?room.members:room.players){
    const p=location(ws.player,estate);
    if(!p)continue;
    if(!present.has(p.area))present.set(p.area,new Set());
    present.get(p.area).add(p.id);
    groups[p.area]??=PlayToys.create(p.area);
  }
  for(const [area,items] of Object.entries(groups)){
    if(!present.has(area)){delete groups[area];continue}
    for(const t of items)if(t.owner&&!present.get(area).has(t.owner))PlayToys.reset(t);
    PlayToys.step(items,area,now,room.layout);
  }
  return groups;
}
export function toyAction(ws,msg,estate=false){
  const p=location(ws.player,estate),now=Date.now();
  if(!p||ws.player.ride||ws.player.passenger||now-(ws.toyAt||0)<140)return;
  if(msg.action==='impact'){
    if(now-(ws.impactAt||0)<600)return;
    ws.impactAt=now;
  }
  const items=toyState(ws.room,estate)[p.area];
  if(PlayToys.act(items,p,msg.action,msg.yaw,now))ws.toyAt=now;
}
