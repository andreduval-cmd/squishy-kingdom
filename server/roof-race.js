import {randomUUID} from 'node:crypto';
import '../assets/routes.js';

// Local centre, padded half extents and landing elevation in map units.
const plaza={
  Boxes:[140,370,104,74,99],League:[400,375,104,69,99],
  Trade:[660,370,104,74,99],ASMR:[665,670,89,104,119]
};
function checkpoints(zone,index){
  if(zone===-1)return index?[plaza.Boxes,plaza.League,plaza.Trade,plaza.ASMR]:[plaza.League,plaza.Trade];
  return [[185,98],[615,98],[615,699],[185,699]].slice(0,index?4:2).map(([x,y])=>[x,y,76,59,81]);
}
export function leaveRoof(room,id){
  const r=room.roof;
  if(!r?.players[id])return;
  if(!r.start){
    delete r.players[id];
    if(id===r.host)room.roof=null;
  }else if(!r.players[id].place){
    delete r.players[id];
    if(!r.winner&&Object.keys(r.players).length<2)room.roof=null;
  }
}
export function roofLobby(room,p,msg,now){
  if(room.public)return 'Choose a Friends room first.';
  const r=room.roof;
  if(msg.action==='create'){
    if(r)return 'A rooftop race is already open.';
    if(![0,1].includes(msg.index)||p.scene!=='world'||p.passenger)return 'Start outdoors on foot.';
    room.roof={id:randomUUID(),host:p.id,zone:p.zone,index:msg.index,players:{[p.id]:{name:p.name,next:0}},start:0,expires:now+180000};
    return;
  }
  if(!r||msg.id!==r.id)return 'This race has closed.';
  if(msg.action==='leave'){leaveRoof(room,p.id);return}
  if(msg.action==='fall'&&r.start&&now>=r.start){
    const runner=r.players[p.id];
    if(runner&&!runner.place)runner.out=true;
    return;
  }
  if(r.start)return 'The race has already started.';
  if(msg.action==='join'&&p.scene==='world'&&!p.passenger){
    r.players[p.id]={name:p.name,next:0};return;
  }
  if(msg.action==='start'&&p.id===r.host&&Object.keys(r.players).length>=2){
    r.start=now+4000;r.expires=r.start+120000;return;
  }
  return 'The host can start once two racers join.';
}
export function roofSample(room,p,msg,now){
  const r=room.roof,runner=r?.players[p.id];
  if(!runner||!r.start||runner.place||runner.out||now>=r.expires)return;
  const course=checkpoints(r.zone,r.index);
  const pos=KingdomRoutes.local(r.zone,p);
  const valid=p.scene==='world'&&p.zone===r.zone&&!p.ride&&!p.passenger;
  const atStart=valid&&Math.abs(pos.x-course[0][0])<12&&Math.abs(pos.y-(r.zone===-1?505:185))<12&&!p.lift;
  if(now<r.start){
    if(valid)runner.ready=atStart;
    return;
  }
  if(!runner.ready){
    if(atStart)runner.ready=true;
    else if(msg.roofId===r.id)runner.out=true;
    return;
  }
  if(!valid){if(msg.roofId===r.id)runner.out=true;return;}
  if(p.lift>0)runner.air=true;
  else if(runner.air){runner.out=true;return}
  const [x,y,w,h,z]=course[runner.next];
  if(p.lift>z+8)runner.above=true;
  if(msg.roofId!==r.id)return;
  if(msg.checkpoint!==runner.next){if(msg.checkpoint>runner.next)runner.out=true;return;}
  if(!runner.above||now-(runner.last||r.start)<550||Math.abs(pos.x-x)>w||Math.abs(pos.y-y)>h||Math.abs(p.lift-z)>2){
    runner.out=true;return;
  }
  runner.above=false;runner.last=now;runner.next++;
  if(runner.next!==course.length)return;
  runner.place=1+Object.values(r.players).filter(a=>a.place).length;
  runner.time=now-r.start;
  if(!r.winner)r.winner=p.id;
  const won=r.winner===p.id;
  return {type:'roofPrize',id:r.id,place:runner.place,time:runner.time,bonusCoins:won?50:0,bonusCrystals:won?3:0};
}
export function roofClock(room,now){
  const r=room.roof;
  if(!r)return;
  if(now>=r.expires){room.roof=null;return}
  if(r.start&&Object.values(r.players).every(a=>a.place||a.out)){
    r.expires=Math.min(r.expires,now+3500);
  }
}
