// Only scale the 3D back buffer. The HUD and controls stay at CSS resolution.
export const mobile=typeof window!=='undefined'&&window.frameElement?.id==='kingdom-game';
export const lowPower=mobile&&((navigator.deviceMemory||8)<=4||navigator.hardwareConcurrency<=4);
export function adaptiveResolution(renderer,ceiling){
  let last=0,elapsed=0,frames=0,fast=0;
  return (now,width,height)=>{
    const delta=now-last;last=now;
    if(delta<=0||delta>.25||document.hidden){elapsed=frames=fast=0;return}
    elapsed+=delta;frames++;
    if(elapsed<1.5)return;
    const fps=frames/elapsed,current=renderer.getPixelRatio();
    const max=Math.min(ceiling,Math.max(.75,Math.sqrt(900000/(width*height))));
    fast=fps>50?fast+1:0;
    const next=Math.min(max,Math.max(.75,current+(fps<30?-.15:fast>=2?.1:0)));
    if(Math.abs(current-next)>.02){renderer.setPixelRatio(next);fast=0}
    elapsed=frames=0;
  };
}
