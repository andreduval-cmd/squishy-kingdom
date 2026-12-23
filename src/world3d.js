import {mobile,lowPower,adaptiveResolution} from './mobileRender.js';
import {fadeBuilding} from './visibility.js';
import {plaque,tagPass,distanceTag} from './signs.js';
import {makeDungeonView} from './dungeonView.js';
let drawDungeon,drawGPS;
import {makeGPS} from './gps.js';
import {makeYarnView} from './yarnView.js';
let drawYarn;
import {makeRescueView} from './rescueView.js';
let drawRescue;
import {makeSkyView} from './skyView.js';
let drawSky;
import {makeArenaView} from './arenaView.js';
let drawArena;
import {makeTreasureView} from './treasureView.js';
let drawTreasure;
import {toyRenderer} from './toyView.js';
let drawToys;
import {FollowLook,turnBody,cameraSpeed} from './followLook.js';
import {RoofRun} from './roofRun.js';
import {rigPlush,animatePlush,networkPose} from './plushMotion.js';
import {createEstateWorld} from './estateWorld.js';
import {landmark} from './localArt.js';
import {makePark} from './park.js';
let drawPark;
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Map x/y remain authoritative for gameplay; Three uses x/z, at 25 map units per metre.
const U = 25, stage = document.getElementById('wstage');
const materials = new Map(), geometry = new Map();
let sphere, software=false,adapt;
const cylinder = new T.CylinderGeometry(1, 1, 1, 16);
const cone = new T.ConeGeometry(1, 1, 24);
const vec = new T.Vector3(), ray = new T.Raycaster(), groundPlane = new T.Plane(new T.Vector3(0,1,0), 0);
let renderer, scene, camera, root, sunlight, shadowTarget, data, boat, failed=false, frame=0, last=0, zoom=1;
let width=0,height=0, held=false, lastSound=0;
const actors=new Map(), landmarks=[], crystals=[], rings=[], softTrees=[], softBuildings=[];
const follow=new T.Vector3(16,0,20.2), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Tileable woven loops: a shared neutral albedo and height map, tinted per toy.
const fabricCanvas=document.createElement('canvas');fabricCanvas.width=fabricCanvas.height=256;
const fabricContext=fabricCanvas.getContext('2d');fabricContext.fillStyle='#d9d5ce';fabricContext.fillRect(0,0,256,256);
for(let y=0;y<256;y+=8)for(let x=0;x<256;x+=8){
  const offset=(y/8%2)*4;
  fabricContext.strokeStyle='#a8a49e';fabricContext.lineWidth=2;fabricContext.beginPath();fabricContext.ellipse(x+offset,y+4,2.3,3.3,.28,0,Math.PI*2);fabricContext.stroke();
  fabricContext.strokeStyle='#f5f0e8';fabricContext.lineWidth=1.2;fabricContext.beginPath();fabricContext.ellipse(x+offset-1,y+3,1.4,2.6,.28,Math.PI,Math.PI*2);fabricContext.stroke();
}
const grain=new T.CanvasTexture(fabricCanvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(2,2);grain.anisotropy=4;
const fabric=grain.clone();fabric.colorSpace=T.SRGBColorSpace;fabric.needsUpdate=true;
const canvas=document.createElement('canvas'); canvas.id='world3d'; canvas.setAttribute('role','img'); canvas.setAttribute('aria-label','Three-dimensional Squishy Kingdom with plush characters, rounded toy buildings and gardens');
function mat(color, plush=false) {
  const key=color+':'+plush;
  if((software||lowPower) && !materials.has(key)) materials.set(key,new T.MeshLambertMaterial({color,map:plush?fabric:null}));
  if(!materials.has(key)) materials.set(key,new T.MeshPhysicalMaterial({color,roughness:plush?.97:.62,metalness:0,sheen:plush?1:0,sheenRoughness:.85,sheenColor:new T.Color(color).lerp(new T.Color('#fff3e8'),.5),clearcoat:plush?0:.12,clearcoatRoughness:.55,map:plush?fabric:null,bumpMap:plush?grain:null,bumpScale:plush?.045:0}));
  return materials.get(key);
}
function mesh(parent,geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,plush=false) {
  const m=new T.Mesh(geo,mat(color,plush));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function ball(p,color,x,y,z,sx,sy=sx,sz=sx,plush=false){return mesh(p,sphere,color,x,y,z,sx,sy,sz,plush);}
function box(p,color,x,y,z,w,h,d,r=.15){
  const key=[w,h,d,r].join(':');if(!geometry.has(key))geometry.set(key,new RoundedBoxGeometry(w,h,d,software||mobile?1:2,Math.min(r,w/3,h/3,d/3)));
  return mesh(p,geometry.get(key),color,x,y,z);
}
function labelTexture(text,w=384) {
  const cv=document.createElement('canvas');cv.width=w;cv.height=80;const c=cv.getContext('2d');
  c.fillStyle='#fffaf0f0';c.beginPath();c.roundRect(2,7,w-4,60,23);c.fill();
  c.font='600 29px Geist, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#59435c';c.fillText(text,w/2,39,w-27);
  const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  return tx;
}
function label(text,w=384){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:labelTexture(text,w),depthWrite:false,transparent:true}));sprite.scale.set(3.9,.81,1);return sprite;
}
function starGeometry() {
  const shape=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.57:1.05;const x=Math.cos(a)*r,y=Math.sin(a)*r;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();
  return new T.ExtrudeGeometry(shape,{depth:.48,bevelEnabled:true,bevelThickness:.22,bevelSize:.16,bevelSegments:3,steps:1});
}
const star=starGeometry();
function plush(appearance={},color='#efb4cf') {
  const outer=new T.Group(), body=new T.Group();outer.add(body);
  const kind=appearance.p||0;
  let core;
  if(kind===8){core=mesh(body,star,color,0,.95,-.28,.68,.68,.8,true);}
  else if(kind===5){core=mesh(body,new T.TorusGeometry(.52,.26,12,24),color,0,.8,0,1,1,.85,true);}
  else if(kind===6||appearance.b===2){core=box(body,color,0,.76,0,1.35,1.4,1.1,.35);}
  else {core=ball(body,color,0,.77,0,.74,.79,.62,true);}
  const front=kind===8?.3:kind===5?.22:.54;
  if(kind===1||(kind===0&&![2,4].includes(appearance.f))||appearance.f===3){
    [-1,1].forEach(s=>{const ear=ball(body,color,s*.35,1.62,-.03,.21,.64,.22,true);ear.rotation.z=s*-.16;ear.userData.ear=s;ball(ear,'#e7a2bd',0,.02,.75,.53,.66,.15);});
  }
  if(kind===2||kind===4||appearance.f===2){[-1,1].forEach(s=>Object.assign(ball(body,color,s*.5,1.4,-.03,.28,.29,.22,true).userData,{ear:s,shortEar:true}));}
  if(kind===3||appearance.f===4){[-1,1].forEach(s=>ball(body,color,s*.42,1.39,.05,.29,.28,.25,true));}
  if(kind===7){[-1,1].forEach(s=>ball(body,color,s*.52,.83,0,.43,.4,.5,true));}
  const eyeY=kind===3?1.4:.97;
  [-1,1].forEach(s=>{
    if(appearance.e===1){const eyeCurve=new T.QuadraticBezierCurve3(new T.Vector3(s*.245-.07,eyeY,front+.04),new T.Vector3(s*.245,eyeY+.11,front+.07),new T.Vector3(s*.245+.07,eyeY,front+.04));mesh(body,new T.TubeGeometry(eyeCurve,8,.024,5,false),'#382c42');}
    else {ball(body,'#382c42',s*.245,eyeY,front,appearance.e===2?.105:.075,appearance.e===2?.12:.095,.045);ball(body,'#fffdf2',s*.245-.02,eyeY+.03,front+.04,appearance.e===2?.038:.022);if(appearance.e===2)ball(body,'#fffdf2',s*.245+.04,eyeY-.035,front+.04,.018);}
    if(!appearance.n)ball(body,'#ed9eb2',s*.405,.76,front-.015,.115,.057,.027);
    const foot=ball(body,color,s*.38,.18,.23,.23,.17,.3,true);foot.userData.foot=s;
    const arm=ball(body,color,s*.69,.59,.01,.18,.31,.22,true);arm.rotation.z=s*-.38;arm.userData.arm=s;
  });
  if(appearance.m===2)ball(body,'#5b3b53',0,.74,front+.07,.075,.095,.025);
  else if(appearance.m===1){for(const s of [-1,1]){const curve=new T.QuadraticBezierCurve3(new T.Vector3(0,.78,front+.06),new T.Vector3(s*.06,.65,front+.1),new T.Vector3(s*.14,.78,front+.05));mesh(body,new T.TubeGeometry(curve,8,.022,5,false),'#5b3b53');}}
  else {const curve=new T.QuadraticBezierCurve3(new T.Vector3(-.12,.78,front+.05),new T.Vector3(0,.64,front+.12),new T.Vector3(.12,.78,front+.05));mesh(body,new T.TubeGeometry(curve,12,.022,5,false),'#5b3b53');}
  if(appearance.a===3||appearance.h===5){
    mesh(body,cylinder,'#d8b66c',0,1.91,0,.33,.12,.33);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5;mesh(body,cone,'#e5c67b',Math.sin(a)*.26,2.08,Math.cos(a)*.26,.12,.3,.12);}
    ball(body,'#d384b0',0,1.98,.3,.07);
  } else if(appearance.a===2||appearance.h===4){mesh(body,cylinder,'#6e5174',0,1.75,0,.44,.08,.44);mesh(body,cylinder,'#8d6a9d',0,1.97,0,.29,.44,.29);}
  else if(appearance.h||appearance.a===1){[-1,1].forEach(s=>{const bow=ball(body,'#bc7295',s*.15,1.63,.3,.2,.12,.08);bow.rotation.z=s*.3;});ball(body,'#d496ac',0,1.63,.36,.09);}
  if(appearance.a===4){mesh(body,new T.TorusGeometry(.77,.055,6,24,Math.PI),'#66506e',0,1.02,0);for(const s of [-1,1]){ball(body,'#66506e',s*.76,1.04,0,.14,.24,.25);ball(body,'#d8a3c0',s*.8,1.04,.08,.1,.19,.2);}}
  if(appearance.a===5){for(const s of [-1,1])mesh(body,new T.TorusGeometry(.16,.023,6,20),'#66506e',s*.245,eyeY,front+.07);box(body,'#66506e',0,eyeY,front+.08,.18,.025,.025,.006);}
  if(appearance.t===1){for(let i=0;i<6;i++)ball(body,'#fff0e2',Math.sin(i*2.4)*.45,.38+(i%3)*.09,front-.015,.06,.045,.023);}
  if(appearance.t===2){for(let i=0;i<2;i++)box(body,'#fff0e2',0,.38+i*.11,front-.02,.6,.045,.025,.01);}
  if(appearance.g||appearance.t===3){for(let i=0;i<5;i++){const s=mesh(body,star,'#fff6d9',Math.sin(i*2.7)*.47,.43+(i%3)*.11,front+.01,.045,.045,.02);s.rotation.z=i;}}
  if(![5,8].includes(kind)){
    ball(body,'#fff0e2',0,.48,.52,.33,.27,.085,true);
    for(let i=0;i<11;i++){const a=i*Math.PI/10;const stitch=box(body,'#d4b8b2',Math.cos(a)*.29,.48-Math.sin(a)*.23,.601,.035,.016,.012,.005);stitch.rotation.z=a;}
    ball(body,color,0,.45,-.59,.24,.24,.23,true);
  }
  // Small seams catch the light, rather than making the plush look like hard plastic.
  core.material=mat(color,true);
  // Raised embroidered panel seam follows the stuffed body's surface.
  if(![5,8].includes(kind)){
    const points=[];for(let i=0;i<=32;i++){const a=i*Math.PI*2/32;points.push(new T.Vector3(Math.cos(a)*.49,.78+Math.sin(a)*.59,.43));}
    mesh(body,new T.TubeGeometry(new T.CatmullRomCurve3(points,true),48,.013,5,true),new T.Color(color).lerp(new T.Color('#fff0df'),.45).getStyle());
    const tag=box(body,'#fff0df',.7,.38,0,.19,.25,.055,.025);tag.rotation.z=-.25;
    box(body,'#ad819c',.715,.39,.035,.07,.09,.015,.008);
  }
  core.userData.plush=true;outer.userData={body,motion:rigPlush(body),spring:0,velocity:0,lastX:null,lastZ:null,signature:JSON.stringify(appearance),moving:false};
  return outer;
}
function actor(id,appearance,name,color) {
  const signature=JSON.stringify(['p','c','f','h','b','g','s','e','m','n','a','t'].map(k=>appearance[k]||0))+color;
  let a=actors.get(id);
  if(a&&a.userData.signature!==signature){removeActor(id);a=null;}
  if(!a){a=plush(appearance,color);a.userData.signature=signature;a.userData.name=name;const tag=label(name,Math.max(112,name.length*20+42));tag.material.opacity=0;tag.position.set(0,2.65,0);tag.scale.set(2.4,.5,1);a.add(tag);a.userData.tag=tag;scene.add(a);actors.set(id,a);}
  return a;
}
function removeActor(id){const a=actors.get(id);if(!a)return;scene.remove(a);a.userData.tag.material.map.dispose();a.userData.tag.material.dispose();if(a.userData.chat){a.userData.chat.material.map.dispose();a.userData.chat.material.dispose();}a.traverse(o=>{if(o.isMesh&&!geometryHas(o.geometry)&&o.geometry!==sphere&&o.geometry!==cylinder&&o.geometry!==cone&&o.geometry!==star)o.geometry.dispose();});actors.delete(id);}
function geometryHas(g){for(const value of geometry.values())if(value===g)return true;return false;}
function colors(a){if(a.b===2)return `hsl(${data.hues[a.s]??350},65%,78%)`;const c=data.colors[a.c];return c?.startsWith('#')?c:a.c===29?'#a28bc7':'#e9b9d5';}
function updateActor(a,x,z,moving,squeeze,dt,time,lift=0,riding=false) {
  const d=a.userData,body=d.body;
  if(d.interpolate&&d.lastX!=null){const blend=1-Math.exp(-dt*14);x=a.position.x+(x-a.position.x)*blend;z=a.position.z+(z-a.position.z)*blend;}
  const dx=d.lastX==null?0:x-d.lastX,dz=d.lastZ==null?0:z-d.lastZ;d.lastX=x;d.lastZ=z;
  a.position.set(x,0,z);
  if(d.moving&&!moving&&!reduced)d.velocity+=1.25;
  if(Math.abs(dx)+Math.abs(dz)>.002)d.targetYaw=Math.atan2(dx,dz);
  if(d.targetYaw!=null)body.rotation.y=turnBody(body.rotation.y,d.targetYaw,dt);
  const speed=moving&&!riding?Math.hypot(dx,dz)/Math.max(dt,.001):0;
  animatePlush(a,dt,time,speed,lift,!!squeeze,reduced);
  d.moving=moving;d.squeezing=!!squeeze;
}
function tree(x,z,s=1,pink=false) {
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);root.add(g);
  g.userData.dynamic=true;softTrees.push({group:g,scale:s,phase:x*.7+z});
  mesh(g,cylinder,'#a38b6e',0,.65,0,.14,1.3,.14);
  ball(g,pink?'#e8c2d5':'#a8c796',0,1.65,0,.94,.91,.89);
  ball(g,pink?'#efd3df':'#c2d7a5',-.43,1.86,.12,.57,.6,.6);
  ball(g,pink?'#e0afc8':'#94b58b',.45,1.53,.07,.59,.62,.63);
}
function building(b,i) {
  const x=(b.x+b.w/2)/U,z=(b.y+b.h/2)/U,w=b.w/U,d=b.h/U;
  const g=new T.Group();g.position.set(x,0,z);root.add(g);
  if(b.soft){
    box(g,'#9bb78c',0,.14,0,w,.28,d,.25);
    for(let ix=0;ix<5;ix++)for(let iz=0;iz<3;iz++){box(g,'#b4a18a',(ix-2)*1.45,.3,(iz-1)*1.7,1.2,.25,1.1,.13);ball(g,['#e9bad0','#ced9ac','#c8bce0'][ix%3],(ix-2)*1.45,.65,(iz-1)*1.7,.35,.4,.35,true);}
    plaque(g,'Squishy Garden',0,1.28,d/2,3,0,true);return;
  }
  const h=b.ti!=null?3.4:2.6;
  box(g,'#ded0b7',0,.14,0,w+.36,.28,d+.36,.25);
  box(g,b.c,0,h/2+.2,0,w,h,d,.65);
  box(g,'#fff0d3',0,.45,d/2+.02,w,.35,.17,.08);
  const roofColor=['#ae7f9b','#9185ad','#b87f98','#aa8b63'][i%4];
  const roofGeo=new T.CylinderGeometry(1,1,w+.65,24,1,false,0,Math.PI);roofGeo.rotateZ(Math.PI/2);
  mesh(g,roofGeo,roofColor,0,h+.12,0,1,1.25,d/2+.36);
  box(g,roofColor,0,h+.08,0,w+.7,.17,d+.75,.08);
  const trimColor=new T.Color(roofColor).lerp(new T.Color('#ffe7dc'),.25).getStyle();
  const archGeo=new T.TorusGeometry(1,.012,4,24,Math.PI);archGeo.rotateY(Math.PI/2);
  for(let k=0;k<6;k++){mesh(g,archGeo,trimColor,-w/2+k*w/5,h+.14,0,1,1.27,d/2+.38);}
  if(b.k==='League'||b.k==='Vault'||b.ti!=null){
    for(const s of [-1,1]){
      mesh(g,cylinder,b.c,s*(w/2-.2),h*.7,-d*.33,.56,h*1.35,.56);
      mesh(g,cone,roofColor,s*(w/2-.2),h*1.45,-d*.33,.76,1.1,.76);
      ball(g,'#d7b66c',s*(w/2-.2),h*1.45+.58,-d*.33,.1);
    }
  } else {
    box(g,'#ddc1b9',w*.29,h+1.2,-d*.2,.48,1.2,.5,.09);
    box(g,'#bea295',w*.29,h+1.85,-d*.2,.65,.16,.67,.05);
  }
  box(g,'#b18b9c',0,1.02,d/2+.045,1.3,1.96,.18,.42);
  box(g,'#70536e',0,.97,d/2+.16,1.05,1.78,.13,.4);
  box(g,'#e6c786',.3,.88,d/2+.26,.08,.08,.06,.025);
  box(g,'#e6d7b8',0,.15,d/2+.4,1.65,.22,.75,.08);
  for(const s of [-1,1]){
    box(g,'#d6b5ba',s*w*.32,1.5,d/2+.07,.8,1.1,.17,.22);
    box(g,'#fff1b9',s*w*.32,1.5,d/2+.17,.6,.88,.08,.18);
    box(g,'#c2a2ad',s*w*.32,1.5,d/2+.23,.055,.88,.04,.01);
    box(g,'#c2a2ad',s*w*.32,1.5,d/2+.23,.6,.055,.04,.01);
    box(g,'#c296a5',s*w*.32,.82,d/2+.24,.9,.22,.38,.09);
    for(let j=0;j<3;j++)ball(g,['#dfafcb','#cbb1df','#f2d99e'][j],s*w*.32+(j-1)*.23,.99,d/2+.26,.15);
  }
  // Padded striped awning, scalloped valance and raised corner piping.
  for(let k=0;k<5;k++){const c=k%2?'#fff0d3':roofColor;const awning=box(g,c,(k-2)*.34,2.22,d/2+.52,.35,.17,.85,.075);awning.rotation.x=.13;ball(g,c,(k-2)*.34,2.12,d/2+.93,.18,.13,.1);}
  for(const side of [-1,1]){box(g,'#fff0d3',side*(w/2-.08),h/2+.22,d/2+.025,.16,h-.22,.17,.07);box(g,'#ddc9ad',side*.85,.28,d/2+.78,.22,.38,.24,.08);ball(g,'#f5dfad',side*.85,.55,d/2+.78,.16);}
  // Blanket stitches around the facade make the whole house read as a sewn toy.
  const thread=new T.Color(b.c).lerp(new T.Color('#fff7e3'),.65).getStyle();
  for(const side of [-1,1])for(let k=0;k<10;k++){
    const stitch=box(g,thread,side*(w/2-.19),.55+k*(h-.6)/10,d/2+.09,.16,.035,.04,.012);stitch.rotation.z=side*.4;
  }
  for(let k=0;k<Math.ceil(w/.24);k++)box(g,thread,-w/2+.2+k*.24,.48,d/2+.12,.035,.13,.04,.01);
  // Felt applique hearts on side panels, with padded button centres.
  for(const side of [-1,1]){ball(g,roofColor,side*(w/2+.02),1.55,0,.065,.42,.42,true);ball(g,'#fff0d3',side*(w/2+.09),1.55,0,.04,.12,.12,true);}
  g.traverse(o=>{if(o.isMesh)o.material=mat('#'+o.material.color.getHexString(),true);});
  const sign=plaque(g,b.n,0,h+.35,d/2+.39,Math.min(w-.42,4.15));
  for(const s of [-1,1])box(g,'#884557',s*1.2,h+.35,d/2+.15,.16,.37,.55);
  // Cloth pennant and a little rounded canopy make each doorway easy to spot.
  box(g,'#a58b79',-w*.5+.4,h+1,0,.055,1.7,.055,.01);
  const flag=box(g,i%2?'#ba89ac':'#ac9bc4',-w*.5+.78,h+1.5,0,.7,.4,.06,.05);flag.rotation.z=-.08;
  const toy={group:g,building:b,compression:0,velocity:0,leanX:0,leanZ:0,touching:false};softBuildings.push(toy);
  g.traverse(o=>{if(o.isMesh)o.userData.toy=toy;});
  landmarks.push({group:g,building:b,sign});
}
function crystalsAt(x,z,count=3){
  const g=new T.Group();g.position.set(x,0,z);root.add(g);
  for(let i=0;i<count;i++){const gem=mesh(g,new T.OctahedronGeometry(.38,0),['#bca7e3','#d5b7e9','#b2d6e1'][i%3],(i-(count-1)/2)*.5,.5+(i%2)*.15,Math.sin(i)*.24,1,1.9,1);gem.rotation.z=(i-1)*.15;}
  return g;
}
function bakeStatic() {
  root.updateMatrixWorld(true);const batches=new Map(),remove=[];
  root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let ancestor=o;while(ancestor){if(ancestor.userData.dynamic)return;ancestor=ancestor.parent;}const toy=o.userData.toy;const key=o.material.uuid+(toy?':toy'+toy.group.id:'');
    if(!batches.has(key))batches.set(key,{material:o.material,geometries:[],toy});
    let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);if(toy)g.applyMatrix4(toy.group.matrixWorld.clone().invert());
    // Align attributes across rounded boxes, spheres and cylinders before merging.
    for(const name of Object.keys(g.attributes))if(!['position','normal','uv'].includes(name))g.deleteAttribute(name);
    batches.get(key).geometries.push(g);remove.push(o);
  });
  for(const o of remove)o.parent.remove(o);
  for(const {material,geometries,toy} of batches.values()){const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());if(!merged)continue;const m=new T.Mesh(merged,material);m.castShadow=true;m.receiveShadow=true;(toy?toy.group:scene).add(m);}
}
function environment(d) {
  root=new T.Group();scene.add(root);
  // A thick, rounded toy-table island with a real shoreline and little stepping stones.
  box(root,'#9bb3a0',23.2,-1,22,47,1.8,44,.8);
  box(root,'#c3d6ac',23.2,-.14,21.9,46.4,.38,43.8,.4);
  box(root,'#e9d8bd',16,.08,22,2.3,.13,44,.1);
  box(root,'#e9d8bd',23.2,.08,20.2,46.4,.13,2.7,.1);
  for(let i=0;i<28;i++){box(root,i%3?'#efe2cb':'#dfcdb6',16,.17,i*1.55+.45,1.98,.13,1.32,.23);}
  for(let i=0;i<31;i++){box(root,i%3?'#efe2cb':'#dfcdb6',i*1.54+.5,.17,20.2,1.32,.13,2.38,.23);}
  d.buildings.forEach(building);
  d.trees.forEach(([x,y],i)=>tree(x/U,y/U,.85+(i%3)*.15,i%4===0));
  // Forest canopy follows the existing impassable northern woods.
  for(let x=33;x<46;x+=2.3)for(let z=1;z<11;z+=2.5)tree(x,z,.9+(Math.sin(x+z)+1)*.15);
  d.hedges.forEach(h=>box(root,'#86a87d',(h.x+h.w/2)/U,.48,(h.y+h.h/2)/U,h.w/U,.95,h.h/U,.2));
  for(let i=0;i<70;i++){
    const x=((i*173)%1100+20)/U,z=((i*97)%1020+20)/U;
    if(Math.abs(x-16)<1.8||Math.abs(z-20.2)<1.8||d.buildings.some(b=>x*U>b.x-20&&x*U<b.x+b.w+20&&z*U>b.y-20&&z*U<b.y+b.h+20))continue;
    ball(root,'#9fbe87',x,.15,z,.28,.18,.25);
    ball(root,['#e5b1c9','#ead5a4','#cbb4db'][i%3],x+.03,.4,z,.14);
  }
  d.markets.forEach((s,i)=>{
    const g=new T.Group();g.position.set(s.x/U,0,s.y/U);root.add(g);
    for(const x of [-.8,.8])box(g,'#b49378',x,1.2,0,.1,2.4,.1,.03);
    box(g,'#efdcc0',0,.75,.22,1.9,.35,.9,.09);
    for(let k=0;k<6;k++)box(g,k%2?'#fff0d7':['#bda2d4','#dfafc7','#b4b5a4'][i],-.84+k*.335,2.35,.08,.34,.18,1.4,.06);
    plaque(g,s.n,0,2.35,.8,2.4);
  });
  // Crystal portal, with its doorway at the original quest interaction location.
  const portalX=(d.portal.x+d.portal.w/2)/U,portalZ=(d.portal.y+55)/U;
  portalFrame=new T.Group();portalFrame.userData.dynamic=true;root.add(portalFrame);
  for(const s of [-1,1])portalFrame.add(crystalsAt(portalX+s*.95,portalZ,3));
  box(portalFrame,'#a593c3',portalX,1.25,portalZ,1.2,2.5,.5,.5);
  box(portalFrame,'#d7bcec',portalX,1.2,portalZ+.3,.9,2.1,.12,.4);
  plaque(root,'Crystal Kingdom',portalX+2.72,1.38,portalZ,2.55,-.22,true);
  portalFrame.userData.bounds=new T.Box3(new T.Vector3(portalX-1.6,0,portalZ-.48),new T.Vector3(portalX+1.6,2.6,portalZ+.48));
  // Cozy pad, foam cushions, cloud pavilion and tactile slime bowl.
  const cozy=d.cozy,cx=(cozy.x+cozy.w/2)/U,cz=(cozy.y+cozy.h/2)/U;
  box(root,'#d6c9e1',cx,.1,cz,cozy.w/U,.25,cozy.h/U,.4);
  for(let i=0;i<3;i++)ball(root,['#e7c6d7','#c5d5be','#e6d7b6'][i],cx+(i-1)*1.4,.4,cz+2,.67,.3,.72,true);
  box(root,'#eadcc8',cx,1.6,cz-2.5,4.3,.35,2,.25);
  for(const s of [-1,1])box(root,'#c5b4a6',cx+s*1.8,.8,cz-2.5,.16,1.6,.16,.04);
  plaque(root,'Cozy Corner',cx,1.52,cz-2.5,2.6,0,true);
  // Gate walls match collision geometry exactly; the centre barrier updates with league.
  d.gates.forEach(g=>{
    for(const [x,w] of [[185,370],[615,370]])box(root,'#c9afbd',x/U,.43,(g.y+8)/U,w/U,.85,.64,.14);
    const barrier=box(root,'#b193b8',16,.45,(g.y+8)/U,2.4,.9,.45,.15);barrier.userData.league=g.lg;barrier.name='league-barrier';
    // Leave dynamic gates outside static merging.
    root.remove(barrier);scene.add(barrier);landmarks.push({barrier});
  });
  // Shoreline, dock and Shell Island remain reachable with the original boat logic.
  box(root,'#8ecbd2',23.2,-.4,53.2,46.4,.5,18.4,.2);
  box(root,'#e7d8b9',23.2,-.05,44.1,46.4,.16,.7,.15);
  box(root,'#c5a783',(d.dock.x+d.dock.w/2)/U,.1,(d.dock.y+d.dock.h/2)/U,d.dock.w/U,.25,d.dock.h/U,.08);
  ball(root,'#e2d2ad',d.island.x/U,-.1,d.island.y/U,d.island.rx/U,.5,d.island.ry/U);
  ball(root,'#c5d9ab',d.island.x/U,.02,d.island.y/U,d.island.rx/U-.4,.42,d.island.ry/U-.35);
  box(root,'#b48e72',d.chest.x/U,.38,d.chest.y/U,.9,.7,.6,.14);
  box(root,'#dcbf70',d.chest.x/U,.4,d.chest.y/U+.31,.1,.65,.045,.01);
  tree(d.island.x/U-2,d.island.y/U,.8);
  bakeStatic();
  d.shards.forEach(([x,y],i)=>{const g=new T.Group();const m=mesh(g,new T.OctahedronGeometry(.29,0),'#b8a0e3',0,.8,0,1,1.7,1);g.position.set(x/U,0,y/U);scene.add(g);crystals.push({group:g,mesh:m,index:i});});
}
const look=new FollowLook();
let first=false,eyes,inside,marker,crown,beacon,sky;
const outside=new T.Group(), motes=[];
function resetLook(yaw=0){look.reset(first);look.yaw=look.goal=yaw}
function recenter(){
  const me=actors.get('local');
  if(!me)return;
  if(first)document.getElementById('viewMode').click();
  look.recenter(me.userData.body.rotation.y);
}
function orbit(dx,dy){look.drag(dx,dy,stage.clientWidth,first)}
const chase=new T.PerspectiveCamera(61,1,.06,150);

