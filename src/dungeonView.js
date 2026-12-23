import * as T from 'three';

export function makeDungeonView(scene,{box,mesh,ball,cylinder,star,reduced,mat}){
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const root=group(scene),gold='#ffbe50',cream='#fff3b2',ink='#30213f',rose='#ff5278',mint='#50f5ca';
  const gem=new T.OctahedronGeometry(1),light=new Map();
  function glow(m,color){
    if(!light.has(color))light.set(color,new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.52}));
    m.material=light.get(color);return m;
  }
  function jewel(g,x,y,z,h,c){
    return glow(mesh(g,gem,c,x,y,z,h*.38,h,h*.38),c);
  }
  for(let i=0;i<11;i++){
    const x=3.4+i*4;
    box(root,i%2?'#575187':'#645e99',x,-.44,20,4,.88,10.6,.19);
    for(const side of [-1,1]){
      const z=20+side*5.46;
      box(root,i%2?'#433962':'#3e345a',x,.7,z,4,2.1,1,.3);
      box(root,'#ae7cc2',x,1.72,z,3.98,.19,1.1);
      box(root,'#e49770',x,.018,z-side*.96,3.8,.045,.08);
      const height=1.3+.7*Math.sin(i*12.4+side*i*4);
      box(root,'#342957',x,1.1,z+side*1.8,4,3+height*3,3,.6);
      jewel(root,x,1.94,z,height,i%2?'#a07fff':'#49c5ef').rotation.x=side*.32;
      jewel(root,x+.52,1.9,z,.66,'#f49fcc').rotation.z=-.4;
      if(i%2===0){
        box(root,ink,x,1,z-side*.79,.64,.73,.54);
        glow(ball(root,gold,x,1.6,z-side*.79,.29,.47,.29),gold);
      }
    }
  }
  box(root,ink,45,3,20,1,8,12);
  for(let i=-3;i<=3;i++)jewel(root,44,2,20+i*1.45,2+Math.cos(i),'#9667de');
  const pads=[...Hollow.runes,...Hollow.seals].map(([x,z],i)=>{
    const g=group(root,x/25,0,z/25),color=['#42c6ff',rose,gold,'#bb88ff',rose][i];
    mesh(g,cylinder,ink,0,.045,0,1.32,.1,1.32);
    mesh(g,cylinder,gold,0,.1,0,1.18,.15,1.18);
    const cap=mesh(g,cylinder,color,0,.17,0,1.07,.24,1.07);
    glow(mesh(g,star,cream,0,.32,0,.88,.88,.09),cream).rotation.x=-Math.PI/2;
    return {g,cap,color,beacon:jewel(g,0,1.15,0,.43,color)};
  });
  const bars=group(root,11.7,0,20),rollers=group(root,14.25,0,20);
  for(const z of [-4.6,4.6]){
    box(root,'#846196',11.7,2,z+20,1.32,4.6,1.25);
    box(root,gold,11.7,4.1,z+20,1.46,.39,1.38);
    jewel(root,11.7,4.8,z+20,.74,cream);
  }
  for(let i=-4;i<=4;i++)box(bars,gold,0,1.72,i,.32,3.6,.29);
  box(bars,ink,0,3.5,0,.65,.63,9.4);
  for(const x of [-1,1]){
    const roll=mesh(rollers,cylinder,'#a770cb',x,1.77,0,.73,9.8,.73,true);
    roll.rotation.x=Math.PI/2;
    for(let i=-4;i<=4;i+=2)mesh(rollers,cylinder,'#f9b5db',x,1.77,i,.75,.23,.75).rotation.x=Math.PI/2;
  }
  box(root,'#271e47',24.4,.016,20,13.3,.04,9);
  for(let i=0;i<14;i++)box(root,'#936081',17.9+i,.075,20,.32,.15,5.2);
  for(let i=-2;i<=2;i++)box(root,gold,24.4,.17,20+i*.76,13.4,.13,.13);
  for(const ms of Hollow.hurdles){
    const x=(445+330*ms/5100)/25;
    box(root,rose,x,.32,20,.61,.37,5.8);
    for(let j=-4;j<=4;j++)jewel(root,x,.76,20+j*.61,.92,j%2?rose:'#ff9354');
  }
  const carts=[];
  function cart(){
    const g=group(root);
    box(g,'#b13262',0,.47,0,1.84,.52,1.52,.19);
    box(g,gold,0,.72,0,1.95,.13,1.62);
    for(const z of [-.74,.74])for(const x of [-.55,.55]){
      mesh(g,cylinder,ink,x,.27,z,.26,.2,.26).rotation.x=Math.PI/2;
      ball(g,gold,x,.27,z*1.15,.11);
    }
    carts.push(g);return g;
  }
  const boss=group(root,39.08,0,20);
  ball(boss,'#904e9d',0,1.75,0,1.5,1.83,1.8,true);
  ball(boss,'#f7bddb',-1.07,1.72,0,.58,1.21,1.41,true);
  const arms=[],eyes=[];
  for(const side of [-1,1]){
    const ear=ball(boss,'#bd70bc',0,3.26,side*1.15,.61,.99,.54,true);
    ear.rotation.x=side*.58;
    ball(boss,'#ffacd0',-.39,3.32,side*1.17,.27,.72,.34,true).rotation.x=side*.58;
    eyes.push(ball(boss,ink,-1.57,1.98,side*.54,.14,.29,.18));
    ball(boss,rose,-1.48,1.64,side*.84,.12,.12,.26);
    arms.push(ball(boss,'#bc72b4',-.42,1.29,side*1.91,.71,.96,.62,true));
    ball(boss,'#724786',-.57,.34,side*.84,.79,.46,.62,true);
  }
  ball(boss,ink,-1.66,1.67,0,.11,.12,.19);
  jewel(boss,-1.19,3,0,.54,gold);
  const ring=glow(mesh(root,new T.TorusGeometry(1,.027,6,64),rose,39.08,.21,20),rose);
  ring.rotation.x=Math.PI/2;
  const chest=group(root,42,0,20),lid=group(chest,.64,1.08,0);
  box(chest,'#bc4f54',0,.54,0,1.44,1.08,2.14);
  box(lid,'#de7156',-.64,.26,0,1.54,.66,2.2,.26);
  for(const z of [-.84,.84]){
    box(chest,gold,0,.54,z,1.52,1.11,.19);
    box(lid,gold,-.64,.26,z,1.61,.69,.2);
  }
  box(chest,gold,-.78,.91,0,.21,.56,.5);
  const prize=jewel(chest,0,1,0,.74,mint);
  return (v,actors,camera)=>{
    root.visible=!!v;if(!v)return;
    const {state:s,now,id}=v;if(!s){root.visible=false;return}
    const t=reduced?0:now*.004,me=s.players[id];
    const spring=at=>{const f=(now-at)/1000;return reduced||!at||f<0||f>1?0:Math.exp(-5*f)*Math.cos(f*16)};
    pads.forEach(({g,cap,color,beacon},i)=>{
      const lock=i<2?s.runes[i]:s.seals[i-2],bounce=spring(lock?.at);
      g.scale.set(1+.16*bounce,(lock ? .57 : 1)-.38*bounce,1+.16*bounce);
      cap.material=mat(lock?mint:color,true);beacon.visible=!lock;
      beacon.position.y=1.14+.16*Math.sin(t+i);beacon.rotation.y=t*.5;
    });
    bars.scale.y=s.open?Math.max(.001,1-(now-s.open)/480):1;
    bars.visible=bars.scale.y>.01&&camera.position.x<11.5;
    rollers.visible=camera.position.x<12&&(!me||me.x<426);
    rollers.scale.y=1+.05*Math.sin(t*2);
    let n=0;
    for(const [key,u] of Object.entries(s.players)){
      if(u.stage!==2&&!(u.stage===1&&u.x<465))continue;
      const actor=actors.get(key===id?'local':'peer:'+key);
      if(!actor)continue;
      const g=carts[n]||cart();n++;g.visible=true;
      if(u.stage===2)g.position.copy(actor.position);else g.position.set(17.8,0,Hollow.lane(u)/25);
      const bump=spring(u.crash)+spring(u.ride);
      g.scale.set(1+.18*bump,1-.38*bump+.05*Math.sin(t*5),1+.15*bump);
      g.rotation.z=.04*Math.sin(t*4)+.28*bump;
    }
    for(;n<carts.length;n++)carts[n].visible=false;
    const cycle=Hollow.wave(s,now),wind=cycle>1000&&cycle<1800?(cycle-1000)/800:0;
    const hit=spring(Math.max(...s.seals.map(q=>q?.at||0)));
    const sleep=s.defeated?Math.min(1,Math.max(0,(now-s.defeated)/670)):0;
    const h=1-.31*wind-.27*hit+.034*Math.sin(t)-.74*sleep;
    boss.scale.set(1+.14*hit,h,1+.2*wind+.14*hit);
    boss.position.z=20+sleep*3.1;
    eyes.forEach(m=>m.scale.y=s.defeated ? .043 : .29);
    arms.forEach((m,i)=>{m.position.y=1.28+1.27*wind+.14*Math.sin(t+i);m.rotation.x=(i?1:-1)*(.48+wind+hit)});
    ring.visible=cycle>1800&&cycle<3100;
    ring.scale.setScalar(Math.max(.01,(cycle-1800)*.19/25));
    const open=me?.done?Math.max(0,Math.min(1,(now-me.done)/480)):0;
    lid.rotation.z=-open*1.72;chest.scale.y=1-.25*spring(me?.done);
    prize.visible=open>0;prize.position.y=1+1.5*open+.14*Math.sin(t);prize.rotation.y=t;
  };
}
