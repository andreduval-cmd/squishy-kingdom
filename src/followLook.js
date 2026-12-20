const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const blend=(rate,dt)=>1-Math.exp(-rate*dt);
export const headingDelta=(target,current)=>Math.atan2(Math.sin(target-current),Math.cos(target-current));

// Keep movement aligned to the rendered view, even while a gesture is settling.
export class FollowLook {
  constructor(){this.reset()}
  reset(first=false){
    this.yaw=this.goal=0;
    this.pitch=this.tilt=first?.31:.78;
    this.manual=0;
  }
  drag(dx,dy,first=false){
    this.goal-=dx*(first?.0055:.0045);
    this.tilt=first?clamp(this.tilt+dy*.0035,-.45,1.35):clamp(this.tilt-dy*.003,.38,1.22);
    this.manual=1.1;
  }
  update(dt,turn,autoHeading,reduced){
    this.manual=Math.max(0,this.manual-dt);
    if(turn){this.manual=1.1;this.goal+=turn*dt*2.25}
    const auto=autoHeading!=null&&!this.manual&&!reduced;
    if(auto)this.goal=this.yaw+headingDelta(autoHeading,this.yaw);
    const limit=dt*(auto?2.5:7);
    const weight=blend(auto?4:reduced?30:15,dt);
    this.yaw+=clamp((this.goal-this.yaw)*weight,-limit,limit);
    this.pitch+=(this.tilt-this.pitch)*blend(13,dt);
  }
}
