import * as T from 'three';

// Shared balls and impact ripples are small pooled scene objects.
export function toyRenderer(scene,ball,mesh,box,reduced){
  const pool=[],waves=new Map(),band=new T.TorusGeometry(.455,.025,6,36);
  function make(i){
    const g=new T.Group();scene.add(g);
    if(i===0){
      ball(g,'#ef7099',0,0,0,.46,.46,.46,true);
      for(let j=0;j<3;j++)mesh(g,band,'#fff2be').rotation.y=j*Math.PI/3;
      for(const s of [-1,1])ball(g,'#ffdb52',0,s*.441,0,.105,.048,.105);
    }else if(i===1){
      for(const s of [-1,1]){
        ball(g,'#ffad36',s*.14,0,0,.36,.41,.44,true);
        ball(g,'#61b589',s*.14,.47,0,.23,.105,.14,true).rotation.z=s*.43;
      }
      for(const s of [-1,1])ball(g,'#582c44',s*.16,.04,.43,.044,.066,.044);
    }else{
      box(g,'#9461d1',0,0,0,.84,.8,.84,.15);
      box(g,'#ffcd60',0,0,0,.14,.83,.87,.05);
      box(g,'#ffcd60',0,0,0,.87,.83,.14,.05);
      for(const s of [-1,1])ball(g,'#ffdf82',s*.14,.48,0,.19,.09,.11,true).rotation.z=s*.36;
    }
    pool.push(g);return g;
  }
  return (view,actors,dt,now)=>{
    for(const g of pool)g.visible=false;
    const active=new Set();
    for(const a of actors.values()){
      a.userData.carry=false;
      const pose=a.userData.pose;
      if(reduced||pose?.kind!=='impact')continue;
      active.add(a);
      let ring=waves.get(a);
      if(!ring){
        ring=new T.Mesh(new T.RingGeometry(.88,1,40),new T.MeshBasicMaterial({color:0xffdf79,transparent:true,depthWrite:false,side:T.DoubleSide}));
        ring.rotation.x=-Math.PI/2;scene.add(ring);waves.set(a,ring);
      }
      ring.position.copy(a.position);ring.position.y+=.22;
      ring.scale.setScalar(.65+3*pose.t);ring.material.opacity=.85*(1-pose.t);
    }
    for(const [actor,ring] of waves)if(!active.has(actor)){
      scene.remove(ring);ring.geometry.dispose();ring.material.dispose();waves.delete(actor);
    }
    for(const t of view.items){
      const g=pool[t.id]||make(t.id),owner=t.owner&&actors.get(t.owner===view.id?'local':'peer:'+t.owner);
      if(t.owner&&!owner)continue;
      g.visible=true;
      if(owner){
        owner.userData.carry=true;
        const b=owner.userData.body,yaw=b.rotation.y;
        g.position.copy(owner.position);
        g.position.x+=Math.sin(yaw)*.94;g.position.z+=Math.cos(yaw)*.94;
        const pose=owner.userData.pose;
        const raised=pose?.kind==='pickup'?Math.sin(pose.t*Math.PI/2):1;
        g.position.y+=.5+raised*(1.54+b.position.y+.65*(b.scale.y-1));
      }else{
        const target=new T.Vector3(t.x+view.x,t.y+.14,t.z+view.z);
        if(g.position.distanceTo(target)>3)g.position.copy(target);
        else g.position.lerp(target,1-Math.exp(-dt*28));
      }
      if(g.userData.hit!==t.hit){g.userData.hit=t.hit;g.userData.time=now}
      const age=now-g.userData.time;
      const squash=!reduced&&t.hit ? .35*Math.cos(22*age)*Math.exp(-10*age):0;
      const h=1-squash;
      g.scale.set(1/Math.sqrt(h),h,1/Math.sqrt(h));
      if(!reduced&&!owner&&t.flight)g.rotation.x+=dt*(t.flight.x+t.flight.z)*1.4;
    }
  };
}
