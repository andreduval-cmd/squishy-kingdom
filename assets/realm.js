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
function mapFriends(){
  const ids=new Set(ONLINE.friends.data?.friendIds);
  return LB.p.filter(u=>u.scene==='world'&&ids.has(u.id));
}
function worldChart(){
  const p=here();
  return `<svg class="realmChart" viewBox="-80 -110 4350 3150" role="img" aria-label="Connected kingdom. Blue marks your player. Purple marks friends.">
  <rect data-district="-1" x="0" y="0" width="1160" height="1100" rx="140" fill="#9cdb9b"/>
  <ellipse cx="330" cy="1392" rx="180" ry="90" fill="#ffdf99"/>
  ${atlasRoads.origins.map(([x,y],i)=>`<rect data-district="${i}" x="${x}" y="${y}" width="800" height="800" rx="110" fill="${parks[i][3]}"/>`).join('')}
  <g stroke="#fff3b7" stroke-width="85" stroke-linecap="round"><path d="M400 505H990"/>
    ${atlasRoads.roads.map(([a,b,c,d])=>`<path d="M${a} ${b}L${c} ${d}"/>`).join('')}</g>
  ${atlasRoads.roads.map(([a,b,c,d],i)=>`<circle cx="${(a+c)/2}" cy="${(b+d)/2}" r="58" fill="${routeOpen(i)?'#12866e':routeCount(i)?'#fbb73e':'#733ba3'}" stroke="#fff" stroke-width="18"/>`).join('')}
  <text x="560" y="193">Kingdom</text><text x="350" y="1640">Shell Island</text>
  ${atlasRoads.origins.map(([x,y],i)=>`<text x="${x+400}" y="${y+248}">${['City','Candy','Mochi','Bay','Galaxy','Forest','Clock','Cloud','Oasis'][i]}</text>`).join('')}
  ${mapFriends().map((u,i)=>`<circle class="gps-peer" data-peer="${i}" cx="${u.tx}" cy="${u.ty}" r="96" fill="#a137be" stroke="white" stroke-width="18"/>`).join('')}
  <g class="map-you" pointer-events="none" data-x="${p.x}" data-y="${p.y}" transform="translate(${p.x} ${p.y})" aria-label="Your current position">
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
    <section id="gps-picker"></section>
    <div class="journey-overview">${worldChart()}${routePanel()}</div>
    <p class="tripLevel">Level ${parkLevel()} · ${xp} XP · ${starsWon}/6 stars · ${passport[1].toString(2).replace(/0/g,'').length}/${parks.length} stamps</p>
    ${exploring()?'<button class="x-btn" onclick="treasureGuide()">Treasure and practice</button>':''}
    <p class="routeCaption">Indoor adventures · ${indoorWins.toString(2).replace(/0/g,'').length} / 36</p>
    <progress max="100" value="${xp%100}" aria-label="Progress to next level"></progress>

    <p class="routeCaption"><b>${ONLINE.connected?'Room':'Your'} lanterns · ${countLights(lights())}/${atlasRoads.roads.length}</b> · Cross bridges to light them.<br>Blue is you · Purple is a friend in this room. Gold stars on the minimap mark quests.<br>Purple bridges need a challenge. Gold marks a checkpoint and green means open. Choose a destination to walk there. Steer or tap the ground to take over.</p>
    <div class="parkActions">${[-1,...parks.keys()].map(i=>`<button onclick="guideTo(${i})">${i===zoneNow()?'◆ ':''}${regionName(i)}</button>`).join('')}
    <button onclick="closeModal()">Continue</button></div>
    <div class="parkActions">${rides.map((r,i)=>`<button aria-pressed="${s.ride===i}" onclick="worldRide(${i})">${r}</button>`).join('')}
    ${ONLINE.code&&s.ride?`<button onclick="rideState().share=!rideState().share;worldGuide()">Sharing · ${s.share?'On':'Off'}</button>`:''}
    ${friends.map(u=>`<button onclick="rideState().ride=0;rideState().passenger='${u.id}';closeModal()">Ride with friend</button>`).join('')}</div>
    <p>Stars, shards, league promotions, wins, puzzles and travel rewards all count toward your level.</p>
    <button class="x-btn ghost" onclick="closeModal()">Done</button>`);
  $('gps-picker').peers=mapFriends();
  gpsPicker(zoneNow());
  for(const tile of document.querySelectorAll('#modal [data-district]'))tile.onclick=()=>{
    gpsPicker(+tile.dataset.district);
    $('gps-picker').querySelector('details').open=true;
    $('modal').scrollTop=0;
  };
}
function worldRide(i){
  if(BT.on)return toast('Dock your boat first.');
  Object.assign(rideState(),{ride:i,share:false,passenger:null});passport[2]=i;
  closeModal();snd('boing');saveSoon();
}
// Search the same walkable surface as manual movement. Diagonal shortcuts
// are only taken when both adjacent cells are clear.
function roadPath(from,to,tolerance=0){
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
    if(i===goal||(tolerance&&Math.hypot(p.x-to.x,p.y-to.y)<=tolerance)){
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
  stopGPS();closeModal();destination=null;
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
// The HUD follows local map coordinates. The travel sheet keeps the kingdom chart.
const liveAtlas=document.createElement('button');
liveAtlas.id='live-atlas';liveAtlas.type='button';liveAtlas.hidden=true;
liveAtlas.innerHTML='<div class="live-atlas-chart"><svg class="streetMap" aria-hidden="true"><g class="streets"></g><polyline class="gps-line" fill="none" stroke="#007881" stroke-linejoin="round" stroke-linecap="round" stroke-width="18"/><g class="pins"></g><g class="map-you"><circle r="60" fill="#277afb" opacity=".2"/><circle r="38" fill="#1758db" stroke="#fff" stroke-width="10"/><path d="M0-26 20 20 0 11-20 20Z" fill="white"/></g></svg></div><small></small>';
$('wstage').append(liveAtlas);liveAtlas.onclick=worldGuide;

function neighborhood(zone){
  const city=zone>=0,[ox,oy]=atlasRoads.origin(zone);
  const plots=city?regionModel(zone).lots.map(([x,y,n],i)=>({n,x:x-66,y:y-46,w:132,h:92,c:i%2?'#c3a4fa':parks[zone][4]})):BLD;
  const land=city?parks[zone][3]:'#a6dda3';
  const streets=city?'M185 98V699 M615 98V699 M185 185H615 M185 615H615 M185 390H615 M400 185V615':'M400 0V1100 M0 505H1040 M150 370V655 M665 370V660 M400 1040H560V1100';
  const bridges=atlasRoads.roads.filter(r=>r.slice(4).includes(zone)).map(([x,y,a,b])=>'M'+(x-ox)+' '+(y-oy)+'L'+(a-ox)+' '+(b-oy)).join(' ');
  let art='<rect width="'+(city?800:WMW)+'" height="'+(city?800:SEA)+'" rx="56" fill="'+land+'" stroke="#fff2b4" stroke-width="23"/>';
  if(!city){
    art+='<ellipse cx="'+ISL.x+'" cy="'+ISL.y+'" rx="'+ISL.rx+'" ry="'+ISL.ry+'" fill="#ffdf94" stroke="#fff3be" stroke-width="14"/><rect x="540" y="1062" width="40" height="124" fill="#be885e"/>';
    art+=HEDGE.map(h=>'<rect x="'+h.x+'" y="'+h.y+'" width="'+h.w+'" height="'+h.h+'" rx="6" fill="#468c72"/>').join('');
  }else art+='<rect x="43" y="45" width="714" height="714" rx="75" fill="#ffffee" opacity=".19"/>';
  art+='<path d="'+streets+' '+bridges+'" stroke="#fff0c5" stroke-width="51" fill="none" stroke-linejoin="round" stroke-linecap="round"/>';
  art+='<path d="'+bridges+'" fill="none" stroke="#bb855e" stroke-width="30" stroke-dasharray="9 7"/>';
  const trees=city?[[70,240],[75,510],[738,350],[717,550],[285,285],[510,510],[307,722],[480,75]]:TREES;
  art+=trees.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="19" stroke="#479979" stroke-width="6" fill="#77c996"/>').join('');
  art+=plots.map(({n,x,y,w,h,c,soft})=>{
    const a=w/2-9,b=Math.min(54,h/2);
    return '<g class="map-building" transform="translate('+(x+w/2)+' '+(y+h/2)+')"><title>'+n+'</title>'+
      '<rect x="'+(-a)+'" y="'+(-b+8)+'" width="'+2*a+'" height="'+2*b+'" rx="17" fill="#fff2d2" stroke="#714763" stroke-width="9"/>'+
      '<path d="M'+(-a-3)+' 5 L'+(-a+14)+' '+(-b)+' H'+(a-14)+' L'+(a+3)+' 5Z" stroke-linejoin="round" stroke="#714763" stroke-width="9" fill="'+c+'"/>'+
      (soft?'<circle cy="24" r="18" fill="#368f69"/>':'<path d="M-15 '+(b+6)+'v-20a15 15 0 0 1 30 0v20" fill="#79445e"/>')+'</g>';
  }).join('');
  return art;
}

function mapGoals(){
  if(expedition)return expedition.goal?[expedition.goal]:[];
  const goals=[],next=BLD[trail[starsWon]];
  if(next)goals.push([next.x+next.w/2,next.y+next.h/2,next.n]);
  if(QS===1){
    const p=WS.p,dist=([x,y])=>Math.hypot(x-p.x,y-p.y);
    const shard=SHD.filter((_,i)=>!(QM>>i&1)).sort((a,b)=>dist(a)-dist(b))[0];
    if(shard)goals.push([...shard,'Crystal shard']);
  }else if(QS===2&&WS.pz)goals.push([WS.pz.x,WS.pz.y,'Princess Prism']);
  else if(QS>=3&&!QK)goals.push([KDR.x+KDR.w/2,KDR.y+55,'Crystal Kingdom']);
  return goals;
}

function refreshNeighborhood(){
  liveAtlas.hidden=!!room||$('world').hidden;
  if(liveAtlas.hidden||document.hidden)return;
  const zone=zoneNow(),p=(expedition||WS).p,svg=liveAtlas.querySelector('svg');
  const city=regionName(zone),wide=zone<0?760:960,high=zone<0?432:744,scale=wide/760;
  const cx=Math.max(325,Math.min((zone<0?WMW:800)-325,p.x));
  // Keep the player inside the frame even on bridges and along the shore.
  const x=Math.min(p.x+272,Math.max(p.x-272,cx));
  const y=zone<0?p.y:Math.min(p.y+230,Math.max(p.y-230,400));
  if(liveAtlas.dataset.zone!==String(zone)){
    liveAtlas.dataset.zone=zone;
    svg.style.aspectRatio=wide+' / '+high;
    svg.querySelector('.streets').innerHTML=neighborhood(zone);
    liveAtlas.querySelector('small').textContent='You · '+city;
  }
  svg.setAttribute('viewBox',[x-wide/2,y-high/2,wide,high].join(' '));
  updateGPS(svg,zone);
  const you=svg.querySelector('.map-you');
  you.dataset.x=p.x;you.dataset.y=p.y;
  const yaw=window.Squishy3D?.ready?-Squishy3D.angle*180/Math.PI:0;
  you.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+yaw+') scale('+scale+')');
  const goals=mapGoals(),friends=mapFriends().filter(u=>u.zone===zone);
  const markers=[];
  function pin(a,b,kind){
    const dx=a-x,dy=b-y,ratio=Math.max(1,Math.abs(dx)/(wide/2-65*scale),Math.abs(dy)/(high/2-60*scale));
    let px=x+dx/ratio,py=y+dy/ratio;
    // Offset coincident pins just enough to keep the blue player arrow legible.
    if(Math.hypot(px-p.x,py-p.y)<72*scale){
      px=p.x+(kind==='friend'?67:-67)*scale;py=p.y-36*scale;
    }
    const edge=ratio>1?'<path transform="rotate('+(Math.atan2(dy,dx)*180/Math.PI)+')" d="M40 -19 61 0 40 19Z" fill="#523051"/>':'';
    const shape=kind==='friend'?'<circle r="30" fill="#9228c8" stroke="white" stroke-width="9"/><circle cy="-6" r="10" fill="white"/><path d="M-15 15Q0-6 15 15Z" fill="white"/>':
      '<path d="M0-45 14-14 46-12 21 10 29 42 0 25-29 42-21 10-46-12-14-14Z" fill="#ffcf22" stroke="#713647" stroke-width="9" stroke-linejoin="round"/>';
    markers.push('<g class="map-'+kind+'" transform="translate('+px+' '+py+') scale('+scale+')">'+edge+shape+'</g>');
  }
  for(const u of friends){
    const local=atlasRoads.local(zone,{x:u.tx,y:u.ty});
    pin(local.x,local.y,'friend');
  }
  for(const [a,b] of goals)pin(a,b,'quest');
  const markup=markers.join('');
  if(refreshNeighborhood.pins!==markup){svg.querySelector('.pins').innerHTML=markup;refreshNeighborhood.pins=markup}
  liveAtlas.ariaLabel='Open full kingdom map. You are in '+city+'. '+friends.length+' friends here.'+
    (goals.length?' Quest targets: '+goals.map(g=>g[2]).join(', '):'');
}
setInterval(refreshNeighborhood,100);

// Guidance is local to the player and independent of tap-to-walk and manual steering.
let gpsRoute=null;
function gpsBuildings(zone){
  if(zone<0)return BLD.map(b=>({name:b.n,x:b.x+b.w/2,y:b.y+(b.soft?b.h/2:b.h+27),league:b.lg}));
  return regionModel(zone).lots.map(([x,y,name])=>({name,x,y:y<400?182:615}));
}
function gpsPicker(zone){
  const box=$('gps-picker');
  box.innerHTML='<div class="gps-head"><strong>✦ GPS trail</strong><select aria-label="Choose city for buildings"></select></div><div class="gps-stops"></div>';
  const select=box.querySelector('select'),list=box.lastElementChild;
  for(const z of [-1,...parks.keys()])select.add(new Option(regionName(z),z,false,z===zone));
  select.onchange=()=>gpsPicker(+select.value);
  function choice(kind,label,click){
    const button=document.createElement('button');
    button.type='button';button.className='gps-'+kind;button.textContent=label;
    button.onclick=click;list.append(button);
    return button;
  }
  if(gpsRoute)choice('stop','× Stop · '+gpsRoute.name,()=>{stopGPS();gpsPicker(zone)});
  if(zone===zoneNow())for(const [x,y,name] of mapGoals()){
    const building=zone<0?gpsBuildings(zone).find(b=>b.name===name):null;
    choice('quest','★ '+name,()=>startGPS({kind:'quest',zone,name,x,y,...building}));
  }
  for(const [i,u] of box.peers.entries()){
    const name=u.label||'Friend';
    const go=()=>startGPS({kind:'friend',id:u.id,name});
    choice('friend','● '+name+' · '+regionName(u.zone),go);
    const dot=document.querySelector('#modal .realmChart .gps-peer[data-peer="'+i+'"]');
    if(dot)dot.onclick=go;
  }
  const buildings=gpsBuildings(zone);
  const ordered=Array.from(buildings.entries()).sort(([,a],[,b])=>Number(a.league>league)-Number(b.league>league));
  for(const [i,b] of ordered){
    const go=()=>startGPS({kind:'building',zone,...b});
    choice('building',(i+1)+' · '+b.name+(b.league>league?' 🔒':''),go);
  }
  // A zoomable district inset keeps individual doors tappable on narrow screens.
  const details=document.createElement('details');
  details.innerHTML='<summary>View '+regionName(zone)+' buildings</summary><svg viewBox="'+(zone<0?'-25 -25 1210 1150':'-25 -25 850 850')+'">'+neighborhood(zone)+'</svg>';
  details.querySelectorAll('.map-building').forEach((node,i)=>{
    node.insertAdjacentHTML('beforeend','<text y="16" font-size="54" fill="#39204f" stroke="#fff" stroke-width="10" paint-order="stroke" text-anchor="middle">'+(i+1)+'</text>');
    node.onclick=()=>startGPS({kind:'building',zone,...buildings[i]});
  });
  if(zone===zoneNow())for(const [i,[x,y]] of mapGoals().entries()){
    const svg=details.querySelector('svg');
    svg.insertAdjacentHTML('beforeend','<path class="gps-star" transform="translate('+x+' '+y+')" fill="#ffd034" stroke="#784228" stroke-width="8" d="M0-54 17-17 55-14 26 12 34 50 0 30-34 50-26 12-55-14-17-17Z"/>');
    svg.lastElementChild.onclick=()=>list.querySelectorAll('.gps-quest')[i]?.click();
  }
  box.append(details);
}
function stopGPS(message){
  gpsRoute=null;
  liveAtlas.querySelector('.gps-line').removeAttribute('points');
  liveAtlas.removeAttribute('data-guiding');
  if(message)toast(message);
}
function startGPS(target){
  if(target.league>league)return toast('Reach '+LG[target.league].n+' to open this gate.');
  if(BT.on||rideState().passenger)return toast('Dock or hop off to start a trail.');
  stopGPS();
  gpsRoute={...target,points:[],path:[]};
  closeModal();
  refreshNeighborhood();
  if(gpsRoute)toast('Follow the glow · '+target.name);
}
function updateGPS(svg,zone){
  const r=gpsRoute;
  if(!r)return;
  if(roadPlan)return stopGPS();
  const p=here(),now=performance.now();
  let goal;
  if(r.kind==='friend'){
    const friend=mapFriends().find(u=>u.id===r.id);
    if(!friend)return stopGPS('Friend is no longer outdoors in this room.');
    goal={x:friend.tx,y:friend.ty};
  }else{
    if(r.kind==='quest'&&r.zone===zone&&!mapGoals().some(g=>g[2]===r.name))
      return stopGPS('Quest target updated.');
    goal=atlasRoads.global(r.zone,r);
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  if(dist(p,goal)<(r.kind==='friend'?32:18))return stopGPS('Arrived · '+r.name);
  if(BT.on||goal.y>1100&&goal.x<1160)return stopGPS('Use the boat for sea travel.');
  // Trim visited steps. Replan only on a detour or if a moving target changes cells.
  while(r.path.length&&dist(p,r.path[0])<17)r.path.shift();
  if(!r.last||now-r.last>550&&(
    dist(goal,r.end)>22||dist(p,r.path[0]||goal)>40)){
    r.path=roadPath(p,goal,15);
    if(!r.path)return stopGPS('No walking route. Try again from the street.');
    r.last=now;r.end=goal;
  }
  r.points=[p,...r.path,goal];
  const [ox,oy]=atlasRoads.origin(zone);
  svg.querySelector('.gps-line').setAttribute('points',r.points.map(q=>(q.x-ox)+','+(q.y-oy)).join(' '));
  liveAtlas.dataset.guiding='true';
}
function drawGPS(c,zone){
  if(!gpsRoute?.points.length||room)return;
  const [x,y]=atlasRoads.origin(zone);
  c.save();c.translate(-x,-y);c.beginPath();
  for(const q of gpsRoute.points)c.lineTo(q.x,q.y);
  c.lineCap=c.lineJoin='round';c.shadowBlur=14;c.shadowColor='#00ffff';
  c.strokeStyle='#008b9f';c.lineWidth=13;c.stroke();
  c.strokeStyle='#eaffff';c.lineWidth=6;c.setLineDash([10,15]);c.lineDashOffset=-performance.now()/32;c.stroke();c.restore();
}
