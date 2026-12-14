import * as T from 'three';

// One reusable stage, recolored and dressed on arrival in each region.
export function makePark({scene,mesh,box,ball,label,mat,star,cylinder,cone,reduced,software}){
  const land=new T.Group(),cars=new Map(),lots=[],trees=[],props=[],foam=[],weather=[],trail=[],pieces=[];
  scene.add(land);
  const gold='#ffbc24',cream='#fff6dd',pink='#ff6299',blue='#66caff',mint='#5aeec3',violet='#935ff2';
  const palette=[pink,blue,gold,violet,mint];
  const hoop=new T.TorusGeometry(1.35,.14,8,28),tire=new T.CylinderGeometry(.34,.34,.38,12);
  const group=(parent,x,y,z)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
  const sign=(parent,text,x,y,z)=>{const l=label(text);parent.add(l);l.position.set(x,y,z);return l};
  const ground=box(land,mint,16,-.65,16,32,1.25,32,.55);
  const ocean=box(land,blue,16,-1.6,16,120,1.1,120,.1);
  for(const edge of [7.4,24.6]){
    box(land,cream,edge,0,16,5.6,.13,22,.1);
    box(land,cream,16,0,edge,22,.13,5.6,.1);
    box(land,'#7466a9',edge,.05,16,4.8,.15,22,.12);
    box(land,'#7466a9',16,.06,edge,22,.15,4.8,.12);
    for(let i=0;i<11;i++){
      box(land,cream,edge,.14,6+i*2,.14,.04,.9);
      box(land,cream,6+i*2,.14,edge,.9,.04,.14);
    }
    const ramp=box(land,gold,edge,.34,15.6,2.7,.35,2.75);
    ramp.rotation.x=.23;
    for(let i=-1;i<=1;i++)box(land,cream,edge+i*.62,.57,15.6,.15,.1,2.65).rotation.x=.23;
    mesh(land,hoop,gold,edge,2.75,15.6);
  }
  const gate=group(land,12,0,24.6);
  for(const dz of [-2.5,2.5]){
    box(gate,violet,0,1.85,dz,.4,3.7,.4);ball(gate,gold,0,3.8,dz,.34);
  }
  for(let i=0;i<10;i++)box(gate,i%2?pink:cream,0,3.55,-2.25+i*.5,.24,.52,.5);
  sign(gate,'Rainbow Rally',0,4.54,0);
  sign(land,'Next land →',16,1.8,7.4);
  for(let i=0;i<4;i++){
    const g=group(land,i%2?7.4:24.6,0,i<2?3.92:27.96);
    const color=palette[i],wall=box(g,color,0,1.45,0,4.9,3,3.25,.45);
    const face=i<2?1:-1;
    box(g,cream,0,3,0,5.3,.48,3.6,.22);
    box(g,'#753985',0,.95,face*1.68,1.28,2,.28,.22);
    for(const side of [-1,1]){
      box(g,cream,1.55*side,1.45,face*1.68,1.1,1.25,.18);
      box(g,blue,1.55*side,1.45,face*1.8,.89,1.02,.12);
    }
    for(let j=-3;j<=3;j++)box(g,j%2?cream:color,j*.68,2.45,face*2,.7,.32,1).rotation.x=face*.22;
    if(i===0){
      mesh(g,cylinder,'#faa966',0,3.76,0,1.53,1.14,1.53);
      mesh(g,cylinder,pink,0,4.33,0,1.58,.27,1.58);
      for(let j=0;j<10;j++)ball(g,cream,1.26*Math.cos(j*.628),4.52,1.26*Math.sin(j*.628),.27);
      ball(g,'#ef2664',0,4.73,0,.5);
    }else if(i===1){
      for(const x of [-1.7,1.7]){
        mesh(g,cylinder,pink,x,3.48,0,.62,2,.62);
        mesh(g,cone,violet,x,5,0,.87,1.55,.87);
        ball(g,gold,x,5.85,0,.19);
      }
      mesh(g,star,gold,0,4,0,.66,.66,.66);
    }else if(i===2){
      mesh(g,tire,'#48345c',0,3.85,0,3,1,3).rotation.x=1.57;
      ball(g,gold,0,3.85,-.2,.5);
    }else mesh(g,cone,pink,0,3.8,0,3.1,2,2.1);
    lots.push({g,wall});
  }
  const cottage=lots[3].g;
  for(let i=0;i<6;i++)pieces.push(group(cottage,0,0,0));
  for(let i=0;i<5;i++)ball(pieces[0],palette[i],i*.5+2,.34,-1,.43);
  for(const x of [-2,2])ball(pieces[1],gold,x,2.4,-2,.39);
  box(pieces[2],violet,1.52,4,.1,.63,2,.65);
  for(let i=0;i<8;i++)box(pieces[3],cream,-4,.5,i*.5-1.5,.18,1,.36);
  ball(pieces[4],blue,-5,.02,0,1.3,.15,1.6);
  mesh(pieces[5],star,gold,0,4.8,0,.67,.67,.67);
  for(let i=0;i<28;i++){
    const x=i<14?i%2?1:31:2+(i%14)*2.1,z=i<14?2+i*2.1:i%2?1:31;
    const g=group(land,x,0,z),h=2.2+(i*17%9)*.45;
    const tower=group(g,0,0,0);
    box(tower,palette[i%5],0,h/2,0,1.95,h,1.95,.43);
    for(let j=1;j<h;j+=1.2)box(tower,cream,0,j,0,2,.36,2);
    ball(tower,palette[(i+2)%5],0,h,0,.8,.76,.8);
    const tree=group(g,0,0,0);
    mesh(tree,cylinder,'#b8786e',0,.92,0,.25,1.84,.25);
    const top=ball(tree,mint,0,2.3,0,1.23,1.6,1.23);
    const peak=mesh(g,cone,'#a6b8f7',0,h*.5,0,1.95,h,1.95);
    const snow=mesh(g,cone,cream,0,h*.8,0,.86,h*.45,.86);
    trees.push({tower,tree,top,peak,snow});
  }
  for(let i=0;i<18;i++){
    const stem=group(land,i%2?9.2:22.8,0,(220+Math.floor(i/2)*44)/25);
    mesh(stem,cylinder,violet,0,.55,0,.1,1.1,.1);
    ball(stem,palette[i%5],0,1.23,0,.44);props.push(stem);
  }
  const propsByZone=Array.from({length:6},()=>group(land,0,0,0));
  // District centerpieces stay clear of the track and the shared fort.
  for(const side of [-1,1]){
    for(const row of [-1,1]){
      const x=16+side*4.1,z=16+row*4.1;
      const candy=group(propsByZone[1],x,0,z);
      mesh(candy,cylinder,cream,0,.88,0,.1,1.75,.1);
      ball(candy,pink,0,2,0,.75,.75,.32);
      for(let i=0;i<8;i++)ball(candy,cream,.52*Math.sin(i*.785),2+.52*Math.cos(i*.785),.23,.13);
      const hill=group(propsByZone[2],x,0,z);
      for(let i=0;i<3;i++)ball(hill,cream,0,.42+i*.63,0,.73-i*.13);
      for(const dx of [-.14,.14])ball(hill,'#4c3260',dx,1.79,.43,.06);
      mesh(hill,cone,'#ff6d36',0,1.65,.53,.12,.4,.12).rotation.x=1.57;
      const shore=group(propsByZone[3],x,0,z);
      ball(shore,'#ffdc89',0,0,0,1.45,.24,1.45);
      mesh(shore,cylinder,'#ab6756',0,1,0,.19,2,.19);
      for(let i=0;i<5;i++)ball(shore,mint,Math.sin(i*1.26)*.65,2,Math.cos(i*1.26)*.65,.39,.27,.88).rotation.y=i*1.26;
      const orbit=group(propsByZone[4],x,1.5,z);
      ball(orbit,row>0?pink:blue,0,0,0,.88);
      mesh(orbit,hoop,gold).rotation.x=1.23;
      const grove=group(propsByZone[5],x,0,z);
      mesh(grove,cylinder,cream,0,.59,0,.34,1.16,.34);
      ball(grove,'#f13568',0,1.28,0,1,.61,1);
      for(let i=0;i<5;i++)ball(grove,cream,.71*Math.sin(i*1.26),1.69,.71*Math.cos(i*1.26),.15,.09,.15);
      const water=group(propsByZone[0],x,0,z);
      mesh(water,cylinder,cream,0,.22,0,1.05,.44,1.05);
      mesh(water,cylinder,blue,0,.48,0,.91,.1,.91);
      ball(water,blue,0,1,0,.24,.84,.24);
      mesh(water,star,gold,0,1.94,0,.34,.34,.34);
    }
  }
  // Poppable boardwalk, awnings and pennants.
  for(let i=0;i<12;i++){
    const x=9+i*1.26;
    ball(propsByZone[3],i%2?mint:blue,x,.14,24.6,.59,.28,.59);
    box(land,i%2?pink:gold,x,2.82,1.5,.92,.69,.11).rotation.z=.13;
  }
  const fort=group(land,16,0,16);
  mesh(fort,cylinder,cream,0,.05,0,3.7,.24,3.7);
  sign(fort,'Pillow fort',0,3.3,0);
  for(let i=0;i<4;i++){
    const x=i===0||i===3?-1:1,z=i<2?1:-1;
    const pillow=box(fort,palette[i],x*1.13,.65,z*1.12,2.2,1.1,2.2,.53);
    const cube=box(land,palette[i],0,.72,0,1.3,1.3,1.3,.44);
    foam.push({pillow,cube});
  }
  const roof=mesh(fort,cone,pink,0,1.93,0,3,2.2,3);
  const target=group(land,0,0,0);
  const prize=mesh(target,star,gold,0,1.6,0,.72,.72,.72);
  const halo=mesh(target,hoop,gold,0,.2,0);halo.rotation.x=Math.PI/2;
  const bubble=ball(land,'#66bbff',0,1,0,1);
  ball(bubble,cream,-.28,.4,.76,.22);
  for(let i=0;i<12;i++)trail.push(ball(land,palette[i%5],0,0,0,.18));
  for(let i=0;i<36;i++)weather.push(ball(land,i%2?cream:gold,0,0,0,.08));
  function car(type,paint){
    const g=group(land,0,0,0),color=palette[paint]||pink;
    if(type===1){
      box(g,color,0,.45,0,1.92,.7,2.66,.3);
      box(g,cream,0,.82,-.22,1.59,.18,1.58);
      for(const x of [-.91,.91])for(const z of [-.81,.81]){
        mesh(g,tire,'#493358',x,.38,z).rotation.z=1.57;
        ball(g,gold,x*1.2,.38,z,.08,.21,.21);
      }
      for(const x of [-.62,.62])ball(g,cream,x,.57,1.28,.19);
    }else if(type===2){
      ball(g,color,0,.57,0,1.13,.54,1.13);
      mesh(g,cylinder,cream,0,.38,0,1.19,.16,1.19);
    }else if(type===3){
      ball(g,color,0,.38,0,.64,.39,1.67);
      for(const x of [-.63,.63])box(g,cream,x,.21,0,.24,.23,2.66);
    }else{
      for(let i=0;i<3;i++){const ring=mesh(g,hoop,color,0,1.39,0);ring.rotation.y=i*1.047;ring.scale.setScalar(.96)}
    }
    return g;
  }
  function vehicle(id,type,paint,actor,angle,visible){
    let v=cars.get(id);
    if(v&&(v.type!==type||v.paint!==paint)){land.remove(v.g);cars.delete(id);v=null}
    if(!type||!visible){if(v)v.g.visible=false;return}
    if(!v){v={g:car(type,paint),type,paint};cars.set(id,v)}
    v.g.visible=true;v.g.position.copy(actor.position);v.g.rotation.y=angle||0;
    if(type===4)v.g.rotation.y+=actor.position.z;
    actor.position.y+=[0,.73,.91,.56,.47][type];
  }
  let current=-1;
  return function draw(d,actors,first,now){
    const t=d.expedition;land.visible=!!t;
    if(!t)return;
    if(current!==t.zone){
      current=t.zone;
      propsByZone.forEach((g,i)=>g.visible=i===current);
      ground.material=mat(t.theme[3]);ocean.material=mat(current===4?'#312862':'#66c9ff');
      trees.forEach(({tower,tree,top,peak,snow},i)=>{
        tower.visible=current===0&&i<20;peak.visible=snow.visible=current===2;
        tree.visible=!tower.visible&&!peak.visible;
        top.material=mat(current===5?'#37b574':palette[(i+current)%5]);
      });
      lots.forEach(({g,wall},i)=>{
        const l=g.userData.sign;if(l){g.remove(l);l.material.map.dispose();l.material.dispose()}
        g.userData.sign=sign(g,t.lots[i][2],0,3.14,i<2?2.4:-2.4);
        wall.material=mat(palette[(current+i)%5]);
      });
    }
    if(current===3)for(const m of propsByZone[3].children)if(m.isMesh)
      m.scale.y=Math.hypot(m.position.x-t.p.x/25,24.6-t.p.y/25)<1?.035:.28;
    lots[3].wall.material=mat(palette[t.house]);pieces.forEach((g,i)=>g.visible=!!(t.furniture>>i&1));
    const me=actors.get('local');me.position.y=.16+t.z/25;
    vehicle('local',t.ride,d.paint,me,t.angle,!first);
    if(t.spring&&!reduced)me.userData.body.scale.y*=1-t.spring*.02;
    for(const p of d.peers){
      const a=actors.get('peer:'+p.id);a.position.y=.16+(p.lift||0)/25;
      vehicle('peer:'+p.id,p.ride,p.paint,a,a.userData.body.rotation.y,true);
    }
    for(const [id,v] of cars)if(!actors.has(id)){land.remove(v.g);cars.delete(id)}
    foam.forEach(({pillow,cube},i)=>{
      pillow.visible=!!(t.fort>>i&1);cube.visible=t.mode==='fort'&&!pillow.visible;
      cube.position.set(t.blocks[i][0]/25,.93,t.blocks[i][1]/25);
    });
    roof.visible=t.fort===15;
    props.forEach((g,i)=>{
      const f=t.frame-(t.bumps[i]||-100),k=f<45&&!reduced?Math.sin(f*.28)*Math.exp(-f/14):0;
      g.rotation.z=k*1.6;g.scale.y=1-Math.abs(k)*.8;
    });
    target.visible=!!t.goal;
    if(t.goal){
      target.position.set(t.goal[0]/25,0,t.goal[1]/25);
      prize.position.y=t.goal[3]?2.68:1.6;prize.rotation.y=reduced?0:Math.sin(now*2)*.76;
    }
    bubble.visible=t.mode==='chase'&&!!t.bubble;
    if(bubble.visible)bubble.position.set(t.bubble[0]/25,1,t.bubble[1]/25);
    trail.forEach((m,i)=>{const q=t.trail[i];m.visible=!reduced&&!!q&&d.moving;if(q)m.position.set(q[0]/25,.22+q[2]/25,q[1]/25)});
    const dusk=current===4?1:reduced?0:(1-Math.cos(now/30))*.5;
    scene.background.set('#8edfff').lerp(new T.Color('#5754a6'),dusk);
    weather.forEach((o,i)=>{
      o.visible=!reduced&&(current===2||current===4||dusk>.56);
      o.position.set((i*7.73)%32,9-((now*(current===4?.4:1.8)+i*2.13)%9),(i*11.7)%32);
    });
  };
}
