// The room host (Railway online, browser solo) advances the same encounter.
// Positions use map units. Toy trajectories use metres.
globalThis.PillowArena={
  position(i,time){
    return [Math.round([263,436,583][i]+Math.sin(time*1.45+i)*(i===2?40:22)),
      Math.round(500+Math.sin(time*1.8+i*3)*(i===2?46:55))];
  },
  height(cycle){
    return cycle>=2.1&&cycle<2.9?59*Math.sin((cycle-2.1)*Math.PI/.8):0;
  },
  aim(a,now,p,id,yaw){
    if(!a||a.end)return yaw;
    const speed=[8,6.5,5][id]*25;
    let limit=230;
    for(const [i,e] of a.foes.entries()){
      if(!e.hp||i===2&&!a.bossAt)continue;
      const d=Math.hypot(e.x-p.x,e.y-p.y);
      if(d>limit||d<25)continue;
      const lead=Math.min(.8,(d-21)/speed);
      const [x,y]=this.position(i,(now-(i===2?a.bossAt:a.start))/1000+lead);
      const angle=Math.atan2(x-p.x,y-p.y);
      if(Math.cos(angle-yaw)>.43){limit=d;yaw=angle}
    }
    return yaw;
  },
  create(now,road=-1){
    return {road,waveNo:1,start:now,foes:[0,1,2].map(i=>({hp:i===2?5:2,x:[263,436,583][i],y:500,z:0,hit:0})),
      players:{},bossAt:0,end:0};
  },
  step(a,now,players,toys){
    if(a.end)return;
    const active=new Set(players.map(p=>p.id));
    for(const id in a.players)if(!active.has(id))delete a.players[id];
    for(const p of players){
      const u=a.players[p.id]??={hits:0,bounce:0,bonk:0,high:0,slam:0};
      if(p.lift>=31)u.high=now;
    }
    function hit(e,id,bounce){
      const u=a.players[id];
      if(!u||!e.hp||now-e.hit<560)return false;
      e.hit=now;e.hp--;u.hits++;
      if(bounce)u.bounce=now;
      return true;
    }
    for(const [i,e] of a.foes.entries()){
      const boss=i===2;
      if(!e.hp||boss&&!a.bossAt)continue;
      const time=(now-(boss?a.bossAt:a.start))/1000;
      const cycle=time%3.8;
      [e.x,e.y]=this.position(i,time);
      e.z=boss?this.height(cycle):a.waveNo===2?Math.max(0,40*Math.sin(time*3+i)):0;
      if(boss&&cycle>=2.9&&cycle<3.05&&(!a.wave||now-a.wave.at>3000))a.wave={x:e.x,y:e.y,at:now};
      const radius=boss?59:43;
      for(const p of players){
        const u=a.players[p.id],d=Math.hypot(e.x-p.x,e.y-p.y);
        const slam=p.pose?.kind==='impact'&&now-u.slam>600;
        if(d<=radius+(slam?25:0)&&e.z<22&&now-u.bounce>480&&
           (slam||now-u.high<600&&p.lift<29&&u.last>p.lift)){
          if(hit(e,p.id,true)){u.high=0;u.slam=now}
        }else if(d<radius*.76&&p.lift<12&&!e.z&&now-e.hit>750&&now-u.bonk>1500&&now-u.high>600){
          u.bonk=now;
        }
      }
      for(const t of toys){
        const f=t.flight;
        if(f?.by&&now-f.start<2200&&Math.hypot(t.x*25-e.x,t.z*25-e.y)<radius&&
            t.y*25<e.z+(boss?104:72)&&hit(e,f.by,false)){
          f.by=null;f.vy=5;f.x*=-.6;f.z*=-.6;t.hit=now;
        }
      }
    }
    for(const p of players){
      const u=a.players[p.id];u.last=p.lift;
      if(a.wave&&now-a.wave.at<880&&p.lift<18&&now-u.bonk>1300&&now-u.bounce>500&&
        Math.abs(Math.hypot(p.x-a.wave.x,p.y-a.wave.y)-(now-a.wave.at)*.21)<19)u.bonk=now;
    }
    if(!a.bossAt&&!a.foes[0].hp&&!a.foes[1].hp){
      if(a.road>=0&&a.waveNo===1){
        a.waveNo=2;
        for(const e of a.foes.slice(0,2)){e.hp=2;e.hit=now}
      }else a.bossAt=now;
    }
    if(!a.foes[2].hp)a.end=now;
  }
};
