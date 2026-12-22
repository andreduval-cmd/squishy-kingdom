// Coordinates and speeds here are in scene metres and seconds.
export class RoofRun {
  constructor(roofs,boing=()=>{},reduced=false){
    this.reduced=reduced;
    this.roofs=roofs;
    this.boing=boing;
    this.height=this.speed=this.pause=0;
    this.hits=new Map();
  }
  at(x,z,pad=0){
    return this.roofs.find(r=>Math.abs(x-r.x)<r.w+pad&&Math.abs(z-r.z)<r.d+pad);
  }
  jump(x,z){
    if(this.active&&!this.rest)return false;
    if(!this.at(x,z,4.4))return false;
    this.speed=this.rest?19:18.7;
    this.rest=null;
    this.active=true;
    return true;
  }
  canEnter(id){
    const roof=this.roofs.find(r=>r.id===id);
    return !!roof&&this.active&&(this.height>=roof.h||this.contact===roof||this.rest===roof);
  }
  get boost(){return this.active&&this.last&&!this.rest&&!this.pause}
  get air(){return this.rest||this.pause?0:this.height}
  step(x,z,dt){
    for(const [id,age] of this.hits){
      if(age>.65)this.hits.delete(id);else this.hits.set(id,age+dt);
    }
    if(!this.active||this.climbing)return;
    const roof=this.at(x,z);
    if(this.rest){
      if(roof===this.rest)return;
      this.rest=null;
    }
    if(this.pause>0){
      this.pause=Math.max(0,this.pause-dt);
      this.height=this.contact.h*(1-this.squash(this.contact.id));
      if(!this.pause){
        this.height=this.contact.h;
        this.contact=null;
        this.speed=19;
      }
      return;
    }
    const prev=this.height;
    this.height+=this.speed*dt-13.5*dt*dt;
    this.speed-=27*dt;
    if(roof&&prev>=roof.h&&this.height<=roof.h&&this.speed<0){
      this.height=roof.h;this.speed=0;
      if(this.last===roof){this.rest=roof;return}
      this.last=this.contact=roof;
      this.pause=.14;
      this.hits.set(roof.id,0);
      this.boing(roof.id);
    }else if(this.height<=0){
      this.speed=this.height=0;this.last=null;this.active=false;
    }
  }
  squash(id){
    if(this.reduced)return 0;
    const age=this.hits.get(id);
    if(age==null)return 0;
    return age<.14?.23*Math.sin(Math.PI*age/.14):-.105*Math.sin((age-.14)*24)*Math.exp(-7*(age-.14));
  }
}
