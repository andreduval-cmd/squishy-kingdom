// All prop coordinates are local metres. The server owns pickups and trajectories.
globalThis.PlayToys={
  // Building footprints in metres, expanded by the toy radius during collision.
  plaza:[[320,6,160,84],[520,140,160,84],[50,310,180,120],[310,320,180,110],
    [570,310,180,120],[320,600,160,110],[590,580,150,180],[110,132,170,80],
    [60,900,160,100],[580,900,160,100]].map(([x,z,w,d],i)=>[(x+w/2)/25,(z+d/2)/25,w/50,d/50,i>=6?4.77:3.97]),
  city:[[615,98],[185,98],[615,699],[185,699]].map(([x,z])=>[x/25,z/25,2.5,1.8,3.24]),
  create(area){
    area=area.split(':')[0];
    if(area==='dungeon'||area==='yarn'||area==='rescue'||area==='sky'||area.startsWith('vault'))return [];
    const spots=area==='arena'?[[5.5,20],[12.5,20],[19,20]]:area==='estate'?[[1.4,9],[-2,7]]:area.startsWith('house')||area.startsWith('venue')?
      [[17.5,23],[14.5,23]]:area==='world-1'?[[17.6,20.5],[12,20.5],[21,20.5]]:[[17.4,24.6],[14.5,15.6]];
    return spots.map(([x,z],id)=>({id,x,z,y:.46,home:[x,z],owner:null}));
  },
  reset(t){Object.assign(t,{owner:null,x:t.home[0],z:t.home[1],y:.46,flight:null,hit:0})},
  act(toys,p,action,yaw,now){
    if(!p||!Number.isFinite(yaw))return false;
    const held=toys.find(t=>t.owner===p.id);
    const distance=t=>Math.hypot(t.x-p.x,t.z-p.z,t.y-.46-p.y);
    if(action==='take'&&!held){
      const t=toys.filter(t=>!t.owner&&distance(t)<2.35).sort((a,b)=>distance(a)-distance(b))[0];
      if(!t)return false;
      t.owner=p.id;t.flight=null;t.hit=0;return true;
    }
    if(action==='throw'&&held){
      held.owner=null;
      const x=Math.sin(yaw),z=Math.cos(yaw),speed=[8,6.5,5][held.id];
      Object.assign(held,{x:p.x+x*.85,z:p.z+z*.85,y:p.y+2.04,flight:{by:p.id,x:x*speed,z:z*speed,vy:5,at:now,start:now}});
      return true;
    }
    if(action==='impact'&&p.y<.8){
      for(const t of toys)if(!t.owner&&distance(t)<3.6){
        const a=Math.atan2(t.x-p.x,t.z-p.z);
        t.flight={x:4*Math.sin(a),z:4*Math.cos(a),vy:6,at:now,start:now};
      }
      return true;
    }
    return false;
  },
  step(toys,area,now,layout=[]){
    const walls=area==='estate'?layout.map(b=>[b.x,b.z,1.4,1.4,b.kind===2?1:2+.4*b.level]):
      area==='world-1'?this.plaza:area.startsWith('world')?this.city:[];
    const bounds=area==='estate'?[-11,11,-11,11]:area.startsWith('world')?[1,31,1,area==='world-1'?45:31]:[2,30,16,24];
    for(const t of toys){
      const f=t.flight;
      if(!f)continue;
      if(now-f.start>12000){this.reset(t);continue}
      while(f.at<now){
        const h=Math.min(1/60,(now-f.at)/1000);f.at+=h*1000;
        const before=t.y;
        t.x+=f.x*h;t.z+=f.z*h;t.y+=f.vy*h-10*h*h;f.vy-=20*h;
        for(const [k,i] of [['x',0],['z',2]])if(t[k]<bounds[i]||t[k]>bounds[i+1]){
          t[k]=Math.max(bounds[i],Math.min(bounds[i+1],t[k]));f[k]*=-.6;
        }
        let floor=.46;
        for(const [x,z,w,d,height] of walls){
          const dx=t.x-x,dz=t.z-z,ax=w+.42-Math.abs(dx),az=d+.42-Math.abs(dz);
          if(ax<=0||az<=0)continue;
          if(before>=height+.46-.001){floor=height+.46;continue}
          const key=ax<az?'x':'z',sign=Math.sign(ax<az?dx:dz)||1;
          t[key]+=sign*Math.min(ax,az);
          f[key]=sign*Math.abs(f[key])*.72;
          t.hit=now;
        }
        if(t.y<=floor){
          t.y=floor;
          if(f.vy< -1.4){f.vy*=-[.55,.4,.3][t.id];f.x*=.6;f.z*=.6;t.hit=now}
          else{f.vy=f.x=f.z=0;f.at=now}
        }
      }
    }
  },
  pose(a){
    if(!a||!['charge','boost','double','slide','roll','slam','impact','climb','throw','pickup','rebound','bonk','cheer','spring','balance','switch','rescue','ram','push','squeeze','trolley','vaultHop','unfold','stumble'].includes(a.kind))return null;
    return {kind:a.kind,t:Math.min(1,Math.max(0,Number(a.t)||0)),yaw:Number.isFinite(a.yaw)?a.yaw:0};
  }
};

