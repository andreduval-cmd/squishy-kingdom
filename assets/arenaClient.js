// The arena is shared by all regions in the current room.
function arenaGuide(){
  busy=true;WS.k={};
  modal('<h2>Pillow Rumble</h2><p>Flatten two bouncing puffs, then take on King Tuft. On a bridge, clear a second wave of jumping puffs. Friends can join on the same route.</p>'+
    '<p>Use the action bar to chase a puff and bounce on it. Or jump onto its head, slam nearby, or grab a toy and throw it. Jump over the pink shockwave when the king lands!</p>'+
    '<p>Land a hit to earn 120 coins, 6 timber, 6 fabric and 4 crystals when your team wins.</p>'+
    (room?.arena?'<button class="x-btn" onclick="closeModal()">Continue</button>':'<button id="arena-join" class="x-btn" onclick="joinArena()">Enter arena</button><button class="x-btn ghost" onclick="closeModal()">Back</button>'));
}
function joinArena(){
  if(!exploring())return;
  closeModal();
  room={arena:true,id:stageId('arena'),kind:4,b:{c:'#85caca'},frame:0,p:{x:100,y:500,ph:0},z:0,vz:0,hits:0,bounced:0,aim:-Math.PI/2,
    orderGems:[],drums:[],solo:PillowArena.create(Date.now(),crossing?.index??-1),since:Date.now()+(ONLINE.clockOffset||0)};
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;
  $('world').classList.add('indoors','vault');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  arenaStep(room);snd('boing');
}
let arenaPaid=0;
function winArena(start){
  checkpoint('arena');
  if(start===arenaPaid)return;
  arenaPaid=start;coins+=120;
  [6,6,4].forEach((n,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+n));
  renderTop();saveNow();snd('fanfare');
  toast('Victory! +120 coins · +6 timber · +6 fabric · +4 crystals',4000);
}
ONLINE.onArenaWin=winArena;
function arenaView(){
  if(!room?.arena)return null;
  return {state:ONLINE.connected?ONLINE.arena:room.solo,now:Date.now()+(ONLINE.connected?ONLINE.clockOffset||0:0)};
}
function arenaStep(r){
  const {state:a,now}=arenaView(),id=ONLINE.connected?ONLINE.id:'solo';
  if(!a){$('mission').textContent='Pillow Rumble';return setFindAction('Leave arena',leaveHouse)}
  if(!ONLINE.connected){
    if(a.end&&now-a.end>12000){r.solo=PillowArena.create(now,crossing?.index??-1);return}
    if(!a.end){
      PillowArena.step(a,now,[{...r.p,id,lift:r.z,pose:tricks.pose}],toyView().items);
      if(a.end&&a.players[id]?.hits)winArena(a.start);
    }
  }
  if(a.end){
    r.moveTo=null;
    if(r.celebrated!==a.start){r.celebrated=a.start;tricks.start('cheer',1.35)}
    $('mission').textContent='Victory! · Next round '+Math.max(0,Math.ceil((a.end+12000-now)/1000))+'s';
    return setFindAction('Return outside',leaveHouse);
  }
  const u=a.players[id],boss=!!a.bossAt;
  const live=a.foes.filter((e,i)=>e.hp&&(i<2||boss));
  const dist=e=>Math.hypot(e.x-r.p.x,e.y-r.p.y);
  const e=live.sort((a,b)=>dist(a)-dist(b))[0];
  if(!e)return;
  const d=dist(e);
  // Keep the opponent in view without spinning when passing over its head.
  if(d>84)r.aim=Math.atan2(r.p.x-e.x,r.p.y-e.y);
  const cycle=(now-a.bossAt)%3800;
  const warning=boss&&cycle>=1600&&cycle<2900;
  const title=warning?'Jump when the king lands!':(boss?'King Tuft':a.waveNo===2?'Jumping puffs':'Puffs')+' · '+live.reduce((h,f)=>h+f.hp,0)+' HP · You '+(u?.hits||0)+' hits';
  if($('mission').textContent!==title)$('mission').textContent=title;
  if(u?.hits>r.hits&&u.bounce===r.bounced)snd('pop');
  r.hits=u?.hits||0;
  if(u?.bounce>r.since&&u.bounce!==r.bounced){
    r.bounced=u.bounce;r.vz=9;r.z=Math.max(4,r.z);r.moveTo=null;
    tricks.start('rebound',.58);snd('boing');
  }else if(u?.bonk>r.since&&u.bonk!==r.bonked){
    r.bonked=u.bonk;r.moveTo=null;r.recoil=14;
    r.pushX=(r.p.x-e.x)*6/(d||1);r.pushY=(r.p.y-e.y)*6/(d||1);
    tricks.start('bonk',.52);snd('pop');
  }
  if(r.moveTo){
    r.moveTo.x=e.x;r.moveTo.y=e.y;
    if(d<63&&!airborne()){r.vz=8;tricks.start('boost',.4);snd('jump')}
  }
  setFindAction(airborne()?'Slam!':d<54?'Bounce!':'Chase & bounce',()=>{
    if(airborne())worldMoves.action('dodge');
    else{
      destination=null;WS.k={};r.moveTo={x:e.x,y:e.y};
      if(d<63){r.vz=8;tricks.start('boost',.4);snd('jump')}
    }
  });
}
function drawArena2D(c){
  const {state:a,now}=arenaView();if(!a)return;
  a.foes.forEach((e,i)=>{
    if(!e.hp||i===2&&!a.bossAt)return;
    c.fillStyle=['#dc4977','#6660e4','#ffad24'][i];
    c.beginPath();c.ellipse(e.x,e.y-(e.z||0),i===2?43:28,now-e.hit<300?10:26,0,0,Math.PI*2);c.fill();
    c.fillStyle='#fff';c.fillText(e.hp,e.x,e.y-(e.z||0)+7);
  });
  if(a.wave&&now-a.wave.at<880){
    c.beginPath();c.arc(a.wave.x,a.wave.y,Math.max(0,now-a.wave.at)*.21,0,Math.PI*2);c.strokeStyle='#f36';c.stroke();
  }
}
