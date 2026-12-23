import {fadeBuilding} from './visibility.js';
import {plaque} from './signs.js';
import {landmark} from './localArt.js';
import * as T from 'three';

// Local landmark geometry. The road network places each district in world space.
// Batch stationary meshes by geometry and tint instances individually. Keep
// interactive pieces separate so they can animate without rebuilding the land.
function batchScenery(root,skip=[]){
  const omit=new Set(skip),batches=new Map();
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  function visit(obj){
    if(!obj.visible||omit.has(obj)||obj.userData.dynamic)return;
    if(obj.isMesh){
      if(!batches.has(obj.geometry))batches.set(obj.geometry,[]);
      batches.get(obj.geometry).push(obj);
    }
    obj.children.forEach(visit);
  }
  visit(root);
  for(const [geometry,objects] of batches){
    if(objects.length<2)continue;
    const material=objects[0].material.clone();
    material.color.set(0xffffff);
    const mesh=new T.InstancedMesh(geometry,material,objects.length);
    objects.forEach((o,i)=>{
      mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));
      mesh.setColorAt(i,o.material.color);o.removeFromParent();
    });
    mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
  }
}
function district(zone,{scene,mesh,box,ball,mat,star,cylinder,cone,reduced,software}){
  const land=new T.Group(),cars=new Map(),lots=[],trees=[],props=[],foam=[],weather=[],trail=[],pieces=[];
  scene.add(land);
  const [ox,oy]=KingdomRoutes.origin(zone);
  land.position.set(ox/25,0,oy/25);
  const gold='#ffbc24',cream='#fff6dd',pink='#ff6299',blue='#66caff',mint='#5aeec3',violet='#935ff2';
  const [road,facade,trim]=KingdomRoutes.styles[zone];
  const kit={mesh,box,ball,cylinder,cone,star};
  const palette=[pink,blue,gold,violet,mint];
  const hoop=new T.TorusGeometry(1.35,.14,8,28),tire=new T.CylinderGeometry(.34,.34,.38,12);
  const group=(parent,x,y,z)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};

  const ground=box(land,mint,16,-.65,16,36,1.25,36,.55);
  // A walkable outer promenade with four district stars.
  for(const edge of [.25,31.75]){
    box(land,trim,edge,.015,16,3.15,.06,34);
    box(land,trim,16,.015,edge,34,.06,3.15);
    box(land,road,edge,.052,16,2.77,.04,34);
    box(land,road,16,.052,edge,34,.04,2.77);
  }
  const outposts=KingdomRoutes.outposts.map(([x,y])=>{
    const g=group(land,x/25,0,y/25);
    mesh(g,cylinder,trim,0,.15,0,1.32,.19,1.32);
    mesh(g,cylinder,cream,0,.26,0,1.1,.09,1.1);
    return mesh(g,star,gold,0,1.6,0,.76,.76,.52);
  });

  for(const edge of [7.4,24.6]){
    box(land,cream,edge,0,16,5.6,.13,22,.1);
    box(land,cream,16,0,edge,22,.13,5.6,.1);
    box(land,road,edge,.05,16,4.8,.15,22,.12);
    box(land,road,16,.06,edge,22,.15,4.8,.12);
    for(let i=0;i<11;i++){
      const at=6+i*2;
      for(const across of [true,false]){
        const x=across?at:edge,z=across?edge:at;
        if(zone===1||zone===7)ball(land,zone===7?cream:i%2?cream:gold,x,.14,z,.31,.033,.31);
        else if(zone===4||zone===8)mesh(land,star,zone===4?trim:cream,x,.14,z,.38,.38,.032).rotation.x=-Math.PI/2;
        else if(zone===5||zone===3)box(land,zone===5?'#ca9361':'#90eddc',x,.14,z,across?.98:4.52,.03,across?4.52:.98);
        else if(zone===6){
          for(const rail of [-.68,.68])box(land,gold,x+(across?0:rail),.14,z+(across?rail:0),across?2:.08,.04,across?.08:2);
        }else box(land,cream,x,.14,z,across?.9:.14,.04,across?.14:.9);
      }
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
  for(let i=0;i<10;i++)box(gate,i%2?pink:cream,0,3.55,-2.25+i*.5,.1,.52,.5);
  plaque(gate,['Rainbow Rally','Taffy Twist','Glacier Run','Tidal Dash','Orbit Circuit','Woodland Rush','Gear Sprint','Sky Race','Dune Rally'][zone],0,3.59,0,4.3,Math.PI/2,false,true);
  plaque(land,'World map',16,1.32,7.4,2.5,0,true);
  const animated=[];
  function balloon(parent,x,y,z,color){
    const g=group(parent,x,y,z);
    ball(g,color,0,1.8,0,1.45,1.64,1.45);
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4;
      ball(g,j%2?cream:color,.85*Math.cos(a),1.8,.85*Math.sin(a),.72,1.58,.72);
    }
    for(const dx of [-.36,.36])box(g,'#794655',dx,0,0,.06,1.12,.06);
    box(g,gold,0,-.56,0,1,.65,.86,.13);
    animated.push({g,y});
  }
  function clock(parent,x,y,z){
    const g=group(parent,x,y,z);
    box(g,'#226775',0,1.95,0,2.25,4,2.1,.23);
    for(const h of [.3,1.8,3.9])box(g,gold,0,h,0,2.55,.22,2.42);
    mesh(g,cone,'#e56a3f',0,5,0,1.85,2.2,1.85);
    ball(g,gold,0,6.2,0,.26);
    for(const face of [-1,1]){
      const dial=group(g,0,2.66,face*1.1);
      dial.rotation.y=face>0?0:Math.PI;
      ball(dial,gold,0,0,0,1.13,1.13,.21);
      ball(dial,cream,0,0,.08,.96,.96,.2);
      for(let i=0;i<12;i++)ball(dial,'#833748',.78*Math.cos(i*Math.PI/6),.78*Math.sin(i*Math.PI/6),.25,.073);
      const hand=group(dial,0,0,.31);
      box(hand,'#48345c',0,.37,0,.1,.74,.1);
      box(dial,'#48345c',.24,0,.31,.48,.12,.1);
      animated.push({g:hand});
    }
  }
  function dome(parent,x,y,z){
    mesh(parent,cylinder,cream,x,y+1,z,1.4,2,1.4);
    mesh(parent,cylinder,gold,x,y+2,z,1.55,.27,1.55);
    ball(parent,'#00a69b',x,y+2,z,1.45,1.45,1.45);
    mesh(parent,cone,gold,x,y+3.6,z,.34,1.35,.34);
    for(const dx of [-1.75,1.75]){
      mesh(parent,cylinder,'#ed9150',x+dx,y+1.58,z,.31,3.16,.31);
      ball(parent,gold,x+dx,y+3.38,z,.45,.83,.45);
    }
  }
  for(let i=0;i<4;i++){
    const g=group(land,i%2?7.4:24.6,0,i<2?3.92:27.96);
    const color=i%2?trim:facade,wall=box(g,color,0,1.45,0,4.9,3,3.25,.45);
    const face=i<2?1:-1;
    box(g,cream,0,3,0,5.3,.48,3.6,.22);
    box(g,cream,0,1,face*1.69,1.76,2.25,.32,.26);
    box(g,'#522c58',0,.95,face*1.8,1.35,2,.28,.22);
    ball(g,gold,.4,.92,face*1.99,.12);
    box(g,gold,0,.13,face*2.48,1.95,.18,1.06);
    for(const side of [-1,1])box(g,trim,side*2.35,1.53,face*1.58,.32,3.06,.42);
    for(const side of [-1,1]){
      box(g,cream,1.55*side,1.45,face*1.68,1.1,1.25,.18);
      box(g,blue,1.55*side,1.45,face*1.8,.89,1.02,.12);
    }
    for(let j=-3;j<=3;j++)box(g,j%2?cream:color,j*.68,2.45,face*2,.7,.32,1).rotation.x=face*.22;
    // Different rooflines and street furniture make the districts readable from afar.
    const trimStart=g.children.length;
    const ornament=group(g,0,3.12,0);
    if(zone===1){
      for(let j=-3;j<=3;j++)ball(g,j%2?cream:pink,j*.72,3.18,0,.64,.66,2.05);
      landmark(ornament,zone,kit,trim);
    }else if(zone===2){
      for(const side of [-1,1]){
        box(g,trim,side*1.34,3.85,0,3.55,.4,4.3).rotation.z=-side*.54;
        box(g,cream,side*1.34,4.11,0,3.65,.32,4.45).rotation.z=-side*.54;
      }
      box(g,'#9f5649',1.48,4.5,.23,.65,2.2,.68);
    }else if(zone===3){
      for(let j=0;j<4;j++)mesh(g,cylinder,j%2?cream:'#f36a56',0,3.6+j*.72,0,1.15-j*.1,.76,1.15-j*.1);
      ball(g,gold,0,6.5,0,.83);mesh(g,cone,trim,0,7.28,0,1.26,1,1.26);
    }else if(zone===4){
      mesh(g,cylinder,trim,0,3.38,0,2.34,.35,2);
      ball(g,'#674baa',0,3.43,0,2.08,1.72,1.86);
      ornament.position.y=4.62;ornament.scale.setScalar(.76);
      landmark(ornament,zone,kit,i%2?pink:trim);
    }else if(zone===5){
      ball(g,'#dc4955',0,3.27,0,3.35,1.84,2.69);
      for(let j=0;j<9;j++)ball(g,cream,2.42*Math.cos(j*.698),4.5,1.95*Math.sin(j*.698),.42,.19,.4);
    }else if(zone===6){
      if(i<2)clock(g,0,3.25,0);else landmark(ornament,zone,kit,trim);
    }else if(zone===7){
      balloon(g,0,5,0,[pink,blue,gold,violet][i]);
      for(let j=-2;j<=2;j++)ball(g,cream,j*1.12,.15,0,1.15,.5,2.1);
    }else if(zone===8)dome(g,0,3.25,0);
    else if(i===0){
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
    const topper=new T.Group();
    for(const child of g.children.slice(trimStart))topper.add(child);
    g.add(topper);
    lots.push({g,wall,topper});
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
    const x=i<14?i%2?-1.85:33.85:2+(i%14)*2.1,z=i<14?2+i*2.1:i%2?-1.85:33.85;
    if(KingdomRoutes.roads.some(([a,b,c,d])=>ox+x*25>a-70&&ox+x*25<c+70&&oy+z*25>b-70&&oy+z*25<d+70))continue;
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
    if([1,3,4,7,8].includes(zone)||zone===5&&i%3===0){
      const exhibit=group(g,0,0,0);
      exhibit.scale.setScalar(.72+(i%4)*.14);
      if(zone===4||zone===7)exhibit.position.y=h*.6;
      landmark(exhibit,zone,kit,i%2?trim:facade);
      tree.visible=tower.visible=peak.visible=snow.visible=false;
      continue;
    }
    trees.push({tower,tree,top,peak,snow});
  }
  for(let i=0;i<18;i++){
    const stem=group(land,i%2?9.2:22.8,0,(220+Math.floor(i/2)*44)/25);
    mesh(stem,cylinder,trim,0,.55,0,.1,1.1,.1);
    if(zone===7)for(let dx=-1;dx<=1;dx++)ball(stem,cream,dx*.35,1.23,0,dx?.32:.48);
    else if(zone===6)mesh(stem,cone,gold,0,1.32,0,.56,.85,.56);
    else if(zone===5)ball(stem,'#fc6c69',0,1.23,0,.6,.32,.6);
    else ball(stem,i%2?gold:facade,0,1.23,0,.44);
    props.push(stem);
  }
  const propsByZone=Array.from({length:KingdomRoutes.origins.length},()=>group(land,0,0,0));
  // District centerpieces stay clear of the track and the shared fort.
  for(const side of [-1,1]){
    for(const row of [-1,1]){
      const offset=zone>=6?2.65:4.1;
      const x=16+side*offset,z=16+row*offset;
      if(zone===6)clock(land,x,0,z);
      if(zone===7){
        balloon(land,x,3+side,z,row>0?gold:violet);
        for(let i=-1;i<=1;i++)ball(land,cream,x+i,.45,z,1.25,i?.6:1,1.05);
      }
      if(zone===8){
        for(let i=0;i<6;i++)box(land,i===5?gold:'#ee9954',x,.28+i*.55,z,3-i*.48,.56,3-i*.48);
        mesh(land,star,gold,x,3.95,z,.52,.52,.52);
      }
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
    if(Math.abs(x-16)>3)box(land,i%2?pink:gold,x,2.82,1.5,.92,.69,.11).rotation.z=.13;
  }
  const fort=group(land,16,0,16);
  mesh(fort,cylinder,cream,0,.05,0,3.7,.24,3.7);
  plaque(fort,'Pillow fort',-2.6,1.36,2.7,2.35,0,true);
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
  let current=-1;
  return {land,lots,draw(t,now,moving,mask){
    outposts.forEach((o,i)=>{o.visible=!(mask>>i&1);if(!reduced){o.position.y=1.54+.22*Math.sin(i+now*3);o.rotation.y=now*1.7}});
    if(current!==t.zone){
      current=t.zone;
      propsByZone.forEach((g,i)=>g.visible=i===current);
      ground.material=mat(t.theme[3]);
      trees.forEach(({tower,tree,top,peak,snow},i)=>{
        tower.visible=(current===0||current===6)&&i<20;peak.visible=snow.visible=current===2;
        tree.visible=!tower.visible&&!peak.visible;
        top.material=mat(current===5?'#37b574':palette[(i+current)%5]);
      });
      lots.forEach(({g,wall},i)=>{
        g.userData.sign?.userData.release();
        g.userData.sign=plaque(g,t.lots[i][2],0,2.98,i<2?1.92:-1.92,3.68,i<2?0:Math.PI);
        wall.material=mat(i%2?trim:facade);
      });
      batchScenery(land,[...lots.map(l=>l.g),...animated.map(a=>a.g),lots[3].wall,...pieces,...props,...foam.flatMap(m=>[m.pillow,m.cube]),roof,target,bubble,...trail,...weather,propsByZone[3]]);
    }
    if(!reduced)animated.forEach(({g,y},i)=>{
      if(y===undefined)g.rotation.z=-now*.63;
      else g.position.y=y+Math.sin(now+i)*.42;
    });
    if(current===3)for(const m of propsByZone[3].children)if(m.isMesh)
      m.scale.y=Math.hypot(m.position.x-t.p.x/25,24.6-t.p.y/25)<1?.035:.28;
    lots.forEach(({g,topper},id)=>{
      const squash=reduced?0:t.roofRun?.squash(id)||0;
      g.scale.set(1+.32*squash,1-squash,1+.32*squash);
      const [x,y]=t.lots[id];
      const overhead=t.roofRun?.active&&Math.abs(x-t.p.x)<100&&Math.abs(y-t.p.y)<84;
      topper.scale.y=overhead?.1:1;
      topper.position.y=overhead?2.7:0;
      g.userData.onTop=overhead;
    });
    lots[3].wall.material=mat(palette[t.house]);pieces.forEach((g,i)=>g.visible=!!(t.furniture>>i&1));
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
      prize.position.y=(t.goal[3]?2.68:1.6)+(reduced?0:.13*Math.sin(now*2.5));prize.rotation.y=reduced?0:Math.sin(now*2)*.76;
    }
    bubble.visible=t.mode==='chase'&&!!t.bubble;
    if(bubble.visible)bubble.position.set(t.bubble[0]/25,1,t.bubble[1]/25);
    trail.forEach((m,i)=>{const q=t.trail[i];m.visible=!reduced&&!!q&&moving;if(q)m.position.set(q[0]/25,.22+q[2]/25,q[1]/25)});
    const dusk=current===4?1:reduced?0:(1-Math.cos(now/30))*.5;

    weather.forEach((o,i)=>{
      o.visible=!reduced&&(current===2||current===4||current===5||current===3||dusk>.56);
      o.position.set((i*7.73)%32,current===3?(now+i*2.13)%6:current===5?1.7+Math.sin(now+i):9-((now*(current===4?.4:1.8)+i*2.13)%9),(i*11.7)%32);
    });
   }};
}

export function makePark(api){
  const {scene,mesh,box,ball,cylinder,reduced}=api;
  const land=new T.Group(),cars=new Map(),districts=[],bridges=[];
  scene.add(land);
  const gold='#ffbc24',cream='#fff6dd',pink='#ff6299';
  const palette=[pink,'#66caff',gold,'#935ff2','#5aeec3'];
  const hoop=new T.TorusGeometry(1.35,.14,8,28),tire=new T.CylinderGeometry(.34,.34,.38,12);
  const group=(parent,x,y,z)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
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

  const sea=box(land,'#79c8e4',80,-1.72,40,260,1.19,180,.1);
  const sky=new T.Color('#5754a6');
  function bridge([a,b,c,e,l,r],names,index){
    const g=group(land,(a+c)/50,0,(b+e)/50),n=Math.hypot(c-a,e-b)/25;
    if(a===c)g.rotation.y=-Math.PI/2;
    box(g,'#986190',0,-.14,0,n,.4,4.06);
    box(g,'#ffda88',0,.08,0,n,.15,3.85);
    for(let i=-6;i<=6;i++){
      box(g,cream,i*n/14,.18,0,.66,.05,.14);
      if(Math.abs(i)<4)for(const side of [-1,1]){
        const x=i*n/14,z=side*1.88;
        box(g,palette[(i+4)%5],x,.14,0,n/14,.055,3.64);
        mesh(g,cylinder,cream,x,.57,z,.105,1,.105);
        ball(g,gold,x,1.14,z,.19);
      }
    }
    for(const sign of [-1,1]){
      box(g,cream,0,.84,sign*1.88,n*.49,.13,.14);
      plaque(g,sign>0?names[r][0]:l<0?'Crown Plaza':names[l][0],sign*n*.28,1.55,sign*1.87,3.3,sign>0?Math.PI:0,true);
    }
    batchScenery(g);
    const gate=group(g,0,0,0);
    for(const s of [-1,1]){
      mesh(gate,cylinder,gold,0,1.9,s*1.77,.16,3.6,.16);
      ball(gate,cream,0,3.78,s*1.77,.28);
    }
    box(gate,pink,0,3.5,0,.1,.48,3.65);
    g.userData.badges=KingdomRoutes.trails[index].map((kind,k)=>{
      return plaque(gate,(k+1)+' · '+KingdomRoutes.events[kind],0,3.54,0,3.65,Math.PI/2,false,true);
    });
    g.userData.gate=gate;
    g.userData.lamps=[-1,1].map(side=>ball(g,'#8f76b8',0,1.6,side*1.88,.32,.43,.32));
    return g;
  }
  // Preview the actual destination beyond the course, using the city's own
  // street furniture and skyline palette. Reuse each backdrop on return visits.
  const vistas=new Map();
  function skyline(zone){
    const g=group(scene,40,-1.7,20);
    const [street,wall,trim]=KingdomRoutes.styles[zone]||['#8d5ca1','#ee798d','#ffd36a'];
    box(g,street,0,-1,0,16,2,32,.6);
    box(g,gold,-7.6,.03,0,2,.2,29);
    for(let side of [-1,1]){
      for(let i=0;i<5;i++){
        const h=2.8+(i*7+zone+2)%5,x=i%2?2:-2,z=side*(4.7+i*2.44);
        box(g,i%2?wall:trim,x,h*.5,z,3,h,2.28,.36);
        box(g,street,x,h,z,3.23,.6,2.46,.24);
        for(let j=1;j<h-1;j+=1.4)box(g,cream,x-1.5,j,z,.11,.68,1.25);
      }
      const emblem=group(g,-5,.2,side*3.8);
      emblem.rotation.y=-Math.PI/2;emblem.scale.setScalar(1.65);
      landmark(emblem,Math.max(0,zone),api,wall);
    }
    batchScenery(g);
    return g;
  }
  function draw(d,actors,first,now){
    const dest=d.room&&!d.room.dungeon?d.trails.to:undefined;
    if(dest!==undefined&&!vistas.has(dest))vistas.set(dest,skyline(dest));
    for(const [zone,g] of vistas){
      g.visible=zone===dest;
      if(g.visible){
        const reverse=d.room.yarn&&d.yarn?.state?.gate>=3;
        g.position.x=reverse?-8:40;g.rotation.y=reverse?Math.PI:0;
      }
    }
    land.visible=!d.room;
    const t=d.expedition,player=d.player;
    KingdomRoutes.roads.forEach((road,i)=>{
      const [a,b,c,e]=road;
      const visible=Math.hypot((a+c)/2-player.x,(b+e)/2-player.y)<(first?2450:1100);
      if(visible&&!bridges[i])bridges[i]=bridge(road,d.regions,i);
      if(bridges[i]){
        bridges[i].visible=visible;
        const n=d.trails.progress[i]||0;
        const {gate,badges}=bridges[i].userData;
        gate.visible=n<badges.length;
        badges.forEach((b,k)=>b.visible=k===n);
        for(const lamp of bridges[i].userData.lamps){
          lamp.material=api.mat(d.lights>>i&1?'#fff38d':'#8f76b8');
          lamp.scale.y=d.lights>>i&1?.54:.35;
        }
      }
    });
    for(const [i,[x,y]] of KingdomRoutes.origins.entries()){
      const visible=!d.room&&Math.hypot(Math.max(0,Math.abs(player.x-x-400)-400),Math.max(0,Math.abs(player.y-y-400)-400))<(first?1900:850);
      if(!visible){if(districts[i])districts[i].land.visible=false;continue}
      const region=districts[i]??={...district(i,api),idle:d.regionModel(i)};
      region.land.visible=true;
      const model=t?.zone===i?t:region.idle;
      if(model!==t){model.house=d.home[0];model.furniture=d.home[1];model.fort=d.shared[model.id]?.fort||0}
      region.draw(model,now,model===t&&d.moving,d.trails.outposts[i]||0);
    }
    if(d.room)return;
    if(t){
      sky.set(KingdomRoutes.styles[t.zone][3]);
      const dusk=t.zone===4?1:reduced?.45:.45+(1-Math.cos(now/30))*.24;
      const distance=Math.max(Math.abs(t.p.x-400),Math.abs(t.p.y-400));
      scene.background.lerp(sky,dusk*Math.max(0,Math.min(1,(500-distance)/220)));
    }
    const me=actors.get('local');me.position.y+=.16+(t?.z||0)/25;
    vehicle('local',d.ride,d.paint,me,t?.angle??me.userData.body.rotation.y,!first);
    if(t?.spring&&!reduced)me.userData.body.scale.y*=1-t.spring*.02;
    for(const p of d.peers){
      const a=actors.get('peer:'+p.id);a.position.y=.16+(p.lift||0)/25;
      vehicle('peer:'+p.id,p.ride,p.paint,a,a.userData.body.rotation.y,true);
    }
    for(const [id,v] of cars)if(!actors.has(id)){land.remove(v.g);cars.delete(id)}
  };

  draw.clearView=(eye,focus,chasing,walls,dt)=>{
    const direction=focus.clone().sub(eye),distance=direction.length();
    const ray=new T.Ray(eye,direction.normalize());
    for(const district of districts){
      if(!district?.land.visible)continue;
      for(const lot of district.lots){
        const bounds=lot.bounds??=new T.Box3().setFromCenterAndSize(lot.g.getWorldPosition(new T.Vector3()).setY(2.5),new T.Vector3(5.7,5,4.3));
        walls.push(bounds);
        const hit=ray.intersectBox(bounds,new T.Vector3());
        fadeBuilding(lot.g,chasing&&!lot.g.userData.onTop&&(bounds.containsPoint(eye)||hit&&hit.distanceTo(eye)<distance-.18),dt);
      }
    }
  };
  return draw;
}
