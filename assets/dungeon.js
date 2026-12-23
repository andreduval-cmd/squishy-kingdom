// Shared by solo play and the room server. The minecart uses room time,
// so a long frame never skips a rail hazard.
globalThis.Hollow={
  runes:[[215,442],[215,558]],
  seals:[[848,442],[933,500],[848,558]],
  hurdles:[1650,3550],
  create(now,road=-1){
    return {start:now,road,players:{},runes:[null,null],seals:[null,null,null],open:0,awake:0,defeated:0};
  },
  lane(u){return 500+[-38,38,0][u.slot%3]},
  cart(u,now){
    const ms=Math.max(0,now-u.ride);
    const t=Math.min(1,ms/5100),hop=this.hurdles.findIndex((at,i)=>u.jumps[i]&&Math.abs(ms-at)<520);
    const lift=hop<0?0:68*Math.cos(Math.PI*(ms-this.hurdles[hop])/1040);
    return {x:445+330*t,y:this.lane(u),z:lift,pose:{kind:hop<0?'trolley':'vaultHop',t:hop<0?t:(ms-this.hurdles[hop]+520)/1040}};
  },
  action(s,id,action,now){
    const u=s.players[id];
    if(!u||u.done)return;
    if(action==='board'&&u.stage===1&&now-u.at<900&&u.x>=412&&u.x<=470){
      u.stage=2;u.ride=now;u.jumps=[false,false];
    }else if(action==='hop'&&u.stage===2){
      const i=this.hurdles.findIndex(at=>now-u.ride<at+90);
      if(i>=0)u.jumps[i]=true;
    }else if(action==='claim'&&s.defeated&&u.stage===3&&now-u.at<900&&Math.hypot(1050-u.x,500-u.y)<42){
      u.done=now;
      const team=new Set([...s.runes,...s.seals].map(q=>q.by)).size>1;
      return {start:s.start,team};
    }
  },
  step(s,now){
    for(const u of Object.values(s.players)){
      if(u.stage!==2)continue;
      const ms=now-u.ride;
      if(this.hurdles.some((at,i)=>ms>=at+90&&!u.jumps[i])){
        u.stage=1;u.crash=now;u.x=445;continue;
      }
      if(ms>=5100){u.stage=3;u.arrival=now;s.awake||=now}
    }
  },
  sample(s,p,now){
    if(p.scene!=='dungeon'||p.ride||p.passenger)return;
    let u=s.players[p.id];
    if(!u){
      let slot=0;
      while(Object.values(s.players).some(q=>q.slot===slot))slot++;
      u=s.players[p.id]={slot,stage:0};
    }
    if(u.done||u.stage===2)return;
    u.x=p.x;u.y=p.y;u.at=now;
    if(s.open&&p.x>=316&&p.x<=402&&p.pose?.kind==='squeeze')u.stage=Math.max(1,u.stage);
    if(p.lift>=22)u.high=now;
    if(!u.high||now-u.high>1150||p.lift>8||p.pose?.kind!=='impact')return;
    u.high=0;
    const boss=u.stage===3;
    const targets=boss?this.seals:this.runes,locks=boss?s.seals:s.runes;
    const i=targets.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<42);
    if(i<0||locks[i])return;
    locks[i]={by:p.id,at:now};
    if(locks.every(Boolean)){
      if(boss)s.defeated=now;
      else s.open=now;
    }
  },
  wave(s,now){return s.awake&&!s.defeated?(now-s.awake)%3800:-1}
};
