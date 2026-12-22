import * as T from 'three';

// Reuse one set of props across all regions. Gameplay owns collection and timing.
export function makeTreasureView(scene,{box,mesh,ball,cylinder,star,reduced}){
  const group=parent=>{const g=new T.Group();parent.add(g);return g};
  const trail=group(scene),vault=group(scene),gold='#ffbe3d',cream='#fff2b4',mint='#63ffde';
  const jewel=new T.OctahedronGeometry(1),hoop=new T.TorusGeometry(1,.085,6,28);
  const ring=(g,c,r,y)=>{const m=mesh(g,hoop,c,0,y,0,r,r,r);m.rotation.x=-Math.PI/2;return m};
  const disk=(g,c,r,y,h)=>mesh(g,cylinder,c,0,y,0,r,h,r);
  function chest(g,c){
    const lid=group(g);lid.position.set(0,.77,-.5);
    box(g,c,0,.44,0,1.65,.76,1.05);
    box(g,'#5a2748',0,.82,0,1.41,.05,.83);
    box(lid,c,0,.28,.5,1.7,.54,1.12,.23);
    for(const x of [-.56,.56]){
      box(g,gold,x,.45,0,.17,.8,1.12);
      box(lid,gold,x,.27,.5,.17,.59,1.17);
      ball(g,cream,x,.3,.56,.055);
    }
    box(lid,gold,0,0,1.09,.42,.4,.14);
    mesh(lid,jewel,mint,0,.02,1.19,.15,.16,.1);
    return lid;
  }
  const sites=Array.from({length:6},()=>group(trail));
  const [boxSite,plant,soil,door,sweet,cloud]=sites;
  const lid=chest(boxSite,'#d44458');
  for(const g of [plant,soil]){
    ball(g,'#98594a',0,.12,0,.83,.24,.68);
    for(const s of [-1,1]){
      ball(g,'#d98859',s*.55,.2,.24,.32,.19,.28);
      if(g===plant){
        ball(g,'#43bd76',s*.44,.57,0,.28,.53,.3).rotation.z=-s*.8;
        ball(g,'#fffaec',s*.29,1,0,.45,.47,.47,true);
      }else mesh(g,jewel,mint,s*.37,.44,0,.25,.49,.23).rotation.z=-s*.4;
    }
  }
  ball(plant,'#fff6ed',0,1.33,0,.46,.47,.46,true);
  const shovel=group(soil);shovel.rotation.z=-.42;
  box(shovel,'#cbe7ff',0,.48,0,.44,.54,.12);
  box(shovel,'#8a4932',0,.99,0,.14,.85,.13);
  box(shovel,gold,0,1.42,0,.44,.19,.21);
  const crate=group(door),portal=group(door);
  box(crate,'#995231',0,.78,0,1.48,1.5,1.48);
  for(const s of [-1,1]){
    for(const x of [-.66,.66])box(crate,'#ffb257',x,.78,s*.74,.21,1.52,.15);
    for(const y of [.16,1.4])box(crate,'#ffa454',0,y,s*.74,1.58,.21,.16);
    box(crate,cream,0,.77,.78,.16,1.21,.11).rotation.z=s*.78;
    box(crate,gold,0,1.54,0,.17,.1,1.58).rotation.y=s*.78;
  }
  disk(portal,'#45206a',1.08,.09,.16);
  ring(portal,mint,1.04,.2);ring(portal,'#eb80ff',.72,.22);
  for(let i=0;i<6;i++)mesh(portal,jewel,cream,Math.cos(i*1.047)*.94,.37,Math.sin(i*1.047)*.94,.1,.19,.1);
  ball(sweet,'#ff5481',0,0,0,.48);
  for(const s of [-1,1]){
    ball(sweet,cream,s*.18,0,0,.08,.46,.46);
    mesh(sweet,jewel,mint,s*.65,0,0,.37,.36,.28);
    ball(cloud,'#dcf6ff',s*.38,0,0,.42,.35,.4,true);
    ball(cloud,gold,s*.17,-.02,.42,.047,.085,.045);
  }
  ball(cloud,'#ffffff',0,.13,0,.47,.49,.45,true);
  const arrow=mesh(door,jewel,gold,0,2.03,0,.19,.36,.19);
  const marks=sites.map(()=>ring(trail,gold,.94,.12));
  const pads=[],stars=[];
  box(vault,'#453462',16,-.64,20,30,1.2,11.1,.45);
  for(let k=0;k<10;k++){
    box(vault,k%2?'#72609f':'#675496',2.6+k*2.98,-.12,20,2.94,.27,10.55);
    for(const s of [-1,1]){
      box(vault,gold,2.6+k*2.98,.03,20+s*4.62,2.6,.06,.08);
      const a=group(vault);a.position.set(2.6+k*2.98,0,20+s*5.45);
      disk(a,'#34245b',.82,.13,.46);
      mesh(a,jewel,k%2?'#7cdcf9':'#bb78ff',0,.76,0,.57,1.1+(k%3)*.59,.58).rotation.z=s*.2;
      mesh(a,jewel,mint,.5,.52,.1,.35,.75,.32).rotation.z=-.4;
    }
  }
  for(let i=0;i<3;i++){
    const p=group(vault);pads.push(p);
    disk(p,'#392457',1.04,.07,.12);ring(p,gold,.94,.16);
    if(i===1)for(let j=0;j<3;j++)ring(p,mint,.61,.23+j*.14);
    const token=group(p);stars.push(token);
    mesh(token,star,gold,0,0,0,.55,.55,.38);
    mesh(token,star,cream,0,0,.19,.35,.35,.27);
  }
  const prize=group(vault),prizeLid=chest(prize,'#9337cc');
  prize.rotation.y=-Math.PI/2;prize.scale.setScalar(1.55);
  const motes=Array.from({length:45},(_,i)=>mesh(vault,jewel,i%2?mint:cream,1+(i*7%30),0,15+i*13%11,.045,.11,.045));
  const fx=group(scene),aura=group(scene);
  const confetti=Array.from({length:12},(_,i)=>mesh(fx,jewel,[mint,gold,'#ff86bc'][i%3]));
  for(let i=0;i<5;i++)mesh(aura,star,cream,Math.sin(i*1.257),.55+Math.cos(i*4)*.32,Math.cos(i*1.257),.1,.1,.1);
  let wasOpen=false,changed=0;
  return (v,t,me,camera)=>{
    trail.visible=!!v&&!v.vault;vault.visible=!!v?.vault;
    fx.visible=aura.visible=false;
    if(!v)return;
    if(reduced)t=0;
    if(v.vault){
      pads.forEach((p,i)=>{
        p.position.set(v.points[i][0]/25,0,v.points[i][1]/25);
        const token=stars[i];token.visible=i>=v.score;
        token.position.y=(i===1?2.31:1.17)+Math.sin(t*3+i)*.12;
        token.quaternion.copy(camera.quaternion);token.rotateZ(Math.sin(t*3)*.16);
        token.scale.setScalar(i===v.score?1.2:.63);
      });
      prize.position.set(v.points[3][0]/25,0,v.points[3][1]/25);
      prizeLid.rotation.x=v.opened?-1.45:0;
      motes.forEach((m,i)=>m.position.y=1+i%7+.45*Math.sin(t+i));
    }else{
      const [x,z]=KingdomRoutes.origin(v.zone);trail.position.set(x/25,0,z/25);
      if(v.open!==wasOpen){wasOpen=v.open;changed=t}
      sites.forEach((g,i)=>{
        const [a,b]=v.points[i];
        g.visible=i===0||i===3||!v.spent[i];
        g.position.set(a/25,i>=4?1.25+Math.sin(t*3+i)*.17:0,b/25);
        marks[i].visible=i===3?!v.open:!v.spent[i];
        marks[i].position.set(a/25,.13,b/25);
      });
      lid.rotation.x=v.spent[0]?-1.45:0;
      const scale=v.open&&!reduced?Math.max(0,1-(t-changed)*4):v.open?0:1;
      crate.visible=scale>0;crate.scale.set(1+.34*(1-scale),scale,1+.34*(1-scale));
      arrow.position.y=(v.open?1.02:2.1)+Math.sin(t*4)*.13;
      arrow.rotation.y=t*2;
      portal.visible=v.open;portal.rotation.y=t;
      sweet.rotation.y=t*1.8;cloud.rotation.z=Math.sin(t*3)*.17;
      if(v.power){aura.visible=true;aura.position.copy(me.position);aura.rotation.y=t*3}
    }
    const b=v.burst,age=b?(performance.now()-b.at)/900:2;
    if(!v.vault){
      for(const i of [1,2,4,5]){
        const g=sites[i],p=b?.i===i&&b.zone===v.zone&&!reduced?Math.min(1,age*2):1;
        const squash=Math.sin(Math.PI*p);
        if(p<1)g.visible=true;
        const scale=p<1?Math.min(1,2-2*p):1;
        g.scale.set((1+squash*.3)*scale,(1-.45*squash)*scale,scale);
        if(p<1)g.position.y+=p*p*1.8;
        if(i===2)shovel.rotation.z=-.42+squash;
      }
      if(b?.i===0&&age<1&&v.spent[0]&&!reduced)lid.rotation.x*=(1-Math.exp(-age*7)*Math.cos(age*11));
    }
    if(!reduced&&b?.zone===v.zone&&!!v.vault===(b.i===6)&&age<1){
      fx.visible=true;fx.position.copy(v.vault?prize.position:sites[b.i].position).add(v.vault?vault.position:trail.position);
      confetti.forEach((m,i)=>{
        m.position.set(Math.sin(i*2.4)*age*2,.6+Math.sin(age*Math.PI)*(1.8+i%3*.42),Math.cos(i*2.4)*age*2);
        m.scale.setScalar(.18*(1-age));m.rotation.z=t*5+i;
      });
    }
  };
}
