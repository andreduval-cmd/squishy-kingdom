import * as T from 'three';

// Local +Z is the front of a plaque. Bake its artwork once, keeping the mesh
// parented to the shop so it compresses with the plush walls.
const plane=new T.PlaneGeometry(1,1);
export function plaque(parent,text,x,y,z,width=3.5,yaw=0,posts=false,reverse=false){
  const group=new T.Group();
  group.name='Sign · '+text;
  group.position.set(x,y,z);group.rotation.y=yaw;parent.add(group);
  group.userData.dynamic=true;
  const height=Math.min(.82,width*.24);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=Math.round(768*height/width);
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  function inset(n,color){
    c.fillStyle=color;c.beginPath();c.roundRect(n,n,w-2*n,h-2*n,h*.23);c.fill();
  }
  inset(0,'#65384a');inset(8,'#efad69');inset(16,'#fff1cd');
  c.strokeStyle='#c48261';c.lineWidth=3;c.setLineDash([9,7]);
  c.beginPath();c.roundRect(25,25,w-50,h-50,h*.12);c.stroke();
  c.font='700 '+Math.floor(h*.56)+'px Fredoka, sans-serif';
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#502946';
  c.fillText(text,w/2,h*.51,w-148);
  for(const a of [51,w-51]){
    c.fillStyle='#985458';c.beginPath();c.arc(a,h/2,10,0,Math.PI*2);c.fill();
    c.fillStyle='#ffdd75';c.beginPath();c.arc(a-2,h/2-2,6,0,Math.PI*2);c.fill();
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const face=new T.MeshBasicMaterial({map:tex,toneMapped:false,alphaTest:.45});
  for(const side of reverse?[1,-1]:[1]){
    const m=new T.Mesh(plane,face);m.scale.set(width,height,1);
    m.rotation.set(-.23*side,side<0?Math.PI:0,0,'YXZ');m.position.z=side*.115;
    group.add(m);
  }
  const wood=new T.MeshStandardMaterial({color:'#8e5051'});
  function plank(x,y,w,h,d){
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),wood);
    m.position.set(x,y,0);group.add(m);return m;
  }
  plank(0,0,width*.956,height*.9,.2).rotation.x=-.23;
  if(posts)for(const side of [-1,1])plank(side*width*.33,-y/2,.13,y,.13);
  group.userData.release=()=>{
    group.removeFromParent();tex.dispose();face.dispose();wood.dispose();
    for(const m of group.children)if(m.geometry!==plane)m.geometry.dispose();
  };
  return group;
}

// One budget for actor names, speech and distance readouts. Depth testing
// handles detailed silhouettes. Bounds suppress entire tags behind a wall,
// including walls temporarily cut away for the chase camera.
export function tagPass(){
  const ray=new T.Ray(),hit=new T.Vector3(),ndc=new T.Vector3(),eye=new T.Vector3();
  const candidates=[],walls=[];
  return {
    walls,
    begin(camera){
      candidates.length=0;walls.length=0;
      camera.updateMatrixWorld();camera.getWorldPosition(eye);
    },
    add(camera,tag,point,dist,range,width,height,enabled=true){
      if(!tag)return;
      tag.visible=false;
      if(!enabled||dist>=range){tag.material.opacity=0;return}
      ndc.copy(point).project(camera);
      if(Math.abs(ndc.x)>1||Math.abs(ndc.y)>1||Math.abs(ndc.z)>1)return;
      ray.origin.copy(eye);ray.direction.subVectors(point,eye);
      const depth=ray.direction.length();ray.direction.normalize();
      for(const bounds of walls){
        if(bounds.containsPoint(eye))continue;
        if(ray.intersectBox(bounds,hit)&&eye.distanceTo(hit)<depth-.08){tag.material.opacity=0;return}
      }
      candidates.push({tag,dist,range,width,height});
    },
    finish(dt){
      candidates.sort((a,b)=>a.dist-b.dist);
      for(const {tag,dist,range,width,height} of candidates.slice(0,3)){
        const t=dist/range,scale=1-.33*t;
        tag.visible=true;tag.scale.set(width*scale,height*scale,1);
        const alpha=1-T.MathUtils.smoothstep(t,.62,1);
        tag.material.opacity+=(alpha-tag.material.opacity)*(1-Math.exp(-12*dt));
      }
      for(let i=3;i<candidates.length;i++)candidates[i].tag.material.opacity=0;
    }
  };
}

export function distanceTag(parent){
  const c=document.createElement('canvas');c.width=192;c.height=72;
  const ctx=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false,opacity:0}));
  parent.add(tag);
  tag.userData.set=meters=>{
    const n=Math.round(meters);
    if(tag.userData.meters===n)return;
    tag.userData.meters=n;ctx.clearRect(0,0,192,72);
    ctx.fillStyle='#42254dea';ctx.beginPath();ctx.roundRect(5,2,182,68,32);ctx.fill();
    ctx.font='600 47px Fredoka, sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff5ce';ctx.fillText(n+' m',96,51);
    map.needsUpdate=true;
  };
  return tag;
}