const roofTokens=[];
function drawRoofTokens(q,now){
  for(let i=0;i<4;i++){
    const stop=q?.stops[i];
    if(!stop||i<q.next){if(roofTokens[i])roofTokens[i].visible=false;continue}
    let token=roofTokens[i];
    if(!token){
      token=roofTokens[i]=new T.Group();scene.add(token);
      const coin=new T.Group(),gem=new T.Group();
      token.add(coin,gem);
      const disc=mesh(coin,new T.CylinderGeometry(.72,.72,.18,32),'#ffad12');
      disc.rotation.x=Math.PI/2;
      mesh(coin,new T.TorusGeometry(.64,.067,8,36),'#ffe55b',0,0,.08);
      mesh(coin,star,'#fff9bc',0,0,.15,.43,.43,.32);
      mesh(gem,new T.OctahedronGeometry(.78),'#43eee7',0,0,0,.85,1.42,.85);
      for(const side of [-1,1])mesh(gem,new T.OctahedronGeometry(.44),'#a783ff',side*.56,-.28,0,.7,1.5,.8).rotation.z=-side*.35;
      const hoop=new T.Mesh(new T.TorusGeometry(1.05,.045,8,48),new T.MeshBasicMaterial({color:'#fff7ac'}));
      token.add(hoop);
      const tip=mesh(token,new T.ConeGeometry(.27,.38,4),'#ffdc45',0,-1.35,0);
      tip.rotation.z=Math.PI;
    }
    token.visible=true;
    const [coin,gem,hoop,tip]=token.children,final=i===q.stops.length-1,current=i===q.next;
    coin.visible=!final;gem.visible=final;hoop.visible=tip.visible=current;
    token.scale.setScalar(current?1:.63);
    token.position.set(stop.wx,stop.h+2.05+(reduced?0:.19*Math.sin(now*3+i)),stop.wz);
    token.quaternion.copy(camera.quaternion);
    if(!reduced){coin.rotation.y=Math.sin(now*2)*.65;gem.rotation.y=now*1.5;}
  }
}
function prepareViews(){
  eyes=new T.PerspectiveCamera(76,1,.045,130);
  const switcher=document.getElementById('viewMode');
  switcher.hidden=false;
  switcher.onclick=()=>{
    first=!first;camera=first?eyes:chase;
    const yaw=look.yaw;
    look.reset(first);look.goal=look.yaw=yaw;
    switcher.textContent=first?'3rd person':'1st person';
    switcher.setAttribute('aria-pressed',String(first));
  };
  stage.addEventListener('wheel',e=>{
    if(e.target.id!=='wcv')return;
    e.preventDefault();zoom=Math.max(.65,Math.min(1.7,zoom*Math.exp(-e.deltaY*.001)));
  },{passive:false});
  marker=mesh(scene,new T.RingGeometry(.35,.47,32),'#ffbc31'); marker.rotation.x=-Math.PI/2;
  crown=new T.Group();scene.add(crown);
  mesh(crown,cylinder,'#ffc544',0,0,0,.42,.1,.42);
  for(let i=0;i<6;i++)mesh(crown,cone,'#ffbf35',.34*Math.sin(i*1.047),.14,.34*Math.cos(i*1.047),.1,.32,.1);
  for(let i=0;i<24;i++)motes.push(mesh(scene,star,['#ffd344','#ff89ca','#82fcea'][i%3]));
  beacon=mesh(outside,star,'#ffb221',0,0,0,.67,.67,.67);
  sky=new T.Group();outside.add(sky);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=20+48*Math.sin(a),z=26+48*Math.cos(a);
    for(let j=-1;j<=1;j++)ball(sky,'#fff6fb',x+j*3,6+i%4,z,3.8,j?1.4:2.7,3.6);
  }
  inside=new T.Group();scene.add(inside);
  box(inside,'#9c5f70',16,-.28,20,30.8,.48,11.6);
  for(let i=0;i<30;i++)box(inside,i%2?'#f9dcac':'#ffe8bd',1.5+i,0,20,.99,.13,11);
  const rug=box(inside,'#fabed4',16,.07,20,10.8,.05,8.7);
  const floor=box(inside,'#fff3d5',16,.11,20,10.4,.045,8.3);
  for(const z of [14.6,25.4])box(inside,'#bc796a',16,.27,z,30.6,.57,.33);
  for(const x of [1,31]){
    box(inside,'#bc796a',x,.28,20,.33,.59,11);
    for(const z of [15,25]){
      mesh(inside,cylinder,'#fff2d9',x,1.7,z,.32,3.5,.32);
      ball(inside,'#ffc243',x,3.52,z,.42);
    }
  }
  const backdrop=new T.Group();inside.add(backdrop);
  const wall=box(backdrop,'#b599d2',16,2.2,14.66,30,4.6,.26);
  for(const x of [3,8,12,16,20,24,29]){
    box(backdrop,'#ffffed',x,2.7,15.1,2.34,3,.19);
    box(backdrop,'#85d9fa',x,2.7,15.22,2,2.67,.1);
    box(backdrop,'#fff7e4',x,2.7,15.32,.12,2.67,.1);
    box(backdrop,'#fff7e4',x,2.65,15.32,2,.11,.1);
    mesh(backdrop,star,'#ffb128',x,2.75,15.46,.39,.39,.39);
  }
  const moon=ball(inside,'#ff9c4f',16,.75,20,.63);
  for(let i=-1;i<=1;i++)ball(moon,'#fff1a3',i*.65,0,i? .76:1,.16);
  const goal=new T.Group();inside.add(goal);
  for(const x of [-1.65,1.65])box(goal,'#ffa000',x,1,0,.24,2,.26);
  box(goal,'#ffc124',0,2,0,3.6,.23,.3);
  const bells=[[316,485],[400,427],[484,485],[400,536]].map(([x,z],i)=>{
    const g=new T.Group();inside.add(g);g.position.set(x/U,0,z/U);
    const disk=mesh(g,cylinder,['#ff779d','#58dcdc','#ab97ff','#93d972'][i],0,.22,0,.93,.18,.93);
    // Preserve the original tap target independently of the printed artwork.
    const number=new T.Sprite();number.material.visible=false;g.add(number);
    const badge=padBadge(g,String(i+1),.33);
    const prize=mesh(g,star,'#ffac00',0,1,0,.55,.55,.55);
    const token=new T.Group();g.add(token);
    ball(token,'#ffd041',0,.54,0,.41);
    for(const dx of [-.13,.13])ball(token,'#45234c',dx,.61,.38,.05,.08,.05);
    return {g,disk,number,badge,prize,token};
  });
  const enclosure=new T.Group();inside.add(enclosure);
  const sides=[],rear=new T.Group();inside.add(rear);
  for(const x of [1,31]){
    const side=new T.Group();inside.add(side);sides.push(side);
    box(side,'#c797d1',x,2.2,20,.2,4.6,10.8);
    for(const z of [17,20,23]){
      box(side,'#704479',x===1?1.15:30.85,2.4,z,.3,2.7,1.7);
      ball(side,'#ffde87',x===1?1.36:30.64,2.4,z,.18,.56,.56);
    }
  }
  box(rear,'#f6d6ba',16,2.2,25.4,30,4.6,.25);
  box(rear,'#9c5167',16,1.5,24.8,2.4,3,.32);
  ball(rear,'#ffd687',15.23,1.4,24.53,.14);
  const gems=[],drums=[];
  for(const x of [6,26]){
    const left=x===6;
    box(inside,left?'#44999a':'#a45c91',x,.07,20,8.5,.06,9.5);
    box(inside,left?'#b6e9d9':'#f1c2d6',x,.11,20,8.1,.06,9.1);
    for(const edge of [-1,1])for(let i=0;i<12;i++)
      box(inside,'#fff5da',x+edge*3.9,.15,16+i*.72,.055,.04,.35);
    plaque(enclosure,left?'Crystal hunt':'Spring steps',x,2.6,15.45,4);
    for(const side of [-1,1]){
      const potX=x+side*3.46;
      mesh(inside,cylinder,'#ed9478',potX,.45,15.78,.39,.7,.39);
      for(let k=-1;k<=1;k++)ball(inside,k?'#62af8b':'#8cc786',potX+.22*k,1.1,15.78,.25,.64,.22,true).rotation.z=-.55*k;
    }
  }
  for(let i=0;i<4;i++){
    const g=new T.Group();inside.add(g);
    const base=mesh(g,cylinder,'#477980',0,.22,0,.97,.18,.97);
    const gem=mesh(g,new T.OctahedronGeometry(.75),'#33c2de',0,1.22,0,.85,1.15,.85);
    const halo=mesh(g,new T.TorusGeometry(.96,.075,6,28),'#fff095',0,.34,0);
    halo.rotation.x=Math.PI/2;
    gems.push({g,base,gem,halo});
  }
  for(let i=0;i<3;i++){
    const g=new T.Group();inside.add(g);
    mesh(g,cylinder,'#754e8f',0,.26,0,1.26,.34,1.26,true);
    const pad=mesh(g,cylinder,'#ffbf43',0,.51,0,1.22,.23,1.22,true);
    for(let j=0;j<8;j++)ball(g,'#fff1aa',Math.sin(j*.785)*1.16,.42,Math.cos(j*.785)*1.16,.09);
    padBadge(g,String(i+1),.64);
    const target=new T.Sprite();target.material.visible=false;
    target.position.y=.91;target.scale.set(.92,.94,1);g.add(target);
    drums.push({g,pad});
  }
  inside.userData={sides,rear,backdrop,floor,moon,goal,bells,rug,wall,enclosure,gems,drums};
}
// Reuse one room shell. Rebuild its exhibits only when the building changes.
function furnish(r){
  const data=inside.userData;
  if(data.venueId===r.id)return;
  data.venueId=r.id;
  if(data.exhibit){
    data.sign?.userData.release();
    inside.remove(data.exhibit);
    data.exhibit.traverse(o=>{if(o.isSprite){o.material.map.dispose();o.material.dispose()}});
    data.exhibit=null;data.sign=null;
  }
  if(!r.venue){data.floor.material=mat('#fff3d5');return}
  const group=data.exhibit=new T.Group();inside.add(group);
  const [street,wall,trim]=KingdomRoutes.styles[r.zone];
  data.floor.material=mat(new T.Color(r.b.c).lerp(new T.Color('#fff8e7'),.58).getHex());
  data.sign=plaque(group,r.b.n,16,2.12,15.77,3.85);
  // Inlaid paths, a medallion and a different trim pattern on each floor.
  mesh(group,cylinder,street,16,.144,20,1.11,.015,1.11);
  mesh(group,cylinder,wall,16,.156,20,.89,.015,.89);
  mesh(group,star,'#fff8d5',16,.174,20,.63,.63,.025).rotation.x=-Math.PI/2;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const gem=box(group,i%2?trim:wall,16+4.47*Math.cos(a),.15,20+3.63*Math.sin(a),.38,.025,.38);
    gem.rotation.y=a+r.zone*.28;
  }
  for(let i=0;i<4;i++){
    const x=12.4+i*2.4;
    box(group,street,x,.15,23.93,1.8,.02,.12);
    box(group,street,x,.15,16.07,1.8,.02,.12);
  }
  for(const side of [-1,1]){
    const x=16+side*4.82;
    box(group,trim,x,.48,16,1.36,.86,1.38);
    const display=new T.Group();group.add(display);
    display.position.set(x,.9,16);display.scale.setScalar(.66);
    landmark(display,r.zone,{mesh,box,ball,cylinder,cone,star},wall);
    for(let j=0;j<3;j++){
      const z=18.1+j*2.43,edge=16+side*5.67;
      if(j===1||j===2)continue;
      if(r.lot===2){
        for(let k=0;k<2;k++)mesh(group,cylinder,'#44305a',edge,.38+k*.45,z,.57,.41,.57);
        mesh(group,cylinder,'#ffd12a',edge,1.08,z,.35,.11,.35);
      }else if(r.lot===3){
        box(group,street,edge,.67,z,.83,1.18,1.92);
        for(let k=-1;k<=1;k++)box(group,k?trim:wall,edge,1.57,z+k*.46,.7,.79,.36);
      }else if(r.lot===0){
        mesh(group,cylinder,trim,edge,.58,z,.45,.92,.45);
        ball(group,j===1?wall:'#ffbb34',edge,1.24,z,.51);
      }else{
        box(group,street,edge,.55,z,.73,1,1.27);
        mesh(group,star,'#ffbf23',edge,1.45,z,.46,.46,.46);
      }
    }
  }
}
// Print instructions directly onto each pad, including numbered spring drums.
const badgePlane=new T.PlaneGeometry(1,1);
function padBadge(parent,text,y){
  const map=labelTexture(text,Math.max(80,text.length*21+36));
  const badge=new T.Mesh(badgePlane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  badge.scale.set(Math.min(2.4,Math.max(.92,text.length*.29+.52)),.94,1);
  badge.rotation.x=-Math.PI/2;badge.position.y=y;parent.add(badge);
  return badge;
}
function padText(b,text){
  if(b.text===text)return;
  b.text=text;
  const prior=b.badge;
  b.g.remove(prior);prior.material.map.dispose();prior.material.dispose();
  b.badge=padBadge(b.g,text,.33);
  b.number.scale.set(Math.max(.92,text.length*.34+.58),.94,1);
}
function decorate(d,now,px,pz){
  const r=d.room;
  outside.visible=!r;inside.visible=!!r&&!r.vault&&!r.arena&&!r.sky&&!r.rescue&&!r.yarn&&!r.dungeon;
  scene.background.set(r?.dungeon?'#16142e':r?.yarn?'#f8c991':r?.rescue?'#8fcdf4':r?.sky?'#a2d9fc':r?.arena?'#f6bbbb':r?.vault?'#251e45':r?'#cea7d9':'#aedff7');
  sky.visible=first&&!d.expedition&&!r;
  beacon.visible=!r&&!d.expedition&&!d.roofQuest&&!!d.objective;
  if(d.objective){
    const b=d.objective;
    beacon.position.set((b.x+b.w/2)/U,1.49+(reduced?0:Math.sin(now*2)*.12),(b.y+b.h+21)/U);
    beacon.quaternion.copy(camera.quaternion);beacon.scale.setScalar(.38+(reduced?0:.03*Math.sin(now*3)));
  }
  if(r&&!r.vault&&!r.arena&&!r.sky&&!r.rescue&&!r.yarn&&!r.dungeon){
    inside.userData.enclosure.visible=first;
    const {moon,goal,bells,rug,wall}=inside.userData;
    furnish(r);
    if(inside.userData.sign)inside.userData.sign.visible=first;
    inside.userData.gems.forEach(({g,base,gem,halo},i)=>{
      const [x,z]=r.gems[i],order=r.orderGems.indexOf(i),active=order===r.gemCount;
      g.position.set(x/U,0,z/U);gem.visible=order>=r.gemCount;halo.visible=active;
      base.material=mat(active?'#ffc43c':'#438489');
      gem.material=mat(active?'#15dafa':'#9689be');
      gem.scale.setScalar(active?1.05:.55);
      if(!reduced){gem.rotation.y=now*2;gem.position.y=1.25+Math.sin(now*4+i)*.14;}
    });
    inside.userData.drums.forEach(({g,pad},i)=>{
      const [x,z]=r.drums[i];g.position.set(x/U,0,z/U);
      pad.material=mat(i===r.drumCount?'#ffb414':i<r.drumCount?'#58c895':'#b28bc6');
      g.scale.y=i<r.drumCount?.55:1;
    });
    wall.material=rug.material=mat(r.venue?KingdomRoutes.styles[r.zone][2]:r.b.c);
    if(r.venue)scene.background.set(KingdomRoutes.styles[r.zone][3]);
    moon.material=mat(r.venue?r.accent:'#ff9c4f');
    moon.visible=goal.visible=r.kind===2;
    moon.position.set(r.ball.x/U,.78,r.ball.y/U);
    moon.rotation.x+=r.ball.vy/16;moon.rotation.z-=r.ball.vx/16;
    goal.position.set(r.goal/U,0,15.9);
    bells.forEach((bell,i)=>{
      const point=r.venue?r.points[i]:[[316,485],[400,427],[484,485],[400,536]][i];
      if(!point||r.kind===2){bell.g.visible=false;return}
      padText(bell,r.venue?r.labels[i]:String(i+1));
      const {g,disk,number,prize}=bell;
      g.position.set(point[0]/U,0,point[1]/U);
      disk.material=mat(r.venue?(r.stop?'#ff4455':r.active.includes(i)?'#ffb400':r.type==='sneak'?'#64db80':KingdomRoutes.styles[r.zone][0]):['#ff779d','#58dcdc','#ab97ff','#93d972'][i]);
      bell.token.visible=r.venue&&(r.active.includes(i)||r.type==='catch'||r.type==='sneak');
      bell.token.position.y=reduced?0:.11*Math.sin(now*4);
      if(bell.token.visible)bell.token.children[0].material=mat(r.stop?'#e33541':r.type==='sneak'?'#49c980':'#ffd041');
      number.position.y=r.venue?1.48:1;
      bell.badge.visible=!!r.kind;bell.badge.position.z=bell.token.visible?.57:0;
      bell.badge.position.y=r.lastPad===i?.25:.33;
      g.visible=r.kind===3||r.kind===1||(r.kind===0&&r.lights[r.score]===i);
      prize.visible=!r.kind;number.visible=!!r.kind;
      prize.position.y=reduced?1:1+Math.sin(now*4)*.19;
      prize.quaternion.copy(camera.quaternion);if(!reduced)prize.rotateZ(Math.sin(now*2)*.24);
      disk.scale.y=r.lastPad===i?.04:.18;
    });
  }
  marker.visible=!!d.destination;
  if(d.destination)marker.position.set((d.destination.x+KingdomRoutes.origin(d.expedition?.zone)[0])/U,.35,(d.destination.y+KingdomRoutes.origin(d.expedition?.zone)[1])/U);
  crown.visible=d.starsWon===6&&!first;crown.position.set(px,2.12,pz);crown.rotation.y=now;
  motes.forEach((m,i)=>{
    m.visible=!reduced&&(d.moving||held||r?.done);
    if(!m.visible)return;
    const t=(now*1.4+i/24)%1,a=i*2.4,s=(1-t)*(r?.done?.16:.065);
    m.position.set(px+Math.cos(a)*(.5+t),.25+t*(r?.done?3:1),pz+Math.sin(a)*(.5+t));
    m.scale.setScalar(s);m.rotation.y=now*3+i;
  });
}

function init(d) {
  data=d;
  renderer=new T.WebGLRenderer({canvas,antialias:!lowPower,alpha:false,powerPreference:mobile?'default':'high-performance'});
  // Software WebGL has a much smaller frame budget, especially with two rooms open.
  const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
  software=!!debug && /swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  sphere=new T.SphereGeometry(1, software||lowPower?10:mobile?16:20, software||lowPower?8:mobile?10:14);
  const ceiling=Math.min(devicePixelRatio||1,software?.7:lowPower?1:mobile?1.25:1.5);
  renderer.setPixelRatio(ceiling);
  if(mobile&&!software)adapt=adaptiveResolution(renderer,ceiling);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  renderer.shadowMap.enabled=!software&&!lowPower;renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();scene.background=new T.Color('#dfd9e7');scene.fog=new T.Fog('#dfd9e7',50,105);
  camera=chase;
  scene.add(new T.HemisphereLight('#fff3df','#a4b99a',1.65));
  sunlight=new T.DirectionalLight('#fff0d2',2.6);sunlight.position.set(8,30,18);sunlight.castShadow=true;
  sunlight.shadow.mapSize.setScalar(mobile?768:1536);sunlight.shadow.camera.left=-18;sunlight.shadow.camera.right=18;sunlight.shadow.camera.top=18;sunlight.shadow.camera.bottom=-18;sunlight.shadow.camera.near=1;sunlight.shadow.camera.far=65;sunlight.shadow.normalBias=.035;sunlight.shadow.bias=-.00015;scene.add(sunlight);
  shadowTarget=new T.Object3D();scene.add(shadowTarget);sunlight.target=shadowTarget;
  const fill=new T.DirectionalLight('#e3d9ff',.8);fill.position.set(-15,10,-12);scene.add(fill);
  const before=new Set(scene.children);
  environment(d);
  for(const part of [...scene.children])if(!before.has(part))outside.add(part);
  scene.add(outside);
  drawGPS=makeGPS(scene,U);
  prepareViews();
  goalRange=distanceTag(scene);treasureRange=distanceTag(scene);
  treasureIcon=mesh(scene,new T.OctahedronGeometry(1),'#67f8ea',0,0,0,.3,.44,.3);
  boat=new T.Group();ball(boat,'#b39678',0,.15,0,.9,.25,1.2);box(boat,'#e2c9a6',0,.35,0,1.4,.16,1.8,.2);mesh(boat,cylinder,'#a48972',-.4,1.4,-.3,.04,2.6,.04);box(boat,'#ecd6df',.1,1.85,-.3,1,.95,.04,.12);scene.add(boat);
  stage.prepend(canvas);stage.classList.add('world-is-3d');
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;stage.classList.remove('world-is-3d');canvas.hidden=true;document.getElementById('world3d-controls').hidden=true;});
  canvas.addEventListener('webglcontextrestored',()=>{
    failed=false;canvas.hidden=false;last=0;
    stage.classList.add('world-is-3d');document.getElementById('world3d-controls').hidden=false;
  });
  addControls();
}
function addControls() {
  const ui=document.createElement('div');ui.id='world3d-controls';ui.innerHTML='<span>TAP TO WALK · DRAG TO LOOK</span><div><button id="world-zoom-out" aria-label="Zoom out">−</button><button id="world-zoom-in" aria-label="Zoom in">+</button><button id="plush-squeeze" aria-label="Hold to squish your character" aria-pressed="false">Squish me</button></div>';
  stage.append(ui);
  ui.querySelector('#world-zoom-out').onclick=()=>{zoom=Math.max(.65,zoom-.15);};
  ui.querySelector('#world-zoom-in').onclick=()=>{zoom=Math.min(1.7,zoom+.15);};
  const button=ui.querySelector('#plush-squeeze');
  const set=v=>{held=v;button.setAttribute('aria-pressed',String(v));if(v&&performance.now()-lastSound>350){lastSound=performance.now();window.kingdom3DBridge.squishSound();}};
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);set(true);});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>button.addEventListener(ev,()=>set(false)));
  button.addEventListener('click',e=>{if(e.detail===0){set(true);setTimeout(()=>set(false),500);}});
  addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)&&window.kingdom3DBridge.canPlay()){e.preventDefault();set(true);}});
  addEventListener('keyup',e=>{if(e.code==='KeyQ')set(false);});
  addEventListener('blur',()=>set(false));document.addEventListener('visibilitychange',()=>{if(document.hidden)set(false);});
  stage.addEventListener('pointerdown',e=>{
    if(e.target.id!=='wcv'||!window.kingdom3DBridge.canPlay())return;
    const local=actors.get('local');if(!local)return;
    const r=stage.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
    if(!first&&ray.intersectObject(local.userData.body,true).length){set(true);stage.setPointerCapture(e.pointerId);}
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>stage.addEventListener(ev,e=>{if(e.target===stage)set(false);}));
}
const labels=tagPass(),tagPoint=new T.Vector3();
let goalRange,treasureRange,treasureIcon,portalFrame;
function updateLabels(d,me,dt,now){
  const quiet=!!(d.roofQuest||d.room&&(d.room.sky||d.room.arena||d.room.dungeon||d.room.rescue||d.room.vault||d.room.yarn)
    ||['race','chase'].includes(d.expedition?.mode));
  for(const [id,actor] of actors){
    if(id==='local')continue;
    const {tag,chat}=actor.userData;
    const dist=me.position.distanceTo(actor.position),speaking=!!chat?.visible;
    const name=actor.userData.name;
    if(chat)labels.add(camera,chat,chat.getWorldPosition(tagPoint),dist,6,4,.74,!quiet&&speaking);
    labels.add(camera,tag,tag.getWorldPosition(tagPoint),dist,id.startsWith('peer:')?4:2.25,
      Math.min(2.25,.15*name.length+.38),.44,!quiet&&!speaking&&actor.visible);
  }
  goalRange.visible=treasureRange.visible=treasureIcon.visible=false;
  function range(tag,pos){
    const dist=Math.hypot(pos.x-me.position.x,pos.z-me.position.z);
    if(dist<8||dist>=28)return;
    tag.position.copy(pos);tag.position.y-=.78;
    tag.userData.set(dist);
    labels.add(camera,tag,tag.position,dist,28,2.1,.78);
  }
  if(!quiet&&!d.room){
    const [x,z]=KingdomRoutes.origin(d.expedition?.zone);
    const goal=d.expedition?.goal;
    if(goal)range(goalRange,tagPoint.set((x+goal[0])/U,goal[3]?2.68:1.6,(z+goal[1])/U));
    else if(beacon.visible)range(goalRange,beacon.position);
    if(d.treasure&&!d.treasure.spent[0]){
      const [a,b]=d.treasure.points[0];
      const pos=treasureIcon.position.set((x+a)/U,2.75+(reduced?0:.12*Math.sin(now*2.6)),(z+b)/U);
      const dist=me.position.distanceTo(pos);
      treasureIcon.visible=dist<28;
      treasureIcon.rotation.y=reduced?0:now*1.5;
      range(treasureRange,pos);
    }
  }
  labels.finish(dt);
}
function render(d) {
  if(window.kingdomVisitActive)return true;
  if(failed)return false;
  try{if(!renderer)init(d);}catch(error){failed=true;console.warn('3D renderer unavailable; using the existing world renderer.',error);return false;}
  data=d;
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return true;
  if(width!==w||height!==h){width=w;height=h;renderer.setSize(w,h,false);}
  const now=performance.now()/1000,viewDt=last?Math.min(.1,now-last):1/60,dt=Math.min(.045,viewDt);last=now;
  adapt?.(now,w,h);
  drawGPS(d.gps,now);
  const isHeld=held&&d.canPlay;const present=new Set();
  const me=actor('local',d.avatar,d.playerName||'You',colors(d.avatar));present.add('local');
  const sceneId=d.room?.id??d.expedition?.zone??'world';
  const entering=follow.sceneId!==sceneId||me.userData.lastX==null||Math.hypot(follow.x-d.player.x/U,follow.z-d.player.y/U)>15;
  if(entering){
    me.userData.lastX=me.userData.lastZ=null;
    me.userData.targetYaw=me.userData.body.rotation.y=look.yaw+Math.PI;
  }
  me.userData.pose=d.rescue?d.rescue.self?.pose:d.pose;
  updateActor(me,d.player.x/U,d.player.y/U,d.moving,isHeld,dt,now,d.roofRun?.active?d.roofRun.air:(d.expedition?.z||d.jump||0)/25,d.ride||d.boat);
  me.position.y=d.boat?.43:d.jump/25;boat.visible=d.boat;boat.position.set(d.player.x/U,Math.sin(now*1.7)*.035,d.player.y/U);
  d.peers.forEach(p=>{
    const id='peer:'+p.id;present.add(id);const a=actor(id,p,p.label,colors(p));a.visible=true;a.userData.interpolate=true;
    const flight=d.rescue?.state?.players[p.id];
    const rider=d.dungeon?.state?.players[p.id];
    const pos=rider?.stage===2?Hollow.cart(rider,d.dungeon.now):flight&&CloudRescue.pose(flight,d.rescue.now);
    if(pos)p={...p,tx:pos.x,ty:pos.y,lift:pos.z,pose:pos.pose};
    a.userData.pose=networkPose(a,p.pose,dt);
    updateActor(a,(p.tx??p.x)/U,(p.ty??p.y)/U,p.moving,p.squish,dt,now,(p.lift||0)/25,p.ride);
    if(d.room)a.position.y=(p.lift||0)/25;
    if(p.say&&a.userData.lastSay!==p.say){
      if(a.userData.chat){a.remove(a.userData.chat);a.userData.chat.material.map.dispose();a.userData.chat.material.dispose();}
      const bubble=label(p.say.length>38?p.say.slice(0,37)+'…':p.say);bubble.position.set(0,3.3,0);bubble.scale.set(4.4,.85,1);a.add(bubble);a.userData.chat=bubble;a.userData.lastSay=p.say;
    }
    if(a.userData.chat)a.userData.chat.visible=(p.until||0)>performance.now();
  });
  if(!d.room&&d.player.x<1950){
  d.npcs.forEach((p,i)=>{const id='npc:'+i;present.add(id);const a=actor(id,{p:[3,0,4][i],h:[1,4,4][i]},['Granny Gumdrop','Cowboy Cooper','Wizard Wobble'][i],['#e5c5ae','#c8d7b5','#bdb0db'][i]);updateActor(a,p.x/U,p.y/U,true,false,dt,now+i);});
  d.markets.forEach((p,i)=>{const id='merchant:'+i;present.add(id);const a=actor(id,{p:[1,3,2][i],a:[5,1,0][i]},p.n,['#cbb0df','#e1b4c9','#c4c5b2'][i]);updateActor(a,p.x/U,(p.y-14)/U,false,false,dt,now+i);a.scale.setScalar(.7);a.userData.tag.visible=false;});
  const princess=actor('prism',{p:8,a:3},'Princess Prism','#c4abe5');present.add('prism');updateActor(princess,d.prism.x/U,d.prism.y/U,false,false,dt,now);
  if(d.follower){const f=actor('follower',{p:9},'Mochi','#edb7cc');present.add('follower');updateActor(f,d.follower.x/U,d.follower.y/U,d.moving,false,dt,now+.5);f.scale.setScalar(.62);}
  const enemies=d.blobs.concat(d.guards.filter(g=>d.quest===1&&!g.dead&&!((d.shardMask>>g.si)&1)));
  enemies.forEach((p,i)=>{const id='gloom:'+i;present.add(id);const a=actor(id,{p:9},`Gloom · Lv ${p.lv}`,'#a7a2bb');updateActor(a,p.x/U,p.y/U,false,false,dt,now+i);a.scale.setScalar(.9);});
  }
  if(!d.room&&d.pet){
    const t=d.expedition||{pet:d.pet},pet=actor('pet',{p:[0,1,3,8][t.pet]},['','Bun','Pip','Nova'][t.pet],'#ffd07e');
    present.add('pet');pet.userData.interpolate=true;
    updateActor(pet,d.player.x/U-1.4,d.player.y/U+1,d.moving,false,dt,now);
    pet.scale.setScalar(.58);
  }
  for(const id of actors.keys())if(!present.has(id))removeActor(id);
  for(const {barrier} of landmarks)if(barrier)barrier.visible=d.league<barrier.userData.league;
  for(const gem of crystals){gem.group.visible=d.quest===1&&!((d.shardMask>>gem.index)&1);gem.mesh.position.y=.85+Math.sin(now*2+gem.index)*.12;gem.mesh.rotation.y=now*.5;}
  // A damped follow camera keeps arrow directions intuitive and avoids sudden snaps.
  const px=d.player.x/U,pz=d.player.y/U;
  if(entering)follow.set(px,0,pz);
  else follow.lerp(vec.set(px,0,pz),1-Math.exp(-dt*7));
  follow.sceneId=sceneId;
  me.visible=!first;me.userData.tag.visible=false;
  decorate(d,now,px,pz);
  outside.visible=!d.room&&d.player.x<(first?3100:2020);
  if(!d.room){
    if(!drawPark)drawPark=makePark({scene,mesh,box,ball,mat,star,cylinder,cone,reduced,software});
  }
  drawPark?.(d,actors,first,now);
  drawToys??=toyRenderer(scene,ball,mesh,box,reduced);
  drawToys(d.toys,actors,dt,now);
  camera=first?eyes:chase;
  const body=me.userData.body;
  const auto=!first&&!entering&&d.canPlay?
    (d.room?.dungeon?-Math.PI/2:d.room?.yarn?d.room.aim:d.room?.sky||d.room?.rescue?-Math.PI/2:d.room?.arena?d.room.aim:d.moving?look.follow(body.rotation.y+Math.PI,viewDt):null):null;
  look.update(viewDt,d.canPlay?d.turn:0,auto,reduced);
  const {yaw,pitch}=look;
  const sin=Math.sin(yaw),cos=Math.cos(yaw);
  if(first){
    eyes.aspect=w/h;eyes.fov=Math.max(52,Math.min(104,(w>h?96:90)/zoom));
    eyes.position.set(px,1.65+me.position.y-(isHeld?.5:0),pz);
    eyes.lookAt(px-sin,eyes.position.y-Math.tan(pitch),pz-cos);
  }else{
    // Keep the plush just below centre while leaving the route ahead visible.
    const rise=d.roofRun?.active?Math.min(1,me.position.y/4):0;
    const range=(d.roofQuest?11:d.room?.dungeon?9.8:d.room?.yarn?10.7:d.room?.rescue?8.8:d.room?.sky?10.9:d.room?.arena?10.65:d.room?8.65:9.65)+1.65*rise;
    const radius=range/zoom,tilt=pitch+(d.rescue?-.20:d.room?.09:.035);
    const elevation=1.05+me.position.y*(d.rescue?.86:.45+.55*rise);
    const x=px+(follow.x-px)*.14,z=pz+(follow.z-pz)*.14;
    chase.aspect=w/h;
    chase.fov+=((w<h?76:60)+(d.sprint&&d.moving&&!reduced?4:0)-chase.fov)*(1-Math.exp(-viewDt*6));
    chase.position.set(x+sin*radius*Math.cos(tilt),elevation+radius*Math.sin(tilt),z+cos*radius*Math.cos(tilt));
    const ahead=(d.room?1.35:3.15)/zoom;
    chase.lookAt(x-sin*ahead,elevation+(d.roofQuest?1.5*(1-rise):0)-rise,z-cos*ahead);
  }
  if(d.room){
    // Cut away only the walls on the camera side of the room.
    const {backdrop,sides,rear}=inside.userData;
    backdrop.visible=first||camera.position.z>15.55;
    rear.visible=first||camera.position.z<24.35;
    sides[0].visible=first||camera.position.x>1.65;
    sides[1].visible=first||camera.position.x<30.35;
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  drawTreasure??=makeTreasureView(scene,{box,mesh,ball,cylinder,star,reduced});
  drawTreasure(d.treasure,now,me,camera);
  if(d.dungeon)drawDungeon??=makeDungeonView(scene,{box,mesh,ball,cylinder,star,reduced,mat});
  drawDungeon?.(d.dungeon,actors,camera);
  if(d.yarn)drawYarn??=makeYarnView(scene,{box,mesh,ball,cylinder,star,reduced,mat});
  drawYarn?.(d.yarn,camera);
  if(d.rescue)drawRescue??=makeRescueView(scene,{box,mesh,ball,cylinder,star,reduced,mat});
  drawRescue?.(d.rescue,actors,camera);
  if(d.sky)drawSky??=makeSkyView(scene,{box,mesh,ball,cylinder,star,reduced,mat});
  drawSky?.(d.sky,camera);
  if(d.arena)drawArena??=makeArenaView(scene,{box,mesh,ball,cylinder,star,reduced});
  drawArena?.(d.arena,camera);
  const focus=vec.set(px,.9+me.position.y,pz),distance=camera.position.distanceTo(focus);ray.ray.set(camera.position,new T.Vector3().subVectors(focus,camera.position).normalize());
  labels.begin(camera);
  const portalHit=ray.ray.intersectBox(portalFrame.userData.bounds,new T.Vector3());
  portalFrame.visible=camera!==chase||!portalHit||portalHit.distanceTo(camera.position)>=distance-.16;
  for(const t of softBuildings){
    const b=t.building,left=b.x/U,right=(b.x+b.w)/U,top=b.y/U,bottom=(b.y+b.h)/U;
    const qx=Math.max(left,Math.min(right,px)),qz=Math.max(top,Math.min(bottom,pz)),nx=qx-px,nz=qz-pz,dist=Math.hypot(nx,nz);
    const pushing=d.canPlay&&dist<.72&&dist>.001&&((d.intent?.x||0)*nx+(d.intent?.z||0)*nz)>.04;
    if(pushing&&!t.touching&&!reduced){t.velocity+=1.55;t.leanX=nz/dist;t.leanZ=-nx/dist;}
    t.touching=pushing;
    const target=pushing&&!reduced?.075:0;t.velocity+=((target-t.compression)*95-t.velocity*8)*dt;t.compression+=t.velocity*dt;
    const c=reduced?0:t.compression+(d.roofRun?.squash(b.k)||0);t.group.scale.set(1+c*.4,1-c,1+c*.4);t.group.rotation.x=t.leanX*c*.24;t.group.rotation.z=t.leanZ*c*.24;
    // Fade only the structures crossing the camera-to-player segment.
    const bounds=t.bounds??=new T.Box3(new T.Vector3(left-.42,0,top-.42),new T.Vector3(right+.42,6,bottom+.42));
    if(!d.room)labels.walls.push(bounds);
    const hit=ray.ray.intersectBox(bounds,new T.Vector3());
    const standingOn=d.roofRun?.active&&me.position.y>=3&&dist<.6;
    const blocking=!d.room&&camera===chase&&!standingOn&&(bounds.containsPoint(camera.position)||hit&&hit.distanceTo(camera.position)<distance-.18);
    t.opacity=fadeBuilding(t.group,blocking,viewDt);
    t.group.updateMatrixWorld(true);
  }
  drawPark?.clearView?.(camera.position,focus,camera===chase&&!d.room,labels.walls,viewDt);
  updateLabels(d,me,viewDt,now);
  sunlight.position.set(follow.x-9,27,follow.z+13);shadowTarget.position.set(follow.x,0,follow.z);shadowTarget.updateMatrixWorld();
  // Ground rings give a soft, tactile response without changing the coin economy.
  if(isHeld&&frame%12===0&&!reduced){
    const material=new T.MeshBasicMaterial({color:'#e5b5d0',transparent:true,opacity:.6,depthWrite:false});
    const ring=new T.Mesh(new T.RingGeometry(.55,.66,32),material);ring.rotation.x=-Math.PI/2;ring.position.set(px,.23,pz);scene.add(ring);rings.push({mesh:ring,age:0});
  }
  for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.age+=dt;r.mesh.scale.setScalar(1+r.age*2);r.mesh.material.opacity=Math.max(0,.6-r.age*.8);if(r.age>.75){scene.remove(r.mesh);r.mesh.geometry.dispose();r.mesh.material.dispose();rings.splice(i,1);}}
  for(const t of softTrees){const dist=Math.hypot(px-t.group.position.x,pz-t.group.position.z);const touch=Math.max(0,1-dist/2.4);const wave=reduced?0:Math.sin(now*2+t.phase)*.012+Math.sin(now*9+t.phase)*touch*.045;t.group.rotation.z=wave;t.group.scale.set(t.scale*(1+Math.abs(wave)*.6),t.scale*(1-Math.abs(wave)),t.scale);}
  drawRoofTokens(d.roofQuest,now);
  renderer.render(scene,camera);frame++;
  return true;
}
function project(x,y,elevation=0){if(!camera)return null;const p=new T.Vector3(x/U,elevation,y/U).project(camera);const r=stage.getBoundingClientRect();return{x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};}
function unproject(clientX,clientY){if(!camera)return null;const r=stage.getBoundingClientRect();ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,-(clientY-r.top)/r.height*2+1),camera);if(data.room&&!data.room.vault&&!data.room.arena&&!data.room.sky&&!data.room.rescue&&!data.room.yarn&&!data.room.dungeon){
    for(const {g} of [...inside.userData.gems,...inside.userData.drums]){
      if(g.visible&&ray.intersectObject(g,true).length)return{x:g.position.x*U,y:g.position.z*U};
    }
    for(const {g,number,prize} of inside.userData.bells){
      if(g.visible&&ray.intersectObject(number.visible?number:prize).length)return{x:g.position.x*U,y:g.position.z*U};
    }
  }
  if(!ray.ray.intersectPlane(groundPlane,vec))return null;return KingdomRoutes.local(data.expedition?.zone,{x:vec.x*U,y:vec.z*U});}
