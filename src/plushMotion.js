import {Group} from 'three';

// Keep the seams fixed to the body while the stuffing swings around them.
export function rigPlush(body){
  const arms=[],ears=[],feet=[];
  for(const part of [...body.children]){
    const {arm,ear,foot,shortEar}=part.userData;
    if(foot)feet.push(part);
    if(!arm&&!ear)continue;
    const joint=new Group(), side=arm||ear;
    const offset=arm?-.22:shortEar?.16:.39;
    joint.position.copy(part.position);
    joint.position.y-=offset;
    joint.position.x-=side*(arm?.075:shortEar?0:.06);
    part.position.set(0,offset,0);
    part.rotation.z=0;
    body.add(joint);joint.add(part);
    (arm?arms:ears).push({joint,side,shortEar});
  }
  body.rotation.order='YXZ';
  return {arms,ears,feet,phase:0,pace:0,air:0,lastLift:0,peak:0,impact:0,
    compression:0,ear:0,earRate:0,arm:0,armRate:0};
}

const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
// Interpolate progress between network snapshots instead of snapping from
// one frame of a somersault to the next at the network tick rate.
export function networkPose(actor,pose,dt){
  const old=actor.userData.pose;
  if(!pose||old?.kind!==pose.kind||old.t>pose.t+.25)return pose;
  return {...pose,t:old.t+(pose.t-old.t)*(1-Math.exp(-dt*21))};
}

