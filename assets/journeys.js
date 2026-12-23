// The outdoor player stays on the approach until the last checkpoint is earned.
let crossing=null;
const routeCount=i=>estate.crossings?.[i]||0;
const routeOpen=i=>i>=0&&routeCount(i)===atlasRoads.trails[i].length;
const linked=zone=>atlasRoads.connected(zoneNow(),zone,estate.crossings);
const stageId=kind=>crossing?kind+':'+crossing.index:kind;
const trailHud=document.createElement('div');
trailHud.id='trail-hud';trailHud.hidden=true;$('wstage').append(trailHud);
function trailInfo(){
  return {to:crossing?.to,progress:estate.crossings||[],outposts:estate.outposts||[],events:atlasRoads.events};
}
function routePanel(){
  const z=zoneNow();
  return '<div class="route-list"><strong>Bridge trails · '+atlasRoads.trails.filter((_,i)=>routeOpen(i)).length+'/13 open</strong>'+
    atlasRoads.roads.map(([,,,,a,b],i)=>{
      if(z!==a&&z!==b)return '';
      const target=z===a?b:a,n=routeCount(i),steps=atlasRoads.trails[i];
      const partner=LB.p.find(p=>steps.some(k=>p.scene===k+':'+i));
      const at=partner?steps.indexOf(partner.scene.split(':')[0]):-1;
      const replay=at>=0&&at<=n?at:0;
      const extra=n>0?'<button class="replay" onclick="replayBridge('+target+','+i+','+replay+')">'+(partner&&at<=n?'Join friend · '+atlasRoads.events[steps[at]]:'Replay from start')+'</button>':'';
      return '<button onclick="guideTo('+target+')">'+regionName(target)+' · '+(routeOpen(i)?'Open':n+'/'+steps.length)+
        '<small>'+steps.map((k,j)=>(j<n?'✓ ':'')+atlasRoads.events[k]).join(' → ')+'</small></button>'+extra;
    }).join('')+(z>=0?'<small>Outer promenade · '+countLights(estate.outposts?.[z]||0)+'/4 stars. Find one in each corner.</small>':'')+'</div>';
}
function replayBridge(target,index,n){
  guideTo(target);
  if(roadPlan?.zone===target)roadPlan.replay={index,n};
}
function travelCity(z,restart=false){
  if(z!==zoneNow()&&!linked(z))return guideTo(z);
  if(z===-1){endTrip();closeModal();return}
  startTrip(z,restart);
}
function bridgeEntry(point){
  const from=zoneNow(),to=atlasRoads.region(point.x,point.y);
  if(from===to)return false;
  const index=atlasRoads.bridge(from,to);
  const replay=roadPlan?.replay?.index===index?roadPlan.replay:null;
  if(routeOpen(index)&&!replay)return false;
  const final=roadPlan?.zone;
  const body=activeBody();
  roadPlan=destination=null;WS.k={};WS.vx=WS.vy=0;
  Object.assign(rideState(),{passenger:null,share:false,ride:0});
  body.vx=body.vy=body.vz=body.z=0;body.roofRun=null;tricks.reset();
  if(index<0){
    Object.assign(body.p,{x:400,y:505});return true;
  }
  const [a,b,c,d,l]=atlasRoads.roads[index],sign=from===l?1:-1;
  const dx=Math.sign(c-a)*sign,dy=Math.sign(d-b)*sign;
  const center={x:(a+c)/2,y:(b+d)/2};
  Object.assign(body.p,atlasRoads.local(from,{x:center.x-80*dx,y:center.y-80*dy}));
  if(roofQuest)endRoofCourse();
  if(expedition){expedition.mode='tour';expedition.build=false;expedition.goal=null}
  crossing={index,from,to,final,n:replay?.n??routeCount(index),exit:{x:center.x+85*dx,y:center.y+85*dy}};
  beginStage();return true;
}
function beginStage(){
  const i=crossing.index,steps=atlasRoads.trails[i],n=crossing.n,kind=steps[n];
  crossing.kind=kind;crossing.won=false;crossing.n=n;
  ONLINE[kind]=null;
  ({dungeon:joinDungeon,sky:joinSky,arena:joinArena,rescue:joinRescue,yarn:joinYarn})[kind]();
  trailHud.hidden=false;
  trailHud.textContent=regionName(crossing.to)+' · '+(n+1)+'/'+steps.length+' · '+atlasRoads.events[kind];
  $('map').textContent='Retreat';
  toast(({dungeon:'Slam both runes, then squeeze into the mine.',arena:'Bounce on the puffs and dodge the shockwaves',sky:'Ride the cushions. Time your jump past the sweeper.',rescue:'Crosswinds! Catch at least one ring per flight',yarn:'Aim for the stars and avoid the bouncing spool'})[kind],2700);
}
function checkpoint(kind){
  if(!crossing||crossing.kind!==kind||!room?.[kind]||crossing.won)return;
  crossing.won=true;crossing.completedAt=performance.now();
  const i=crossing.index;
  estate.hollowRoutes=true;estate.crossings??=Array(13).fill(0);
  estate.crossings[i]=Math.max(routeCount(i),crossing.n+1);
  saveNow();
}
function journeyStep(){
  if(!room)return;
  if(!crossing||!crossing.won)return;
  const i=crossing.index,next=atlasRoads.trails[i][crossing.n+1];
  trailHud.textContent=next?'Stage complete · '+(crossing.n+1)+'/'+atlasRoads.trails[i].length:'Bridge open · '+regionName(crossing.to);
  setFindAction(next?'Continue · '+atlasRoads.events[next]:'Enter '+regionName(crossing.to),continueJourney);
}
function continueJourney(){
  if(!crossing?.won)return;
  const trip=crossing;
  leaveHouse();
  if(++trip.n<atlasRoads.trails[trip.index].length){crossing=trip;beginStage();return}
  personalLights|=1<<trip.index;
  relocate(trip.exit,{ride:0});saveNow();snd('chime');
  if(trip.final!==undefined)guideTo(trip.final);
  else toast(regionName(trip.to)+' · Bridge unlocked');
}
function outskirts(t){
  const z=t.zone;
  if(roadPlan||roofQuest||t.mode==='race'||t.mode==='chase'||t.passenger)return;
  const i=atlasRoads.outposts.findIndex(q=>nearby(t.p,q,36));
  if(i<0||estate.outposts?.[z]>>i&1)return;
  estate.outposts??=Array(9).fill(0);
  estate.outposts[z]|=1<<i;
  const complete=estate.outposts[z]===15;
  coins+=complete?80:15;
  if(complete)estate.cargo[2]=Math.min(999999,estate.cargo[2]+4);
  if(!t.ride&&!t.roofRun?.active){t.vz=9;tricks.start('spring',.72)}
  toast(complete?'Promenade complete · +80 coins · +4 crystals':'Promenade star · '+countLights(estate.outposts[z])+'/4 · +15 coins');
  renderTop();saveNow();snd('sparkle');
}
