// A one-time grant travels with the kingdom save; opening menus never repeats it.
function estateStarter(){
 if(estate.starterClaimed)return false;
 estate.starterClaimed=true;
 if(estate.plots.some(Boolean)){estate.tutorialComplete=true;saveNow();return false;}
 estate.stock[0]=Math.min(999999,estate.stock[0]+12);estate.stock[1]=Math.min(999999,estate.stock[1]+8);saveNow();return true;
}
function estateGuide(){estate.tutorialSkipped=false;saveNow();enterEstateWorld();}
// Kingdom supplies travel inside the versioned game save, ready for cloud sync.
const estateKinds=[null,{name:'Cottage',icon:'🏡',cost:[12,8,0]},{name:'Garden',icon:'🌷',cost:[8,4,0]},{name:'Workshop',icon:'🛠️',cost:[18,10,4]},{name:'Crystal tower',icon:'💎',cost:[14,8,12]}];
const supplyNames=['Timber','Fabric','Crystals'];
const supplies=v=>v.map((n,i)=>`${supplyNames[i]} ${n}`).join(' · ');
let estatePreview=null;
function estateReward(zone){
  const workshop=estate.plots.some(x=>x===3)?2:0;
  const reward=[4+workshop,3,2];reward[zone%3]+=3;
  if(estate.contract===zone){reward.forEach((_,i)=>reward[i]+=4);estate.contract=-1;}
  reward.forEach((n,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+n));
  toast('Supplies packed! Return to a cottage to bank them.');
}
function estateAtHome(){return !room&&expedition&&Math.hypot(expedition.p.x-185,expedition.p.y-615)<100;}
function estateBank(){
  if(!estateAtHome())return toast('Visit a cottage by a city’s south road to unload.');
  if(!estate.cargo.some(Boolean))return;
  estate.cargo.forEach((n,i)=>{estate.stock[i]=Math.min(999999,estate.stock[i]+n);estate.cargo[i]=0;});estate.deliveries++;saveNow();showEstate();
}
function estateContract(zone){estate.contract=zone;saveNow();closeModal();guideTo(zone);}
function estateBuild(slot,kind){
  if(!estateAtHome())return toast('Return to a cottage to build.');
  if(!Number.isInteger(slot)||slot<0||slot>5||!estateKinds[kind])return;
  const old=estate.plots[slot],level=estate.levels[slot];if(old&&old!==kind||level>=3)return;
  const price=estateKinds[kind].cost.map(n=>n*(level+1));if(price.some((n,i)=>estate.stock[i]<n))return toast('Gather more supplies on adventures.');
  price.forEach((n,i)=>estate.stock[i]-=n);estate.plots[slot]=kind;estate.levels[slot]++;if(!old&&kind===1)estate.tutorialComplete=true;saveNow();showEstate();
}
function estateReturn(){
  if(BT.on||rideState().passenger)return toast('Hop off or dock first.');
  const zone=zoneNow()>=0?zoneNow():0,goal=atlasRoads.global(zone,{x:185,y:615}),path=roadPath(here(),goal);
  if(!path)return toast('Walk to the main road first.');
  closeModal();destination=null;roadPlan={path,zone,last:Infinity,stall:0};
  if(expedition){expedition.mode='tour';expedition.build=false;}
}
function showEstate(){
  if(A||DLG||KG.on||rolling)return;estateStarter();busy=true;WS.k={};roadPlan=null;destination=null;
  kingdomButton.textContent=estate.plots.some(Boolean)?'My kingdom':'Build first cottage';
  const atHome=estateAtHome();
  modal(`<button class="x-btn ghost" onclick="closeModal()">Back to exploring</button><h2>My kingdom</h2>${!estate.tutorialComplete?'<div class="estate-starter"><strong>Your first cottage · 1 of 3</strong><p>Your starter gift of 12 timber and 8 fabric is already in the storehouse. Enter your kingdom to build your first cottage.</p><button class="x-btn" onclick="estateGuide()">'+(estate.tutorialSkipped?'Resume building guide':'Start building guide')+'</button></div>':''}<button class="x-btn" onclick="enterEstateWorld()">Enter my kingdom · Walk and build</button><p>Adventure out. Bring supplies home. Build something yours.</p>
    <div class="estate-view"><canvas id="estate-preview" aria-label="Your six kingdom plots"></canvas></div>
    <p><b>Storehouse</b> · ${supplies(estate.stock)}<br><b>Backpack</b> · ${supplies(estate.cargo)}</p>
    <button class="x-btn" onclick="estateBank()" ${!atHome||!estate.cargo.some(Boolean)?'disabled':''}>Unload backpack</button>
    ${!atHome?'<p>Build and unload at a cottage beside any city’s south road.</p><button class="x-btn ghost" onclick="estateReturn()">Follow the road home</button>':''}
    <div class="estate-plots">${estate.plots.map((kind,i)=>`<article><h3>Plot ${i+1} · ${kind?estateKinds[kind].name:'Open land'}</h3>${kind?`<p>Level ${estate.levels[i]} / 3</p><button onclick="estateBuild(${i},${kind})" ${!atHome||estate.levels[i]>=3?'disabled':''}>${estate.levels[i]>=3?'Fully upgraded':'Upgrade · '+supplies(estateKinds[kind].cost.map(n=>n*(estate.levels[i]+1)))}</button>`:estateKinds.slice(1).map((item,j)=>`<button onclick="estateBuild(${i},${j+1})" ${!atHome?'disabled':''}>${item.icon} ${item.name}<small>${supplies(item.cost)}</small></button>`).join('')}</article>`).join('')}</div>
    <h3>Quest board</h3><p>Complete a city adventure or an indoor challenge to earn supplies. A contract adds a one-time bonus for its city. A workshop adds two timber to every reward.</p>
    ${estate.contract>=0?`<p>Active contract: ${parks[estate.contract][0]}</p>`:''}
    <div class="parkActions">${parks.map((p,i)=>`<button onclick="estateContract(${i})">${estate.contract===i?'◆ ':''}${p[0]} · ${supplyNames[i%3]}</button>`).join('')}</div>
    <button class="x-btn ghost" onclick="closeModal()">Back to exploring</button>`);
  estatePreview?.destroy();estatePreview=null;
  try{estatePreview=Squishy3D.estatePreview($('estate-preview'),estate);}catch{document.querySelector('.estate-view').hidden=true;}
}
const kingdomButton=document.createElement('button');kingdomButton.textContent=estate.plots.some(Boolean)?'My kingdom':'Build first cottage';kingdomButton.className='x-btn ghost';kingdomButton.id='my-kingdom';kingdomButton.onclick=showEstate;document.querySelector('.x-wbar').append(kingdomButton);
new MutationObserver(()=>{if(!$('estate-preview')){estatePreview?.destroy();estatePreview=null;}}).observe($('modal'),{childList:true,subtree:true});