export function animatePlush(actor,dt,time,speed,lift,squeeze,reduced){
  const d=actor.userData,b=d.body,m=d.motion;
  const airborne=lift>.025, vertical=clamp((lift-m.lastLift)/Math.max(.001,dt*8),-1,1);
  if(airborne)m.peak=Math.max(lift,m.peak);
  else if(m.peak){
    if(!reduced && m.peak>.12){
      const force=Math.min(1.15,Math.sqrt(m.peak/2));
      m.impact=7.6*force;
      m.earRate+=7*force;
      m.armRate+=5*force;
    }
    m.peak=0;
  }
  m.lastLift=lift;
  const blend=1-Math.exp(-dt*15);
  m.air+=((airborne?1:0)-m.air)*blend;
  m.pace+=(clamp(speed/7,0,1.5)-m.pace)*blend;
  const run=reduced?0:Math.min(1,m.pace)*(1-m.air);
  m.phase=(m.phase+dt*(6+6*m.pace)*Math.min(1,m.pace*3)*(1-.84*m.air))%(2*Math.PI);
  const step=Math.sin(m.phase),beat=Math.cos(2*m.phase),air=reduced?0:m.air;
  const tuck=air*(.68+.32*vertical);
  // Small substeps keep the recoil consistent on slower phones.
  for(let left=dt;left>0;left-=1/120){
    const h=Math.min(left,1/120);
    d.velocity+=((Number(squeeze)*.48-d.spring)*105-8.5*d.velocity)*h;
    d.spring+=d.velocity*h;
    m.impact+=(-200*m.compression-11*m.impact)*h;
    m.compression+=m.impact*h;
    const bend=run*(.32+.32*beat)+air*(.32+.58*vertical)+.38*d.spring;
    m.earRate+=((bend-m.ear)*175-10*m.earRate)*h;
    m.ear+=m.earRate*h;
    m.armRate+=((air*(1.02-.25*vertical)+.16*run*beat+.45*d.spring-m.arm)*145-12*m.armRate)*h;
    m.arm+=m.armRate*h;
  }
  const bounce=Math.max(0,-beat)*run;
  const height=clamp(1-d.spring-m.compression+.1*tuck-.065*beat*run+(reduced?0:.015*Math.sin(time*2.5)),.4,1.28);
  const width=1/Math.sqrt(height);
  b.scale.set(width,height,width);
  b.position.y=reduced?0:.16*bounce+.04*Math.max(0,-d.velocity)+.42*Math.max(0,-m.compression);
  b.rotation.x=reduced?0:.13*run+.13*air*vertical+.22*d.spring;
  b.rotation.z=.072*step*run;
  for(const foot of m.feet){
    const s=foot.userData.foot;
    const swing=s*step*run;
    foot.position.z=.23+.33*swing+s*.22*tuck;
    foot.position.y=.18+.18*Math.max(0,s*Math.cos(m.phase))*run+.15*tuck;
    foot.rotation.x=-.52*swing-.48*tuck*s;
  }
  for(const {joint,side} of m.arms){
    joint.rotation.x=reduced?0:side*Math.sin(m.phase-.36)*run*1.15+.34*tuck+.23*m.armRate/6;
    joint.rotation.z=side*(.36+(reduced?0:m.arm+.58*m.compression+.1*run));
  }
  for(const {joint,side,shortEar} of m.ears){
    const flop=reduced?0:clamp(m.ear+side*.12*run*step,-.7,1.26);
    joint.rotation.x=-flop;
    joint.rotation.z=-side*((shortEar?0:.16)+.24*Math.abs(flop)+.5*m.compression);
  }
  // Anticipation, contact and recovery all run on the same normalized
  // timeline for local and network characters. Rotate around the stuffing.
  const action=d.pose,kind=action?.kind,t=action?.t||0;
  const pulse=Math.sin(Math.PI*t),amp=reduced?.25:1;
  let squash=0,spin=0;
  if(kind==='charge')squash=.42*t;
  if(kind==='boost')squash=-.21*pulse;
  if(kind==='roll'||kind==='double'){
    squash=(kind==='roll'?.2:.1)*pulse;
    if(!reduced)spin=Math.PI*2*(t*t*(3-2*t));
  }
  if(kind==='slide'){squash=.36*pulse;b.rotation.x-=amp*.62*pulse}
  if(kind==='ram'){
    const hit=Math.max(0,t-.34);
    squash=t<.17?.33*Math.sin(t/.17*Math.PI):t<.34?-.23*Math.sin((t-.17)/.17*Math.PI):.47*Math.exp(-hit*6)*Math.cos(hit*19);
    b.rotation.x+=amp*.84*pulse;
    for(const foot of m.feet)foot.rotation.x-=amp*pulse*.68;
  }
  if(kind==='push'){squash=.26*pulse;b.rotation.x+=amp*.51*pulse}
  if(kind==='cuddle'){squash=.32*pulse;b.rotation.x+=amp*.46*pulse}
  if(kind==='glide'||kind==='flap'){
    const stroke=kind==='flap'?Math.sin(2*Math.PI*t):0;
    squash=stroke*.19-.07*pulse;
    b.rotation.x+=amp*(.35+.21*stroke);b.rotation.z-=amp*action.bank*.31;
    for(const foot of m.feet)foot.rotation.x-=amp*.66;
  }
  if(kind==='nest')squash=.47*Math.exp(-4*t)*Math.cos(12*t);
  if(kind==='swoop'){squash=-.19*pulse;b.rotation.x+=amp*.42*pulse}
  if(kind==='spring')squash=.46*Math.exp(-8*t)*Math.cos(t*12)-.25*pulse;
  if(kind==='balance'){squash=.36*Math.exp(-4*t)*Math.cos(11*t);b.rotation.z+=amp*.27*pulse*Math.sin(9*t)}
  if(kind==='switch'){squash=.34*pulse;b.rotation.x+=amp*.36*pulse}
  if(kind==='rescue'){squash=.49*Math.exp(-3*t)*Math.cos(12*t);b.position.y+=amp*.51*pulse}
  if(kind==='rebound')squash=.49*Math.exp(-5*t)*Math.cos(9*t)-.16*pulse;
  if(kind==='bonk'){squash=.45*Math.exp(-3*t)*Math.cos(11*t);b.rotation.x-=amp*.55*pulse}
  if(kind==='cheer'){
    const hop=Math.abs(Math.sin(t*3*Math.PI));
    squash=.22*Math.cos(t*6*Math.PI)*pulse;b.position.y+=amp*.44*hop;
  }
  if(kind==='squeeze'){
    squash=.54*Math.min(1,t*4);b.rotation.x+=amp*.21;
  }
  if(kind==='trolley'){
    squash=.14+.075*Math.sin(t*64);b.rotation.z+=amp*.12*Math.sin(t*35);
  }
  if(kind==='vaultHop'){
    squash=.3*Math.cos(t*2*Math.PI);b.rotation.x+=amp*.35*Math.sin(t*2*Math.PI);
  }
  if(kind==='unfold')squash=.51*Math.exp(-4*t)*Math.cos(13*t);
  if(kind==='stumble'){
    squash=.39*Math.cos(14*t)*Math.exp(-3*t);b.rotation.z+=amp*.52*pulse*Math.sin(10*t);
  }
  if(kind==='slam'){squash=-.16;b.rotation.x+=amp*.25}
  if(kind==='impact')squash=.42*Math.exp(-4*t)*Math.cos(10*t);
  if(kind==='climb'){squash=.13*Math.sin(6*Math.PI*t);b.rotation.x+=amp*.28*pulse}
  if(kind==='pickup'){squash=.28*pulse;b.rotation.x+=amp*.6*pulse}
  if(kind==='throw')b.rotation.x+=amp*.48*Math.sin(t*Math.PI*2);
  if(squash){
    const h=clamp(height-amp*squash,.38,1.4),w=1/Math.sqrt(h);
    b.scale.set(w,h,w);
  }
  b.position.x=b.position.z=0;
  if(spin){
    const offset=.76*b.scale.y;
    b.position.y+=offset*(1-Math.cos(spin))+.12*pulse;
    const drift=offset*Math.sin(spin);
    b.position.x=-drift*Math.sin(b.rotation.y);
    b.position.z=-drift*Math.cos(b.rotation.y);
    b.rotation.x+=spin;
  }
  if(kind==='ram'||kind==='push'||kind==='climb'||kind==='throw'||kind==='roll'||kind==='slide'||kind==='pickup')
    b.rotation.y+=Math.atan2(Math.sin(action.yaw-b.rotation.y),Math.cos(action.yaw-b.rotation.y))*(1-Math.exp(-dt*17));
  for(const {joint,side} of m.arms){
    if(d.carry||kind==='pickup'||kind==='throw'){
      joint.rotation.x=-2.52+(kind==='throw'?1.25*t:kind==='pickup'?1.35*(1-t):0);
      joint.rotation.z=-side*.22;
    }else if(kind==='trolley'||kind==='squeeze'){
      joint.rotation.x=-1.25+amp*.13*Math.sin(t*64);joint.rotation.z=side*.28;
    }else if(kind==='vaultHop'||kind==='stumble'||kind==='unfold'){
      joint.rotation.z=side*(.4+amp*pulse*(1.68+.35*Math.sin(13*t+side)));
      joint.rotation.x=-.45*pulse;
    }else if(kind==='glide'||kind==='flap'||kind==='swoop'){
      joint.rotation.z=side*(1.47+amp*(kind==='flap'?.76*Math.sin(2*Math.PI*t):.12*pulse));
      joint.rotation.x=-.26;
    }else if(kind==='ram'||kind==='push'){
      joint.rotation.x=-1.7*pulse;
      joint.rotation.z=side*(.32+amp*.41*Math.sin(t*2*Math.PI));
    }else if(kind==='cuddle'||kind==='nest'){
      joint.rotation.x=-1.55*pulse;joint.rotation.z=-side*.23*pulse;
    }else if(kind==='balance'||kind==='spring'||kind==='switch'||kind==='rescue'){
      joint.rotation.z=side*(.36+amp*pulse*(kind==='switch'?.53:1.54+.35*Math.sin(12*t+side)));
      joint.rotation.x-=amp*pulse*(kind==='switch'?1.4:.42);
    }else if(kind==='cheer'||kind==='rebound'||kind==='bonk'){
      joint.rotation.z=side*(.36+amp*pulse*(kind==='cheer'?2.24+.32*Math.sin(t*18):1.62));
    }else if(kind==='climb'){
      joint.rotation.x=-2+side*Math.sin(6*Math.PI*t)*.88;
      joint.rotation.z=side*.38;
    }else if(kind==='slam'||spin)joint.rotation.z=side*(kind==='slam'?2.25:.18);
  }
  if(kind==='climb')for(const foot of m.feet)foot.position.y+=.25*(1+foot.userData.foot*Math.sin(6*Math.PI*t));
  for(const {joint,side} of m.ears){
    joint.rotation.x-=amp*(squash*.9+(spin?.65*pulse:0));
    joint.rotation.z-=amp*side*Math.max(0,squash)*1.1;
  }
  if(d.tag)d.tag.position.y=2.65+(height-1)*1.8+b.position.y;
}
