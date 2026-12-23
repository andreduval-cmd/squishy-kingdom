// Per-player finds are packed in the estate save. Only the hatch is shared.
const finds=[
  ['🧰','Treasure chest','Open chest',45,[2,2,1],180],
  ['🌱','Cotton patch','Harvest cotton',5,[0,4,0],60],
  ['⛏','Buried crystals','Dig for crystals',10,[0,0,2],90],
  ['📦','Cracked crate','Jump, then slam',15,[6,0,0],120],
  ['🍬','Sugar rush','Take sugar rush',0,[0,0,0],60],
  ['🪶','Cloud spring','Take cloud spring',0,[0,0,0],60],
  ['💎','Vault chest','Open vault chest',100,[4,4,5],300]
];
const treasureButton=document.createElement('button');
treasureButton.id='treasure-trail';treasureButton.textContent='✦ Treasure';
treasureButton.onclick=treasureGuide;$('wstage').append(treasureButton);
let treasurePower=null,treasureBurst=null;
const findSlot=(i,zone=zoneNow())=>(zone+1)*7+i;
const readyIn=(i,zone=zoneNow())=>Math.max(0,Math.ceil(((estate.finds?.[findSlot(i,zone)]||0)-Date.now())/1000));
const passageOpen=()=>ONLINE.connected?(ONLINE.hatches?.[zoneNow()]||0)>Date.now()+(ONLINE.clockOffset||0):readyIn(3)>0;
function exploring(){
  return !room&&!roofQuest&&!BT.on&&!rideState().passenger&&!['race','chase'].includes(expedition?.mode);
}
function hasBoost(i){
  return treasurePower?.id===i&&treasurePower.until>Date.now()&&exploring()&&!rideState().ride;
}
function treasureHud(){
  treasureButton.hidden=!exploring();
  const power=treasurePower;
  const label=power&&hasBoost(power.id)?finds[power.id][1]+' · '+Math.ceil((power.until-Date.now())/1000)+'s':'✦ Treasure';
  if(treasureButton.textContent!==label)treasureButton.textContent=label;
  treasureButton.classList.toggle('powered',label!=='✦ Treasure');
}
function treasureGuide(){
  if(!exploring()||busy&&!$('ov').classList.contains('on'))return;
  busy=true;WS.k={};destination=roadPlan=null;
  modal(`<h2>Treasure trail</h2><p>${regionName(zoneNow())} · Choose a spot to walk there.</p>
    <button id="dungeon-open" class="x-btn" onclick="dungeonGuide()">Moonstone Hollow · Descend</button>
    <small>Practice activities · Cross bridges to open city routes</small>
    <div class="play-pair"><button id="arena-open" class="x-btn" onclick="arenaGuide()">Pillow Rumble</button>
    <button id="sky-open" class="x-btn" onclick="skyGuide()">Sky Stitch</button>
    <button id="rescue-open" class="x-btn" onclick="rescueGuide()">Cloud Rescue</button>
    <button id="yarn-open" class="x-btn" onclick="yarnGuide()">Yarn Rally</button></div>
    <div class="find-grid">${finds.slice(0,6).map(([icon,name],i)=>{
      const wait=readyIn(i),open=i===3&&passageOpen();
      const detail=['Coins and supplies','Fabric for building','Crystals for upgrades','Slam to reveal a passage','Faster steps · 30s','Higher jumps · 30s'][i];
      return `<button data-find="${i}" onclick="guideFind(${i})"><span>${icon}</span>${open?'Hidden passage':name}<small>${open?'Enter the crystal vault':wait&&i!==3?'Returns in '+wait+'s':detail}</small></button>`;
    }).join('')}</div>
    <p>Beside a cracked crate, jump and swipe down on Jump to slam. Friends can follow you inside. Each player keeps their own finds.</p>
    <p>Backpack · ${supplies(estate.cargo)}</p><button class="x-btn" onclick="closeModal()">Back to exploring</button>`);
}
function guideFind(i){
  const zone=zoneNow(),[x,y]=atlasRoads.finds(zone)[i];
  const path=roadPath(here(),atlasRoads.global(zone,{x:x-14,y:y+21}))||roadPath(here(),atlasRoads.global(zone,{x,y:y+21}));
  if(!path)return toast('Walk back to the main road and try again.');
  closeModal();WS.k={};destination=null;
  Object.assign(rideState(),{ride:0,share:false});
  if(expedition)expedition.build=false;
  roadPlan={path,zone,find:i,last:Infinity,stall:0};
}
function awardFind(i){
  if(readyIn(i))return;
  const [,name,,money,loot,delay]=finds[i];
  estate.finds??=Array(70).fill(0);
  estate.finds[findSlot(i)]=Date.now()+delay*1000;
  coins+=money;
  loot.forEach((n,k)=>estate.cargo[k]=Math.min(999999,estate.cargo[k]+n));
  const text=loot.flatMap((n,k)=>n?['+'+n+' '+supplyNames[k]]:[]);
  if(money)text.unshift('+'+money+' coins');
  if(i===4||i===5){
    treasurePower={id:i,until:Date.now()+30000};
    text.push(i===4?'Faster steps for 30 seconds':'Higher jumps for 30 seconds');
  }
  if(i===3)text.push('Passage revealed!');
  toast(text.join(' · ')||name,2600);
  treasureBurst={i,zone:zoneNow(),at:performance.now()};
  renderTop();saveNow();snd(i===6?'fanfare':'sparkle');
}
function treasureSlam(){
  if(!exploring()||rideState().ride||activeBody().z>10)return;
  if(nearby(activeBody().p,atlasRoads.finds(zoneNow())[3],64)){
    if(passageOpen())return;
    if(!readyIn(3))awardFind(3);
    else toast('Passage opening…');
  }
}
function setFindAction(n,go){
  WS.near={n,go};$('wgo').disabled=false;
  if($('wgo').textContent!==n)$('wgo').textContent=n;
}
function treasureStep(){
  if(room?.dungeon)return dungeonStep(room);
  if(room?.yarn)return yarnStep(room);
  if(room?.sky)return skyStep(room);
  if(room?.arena)return arenaStep(room);
  if(room?.vault)return vaultStep(room);
  if(!exploring()||busy||roadPlan||rideState().ride||airborne()||activeBody().roofRun?.active)return;
  const p=activeBody().p,sites=atlasRoads.finds(zoneNow());
  const i=sites.findIndex(q=>nearby(p,q,44));
  if(i<0)return;
  if(i===3){
    if(passageOpen())return setFindAction('Enter hidden passage',enterVault);
    return setFindAction('Jump, then Slam',()=>{
      runControl.reset();$('wstage').querySelector('[data-jump]').click();
      toast('Swipe down on Jump or press R before landing!');
    });
  }
  if(readyIn(i))return;
  setFindAction(finds[i][2],()=>{
    if(!exploring()||!nearby(activeBody().p,sites[i],44)||readyIn(i))return;
    if(i!==3)tricks.start('pickup',.42);
    awardFind(i);
  });
}
function enterVault(){
  if(!exploring()||!passageOpen()||!nearby(activeBody().p,atlasRoads.finds(zoneNow())[3],44))return;
  const zone=zoneNow(),flip=(zone+1)%2;
  room={vault:true,id:'vault'+(zone+1),zone,kind:4,b:{c:'#4a396b'},frame:0,
    p:{x:88,y:500,ph:0},score:0,orderGems:[],drums:[],
    sparks:[[206,flip?430:568],[403,500],[580,flip?566:433],[696,500]]};
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;
  $('world').classList.add('indoors','vault');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  vaultStep(room);snd('boing');
}
function vaultGuide(){
  busy=true;WS.k={};
  modal('<h2>Crystal vault</h2><p>Collect the three glowing stars. Jump through the floating middle star. Open the chest at the far end for coins and building supplies.</p><button class="x-btn" onclick="closeModal()">Continue</button>');
}
function vaultStep(r){
  const target=r.sparks[r.score];
  if(r.score<3&&nearby(r.p,target,29)&&(r.score!==1||r.z>24)){
    r.score++;r.moveTo=null;snd('coin');
  }
  const i=r.score,q=r.sparks[i],near=nearby(r.p,q,34);
  const text=i===3&&readyIn(6)?'Vault refills in '+readyIn(6)+'s':'Crystal vault · '+i+'/3 stars';
  if($('mission').textContent!==text)$('mission').textContent=text;
  if(i===3&&readyIn(6))return setFindAction('Return outside',leaveHouse);
  if(i===3&&near)return setFindAction('Open vault chest',()=>{if(room===r&&nearby(r.p,q,34))awardFind(6)});
  if(i===1&&nearby(r.p,q,29))return setFindAction('Jump for the star',()=>$('wstage').querySelector('[data-jump]').click());
  setFindAction(i===3?'Walk to chest':'Follow the glow',()=>{r.moveTo={x:q[0],y:q[1]};WS.k={};destination=null});
}
function treasureView(){
  if(room?.vault)return {vault:true,zone:room.zone,points:room.sparks,score:room.score,opened:!!readyIn(6),burst:treasureBurst};
  if(room)return null;
  return {zone:zoneNow(),points:atlasRoads.finds(zoneNow()),spent:finds.map((_,i)=>readyIn(i)>0),
    open:passageOpen(),power:hasBoost(4)?4:hasBoost(5)?5:0,burst:treasureBurst};
}
function drawTreasure2D(c){
  const v=treasureView();if(!v)return;
  c.save();c.font='25px sans-serif';c.textAlign='center';
  v.points.forEach(([x,y],i)=>{
    if(v.vault){if(i>=v.score)c.fillText(i===3?'🧰':'⭐',x,y)}
    else if(i===3||!v.spent[i])c.fillText(i===3&&v.open?'🌀':finds[i][0],x,y);
  });
  c.restore();
}
