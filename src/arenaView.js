import * as T from 'three';

// A quilted stage with spring-mounted plush enemies. All timing is in room time.
export function makeArenaView(scene,{box,mesh,ball,cylinder,star,reduced}){
  const group=p=>{const g=new T.Group();p.add(g);return g};
  const stage=group(scene),ink='#46263e',gold='#ffc141',ivory='#fff1cf';
  const hoop=new T.TorusGeometry(1,.036,6,48);
  box(stage,'#79496d',16,-.66,20,30,1.15,11.5,.5);
  for(let i=0;i<10;i++){
    for(let j=0;j<3;j++)box(stage,(i+j)%2?'#69c6bc':'#86daca',2.59+i*2.98,-.18,16.4+j*3.6,2.97,.38,3.58,.16);
    for(const s of [-1,1]){
      const x=2.59+i*2.98,z=20+5.46*s;
      box(stage,i%2?'#e45776':ivory,x,.21,z,2.98,.52,.55);
      ball(stage,gold,x-1.49,.41,z,.26);
      for(let k=-1;k<=1;k++)box(stage,ivory,x+k*.88,.04,z-s*.62,.47,.035,.065);
    }
  }
  for(let i=0;i<12;i++){
    const g=group(stage);g.position.set(2+i*2.6,1+i%4*1.1,20+(i%2?16:-16));
    for(let k=-1;k<=1;k++)ball(g,'#fff2d9',k*1.75,0,0,2.1,k?1.2:2,1.5);
  }
  const wave=mesh(stage,hoop,'#ff2866');wave.rotation.x=Math.PI/2;
  const models=['#f27c92','#9880ed','#f59a45'].map((color,i)=>{
    const root=group(stage),body=group(root),ears=[],arms=[],eyes=[],stars=[],pips=[];
    const size=i===2?1.63:1;
    root.scale.setScalar(size);
    mesh(root,cylinder,'#478e8c',0,.038,0,.83,.025,.77);
    ball(body,color,0,.89,0,1.04,.98,.93,true);
    ball(body,ivory,0,.62,.67,.58,.5,.27,true);
    for(const s of [-1,1]){
      const ear=group(body);ear.position.set(s*.6,1.49,0);ears.push(ear);
      ball(ear,color,0,.34,0,.29,.55,.27,true);
      ball(ear,'#ffd2bc',0,.37,.2,.15,.33,.12);
      const eye=ball(body,ink,s*.33,1.12,.86,.1,.15,.07);eyes.push(eye);
      ball(body,'#fff',s*.33+.025,1.17,.92,.035);
      ball(body,'#ed5770',s*.51,.92,.79,.16,.092,.06);
      const arm=group(body);arm.position.set(s*.88,1,0);arms.push(arm);
      ball(arm,color,s*.15,-.23,0,.28,.41,.28,true);
      ball(body,color,s*.46,.22,.47,.37,.25,.42,true);
    }
    ball(body,ink,0,.92,.947,.11,.073,.065);
    if(i===2){
      mesh(body,cylinder,gold,0,1.89,0,.55,.34,.55);
      for(let j=0;j<5;j++)ball(body,gold,.44*Math.sin(1.257*j),2.09,.44*Math.cos(1.257*j),.14,.27,.14);
      mesh(body,star,'#e83d62',0,1.94,.56,.18,.18,.1);
    }
    const bar=group(root);bar.position.y=2.72;
    const max=i===2?5:2;
    for(let j=0;j<max;j++)pips.push(ball(bar,ivory,(j-(max-1)/2)*.32,0,0,.13));
    for(let k=0;k<7;k++)stars.push(mesh(root,star,k%2?ivory:gold));
    return {root,body,arms,ears,eyes,stars,pips,bar};
  });
  return (v,camera)=>{
    stage.visible=!!v;if(!v)return;
    const {state:a,now}=v;
    const age=a?.wave?now-a.wave.at:1000;
    wave.visible=age>=0&&age<880;
    if(wave.visible){wave.position.set(a.wave.x/25,.12,a.wave.y/25);wave.scale.setScalar(age*.21/25)}
    models.forEach(({root,body,arms,ears,eyes,stars,pips,bar},i)=>{
      const e=a?.foes[i],boss=i===2;
      root.visible=!!e&&(!boss||!!a.bossAt)&&(!!e.hp||now-e.hit<770);
      if(!root.visible)return;
      const t=(now-(boss?a.bossAt:a.start))/1000,cycle=t%3.8;
      // Evaluate the same trajectory between network ticks, freezing defeated puffs.
      const [x,y]=e.hp?PillowArena.position(i,t):[e.x,e.y];
      root.position.set(x/25,0,y/25);
      const hit=Math.max(0,now-e.hit)/1000,impact=Math.exp(-7*hit)*Math.cos(16*hit);
      const prep=boss&&cycle>1.56&&cycle<2.1?(cycle-1.56)/.54:0;
      const land=boss&&cycle>2.9?Math.exp(-8*(cycle-2.9))*Math.cos(16*(cycle-2.9)):0;
      const hop=boss?PillowArena.height(cycle)/25:a.waveNo===2?Math.max(0,1.6*Math.sin(t*3+i)):reduced?0:.32*Math.abs(Math.sin(t*4+i));
      const squash=reduced?0:.52*impact+.38*prep+.37*land-.12*hop+.055*Math.cos(8*t);
      const h=Math.max(.31,1-squash),w=1/Math.sqrt(h);
      const fade=e.hp?1:Math.max(0,1-hit*2);
      body.scale.set(w*fade,h*fade,w*fade);
      body.position.y=hop/(boss?1.63:1);
      body.rotation.y=Math.atan2(camera.position.x-root.position.x,camera.position.z-root.position.z);
      body.rotation.z=reduced?0:.085*Math.sin(5*t+i)+.26*impact;
      bar.visible=!!e.hp;bar.quaternion.copy(camera.quaternion);bar.position.y=2.69+body.position.y;
      pips.forEach((p,k)=>p.visible=k<e.hp);
      for(let j=0;j<2;j++){
        const side=j?1:-1;
        ears[j].rotation.z=-side*(.53+squash*1.3+(reduced?0:.29*Math.sin(t*8+j*.4)));
        arms[j].rotation.z=side*(.37+hop*.61+prep+squash);
        eyes[j].scale.y=hit<.23||prep>.48?.026:.15;
      }
      stars.forEach((m,k)=>{
        m.visible=!reduced&&hit>=0&&hit<.72;
        if(!m.visible)return;
        m.position.set(Math.sin(k*2.4)*hit*3,1+Math.sin(hit*4)*1.7,Math.cos(k*2.4)*hit*3);
        m.scale.setScalar(.19*(1-hit/.72));m.quaternion.copy(camera.quaternion);m.rotateZ(hit*6);
      });
    });
  };
}
