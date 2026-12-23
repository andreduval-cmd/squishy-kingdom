// Room-clock flight model. Only the host assigns chicks, scores gates and pays out.
globalThis.CloudRescue={
  gates:[[230,500,65],[390,443,109],[550,553,65]],
  create(now,road=-1){return {road,start:now,players:{},chicks:[null,null,null],end:0}},
  join(s,id){
    if(s.players[id])return s.players[id];
    const slots=Object.values(s.players).map(p=>p.slot);
    let slot=0;while(slots.includes(slot))slot++;
    return s.players[id]={slot,road:s.road,phase:'idle',saved:0};
  },
  leave(s,id){
    const p=s.players[id];
    if(p?.phase==='fly')s.chicks[p.chick]=null;
    delete s.players[id];
  },
  lane(p){return [-44,0,44][p.slot%3]},
  shift(p,t){return p.offset+p.dir*.105*Math.max(0,Math.min(350,t-p.at))},
  input(s,id,action,value,now){
    const p=s.players[id];
    if(!p||s.end)return;
    if(action==='launch'&&p.phase==='idle'){
      const chick=s.chicks.indexOf(null);
      if(chick===-1)return;
      s.chicks[chick]={by:id};
      Object.assign(p,{phase:'fly',chick,start:now,dir:0,offset:this.lane(p),at:now,flap:0,mask:0,next:0});
    }else if(action==='return'&&p.phase==='home'&&now-p.land>=500){
      p.phase='back';p.back=now;
    }else if(p.phase==='fly'){
      this.score(p,now);
      if(action==='steer'&&Number.isFinite(value)){
        p.offset=Math.max(-94,Math.min(94,this.shift(p,now)));
        p.at=now;p.dir=Math.max(-1,Math.min(1,value));
      }
      if(action==='flap'&&now>=p.start+580&&(!p.flap||now-p.flap>=870))p.flap=now;
    }
  },
  pose(p,now){
    const lane=this.lane(p),clamp=x=>Math.max(0,Math.min(1,x));
    let x=90,y=500+lane,z=0,kind='',t=0,bank=0;
    if(p.phase==='fly'){
      const age=now-p.start,f=clamp((age-600)/6600),air=Math.min(1,f*6,(1-f)*6);
      const beat=p.flap?clamp((now-p.flap)/900):1;
      const offset=Math.max(-94,Math.min(94,this.shift(p,now)));
      x+=600*f;
      const gust=p.road>=0?Math.sin(f*Math.PI*4+p.road)*38:0;
      y+=air*(offset+gust-lane);
      if(p.road>=0)bank=gust/50;
      z=air*(46+46*Math.sin(Math.PI*beat)+4*Math.sin(f*17));
      bank=(bank+p.dir)*air;
      kind=age<600?'cuddle':beat<1?'flap':'glide';
      t=kind==='cuddle'?clamp(age/600):kind==='flap'?beat:f;
    }else if(p.phase==='home'){
      x=690;
      if(now-p.land<670){kind='nest';t=clamp((now-p.land)/670)}
    }else if(p.phase==='back'){
      t=clamp((now-p.back)/1850);kind='swoop';
      x+=600*(1-t*t*(3-2*t));z=129*Math.sin(Math.PI*t);
    }
    return {x,y,z,pose:kind?{kind,t,bank}:null};
  },
  score(p,now){
      while(p.next<this.gates.length){
        const [x,y,z]=this.gates[p.next],at=p.start+600+(x-90)*11;
        if(now<at)break;
        const q=this.pose(p,at);
        if(Math.hypot(q.y-y,q.z+20-z)<49)p.mask|=1<<p.next;
        p.next++;
      }
  },
  step(s,now,pay){
    if(s.end){
      if(now-s.end>=12000){
        const ids=Object.keys(s.players);
        Object.assign(s,this.create(now,s.road));
        for(const id of ids)this.join(s,id);
      }
      return;
    }
    for(const [id,p] of Object.entries(s.players)){
      if(p.phase==='back'&&now-p.back>=1850)p.phase='idle';
      if(p.phase!=='fly')continue;
      this.score(p,now);
      if(now-p.start<7200)continue;
      if(s.road>=0&&!p.mask){
        s.chicks[p.chick]=null;p.phase='back';p.back=now;p.miss=now;continue;
      }
      p.phase='home';p.land=now;p.saved++;
      s.chicks[p.chick].land=now;
      pay(id,{key:s.start+'-'+p.chick,rings:[1,2,4].filter(bit=>p.mask&bit).length});
    }
    if(s.chicks.every(c=>c?.land)){
      s.end=now;
      const team=new Set(s.chicks.map(c=>c.by)).size>1;
      for(const [id,p] of Object.entries(s.players))if(p.saved)pay(id,{key:s.start+'-finish',finish:true,team});
    }
  }
};
