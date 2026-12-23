// A single ball per room. Coordinates are in map units, speeds in units/sec.
globalThis.YarnRally={
  goals:[[303,450],[477,551],[678,491]],
  course(s){
    return s.road>=0?this.longCourse:this.goals;
  },
  longCourse:[[303,450],[477,551],[678,491],[510,444],[323,552],[125,496]],
  spool(s,t){return [399,500+61*Math.sin(t/520+s.road)]},
  create(now,road=-1){
    return {road,start:now,at:now,x:144,y:500,vx:0,vy:0,rx:0,rz:0,gate:0,
      players:{},hit:0,wall:0,scored:0,end:0};
  },
  aim(s){
    const [x,y]=this.course(s)[s.gate]||this.goals[2];
    const d=Math.hypot(x-s.x,y-s.y)||1;
    return [(x-s.x)/d,(y-s.y)/d];
  },
  contact(s,p,now){
    if(s.end||p.scene!=='yarn'||p.ride||p.passenger)return;
    const u=s.players[p.id]??={hits:0,at:0};
    const dx=s.x-p.x,dy=s.y-p.y,d=Math.hypot(dx,dy);
    const kind=p.pose?.kind;
    if(p.lift>20)u.air=now;
    const slam=kind==='impact'&&u.air&&now-u.air<1200;
    const ram=kind==='ram'&&p.pose.t>=.16&&p.pose.t<.65;
    const force=slam||ram;
    if(p.lift>8||now-u.at<430||now-s.hit<180||d>(slam?98:ram?78:49))return;
    if(!force&&(!p.moving||kind==='ram'||kind==='impact'||p.guiding))return;
    let x=dx/(d||1),y=dy/(d||1);
    if(ram||d<6)[x,y]=this.aim(s);
    const speed=ram?388:slam?330:kind==='slide'||kind==='roll'?255:135;
    s.vx=x*speed;s.vy=y*speed;
    s.hit=now;s.power=force?1:.53;s.by=p.id;s.kind=ram?'ram':slam?'impact':'push';
    u.at=now;u.hits++;u.air=0;
  },
  step(s,now,pay){
    if(s.end){
      if(now-s.end>=12000)Object.assign(s,this.create(now,s.road));
      return;
    }
    // Substeps keep the gates and padded rails solid between network ticks.
    s.at=Math.max(s.at,now-350);
    while(s.at<now){
      const dt=Math.min(1/90,(now-s.at)/1000);
      s.at+=dt*1000;
      const decay=Math.exp(-1.78*dt);
      const dx=s.vx*(1-decay)/1.78,dy=s.vy*(1-decay)/1.78;
      s.x+=dx;s.y+=dy;s.rx+=dy/31;s.rz-=dx/31;
      s.vx*=decay;s.vy*=decay;
      for(const [k,min,max] of [['x',89,711],['y',423,577]]){
        if(s[k]<min||s[k]>max){
          s[k]=Math.max(min,Math.min(max,s[k]));s['v'+k]*=-.67;s.wall=now;
        }
      }
      if(s.road>=0&&s.blocked!==s.gate&&(s.gate===1||s.gate===4)){
        const [x,y]=this.spool(s,s.at);
        if(Math.hypot(x-s.x,y-s.y)<44){
          s.blocked=s.gate;s.wall=now;
          s.vx*=.48;s.vy=s.y>y?135:-135;
        }
      }
      const [gx,gy]=this.course(s)[s.gate];
      if(Math.hypot(gx-s.x,gy-s.y)>33)continue;
      s.gate++;s.scored=now;s.vx*=.42;s.vy*=.42;
      if(s.gate===this.course(s).length){
        s.end=now;s.vx=s.vy=0;
        const finishers=Object.keys(s.players).filter(id=>s.players[id].hits);
        for(const id of finishers)pay(id,{start:s.start,team:finishers.length>1});
        break;
      }
    }
  }
};
