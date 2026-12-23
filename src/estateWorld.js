import {mobile,lowPower,adaptiveResolution} from './mobileRender.js';
import {fadeBuilding,releaseFades} from './visibility.js';
import {plaque,tagPass} from './signs.js';
import {toyRenderer} from './toyView.js';
import {FollowLook,turnBody} from './followLook.js';
import {RoofRun} from './roofRun.js';
import {animatePlush,networkPose} from './plushMotion.js';
export function createEstateWorld(T,canvas,helpers,options){
 const {box,ball,mesh,plush,label,star,cylinder}=helpers;
 const ceiling=Math.min(devicePixelRatio,lowPower?1:mobile?1.25:1.5);
 const renderer=new T.WebGLRenderer({canvas,antialias:!lowPower});
 const adapt=mobile?adaptiveResolution(renderer,ceiling):null;
 renderer.setPixelRatio(ceiling);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=!lowPower;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene();scene.background=new T.Color('#d6e6df');scene.add(new T.HemisphereLight('#fff4e9','#a2b68f',2.3));
 const sun=new T.DirectionalLight('#fff4dc',3);sun.position.set(-10,22,12);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?768:1024);Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:60});sun.shadow.normalBias=.03;scene.add(sun);
 const camera=new T.PerspectiveCamera(45,1,.1,80),ground=new T.Group(),buildings=new T.Group();scene.add(ground,buildings);
 box(ground,'#c1ac8c',0,-.6,0,25,1.2,25,.5);box(ground,'#bad09d',0,-.04,0,25,.2,25,.3);
 for(let i=0;i<12;i++)box(ground,'#f1e0bf',0,.1,i*1.9-11,1.7,.13,1.5,.2);
 for(let i=0;i<14;i++){const angle=i*Math.PI*2/14;const x=Math.sin(angle)*11.7,z=Math.cos(angle)*11.7;if(z>9&&Math.abs(x)<3)continue;mesh(ground,cylinder,'#b59778',x,.5,z,.12,1,.12);ball(ground,i%3?'#9fbf87':'#dfb1ca',x,1.4,z,.8,1,.8);}
 const arrival=plaque(ground,'Welcome to the kingdom',-5,1.4,10,4,0,true);
 const labels=tagPass(),point=new T.Vector3();
 const me=plush(options.avatar,options.color);scene.add(me);let pos={x:0,z:10},signature='',layout=[],peers=new Map(),dead=false,frame=0,previous=0,elapsed=0,lastSent=0,target=null,lastSize='';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function disposeActor(a){a.traverse(o=>{if(o.isSprite){o.material.map?.dispose();o.material.dispose();}});scene.remove(a);}
 let roofs=new RoofRun([],options.boing);
 function layoutSet(items){const next=JSON.stringify(items);if(signature===next)return;signature=next;layout=items;
 moves.reset();roofs=new RoofRun(items.filter(b=>b.kind!==2).map(b=>({id:b.slot,x:b.x,z:b.z,w:1.75,d:1.75,h:2+.4*b.level})),options.boing,reduced);
 buildings.children.forEach(releaseFades);
 buildings.clear();for(const b of items){const g=new T.Group();g.userData.slot=b.slot;g.position.set(b.x,0,b.z);buildings.add(g);box(g,'#e8d7b8',0,.1,0,2.9,.2,2.9,.2);
  if(b.kind===2){for(let i=0;i<b.level+3;i++){const x=(i%3-1)*.65,z=Math.floor(i/3)*.7-.4;box(g,'#ad8b72',x,.3,z,.55,.3,.55,.1);ball(g,'#a3be83',x,.6,z,.28);ball(g,'#e1a3c4',x,.83,z,.2);}continue;}
  const h=1.3+b.level*.4,color=b.kind===4?'#bda8d8':b.kind===3?'#b5cba5':'#e5b9cf';box(g,color,0,h/2+.2,0,2.4,h,2.3,.45);box(g,'#a880a1',0,h+.4,0,2.8,.6,2.7,.25);box(g,'#795571',0,.7,1.21,.65,1.1,.12,.23);
  for(const x of [-.8,.8]){box(g,'#fff0be',x,1.1,1.23,.4,.55,.1,.12);ball(g,'#b3c88f',x,.65,1.4,.3,.13,.2);}
  if(b.kind===4)mesh(g,star,'#f2d187',0,h+1.1,0,.5,.5,.5,true);if(b.kind===3)box(g,'#b59b85',.8,h+.9,-.5,.4,1,.4,.1);
 }
 if(!clear(pos.x,pos.z))pos={x:0,z:10};}
 function clear(x,z,air=false){return Math.abs(x)<11.7&&Math.abs(z)<11.7&&!layout.some(b=>!(air&&roofs.canEnter(b.slot))&&Math.abs(x-b.x)<1.75&&Math.abs(z-b.z)<1.75);}
 const look=new FollowLook();
 me.userData.body.rotation.y=Math.PI;
 const moves=new PlushMoves(),drawToys=toyRenderer(scene,ball,mesh,box,reduced);
 let toys=PlayToys.create('estate'),self='solo';
 const air=()=>roofs.active?!roofs.rest&&!roofs.pause:lift>0||velocity>0;
 const carry=()=>toys.some(t=>t.owner===self);
 function act(action,yaw){
   if(self==='solo')PlayToys.act(toys,{id:self,x:pos.x,z:pos.z,y:lift},action,yaw,performance.now());
   else options.toy(action,yaw);
 }
 function action(key){
   const yaw=look.yaw+Math.PI;
   if(key==='cancel'){if(moves.kind==='charge')moves.kind='';return}
   if(moves.climb||roofs.pause||moves.kind==='slam')return;
   if(key==='charge')moves.charge(air());
   if(key==='climb'){
     if(air()||!moves.mount(roofs,pos.x,pos.z))options.tell('Stand against a cottage, tower or workshop to climb.');
     else target=null;
   }
   if(key==='dodge')moves.dodge(air(),options.sprint(),yaw,()=>{
     if(roofs.active)roofs.speed=-24;else velocity=-21;
   });
   if(key==='grab'){
     const held=carry();
     if(!held&&!toys.some(t=>!t.owner&&Math.hypot(t.x-pos.x,t.z-pos.z,t.y-.46-lift)<2.35))return options.tell('Move closer to a plush toy.');
     moves.start(held?'throw':'pickup',.36,yaw);act(held?'throw':'take',yaw);
   }
 }
 let drag=null,moved=false,lift=0,velocity=0;
 canvas.onpointerdown=e=>{
  moved=false;if(options.placing())return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);
 };
 canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return;
  const delta=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!moved&&Math.hypot(delta,dy)<4)return;
  moved=true;drag.x=e.clientX;drag.y=e.clientY;look.drag(delta,dy,canvas.clientWidth);target=null;
 };
 canvas.onlostpointercapture=()=>drag=null;
 function render(ts){if(dead)return;frame=requestAnimationFrame(render);const viewDt=previous?Math.min(.1,(ts-previous)/1000):.016,dt=Math.min(.04,viewDt);previous=ts;elapsed+=dt;
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;const size=w+':'+h;if(size!==lastSize){lastSize=size;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w>h?51:45;camera.updateProjectionMatrix();}
  adapt?.(ts/1000,w,h);
  const building=options.placing();
  const input=options.input();
  const steering=look.movementYaw(input.x||input.z,building||reduced,!!target||input.z<-.25*Math.hypot(input.x,input.z));
  const moveYaw=building?0:steering;
  const sin=Math.sin(moveYaw),cos=Math.cos(moveYaw);
  let dx=input.x*cos+input.z*sin,dz=input.z*cos-input.x*sin;if(dx||dz)target=null;else if(target){dx=target.x-pos.x;dz=target.z-pos.z;if(Math.hypot(dx,dz)<.2){target=null;dx=dz=0;}}
  const forced=moves.step(dt,air(),()=>{options.boing();act('impact',moves.yaw)},roofs,(x,z,h)=>{pos.x=x;pos.z=z;lift=h});
  if(forced){[dx,dz]=forced;target=null}
  const length=Math.hypot(dx,dz),oldX=pos.x,oldZ=pos.z;if(length){dx/=length;dz/=length;const step=dt*(roofs.pause?0:roofs.boost?(options.sprint()?11:8):options.sprint()?6.72:4.2)*(forced?length:target?1:Math.min(1,length));if(clear(pos.x+dx*step,pos.z,true))pos.x+=dx*step;if(clear(pos.x,pos.z+dz*step,true))pos.z+=dz*step;me.userData.targetYaw=Math.atan2(dx,dz);}
  const body=me.userData.body;
  if(me.userData.targetYaw!=null)body.rotation.y=turnBody(body.rotation.y,me.userData.targetYaw,dt);
  const speed=Math.hypot(pos.x-oldX,pos.z-oldZ)/Math.max(dt,.001);if(roofs.active){
    roofs.step(pos.x,pos.z,dt);lift=roofs.height;velocity=0;
  }else{
    velocity-=dt*23;lift=Math.max(0,lift+velocity*dt);if(!lift)velocity=0;
  }
  me.position.set(pos.x,lift,pos.z);

  me.userData.pose=moves.pose;
  animatePlush(me,dt,elapsed,speed*1.65,roofs.active?roofs.air:lift,false,reduced);
  for(const a of peers.values()){const d=a.userData.peer,dx=d.x-a.position.x,dz=d.z-a.position.z;a.position.y+=((d.lift||0)-a.position.y)*(1-Math.exp(-dt*16));a.position.x+=dx*(1-Math.exp(-dt*14));a.position.z+=dz*(1-Math.exp(-dt*14));if(Math.hypot(dx,dz)>.02)a.userData.body.rotation.y=Math.atan2(dx,dz);a.userData.pose=networkPose(a,d.pose,dt);animatePlush(a,dt,elapsed,Math.hypot(dx,dz)*20,a.position.y,false,reduced);}
  if(building){
    camera.position.set(pos.x,12,pos.z+13);camera.lookAt(pos.x,0,pos.z-1);
  }else{
    const rise=roofs.active?Math.min(1,lift/4):0;
    look.update(viewDt,input.turn,speed>.05?look.follow(me.userData.body.rotation.y+Math.PI,viewDt):null,reduced);
    const distance=9.55+rise*1.6,back=distance*Math.cos(look.pitch),up=1.1+lift*(.4+.6*rise);
    camera.position.set(pos.x+Math.sin(look.yaw)*back,up+distance*Math.sin(look.pitch),pos.z+Math.cos(look.yaw)*back);
    camera.lookAt(pos.x-Math.sin(look.yaw)*1.8,up-rise,pos.z-Math.cos(look.yaw)*1.8);
  }
  const line=new T.Line3(camera.position,me.position.clone().setY(1+lift));
  for(const group of buildings.children){
    const compression=reduced?0:roofs.squash(group.userData.slot);
    group.scale.set(1+.38*compression,1-compression,1+.38*compression);
    const centre=group.position.clone().setY(1.4);
    const closest=line.closestPointToPoint(centre,true,new T.Vector3());
    fadeBuilding(group,!building&&!roofs.canEnter(group.userData.slot)&&closest.distanceTo(centre)<=1.72,viewDt);
  }
  if(self==='solo')PlayToys.step(toys,'estate',performance.now(),layout);
  const cast=new Map([['local',me]]);
  for(const [id,a] of peers)cast.set('peer:'+id,a);
  drawToys({items:toys,id:self,x:0,z:0},cast,dt,elapsed);
  labels.begin(camera);
  for(const g of buildings.children){
    const bounds=g.userData.blocker??=new T.Box3();
    labels.walls.push(bounds.setFromCenterAndSize(point.copy(g.position).setY(1.75),new T.Vector3(3,3.5,3)));
  }
  for(const a of peers.values()){
    const tag=a.userData.tag;
    labels.add(camera,tag,tag.getWorldPosition(point),me.position.distanceTo(a.position),4,2.25,.48);
  }
  labels.finish(viewDt);
  renderer.render(scene,camera);
  if(elapsed-lastSent>.1){lastSent=elapsed;options.move({...pos,lift,pose:moves.pose});}
 }
 camera.position.set(0,12,23);camera.lookAt(0,0,9);frame=requestAnimationFrame(render);
 return {air,action,carry,recenter(){if(!options.placing())look.recenter(me.userData.body.rotation.y)},
   nearbyToy:()=>toys.some(t=>!t.owner&&Math.hypot(t.x-pos.x,t.z-pos.z,t.y-.46-lift)<2.35),
   get peerMoves(){return [...peers.values()].map(a=>({height:a.position.y,carry:a.userData.carry,kind:a.userData.pose?.kind}))},pose:()=>moves.pose,jump(){
    if(roofs.pause)return;
    moves.jump(air(),(kind,power)=>{
      if(kind==='double'){
        if(roofs.active)roofs.speed=13;else velocity=8;
      }else if(roofs.jump(pos.x,pos.z))roofs.speed+=power*4;
      else velocity=8.5+power*4;
    });
  },get roof(){return roofs.last?.id;},get height(){return lift;},dragged(){return moved;},spawn(p){if(p&&clear(p.x,p.z))pos={x:p.x,z:p.z};},project(p){const v=new T.Vector3(p.x,0,p.z).project(camera),r=canvas.getBoundingClientRect();return{x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};},layout:layoutSet,players(items,id,shared){self=shared?id:'solo';toys=shared||PlayToys.create('estate');const seen=new Set();for(const p of items){if(p.id===id)continue;seen.add(p.id);let a=peers.get(p.id);if(!a){a=plush(p.avatar||{p:p.shape},p.color);const tag=a.userData.tag=label(p.name);tag.material.opacity=0;tag.position.set(0,2.6,0);tag.scale.set(2.4,.5,1);a.add(tag);a.position.set(p.x,0,p.z);scene.add(a);peers.set(p.id,a);}a.userData.peer=p;}for(const [key,a]of peers)if(!seen.has(key)){disposeActor(a);peers.delete(key);}},pick(x,y){const r=canvas.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),camera);const point=new T.Vector3();return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),point)?{x:Math.round(point.x),z:Math.round(point.z)}:null;},walk(p){if(clear(p.x,p.z))target=p;},get position(){return {...pos};},get peerCount(){return peers.size;},destroy(){buildings.children.forEach(releaseFades);arrival.userData.release();dead=true;cancelAnimationFrame(frame);for(const a of peers.values())disposeActor(a);renderer.dispose();renderer.forceContextLoss();}};
}
