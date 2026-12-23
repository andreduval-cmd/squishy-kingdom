const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const blend=(rate,dt)=>1-Math.exp(-rate*dt);
export const headingDelta=(target,current)=>Math.atan2(Math.sin(target-current),Math.cos(target-current));

// Cap even an exact reversal, then ease through the last few degrees.
export function turnBody(current,target,dt){
  const limit=dt*Math.PI*2.5;
  return current+clamp(headingDelta(target,current)*blend(15,dt),-limit,limit);
}
const preference='sqCameraSensitivity';
let sensitivity=1;
try{ sensitivity=clamp(Number(window.localStorage.getItem(preference))||1,.5,2) }catch{}
export function cameraSpeed(value){
  if(Number.isFinite(value)){
    sensitivity=clamp(value,.5,2);
    try{window.localStorage.setItem(preference,String(sensitivity))}catch{}
  }
  return sensitivity;
}

// Keep movement aligned to the rendered view, even while a gesture is settling.
export class FollowLook {
  constructor(){this.reset()}
  reset(first=false){
    this.yaw=this.goal=0;
    this.pitch=this.tilt=first?.31:.67;
    this.manual=this.centerTime=0;
    this.anchor=null;
    this.forward=true;
    this.lastHeading=null;
    this.trailing=false;
  }
  // Freeze the steering reference during a continuous push. Otherwise auto-follow
  // rotates the movement vector every frame and holding right runs in a circle.
  movementYaw(moving,free=false,forward=true){
    this.forward=forward;
    if(!moving&&!forward)this.lastHeading=null;
    if(!moving||free||this.manual)this.anchor=null;
    else this.anchor??=this.yaw;
    return this.anchor??this.yaw;
  }
  recenter(facing){
    this.goal=this.yaw+headingDelta(facing+Math.PI,this.yaw);
    this.tilt=.67;
    this.trailing=false;
    this.lastHeading=null;
    this.centerTime=1.2;
    this.manual=0;
  }
  drag(dx,dy,width,first=false){
    this.centerTime=0;
    if(!width)return;
    if(this.trailing)this.goal=this.yaw;
    this.goal-=dx*Math.PI*sensitivity/width;
    dy*=sensitivity;
    this.tilt=first?clamp(this.tilt+dy*.0035,-.45,1.35):clamp(this.tilt-dy*.003,.38,1.22);
    this.manual=.85;this.trailing=false;
  }
  // Sideways and reverse travel keep the horizon fixed. Reject transient headings
  // during a reversal until the plush actually faces into the forward half.
  follow(heading,dt){
    // Let a circling stick orbit a landmark without dragging the horizon with it.
    const rate=this.lastHeading==null?0:Math.abs(headingDelta(heading,this.lastHeading))/Math.max(.001,dt);
    this.lastHeading=heading;
    if(!this.forward||Math.cos(heading-this.yaw)<=.1)return null;
    return this.yaw+headingDelta(heading,this.yaw)/(1+rate**4);
  }
  update(dt,turn,autoHeading,reduced){
    this.manual=Math.max(0,this.manual-dt);
    if(turn){if(this.trailing)this.goal=this.yaw;this.manual=.85;this.trailing=false;this.goal+=turn*dt*2.25}
    this.centerTime=Math.max(0,this.centerTime-dt);
    const auto=!this.centerTime&&autoHeading!=null&&!this.manual&&!reduced;
    if(auto){
      this.goal=this.yaw+headingDelta(autoHeading,this.yaw);
      this.trailing=true;
    }
    else if(this.trailing)this.goal=this.yaw;
    if(Math.abs(this.goal-this.yaw)<.001)this.trailing=false;
    const limit=dt*(this.trailing?3.6:7);
    const weight=blend(reduced?12:5.5,dt);
    this.yaw+=clamp((this.goal-this.yaw)*weight,-limit,limit);
    this.pitch+=(this.tilt-this.pitch)*weight;
  }
}
