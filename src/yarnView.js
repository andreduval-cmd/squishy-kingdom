import * as T from 'three';

export function makeYarnView(scene,{box,mesh,ball,cylinder,star,reduced,mat}){
  const group=p=>{const g=new T.Group();p.add(g);return g};
  const root=group(scene),cream='#fff1c1',gold='#ffb62f',rose='#e44375',mint='#37dbb4';
  const hoop=new T.TorusGeometry(1,.056,7,48);
  box(root,'#643d66',16,-.64,20,30,1.1,10.2,.36);
  for(let i=0;i<10;i++){
    for(let j=0;j<3;j++){
      const c=(i+j)%2?'#6bcabc':'#81daca';
      box(root,c,2.59+i*2.98,-.14,16.74+j*3.26,2.97,.28,3.25,.12).material=mat(c,true);
    }
    for(const side of [-1,1]){
      const x=2.59+i*2.98,z=20+side*4.75;
      box(root,i%2?cream:'#f89766',x,.3,z,2.98,.69,.63,.22);
      for(let k=-1;k<=1;k++)box(root,cream,x+k*.84,.03,z-side*.73,.48,.038,.07);
      const spool=group(root);spool.position.set(x,-.4,z+side*2.63);
      spool.rotation.z=Math.sin(i)*.26;
      const h=1.4+i%3*.47;
      mesh(spool,cylinder,[rose,'#a778dc',mint,gold][i%4],0,h*.5,0,.86,h,.86,true);
      for(const y of [0,h])mesh(spool,cylinder,'#ad6543',0,y,0,1.14,.22,1.14);
      mesh(spool,cylinder,cream,0,h+.16,0,.34,.24,.34);
    }
  }
  const spool=group(root);
  mesh(spool,cylinder,'#774893',0,.96,0,.61,1.72,.61,true);
  for(const y of [.17,1.82])mesh(spool,cylinder,gold,0,y,0,.77,.28,.77);
  const targets=YarnRally.longCourse.map(([x,y],i)=>{
    const g=group(root);g.position.set(x/25,0,y/25);
    const rim=mesh(g,hoop,gold,0,.07,0,1.34,1.34,1.34);rim.rotation.x=Math.PI/2;
    const arch=group(g);
    for(const side of [-1,1]){
      for(let j=0;j<5;j++)mesh(arch,cylinder,j%2?cream:'#9156a9',0,.34+j*.68,side*1.62,.14,.69,.14);
      ball(arch,gold,0,3.45,side*1.62,.23);
    }
    box(arch,'#774893',0,3.32,0,.21,.3,3.34);
    const badge=mesh(arch,star,gold,0,3.43,0,.59,.59,.31);
    for(let j=0;j<=i;j++)ball(arch,cream,-.21,2.96,(j-i/2)*.37,.117);
    return {g,rim,arch,badge};
  });
  const shadow=mesh(root,cylinder,'#42998f',0,.032,0,1.08,.032,1.08);
  const squash=group(root),spin=group(squash);
  ball(spin,rose,0,0,0,1.17,1.17,1.17,true);
  // Wrap the sphere with overlapping bundles of twisted wool.
  for(let i=0;i<7;i++){
    const bundle=group(spin);bundle.rotation.set(i*1.41,i*.86,i*2.16);
    for(let k=-2;k<=2;k++){
      const offset=k*.13,r=Math.sqrt((1.167+i*.008)**2-offset**2);
      mesh(bundle,hoop,[rose,'#ff9aa5','#ff6991','#c53467','#ff899a','#ff6480',rose][i],
        0,0,offset,r,r,r);
    }
  }
  const burst=Array.from({length:18},(_,i)=>mesh(root,star,[cream,mint,gold,rose][i%4]));
  let last=0,round=0;
  return (v,camera)=>{
    root.visible=!!v?.state;if(!root.visible)return;
    const {state:s,now}=v;
    const alpha=round!==s.start?1:1-Math.exp(-Math.max(0,now-last)/58);
    last=now;round=s.start;
    const age=Math.max(0,(now-s.hit)/1000),wall=Math.max(0,(now-s.wall)/1000);
    const pulse=reduced?0:(s.power||0)*Math.exp(-age*6)*Math.cos(age*18);
    const c=.46*pulse+(reduced?0:.31*Math.exp(-wall*8)*Math.cos(wall*18));
    const h=1-c,w=1/Math.sqrt(h);
    const jump=reduced?0:Math.max(0,Math.sin(Math.min(1,age/.59)*Math.PI))*(s.kind==='impact'?1.65:.61);
    squash.position.x+=(s.x/25-squash.position.x)*alpha;
    squash.position.z+=(s.y/25-squash.position.z)*alpha;
    squash.position.y=1.24*h+jump;squash.scale.set(w,h,w);
    shadow.position.set(squash.position.x,.035,squash.position.z);
    spin.rotation.x+=(s.rx-spin.rotation.x)*alpha;
    spin.rotation.z+=(s.rz-spin.rotation.z)*alpha;
    const long=s.road>=0;
    spool.visible=long&&(s.gate===1||s.gate===4)&&s.blocked!==s.gate;
    if(spool.visible){
      const [x,y]=YarnRally.spool(s,now);
      spool.position.set(x/25,0,y/25);
      spool.rotation.x=reduced?0:.16*Math.sin(now/220);
    }
    targets.forEach(({g,arch,rim,badge},i)=>{
      g.visible=i<3?s.gate<3||!long:long&&s.gate>=3;
      if(!g.visible)return;
      const active=i===s.gate,cleared=i<s.gate;
      const progress=cleared&&i===s.gate-1&&!reduced?Math.max(0,1-(now-s.scored)/460):0;
      arch.scale.y=cleared?.05+.95*progress:1;
      arch.visible=!cleared||progress>0;
      rim.material=mat(cleared?mint:active?gold:cream);
      badge.material=mat(active?gold:cream);badge.quaternion.copy(camera.quaternion);
      if(!reduced)badge.position.y=3.48+.17*Math.sin(now/220+i);
    });
    const t=Math.max(0,(now-s.scored)/1050);
    burst.forEach((m,k)=>{
      m.visible=!reduced&&!!s.gate&&t<1;
      if(!m.visible)return;
      const [x,y]=YarnRally.course(s)[s.gate-1];
      m.position.set(x/25+Math.cos(k*2.4)*t*3,1+Math.sin(t*3.14)*(1.6+k%4),y/25+Math.sin(k*2.4)*t*3);
      m.scale.setScalar(.21*(1-t));m.quaternion.copy(camera.quaternion);m.rotateZ(t*7);
    });
  };
}