// A shared controller for the map, indoor halls and walkable kingdoms.
globalThis.PlushMoves=class {
  constructor(){this.reset()}
  reset(){
    if(this.climb){
      const {roofs}=this.climb;
      roofs.climbing=roofs.active=false;
      roofs.height=0;
    }
    this.kind='';this.elapsed=0;this.duration=1;this.yaw=Math.PI;this.used=false;this.cool=0;this.climb=null}
  start(kind,duration,yaw=this.yaw){
    this.kind=kind;this.elapsed=0;this.duration=duration;this.yaw=yaw;
  }
  get pose(){return this.kind?{kind:this.kind,t:Math.min(1,this.elapsed/this.duration),yaw:this.yaw}:null}
  charge(air){if(!air&&!this.climb&&this.kind!=='slam')this.start('charge',.85)}
  jump(air,launch){
    if(this.climb||this.kind==='slam')return;
    if(air){
      if(this.used)return;
      this.used=true;this.start('double',.48);launch('double',1);
    }else{
      const power=this.kind==='charge'?Math.min(1,Math.max(0,(this.elapsed-.18)/.67)):0;
      this.used=false;this.start(power?'boost':'',.4);launch('jump',power);
    }
  }
  dodge(air,sprint,yaw,slam){
    if(this.climb||this.kind==='slam')return;
    if(air){this.used=true;this.start('slam',.38,yaw);slam();return}
    if(this.cool>0)return;
    this.start(sprint?'slide':'roll',sprint?.62:.5,yaw);this.cool=.78;
  }
  mount(roofs,x,z){
    if(!roofs||roofs.active||this.climb)return false;
    const r=roofs.at(x,z,.9);
    if(!r)return false;
    const tx=Math.max(r.x-r.w+.52,Math.min(r.x+r.w-.52,x));
    const tz=Math.max(r.z-r.d+.52,Math.min(r.z+r.d-.52,z));
    this.climb={r,x,z,tx,tz,roofs};
    this.start('climb',.45+r.h*.14,Math.atan2(tx-x,tz-z));
    roofs.active=true;roofs.speed=0;roofs.climbing=true;
    return true;
  }
  step(dt,air,impact,roofs,place){
    this.cool=Math.max(0,this.cool-dt);this.elapsed+=dt;
    if(this.climb&&this.climb.roofs!==roofs)this.reset();
    if(this.climb){
      const {r,x,z,tx,tz}=this.climb;
      const t=Math.min(1,this.elapsed/this.duration),pull=Math.max(0,(t-.72)/.28);
      roofs.height=r.h*Math.min(1,t/.74)+.24*Math.sin(Math.PI*pull);
      place(x+(tx-x)*pull,z+(tz-z)*pull,roofs.height);
      if(t>=1){roofs.climbing=false;roofs.rest=roofs.last=r;this.climb=null;this.kind=''}
      return [0,0];
    }
    if(!air){
      this.used=false;
      if(this.kind==='slam'){this.start('impact',.38);impact()}
    }
    if(this.elapsed>=this.duration&&!['charge','slam'].includes(this.kind))this.kind='';
    if(this.kind==='slam')return [0,0];
    if(this.kind==='slide'||this.kind==='roll'){
      const v=(this.kind==='slide'?2.6:2.1)*(1-.68*this.elapsed/this.duration);
      return [v*Math.sin(this.yaw),v*Math.cos(this.yaw)];
    }
    return null;
  }
};
