// A run lives only for the current attempt. Finished rewards use the regular save.
let roofQuest=null;
const roofButton=document.createElement('button');
roofButton.id='roof-runs';
roofButton.textContent='🪙 Roof runs';
roofButton.onclick=roofBoard;
$('wstage').append(roofButton);

function roofCourses(){
  const city=!!expedition;
  const stops=city?expedition.lots.map(([x,y,name],id)=>({id,x,y,name,h:4.7})):
    BLD.map(b=>({id:b.k,x:b.x+b.w/2,y:b.y+b.h/2,name:b.n,h:b.ti==null?4.77:3.97}));
  const route=ids=>ids.map(id=>stops.find(s=>s.id===id));
  return [
    {name:'Golden hop',stops:route(city?[1,0]:['League','Trade']),loot:[8,4,2]},
    {name:'Crystal circuit',stops:route(city?[1,0,2,3]:['Boxes','League','Trade','ASMR']),loot:[18,10,4]}
  ];
}

function roofBoard(){
  if(room||busy||DLG||A)return;
  busy=true;WS.k={};
  if(roofQuest){
    modal('<h2>'+roofQuest.name+'</h2><p>Land on the marked roofs in order. Touching the street resets your run. Release movement to settle on a roof and jump again.</p><button class="x-btn" onclick="closeModal()">Keep bouncing</button><button class="x-btn ghost" onclick="startRoofCourse('+roofQuest.index+')">Restart</button><button class="x-btn ghost" onclick="endRoofCourse();closeModal()">Leave challenge</button>');
    return;
  }
  modal('<h2>Rooftop challenges</h2><p>Jump toward the gold coin, then steer to each marked roof without touching the street. Finish at the crystal to keep your haul.</p>'+
    roofCourses().map((course,i)=>`<article class="roof-card"><strong>${course.name} · ${course.stops.length} roofs</strong>
    <p>${course.stops.map(s=>s.name).join(' → ')}</p>
    <b>🪙 ${course.stops.length*25} coins · 💎 ${course.loot[2]} crystals</b>
    <p>${course.loot[0]} timber · ${course.loot[1]} fabric</p>
    <button class="x-btn" onclick="startRoofCourse(${i})">Start ${course.name}</button></article>`).join('')+
    '<p>Start on foot at the first roof. Materials go in your backpack.</p><button class="x-btn ghost" onclick="closeModal()">Back to exploring</button>');
}
function endRoofCourse(){
  roofQuest=null;
  WS.near=null;$('wgo').disabled=true;$('wgo').textContent='Explore';
  roofButton.classList.remove('running');
  roofButton.textContent='🪙 Roof runs';
  if(expedition&&!room)tripHint();
}
function startRoofCourse(index){
  if(!window.Squishy3D?.ready||room||rideState().passenger||BT.on||expedition?.mode==='race'){
    closeModal();toast('Finish your race, dock or hop off first. Rooftop runs need 3D mode.');return;
  }
  const course=roofCourses()[index],body=expedition||WS;
  const first=course.stops[0];
  const origin=atlasRoads.origin(zoneNow());
  course.stops.forEach(s=>{s.wx=(origin[0]+s.x)/25;s.wz=(origin[1]+s.y)/25;});
  roofQuest={...course,index,zone:zoneNow(),next:0,body};
  Object.assign(body.p,{x:first.x,y:expedition?185:505});
  Object.assign(body,{vx:0,vy:0,z:0,vz:0,roofRun:null});
  Object.assign(rideState(),{ride:0,share:false});
  WS.k={};WS.near=null;destination=roadPlan=null;
  runControl.reset();
  if($('viewMode').getAttribute('aria-pressed')==='true')$('viewMode').click();
  Squishy3D.resetLook();
  roofButton.classList.add('running');
  closeModal();roofTick();
}
function roofStartHint(){
  WS.near={n:'Jump toward the coin',go:()=>$('wstage').querySelector('[data-jump]').click()};
  $('wgo').disabled=false;
  if($('wgo').textContent!==WS.near.n)$('wgo').textContent=WS.near.n;
}
function roofTick(){
  roofButton.hidden=!!room;
  const q=roofQuest;
  if(!q)return;
  if(room||q.zone!==zoneNow()||q.body!==(expedition||WS)||rideState().ride||rideState().passenger||roadPlan||BT.on){
    endRoofCourse();return;
  }
  const run=q.body.roofRun;
  if(run?.active)q.launched=true;
  if((q.launched||q.next)&&!run?.active&&!busy){
    const i=q.index;
    endRoofCourse();busy=true;WS.k={};
    modal('<h2>Back on the street</h2><p>You reached '+q.next+' of '+q.stops.length+' roofs. Finish the chain to collect your rewards.</p><button class="x-btn" onclick="startRoofCourse('+i+')">Try again</button><button class="x-btn ghost" onclick="closeModal()">Keep exploring</button>');
    return;
  }
  const target=q.stops[q.next],p=q.body.p;
  const angle=Math.atan2(target.x-p.x,p.y-target.y)+Squishy3D.angle;
  const arrow=['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(angle*4/Math.PI)%8+8)%8];
  const label=q.next+'/'+q.stops.length+' · 🪙 '+q.next*25+' · '+arrow+' '+target.name;
  if(roofButton.textContent!==label)roofButton.textContent=label;
}
function roofPickup(id){
  const q=roofQuest;
  if(!q||q.zone!==zoneNow()||q.body!==(expedition||WS)||q.stops[q.next].id!==id)return;
  q.next++;
  if(q.next<q.stops.length){
    snd('coin');
    const box=roofButton.getBoundingClientRect();
    float(box.left+box.width/2,box.bottom+36,'+25 🪙');
    return;
  }
  endRoofCourse();
  const reward=q.next*25;
  coins+=reward;
  q.loot.forEach((amount,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+amount));
  renderTop();saveNow();snd('fanfare');confetti();
  busy=true;WS.k={};
  modal(`<h2>${q.name} complete!</h2><p>🪙 +${reward} coins</p>
    <p>In your backpack<br><b>+${q.loot[0]} timber · +${q.loot[1]} fabric · +${q.loot[2]} crystals</b></p>
    <p>${q.index?'Enough for a workshop.':'Enough for a garden.'} Enter your kingdom and choose Unload backpack to build.</p>
    <button class="x-btn" onclick="enterEstateWorld()">Enter my kingdom</button>
    <button class="x-btn ghost" onclick="startRoofCourse(${q.index})">Run again</button>
    <button class="x-btn ghost" onclick="closeModal()">Keep exploring</button>`);
}
