import * as T from 'three';

// Chicks stay in the scene when ownership changes. Their world transforms
// follow the rendered plush, including interpolation on remote clients.
export function makeRescueView(scene,{box,mesh,ball,cylinder,star,reduced,mat}){
  const group=p=>{const g=new T.Group();p.add(g);return g};
  const root=group(scene),cream='#fff5d5',honey='#ffb52d',rose='#ff668c',mint='#39dec2';
  const hoop=new T.TorusGeometry(1,.073,9,48),ink='#3e2541';
  for(const x of [3.6,27.6]){
    const island=group(root);island.position.set(x,0,20);
    box(island,'#bb84d4',0,-1.05,0,5.94,1.52,10.3,.49);
    box(island,'#68cfa4',0,-.37,0,6,.74,10.5,.34).material=mat('#68cfa4',true);
    for(const s of [-1,1]){
      for(let j=-3;j<=3;j++)ball(island,cream,2.58*s,-1,j*1.51,1.14,.87,1.2,true);
      for(let j=0;j<3;j++){
        const flower=group(island);flower.position.set(j*1.6-1.6,.36,s*4.72);
        for(let k=0;k<5;k++)ball(flower,j%2?cream:rose,Math.cos(k*1.257)*.3,Math.sin(k*1.257)*.3,0,.2);
        ball(flower,honey,0,0,0,.25);
      }
    }
    for(let j=-1;j<=1;j++){
      const nest=group(island);nest.position.set(x<10?.97:1.53,0,j*2.56);
      for(let k=0;k<3;k++)mesh(nest,hoop,k%2?'#e49241':'#ffcc65',0,.13+k*.13,0,.75+.065*k,.75+.065*k,.75+.065*k).rotation.x=-Math.PI/2;
      mesh(nest,cylinder,'#bc6746',0,.15,0,.74,.22,.74);
    }
  }
  const rings=CloudRescue.gates.map(([x,y,z],i)=>{
    const g=group(root);g.position.set(x/25,z/25,y/25);g.rotation.y=-Math.PI/2;
    const rim=mesh(g,hoop,honey,0,0,0,1.96,1.96,1.96);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      ball(g,j%2?cream:i===1?rose:mint,1.958*Math.sin(a),1.958*Math.cos(a),0,.17,.17,.17);
    }
    const token=mesh(g,star,i===1?rose:honey,0,0,0,.43,.43,.25);
    return {g,rim,token};
  });
  const wind=Array.from({length:24},(_,i)=>ball(root,cream,0,0,0,.04,.05,.45));
  const birds=[honey,'#f98dae','#a989fa'].map(color=>{
    const g=group(root),body=group(g),wings=[];
    ball(body,color,0,.57,0,.6,.58,.56,true);
    ball(body,cream,0,.38,.35,.41,.34,.21,true);
    for(const side of [-1,1]){
      ball(body,ink,side*.21,.69,.51,.066,.097,.055);
      ball(body,'#fff',side*.21-.014,.72,.564,.022);
      ball(body,'#ff855e',side*.21,.09,.22,.17,.09,.22);
      const wing=group(body);wing.position.set(side*.5,.6,0);wings.push(wing);
      ball(wing,color,side*.11,-.11,0,.17,.31,.26,true);
      ball(body,color,side*.07,1.14,0,.092,.19,.11).rotation.z=-side*.45;
    }
    ball(body,'#ff7925',0,.57,.57,.126,.076,.14);
    const glider=group(root),arms=[];
    for(const side of [-1,1]){
      const arm=group(glider);arms.push(arm);
      for(let k=0;k<4;k++){
        const feather=ball(arm,k%2?cream:color,side*(1.3-k*.1),-.07*k,-k*.28,1.04-k*.11,.15,.28,true);
        feather.rotation.y=side*.2;
      }
      ball(arm,cream,side*.45,0,.1,.29,.24,.35,true);
    }
    return {g,body,wings,glider,arms};
  });
  for(let i=0;i<32;i++){
    const cloud=group(root);
    cloud.position.set(i*11%47-6,-6+i%6*1.6,20+(i%2?-1:1)*(10+i*17%24));
    for(const j of [-1,0,1])ball(cloud,i%3?cream:'#ffdfed',j*1.8,0,0,2.35,j?1.31:2.1,2.25,true);
  }
  return (v,actors,camera)=>{
    root.visible=!!v;if(!v)return;
    const {state:s,id,now}=v,me=s?.players[id],time=reduced?0:now/1000;
    wind.forEach((m,i)=>{
      m.visible=s?.road>=0;
      if(!m.visible)return;
      const x=6+i*.9;
      const direction=Math.sign(Math.sin((x-3.6)/24*Math.PI*4+s.road))||1;
      m.position.set(x,1.3+i%5*.68,20+direction*((time*5+i*17)%12-6));
    });
    rings.forEach(({g,rim,token},i)=>{
      const hit=me?.mask&(1<<i);
      rim.material=mat(hit?mint:honey);
      token.visible=!hit;token.rotation.y=time*2;
      const age=(now-(me?.start||0)-600-(CloudRescue.gates[i][0]-90)*11)/1000;
      g.scale.setScalar(hit&&!reduced?1+.36*Math.exp(-Math.max(0,age)*5)*Math.sin(age*13):1);
    });
    birds.forEach(({g,body,wings,glider,arms},i)=>{
      const c=s?.chicks[i],p=s?.players[c?.by],a=actors.get(c?.by===id?'local':'peer:'+c?.by);
      const carry=c&&!c.land&&a&&p;
      const flap=reduced?0:Math.sin(time*6+i);
      const age=c?.land?(now-c.land)/1000:10;
      const settle=Math.max(0,age-.42);
      const squeeze=reduced||age<.42?0:.48*Math.exp(-settle*5)*Math.cos(settle*14);
      body.scale.set(1+squeeze*.5,1-squeeze,1+squeeze*.5);
      g.rotation.y=Math.atan2(camera.position.x-(c?.land?29:4.5),camera.position.z-(17.44+i*2.56));
      g.position.set(c?.land?29.13:4.57,.31+.06*flap,17.44+i*2.56);
      // Hop from the carrier into the nest before settling into the fabric.
      if(c?.land&&a&&age<.42&&!reduced){
        const t=Math.max(0,age/.42);
        g.position.lerp(new T.Vector3(a.position.x-.64,a.position.y+1.61,a.position.z),1-t);
        g.position.y+=Math.sin(Math.PI*t)*.91;
        g.scale.setScalar(.76+.24*t);
      }else g.scale.setScalar(carry?.76:1);
      glider.visible=!!carry||!!(c?.land&&a&&p?.chick===i&&(age<.42||p.phase==='back'));
      if(glider.visible&&!carry){
        glider.position.copy(a.position);glider.position.y+=1.16;
        glider.rotation.set(0,-Math.PI/2,0);
        const spread=p.phase==='back'?Math.sin(Math.PI*Math.min(1,Math.max(0,(now-p.back)/1850))):1-Math.max(0,age/.42);
        glider.scale.setScalar(reduced?1:spread);
        arms.forEach((arm,k)=>arm.rotation.z=(k?1:-1)*(.3+.19*flap));
      }
      if(carry){
        const pose=CloudRescue.pose(p,now).pose,t=pose?.t||0;
        const beat=pose?.kind==='flap'?Math.sin(t*Math.PI*2):0;
        const fold=pose?.kind==='cuddle'?t:1;
        glider.position.copy(a.position);glider.position.y+=1.16;
        glider.rotation.y=Math.PI/2;glider.rotation.z=(pose?.bank||0)*.25;
        glider.scale.setScalar(reduced?1:.12+.88*fold);
        arms.forEach((arm,k)=>arm.rotation.z=(k?1:-1)*(.22+(reduced?0:beat*.78+flap*.08)));
        g.position.lerp(new T.Vector3(a.position.x-.64,a.position.y+1.61+.09*flap,a.position.z),fold);
        g.rotation.y=-Math.PI/2;
      }
      wings.forEach((w,k)=>w.rotation.z=(k?1:-1)*(.68+.43*flap+squeeze));
    });
  };
}
