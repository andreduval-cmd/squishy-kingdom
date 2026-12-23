// All distances are map units. Both sides evaluate the cushion path on room time.
globalThis.SkyCourse={
  pads:[[90,46,68],[200,35,39],[309,42,52],[452,51,96],[570,35,40],[701,49,69]],
  y(i,ms){return 500+(i===1?52*Math.sin(ms/980):i===4?58*Math.cos(ms/790):0)},
  on(i,p,ms,margin=0){
    const [x,w,d]=this.pads[i];
    return Math.abs(p.x-x)<=w&&Math.abs(p.y-this.y(i,ms))<=d+margin;
  },
  barrier(pad,now,road){
    if(!(road>=0)||![1,4].includes(pad))return 0;
    const phase=(now+road*360+pad*840)%3600;
    return Math.max(0,Math.min(1,(1800-phase)/390,phase/390));
  },
  create(now,road=-1){return {road,start:now,players:{},pressed:[null,null],hits:Array(6).fill(0),open:0}},
  // Only actual landings advance a runner. Everyone in the room shares the latches.
  sample(s,p,now){
    if(p.scene!=='sky'||p.ride||p.passenger)return;
    const i=this.pads.findIndex((_,j)=>this.on(j,p,now,13));
    let u=s.players[p.id];
    if(!u&&i===0&&!p.lift){
      const occupied=Object.values(s.players).map(r=>r.slot);
      let slot=0;while(occupied.includes(slot))slot++;
      u=s.players[p.id]={pad:0,last:now,air:false,slot};
    }
    if(!u||u.done)return;
    if(p.lift>16){
      if(!u.air&&u.pad===2)s.spring=now;
      u.air=true;return;
    }
    if(p.lift||i<0)return;
    if(i===u.pad+1&&u.air&&now-u.last>=200&&(i<4||s.open)){
      u.pad=i;u.last=now;s.hits[i]=now;
    }
    if(i!==u.pad)return;
    if(u.air)s.hits[i]=now;
    u.air=false;
    if(i===3&&Math.abs(p.x-452)<32){
      for(const k of [0,1])if(!s.pressed[k]&&Math.abs(p.y-(k?553:447))<25){
        s.pressed[k]={by:p.id,at:now};
        if(s.pressed.every(Boolean))s.open=now;
      }
    }
    if(i===5){
      u.done=now;
      return {start:s.start,team:s.pressed[0].by!==s.pressed[1].by};
    }
  }
};
