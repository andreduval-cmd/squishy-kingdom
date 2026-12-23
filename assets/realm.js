// The outdoor world has one coordinate space. Activities use coordinates relative
// to their own origin. Rebase only the simulation, never the camera or peers.
const atlasRoads=KingdomRoutes;
const zoneNow=()=>expedition?.zone??-1;
const regionName=i=>i===-1?'Crown Plaza':parks[i][0];
const here=()=>atlasRoads.global(zoneNow(),(expedition||WS).p);
const kingdomXP=()=>passport[0]+starsWon*50+puzzles*15+wins*20+league*100+shN()*25+QK*200;
const parkLevel=()=>1+Math.floor(kingdomXP()/100);
const parked={ride:0,share:false,passenger:null};
const rideState=()=>expedition||parked;
let roadPlan=null;
function allPeers(){
  if(room)return LB.p.filter(u=>u.scene===room.id);
  const p=here();
  return LB.p.filter(u=>u.scene==='world'&&Math.hypot(u.tx-p.x,u.ty-p.y)<1600);
}
function regionModel(zone){
  return {zone,id:'park'+zone,p:{x:400,y:615,ph:0},mode:'quest',index:routeSteps[zone],
    ride:0,vx:0,vy:0,z:0,vz:0,frame:0,fort:0,cd:0,spring:0,bumps:{},
    pet:passport[5],house:passport[6],furniture:passport[7],
    lots:[[615,98,parks[zone][5]],[185,98,parks[zone][6]],[615,699,'Garage'],[185,699,'Cottage']],
    props:Array.from({length:18},(_,i)=>[i%2?230:570,220+Math.floor(i/2)*44]),
    theme:parks[zone],route:parkTasks[zone],trail:[],blocks};
}
function regionUI(){
  const outside=!room;
  $('wstage').classList.toggle('at-park',!!expedition);
  $('city').hidden=!outside;
  $('city').textContent='World · Lv '+parkLevel();
  $('tripTools').hidden=!expedition;
  $('tripArrow').hidden=true;
  $('map').textContent=room?'Exit':expedition?'Local':'Map';
  WS.near=null;$('wgo').disabled=true;$('wgo').textContent='Explore';
  mission();
}
function relocate(point,options={}){
  const old=zoneNow(),zone=atlasRoads.region(point.x,point.y),moving=options.continuous;
  const source=expedition||WS,vehicle=rideState();
  const pos=atlasRoads.local(zone,point);
  const delta=atlasRoads.origin(old),next=atlasRoads.origin(zone);
  if(moving&&destination){
    destination.x+=delta[0]-next[0];destination.y+=delta[1]-next[1];
  }
  if(!moving){destination=roadPlan=null;WS.k={};Object.assign(BT,BT0,{on:false})}
  const motion={vx:moving?source.vx||0:0,vy:moving?source.vy||0:0};
  const ride={ride:options.ride??vehicle.ride,share:!!(moving&&vehicle.share),passenger:moving?vehicle.passenger:null};
  expedition=zone===-1?null:regionModel(zone);
  const target=expedition||WS;
  Object.assign(target.p,pos,{ph:source.p.ph||0});
  Object.assign(target,motion,{roofRun:null,z:0,vz:0});
  Object.assign(rideState(),ride);
  if(expedition){
    if(roadPlan&&zone!==roadPlan.zone)expedition.mode='tour';
    if(options.restart)expedition.index=routeSteps[zone]=0;
    if(ride.passenger||(!options.restart&&passport[1]>>zone&1&&!routeSteps[zone]))expedition.mode='tour';
    if(expedition.mode==='quest')expedition.goal=expedition.route[expedition.index];
    expedition.angle=source.angle;
  }
  if(zone!==old||!moving){
    regionUI();
    if(moving){toast(regionName(zone));snd('chime');saveSoon()}
  }
}
function crossBoundary(){
  const point=here();
  if(atlasRoads.region(point.x,point.y)===zoneNow())return false;
  if(!bridgeEntry(point))relocate(point,{continuous:true});return true;
}
function followDriver(){
  const s=rideState();
  if(!s.passenger||room)return false;
  const u=LB.p.find(p=>p.id===s.passenger&&p.share&&p.scene==='world');
  if(!u){s.passenger=null;toast('Ride ended');return false}
  const point={x:u.tx+10,y:u.ty};
  if(atlasRoads.region(point.x,point.y)!==zoneNow()){
    if(bridgeEntry(point))return true;
    relocate(point,{continuous:true});
  }
  const t=expedition||WS;
  Object.assign(t.p,atlasRoads.local(zoneNow(),point));t.vx=t.vy=0;WS.mv=u.moving;
  if(expedition)expedition.z=u.lift||0;
  WS.near={n:'Hop off',go:()=>{rideState().passenger=null;WS.near=null;$('wgo').disabled=true}};
  $('wgo').disabled=false;$('wgo').textContent='Hop off';
  return true;
}
function parkOpen(zone,x,y,margin=0){
  if(x>=-30+margin&&x<=830-margin&&y>=-30+margin&&y<=830-margin){
    return !([185,615].some(u=>Math.abs(x-u)<76+margin)&&[98,699].some(v=>Math.abs(y-v)<59+margin));
  }
  const [a,b]=atlasRoads.origin(zone);
  return atlasRoads.onRoad(x+a,y+b,margin);
}
function resumeWorld(){
  const [x,y,ride]=lastPlace;
  const zone=atlasRoads.region(x,y),p=atlasRoads.local(zone,{x,y});
  const allowed=zone>=0?parkOpen(zone,p.x,p.y):
    (x>=PR&&x<=1146&&y>=PR&&y<1088&&!solids().some(r=>x+PR>r.x&&x-PR<r.x+r.w&&y+PR>r.y&&y-PR<r.y+r.h))||atlasRoads.onRoad(x,y);
  relocate(allowed?{x,y}:{x:400,y:505},{ride});
}
function journeySave(){
  const p=here();
  return [Math.round(p.x),Math.round(p.y),rideState().ride,...routeSteps,personalLights,indoorWins].join('-');
}
function worldChart(){
  const p=here();
  return `<svg class="realmChart" viewBox="-80 -110 4350 3150" role="img" aria-label="Connected kingdom. Blue marks your player. Purple marks friends.">
  <rect x="0" y="0" width="1160" height="1100" rx="140" fill="#9cdb9b"/>
  <ellipse cx="330" cy="1392" rx="180" ry="90" fill="#ffdf99"/>
  ${atlasRoads.origins.map(([x,y],i)=>`<rect x="${x}" y="${y}" width="800" height="800" rx="110" fill="${parks[i][3]}"/>`).join('')}
  <g stroke="#fff3b7" stroke-width="85" stroke-linecap="round"><path d="M400 505H990"/>
    ${atlasRoads.roads.map(([a,b,c,d])=>`<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</g>
  ${atlasRoads.roads.map(([a,b,c,d],i)=>`<circle cx="${(a+c)/2}" cy="${(b+d)/2}" r="58" fill="${routeOpen(i)?'#12866e':routeCount(i)?'#fbb73e':'#733ba3'}" stroke="#fff" stroke-width="18"/>`).join('')}
  <text x="560" y="193">Kingdom</text><text x="350" y="1640">Shell Island</text>
  ${atlasRoads.origins.map(([x,y],i)=>`<text x="${x+400}" y="${y+248}">${['City','Candy','Mochi','Bay','Galaxy','Forest','Clock','Cloud','Oasis'][i]}</text>`).join('')}
  ${LB.p.filter(u=>u.scene==='world').map(u=>`<circle cx="${u.tx}" cy="${u.ty}" r="66" fill="#a137be" stroke="white" stroke-width="18"/>`).join('')}
  <g class="map-you" data-x="${p.x}" data-y="${p.y}" transform="translate(${p.x} ${p.y})" aria-label="Your current position">
    <circle r="205" fill="#1649c4" opacity=".17"/>
    <circle r="125" fill="white" stroke="#16366d" stroke-width="12"/>
    <circle r="88" fill="#1458e0"/>
    <path d="M0 -57 L43 43 L0 23 L-43 43 Z" fill="white"/>
    <text class="map-you-label" x="${p.x>3800?-160:160}" y="260" text-anchor="${p.x>3800?'end':'start'}" fill="#123e94" stroke="#fff" stroke-width="55" paint-order="stroke" font-weight="700">YOU</text>
  </g></svg>`;
}
function worldGuide(){
  if(room||A||DLG||KG.on)return;
  busy=true;WS.k={};destination=roadPlan=null;
  const xp=kingdomXP(),s=rideState(),p=here();
  const friends=ONLINE.code?LB.p.filter(u=>u.share&&u.scene==='world'&&nearby(p,[u.tx,u.ty],80)):[];
  modal(`<h2>${regionName(zoneNow())}</h2>
    <div class="journey-overview">${worldChart()}${routePanel()}</div>
    <p class="tripLevel">Level ${parkLevel()} · ${xp} XP · ${starsWon}/6 stars · ${passport[1].toString(2).replace(/0/g,'').length}/${parks.length} stamps</p>
    ${exploring()?'<button class="x-btn" onclick="treasureGuide()">Treasure and practice</button>':''}
    <p class="routeCaption">Indoor adventures · ${indoorWins.toString(2).replace(/0/g,'').length} / 36</p>
    <progress max="100" value="${xp%100}" aria-label="Progress to next level"></progress>

    <p class="routeCaption"><b>${ONLINE.connected?'Room':'Your'} lanterns · ${countLights(lights())}/${atlasRoads.roads.length}</b> · Cross bridges to light them.<br>Blue is you · Purple is a friend<br>Purple bridges need a challenge. Gold marks a checkpoint and green means open. Choose a destination to walk there. Steer or tap the ground to take over.</p>
    <div class="parkActions">${[-1,...parks.keys()].map(i=>`<button onclick="guideTo(${i})">${i===zoneNow()?'◆ ':''}${regionName(i)}</button>`).join('')}
    <button onclick="closeModal()">Continue</button></div>
    <div class="parkActions">${rides.map((r,i)=>`<button aria-pressed="${s.ride===i}" onclick="worldRide(${i})">${r}</button>`).join('')}
    ${ONLINE.code&&s.ride?`<button onclick="rideState().share=!rideState().share;worldGuide()">Sharing · ${s.share?'On':'Off'}</button>`:''}
    ${friends.map(u=>`<button onclick="rideState().ride=0;rideState().passenger='${u.id}';closeModal()">Ride with friend</button>`).join('')}</div>
    <p>Stars, shards, league promotions, wins, puzzles and travel rewards all count toward your level.</p>
    <button class="x-btn ghost" onclick="closeModal()">Done</button>`);
}
function worldRide(i){
  if(BT.on)return toast('Dock your boat first.');
  Object.assign(rideState(),{ride:i,share:false,passenger:null});passport[2]=i;
  closeModal();snd('boing');saveSoon();
}
// Search the same walkable surface as manual movement. Diagonal shortcuts
// are only taken when both adjacent cells are clear.
function roadPath(from,to){
  const walls=solids();
  const clear=(x,y)=>{
    if(atlasRoads.onRoad(x,y,14))return true;
    const zone=atlasRoads.region(x,y);
    if(zone>=0){
      const local=atlasRoads.local(zone,{x,y});
      return parkOpen(zone,local.x,local.y,14);
    }
    return x>=PR&&x<=1146&&y>=PR&&y<=1088&&!walls.some(r=>x+PR>r.x&&x-PR<r.x+r.w&&y+PR>r.y&&y-PR<r.y+r.h);
  };
  const step=15,cols=280,rows=200,prev=new Int32Array(cols*rows).fill(-1);
  const at=(x,y)=>Math.round(y/step)*cols+Math.round(x/step);
  const xy=i=>({x:i%cols*step,y:Math.floor(i/cols)*step});
  const start=at(from.x,from.y),goal=at(to.x,to.y),queue=[start];prev[start]=start;
  for(let h=0;h<queue.length;h++){
    const i=queue[h],p=xy(i);
    if(i===goal){
      const path=[];
      for(let j=i;j!==start;j=prev[j])path.push(xy(j));
      return path.reverse();
    }
    for(const delta of [1,-1,cols,-cols,cols+1,cols-1,-cols+1,-cols-1]){
      const j=i+delta;
      if(prev[j]!==-1)continue;
      const q=xy(j);
      if(!clear(q.x,q.y)||p.x!==q.x&&p.y!==q.y&&(!clear(q.x,p.y)||!clear(p.x,q.y)))continue;
      prev[j]=i;queue.push(j);
    }
  }
  return null;
}
function guideTo(zone){
  if(BT.on||rideState().passenger)return toast('Hop off or dock first.');
  const goal=zone===-1?{x:400,y:505}:atlasRoads.global(zone,{x:400,y:615});
  const path=roadPath(here(),goal);
  if(!path)return toast('Walk to the main path first.');
  closeModal();destination=null;
  roadPlan={path,zone,last:Infinity,stall:0};
  if(expedition){expedition.mode='tour';expedition.build=false}
  toast('Following the road to '+regionName(zone));
}
function steerPath(){
  const plan=roadPlan,p=here();
  while(plan.path.length&&nearby(p,[plan.path[0].x,plan.path[0].y],12)){
    plan.path.shift();plan.last=Infinity;plan.stall=0;
  }
  if(!plan.path.length||plan.stall>55){
    if(!plan.path.length&&plan.find!=null){
      const [x,y]=atlasRoads.finds(plan.zone)[plan.find];
      const pos=activeBody().p;
      window.Squishy3D?.resetLook(Math.atan2(pos.x-x,pos.y-y));
      activeBody().vx=activeBody().vy=0;
    }
    roadPlan=null;toast(plan.path.length?'Route paused. Steer to continue.':regionName(plan.zone)+' · Arrived!');
    return [0,0];
  }
  const q=plan.path[0],x=q.x-p.x,y=q.y-p.y,r=Math.hypot(x,y);
  plan.stall=r<plan.last-.1?0:plan.stall+1;plan.last=r;
  return [x/r,y/r];
}
function drawRoads2D(c,zone){
  const [x,y]=atlasRoads.origin(zone);
  c.save();c.translate(-x,-y);
  for(const [i,[a,b]] of atlasRoads.origins.entries()){
    if(i===zone)continue;
    c.fillStyle=parks[i][3];c.fillRect(a-40,b-40,880,880);
    c.strokeStyle='#7766ae';c.lineWidth=92;c.strokeRect(a+185,b+185,430,430);
  }
  if(zone!==-1){c.fillStyle='#b7dda1';c.fillRect(0,280,1160,820)}
  for(const [a,b,d,e,l,r] of atlasRoads.roads){
    c.beginPath();c.moveTo(a,b);c.lineTo(d,e);
    c.lineWidth=105;c.strokeStyle='#674496';c.stroke();
    c.lineWidth=88;c.strokeStyle='#ffda87';c.stroke();
    c.lineWidth=6;c.strokeStyle='#fff';c.setLineDash([18,14]);c.stroke();c.setLineDash([]);
    c.fillStyle=lights()>>atlasRoads.roads.findIndex(road=>road[4]===l&&road[5]===r)&1?'#ffb400':'#755089';c.beginPath();c.arc((a+d)/2,(b+e)/2,10,0,7);c.fill();
    c.font='600 19px Fredoka';c.fillStyle='#4d235f';c.textAlign='center';
    c.fillText(regionName(zone===r?l:r),(a+d)/2,(b+e)/2-14);
  }
  c.restore();
}
function lights(){
  return ONLINE.connected?ONLINE.lanterns||0:personalLights;
}
function visitBeacon(){
  if(room)return;
  const {x,y}=here(),bit=atlasRoads.beacons(x,y);
  if(!bit||personalLights&bit)return;
  personalLights|=bit;
  parkReward(25,personalLights===8191?'All thirteen bridges lit!':'Bridge lantern lit');
}
function countLights(mask){
  return mask.toString(2).replace(/0/g,'').length;
}
// Keep the connected-city chart visible during outdoor exploration.
const liveAtlas=document.createElement('button');
liveAtlas.id='live-atlas';liveAtlas.type='button';liveAtlas.setAttribute('aria-label','Open city map and choose a travel route');
liveAtlas.innerHTML='<span>City map ↗</span><div class="live-atlas-chart"></div><small></small>';
$('wstage').append(liveAtlas);liveAtlas.onclick=worldGuide;
setInterval(()=>{
  liveAtlas.hidden=!!room||$('world').hidden;
  if(liveAtlas.hidden||document.hidden)return;
  liveAtlas.querySelector('.live-atlas-chart').innerHTML=worldChart();
  liveAtlas.querySelector('small').textContent='You · '+regionName(zoneNow());
},350);
