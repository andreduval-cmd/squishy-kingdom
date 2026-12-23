import * as T from 'three';

// A single transparent draw call for the moving trail, with a soft halo baked into each stitch.
export function makeGPS(scene,units){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),glow=c.createRadialGradient(64,64,1,64,64,64);
  glow.addColorStop(0,'#8cffff');glow.addColorStop(.45,'#04fff6bc');glow.addColorStop(1,'#00ced000');
  c.fillStyle=glow;c.fillRect(0,0,128,128);
  c.lineJoin=c.lineCap='round';c.beginPath();c.moveTo(41,73);c.lineTo(64,54);c.lineTo(87,73);
  c.strokeStyle='#00768d';c.lineWidth=22;c.stroke();c.strokeStyle='#f6ffff';c.lineWidth=12;c.stroke();
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false});
  const plane=new T.PlaneGeometry(1.32,1.32);plane.rotateX(-Math.PI/2);
  const trail=new T.InstancedMesh(plane,material,64);
  trail.frustumCulled=false;trail.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(trail);
  const marker=new T.Object3D();
  const ring=new T.Mesh(new T.RingGeometry(.68,.83,48),new T.MeshBasicMaterial({color:0x54ffec}));
  ring.rotation.x=-Math.PI/2;scene.add(ring);
  return (points,t)=>{
    trail.visible=ring.visible=false;
    if(!points?.length)return;
    let offset=21+(t*17)%23,count=0;
    for(let i=1;i<points.length&&count<64;i++){
      const a=points[i-1],b=points[i],x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y);
      if(!len)continue;
      while(offset<len&&count<64){
        marker.position.set((a.x+x*offset/len)/units,.31,(a.y+y*offset/len)/units);
        marker.rotation.y=Math.atan2(-x,-y);marker.updateMatrix();
        trail.setMatrixAt(count++,marker.matrix);offset+=23;
      }
      offset-=len;
    }
    trail.count=count;trail.visible=count>0;trail.instanceMatrix.needsUpdate=true;
    const goal=points.at(-1);
    ring.visible=true;ring.position.set(goal.x/units,.32,goal.y/units);
    ring.scale.setScalar(1+.11*Math.sin(t*4));
  };
}
