import '../assets/routes.js';
const {course,pillows}=globalThis.KingdomRoutes;
const close=(p,[x,y],r)=>Math.hypot(p.x-x,p.y-y)<r;
export function parkState(room,player,msg,now,integer){
  player.ride=integer(msg.ride,4);
  player.paint=integer(msg.paint,4);
  player.lift=integer(msg.lift,320);
  player.share=player.ride>0 && msg.share===true && !room.public;
  const driver=[...room.players].find(ws=>ws.id===msg.passenger)?.player;
  player.passenger=driver?.share&&driver.scene===player.scene&&close(player,[driver.x,driver.y],90)?driver.id:null;
  if(player.scene!=='world'||player.zone<0)return;
  const local=KingdomRoutes.local(player.zone,player);
  const park=(room.parks??={})['park'+player.zone]??={fort:0,round:0};
  if(park.reset && now>park.reset){park.fort=0;park.reset=0}
  if(msg.build && park.fort!==15){
    pillows.forEach((pt,i)=>{if(close(local,pt,42))park.fort|=1<<i});
    if(park.fort===15){park.round++;park.reset=now+18000}
  }
  const race=park.race;
  if(!race||now<race.start||now>race.start+120000)return;
  const runner=race.runners[player.id];
  if(!runner||runner.time||player.passenger)return;
  if(close(local,course[runner.next],48)){
    runner.next++;
    if(runner.next===course.length)runner.time=now-race.start;
  }
}
export function signUp(room,player,now){
  const park=room.parks?.['park'+player.zone];
  if(!park||!close(KingdomRoutes.local(player.zone,player),course[0],52)||player.passenger)return;
  const r=park.race;
  if(!r||now>r.start+120000||Object.values(r.runners).every(v=>v.time)){
    park.race={start:now+8000,runners:{}};
  }
  if(now<park.race.start)park.race.runners[player.id]={next:1,time:0};
}