window.Squishy3D={RoofRun,orbit,recenter,resetLook,cameraSpeed,movementYaw:(m,forward)=>look.movementYaw(m,first||reduced,forward),get angle(){return look.yaw},render,project,unproject,get held(){return held;},get ready(){return !!renderer&&!failed;},get diagnostics(){return{buildingOpacity:softBuildings.map(t=>t.opacity),pitch:look.pitch,chasing:camera===chase,pose:actors.get("local")?.userData.pose,peerMoves:[...actors].filter(([id])=>id.startsWith("peer:")).map(([,a])=>({kind:a.userData.pose?.kind,carry:a.userData.carry,height:a.position.y})),facing:actors.get("local")?.userData.body.rotation.y,height:actors.get("local")?.position.y,bodyHeight:actors.get("local")?.userData.body.scale.y,frame,visibleTags:[...actors.values()].filter(a=>a.userData.tag?.visible).length,actors:actors.size,drawCalls:renderer?.info.render.calls,triangles:renderer?.info.render.triangles,zoom,buildingSquash:Math.max(0,...softBuildings.map(t=>t.compression)),localSquash:actors.get('local')?.userData.spring||0};}};
// A separate, disposable miniature previews the player's own six build plots.
window.Squishy3D.estatePreview=(target,state)=>{
  const r=new T.WebGLRenderer({canvas:target,antialias:true});r.setPixelRatio(Math.min(devicePixelRatio,mobile?1:1.5));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;
  const world=new T.Scene();world.background=new T.Color('#e5e8d7');world.add(new T.HemisphereLight('#fff6eb','#adbc9c',2.3));const light=new T.DirectionalLight('#fff4e6',3);light.position.set(-5,10,8);world.add(light);
  const cam=new T.OrthographicCamera(-8,8,5,-5,.1,60);cam.position.set(9,12,15);cam.lookAt(0,0,0);
  box(world,'#d4c2a5',0,-.45,0,12,.8,8,.5);box(world,'#b9cfa0',0,-.02,0,12,.25,8,.3);
  for(let i=0;i<6;i++){
    const g=new T.Group();g.position.set((i%3-1)*3.7,0,(Math.floor(i/3)-.5)*3.7);world.add(g);const kind=state.plots[i],level=state.levels[i];
    box(g,'#e4d9bf',0,.13,0,3.1,.16,2.9,.15);
    if(!kind){for(const x of [-1,1])box(g,'#b39d85',x,.28,1,.1,.4,.1,.03);continue;}
    if(kind===2){for(let j=0;j<level+3;j++){const x=(j%3-1)*.65,z=Math.floor(j/3)*.6-.4;box(g,'#a88b75',x,.26,z,.5,.2,.5,.1);ball(g,'#a9c78b',x,.5,z,.25);ball(g,'#e4a8c9',x,.7,z,.2);}continue;}
    const h=1+level*.35,color=kind===4?'#bca5d7':kind===3?'#bfcea4':'#e3b6ca';
    box(g,color,0,h/2+.2,0,2,h,1.8,.3);const roof=box(g,'#a881a4',0,h+.34,0,2.3,.45,2.1,.2);roof.rotation.z=.025;
    box(g,'#755770',0,.63,1,.53,.9,.1,.2);for(const x of [-.64,.64])box(g,'#fff0bc',x,.95,1,.35,.42,.1,.08);
    if(kind===4)mesh(g,star,'#f5d88c',0,h+1,.1,.38,.38,.35,true);
    if(kind===3)box(g,'#c0a18b',.65,h+.8,-.4,.35,.8,.4,.1);
  }
  const draw=()=>{const w=target.clientWidth,h=target.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.left=-5.4*w/h;cam.right=5.4*w/h;cam.updateProjectionMatrix();r.render(world,cam);};const obs=new ResizeObserver(draw);obs.observe(target);draw();
  return{destroy(){obs.disconnect();r.dispose();r.forceContextLoss();}};
};

window.Squishy3D.walkEstate=(canvas,options)=>createEstateWorld(T,canvas,{box,ball,mesh,plush,label,star,cylinder},options);
