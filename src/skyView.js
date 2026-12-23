import * as T from 'three';

export function makeSkyView(scene,{box,mesh,ball,cylinder,star,reduced,mat}){
  const group=p=>{const g=new T.Group();p.add(g);return g};
  const root=group(scene),cream='#fff4cf',gold='#ffc23f',mint='#40dabb';
  const ring=new T.TorusGeometry(1,.085,7,36);
  const pads=SkyCourse.pads.map(([x,w,d],i)=>{
    const g=group(root),p=group(g),width=2*w/25,depth=2*d/25;
    g.position.x=x/25;
    const color=['#7474d5','#ee7ab2','#ffb12a','#8868d6','#38c7bb','#fc7981'][i];
    box(p,'#644078',0,-.82,0,width,.67,depth,.32);
    box(p,cream,0,-.57,0,width+.06,.18,depth+.06,.09);
    box(p,color,0,-.34,0,width+.03,.68,depth+.03,.33).material=mat(color,true);
    for(const s of [-1,1]){
      for(let j=-2;j<=2;j++)box(p,cream,j*width*.15,.008,s*(depth/2-.31),width*.09,.03,.05);
      if(i===1||i===4)for(let j=0;j<3;j++)
        ball(p,cream,-.55+j*.49,-.4,s*(depth*.5+.16+j*.12),.49,.2,.36,true).rotation.y=-s*.4;
    }
    if(i===2){
      for(let j=0;j<4;j++)mesh(p,ring,cream,0,-1.23-j*.29,0,1.07,1.07,1.07).rotation.x=Math.PI/2;
      mesh(p,cylinder,'#e77636',0,-2.42,0,1.3,.25,1.3);
      mesh(p,star,cream,0,.05,0,.94,.94,.07).rotation.x=-Math.PI/2;
    }else if(i!==3){
      for(const s of [-1,1])box(p,cream,0,.035,s*.34,.93,.06,.22).rotation.y=s*.65;
    }
    return {g,p};
  });
  const sweepers=[1,4].map(i=>{
    const g=group(root);
    g.position.set((SkyCourse.pads[i][0]+SkyCourse.pads[i+1][0])/50,0,20);
    for(const side of [-1,1]){
      mesh(g,cylinder,gold,0,1.63,3.75*side,.13,3.57,.13);
      ball(g,'#ed3b66',0,3.4,side*3.75,.29);
    }
    for(let j=-5;j<=5;j++)box(g,j%2?cream:'#ed3b66',0,2.35,j*.67,.48,1.62,.68);
    return g;
  });
  const switches=[0,1].map(i=>{
    const g=group(root);g.position.set(452/25,0,(i?553:447)/25);
    mesh(g,cylinder,'#523570',0,.06,0,.94,.18,.94);
    const cap=group(g);
    mesh(cap,cylinder,i?'#ff5799':'#3087ff',0,.22,0,.8,.3,.8);
    mesh(cap,star,cream,0,.4,0,.42,.42,.07).rotation.x=-Math.PI/2;
    const halo=mesh(g,ring,mint,0,.21,0,.88,.88,.88);halo.rotation.x=-Math.PI/2;
    return {cap,halo};
  });
  const gate=group(root);gate.position.set(20.4,0,20);
  for(const s of [-1,1]){
    mesh(gate,cylinder,gold,0,1.22,s*3.62,.14,2.7,.14);
    ball(gate,cream,0,2.64,s*3.62,.26);
  }
  for(let j=-4;j<=4;j++)box(gate,j%2?'#d94278':'#ff8d95',0,1.17,j*.79,.36,2.37,.81);
  mesh(gate,star,gold,-.28,1.18,0,.73,.73,.32).rotation.y=-Math.PI/2;
  const prize=group(root);prize.position.set(28,1.55,20);
  mesh(prize,star,gold,0,0,0,1,1,.48);
  mesh(prize,star,cream,0,0,.29,.65,.65,.25);
  const dust=Array.from({length:16},(_,i)=>mesh(root,star,[gold,mint,'#ff83ae',cream][i%4]));
  const balloons=[[10,3,8],[20,5,33],[34,1,12],[38,6,29],[1,1,34]].map(([x,y,z],i)=>{
    const g=group(root);g.position.set(x,y,z);
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5;
      ball(g,j%2?cream:['#ff7f93','#7967de','#ffac38','#2dc4ab','#f36482'][i],
        .91*Math.sin(a),0,.91*Math.cos(a),.76,1.97,.76,true);
    }
    for(const side of [-1,1])mesh(g,cylinder,'#8f5361',0,-2,side*.58,.04,.92,.04);
    box(g,'#d48546',0,-2.69,0,1.16,.78,1.34);
    box(g,gold,0,-2.38,0,1.24,.16,1.46);
    return {g,y};
  });
  for(let i=0;i<24;i++){
    const cloud=group(root);cloud.position.set(i*7%39-3,-4-i%5*1.9,20+(i%2?1:-1)*(3+i*13%23));
    for(const s of [-1,0,1])ball(cloud,'#fff9ef',s*2.1,0,0,2.45,s?1.45:2.3,2.25,true);
  }
  return (v,camera)=>{
    root.visible=!!v;if(!v)return;
    const {now,state:s,id}=v;
    sweepers.forEach((g,k)=>{
      g.visible=s?.road>=0;
      if(g.visible)g.position.y=3.8*(SkyCourse.barrier(k?4:1,now,s.road)-1);
    });
    if(!reduced)balloons.forEach(({g,y},i)=>{
      g.position.y=y+.49*Math.sin(now/1200+i);
      g.rotation.x=.07*Math.cos(now/1200+i);
    });
    pads.forEach(({g,p},i)=>{
      g.position.z=SkyCourse.y(i,now)/25;
      const age=Math.max(0,now-Math.max(s?.hits[i]||0,i===2?s?.spring||0:0))/1000;
      const c=reduced?0:.49*Math.exp(-age*6)*Math.cos(age*15);
      p.scale.set(1+c*.22,1-c,1+c*.22);p.position.y=-c*.72;
      p.rotation.x=reduced?0:c*.19;
    });
    switches.forEach(({cap,halo},i)=>{
      const pressed=s?.pressed[i];halo.visible=!!pressed;
      const age=pressed?(now-pressed.at)/1000:0;
      cap.scale.y=pressed?.42+(reduced?0:.58*Math.exp(-age*8)*Math.cos(age*18)):1;
    });
    const t=s?.open?Math.max(0,Math.min(1,(now-s.open)/500)):0;
    gate.position.y=-3.5*(reduced?Number(!!s?.open):t*t*(3-2*t));
    const done=s?.players[id]?.done;
    prize.visible=!done;prize.quaternion.copy(camera.quaternion);
    if(!reduced){prize.position.y=1.55+.22*Math.sin(now/290);prize.rotateZ(.2*Math.sin(now/350))}
    const age=done?(now-done)/1500:2;
    dust.forEach((m,i)=>{
      m.visible=!reduced&&age<1;if(!m.visible)return;
      m.position.set(28+Math.sin(i*2.4)*age*5,1+Math.sin(age*3.1)*(2+i%4),20+Math.cos(i*2.4)*age*5);
      m.scale.setScalar(.26*(1-age));m.quaternion.copy(camera.quaternion);m.rotateZ(age*7);
    });
  };
}
