// Plush materials are shared across the kingdom. Isolate the temporarily faded
// copies per building, including plaques and trim, without changing collisions.
const states=new WeakMap();
export function fadeBuilding(group,blocked,dt){
  let state=states.get(group);
  if(!state&&!blocked)return 1;
  if(!state){
    const parts=[];
    group.traverse(mesh=>{
      if(mesh.isMesh&&mesh.material&&!Array.isArray(mesh.material))
        parts.push({mesh,original:mesh.material,shadow:mesh.castShadow});
    });
    state={parts,alpha:1};states.set(group,state);
  }
  const target=blocked?.115:1;
  if(state.alpha===1&&!blocked)return 1;
  state.alpha+=(target-state.alpha)*(1-Math.exp(-dt*(blocked?22:12)));
  if(Math.abs(target-state.alpha)<.005)state.alpha=target;
  for(const part of state.parts){
    const {mesh}=part;
    // A city can repaint a cottage while it is in the camera path.
    if(mesh.material!==part.copy&&mesh.material!==part.original){
      part.copy?.dispose();part.copy=null;part.original=mesh.material;
    }
    if(state.alpha===1){
      mesh.material=part.original;mesh.castShadow=part.shadow;
    }else{
      if(!part.copy){
        part.copy=part.original.clone();
        part.copy.transparent=true;part.copy.depthWrite=false;
        part.copy.alphaTest=0;
      }
      mesh.castShadow=false;mesh.material=part.copy;
      part.copy.opacity=part.original.opacity*state.alpha;
    }
  }
  return state.alpha;
}
export function releaseFades(group){
  for(const part of states.get(group)?.parts||[])part.copy?.dispose();
  states.delete(group);
}
