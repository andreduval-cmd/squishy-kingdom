// The outdoor position stays parked at the door while a room is active.
const trail = [2,4,3,9,7,10];
const titles = ['Lantern hunt','Bell garden','Moonball','Candy comets','Echo hall','Slime cup'];
const pads = [[316,485],[400,427],[484,485],[400,536]];
let voice=true;
try { voice=localStorage.sqVoice!=='off' } catch {}
function speakGuide(text){
  if(!voice || muted || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const line=new SpeechSynthesisUtterance(text);
  line.lang='en-US'; line.rate=.94;
  speechSynthesis.speak(line);
}
function toggleGuide(){
  voice=!voice;
  try{localStorage.sqVoice=voice?'on':'off'}catch{}
  window.speechSynthesis?.cancel();
  journal();
  speakGuide('Voice guide on. Open your map to find your next star.');
}
$('mute').addEventListener('click',()=>window.speechSynthesis?.cancel());
function mission(){
  $('city').hidden=!!room;
  if(room?.vault||room?.arena||room?.sky||room?.rescue||room?.yarn||room?.dungeon)return;
  if(room?.venue){$("mission").textContent=room.hint;return}
  if(expedition)return tripHint();
  $('mission').textContent=room ? room.b.n+' · '+room.hint :
    starsWon===6?'★ 6/6 · Star keeper':`★ ${starsWon}/6 · ${BLD[trail[starsWon]].n} ›`;
}
function journal(){
  if(DLG||A||KG.on)return;
  busy=true; WS.k={};
  modal(`<h2>Six stars of Prism</h2>
    <p>${room?room.hint:starsWon===6?'You lit every star! Meet Princess Prism for her crystal quest.':'Earn a star in each room, in order. Practice anywhere.'}</p>
    <div class="questList">${trail.map((i,j)=>`<button onclick="visitHouse(${i})" ${j>starsWon?'disabled':''}>
    <b>${j<starsWon?'★':j+1} &nbsp; ${titles[j]}</b> ${BLD[i].n} ${j<=starsWon?'→':''}</button>`).join('')}</div>
    <p>Click to walk · Drag to look · V for view · E to use a door · M for map or exit</p>
    <button class="x-btn ghost" onclick="toggleGuide()">Voice ${voice?'on':'off'}</button>
    <button class="x-btn ghost" onclick="closeModal();tutor()">Show me</button>
    <button class="x-btn" onclick="closeModal()">Back</button>`);
}
function atlas(){
  const goal=BLD[trail[starsWon]];
  return `<svg class="atlas" viewBox="0 0 1160 1560" role="img" aria-label="Kingdom map. Blue dot is you. Gold marks your next adventure.">
    <rect width="1160" height="1560" fill="#76d3eb"/>
    <path d="M0 0H800V280H1160V1100H0Z" fill="#aedf94"/>
    <path d="M400 0V1100M0 505H1160M560 505V1170" stroke="#fff0be" stroke-width="56"/>
    <ellipse cx="330" cy="1392" rx="155" ry="83" fill="#fff1ac"/>
    ${HEDGE.map(h=>`<rect x="${h.x}" y="${h.y}" width="${h.w}" height="${h.h}" fill="#337d64"/>`).join('')}
    ${BLD.map(b=>`<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${b===goal?'#ffbd30':b.c}" stroke="#724883" stroke-width="8" rx="24"/>
      <text x="${b.x+b.w/2}" y="${b.y+b.h/2+15}">${b.k}</text>`).join('')}
    <text x="963" y="356">Woods</text><text x="330" y="1410">Shell Island</text>
    <circle cx="${WS.p.x}" cy="${WS.p.y}" r="32" fill="#3058ec" stroke="white" stroke-width="12"/>
    </svg><small>● You are here · Gold marks your quest</small>
    ${goal?`<button class="x-btn" onclick="visitHouse(${trail[starsWon]})">★ Visit ${goal.n}</button>`:''}`;
}
function visitHouse(i){
  const b=BLD[i];
  if(!b||league<(b.lg||0))return;
  if(room) leaveHouse();
  Object.assign(BT,BT0,{on:false});
  Object.assign(WS.p,{x:b.x+b.w/2,y:b.y+b.h+23});
  closeModal(); enterHouse(b);
}
function roomHint(text,read=false){
  room.hint=text; mission();
  if(read)speakGuide(text);
}
const hallNav=document.createElement('nav');
hallNav.id='hall-nav';hallNav.ariaLabel='Explore this building';
hallNav.innerHTML='<button>Crystal hunt</button><button>Main hall</button><button>Spring steps</button><small role="status"></small>';
$('wstage').append(hallNav);
function openHalls(r){
  $('world').classList.add('indoors');
  $('app').classList.remove('play-menu');
  $('playMenu').setAttribute('aria-expanded','false');
  r.gems=[[88,452],[213,452],[88,555],[213,555]];
  r.drums=[[585,540],[650,452],[716,540]];
  r.gemCount=r.drumCount=0;
  r.orderGems=[0,3,1,2];
  const seed=r.venue?r.zone*4+r.lot:BLD.indexOf(r.b);
  r.orderGems=r.orderGems.map(n=>(n+seed)%4);
  r.area=1;
  r.mainAction=WS.near;
  r.lastHeight=0;
  r.moveTo=null;
  hallStatus(r);
}
function hallStatus(r){
  for(const [i,button] of [...hallNav.querySelectorAll('button')].entries()){
    button.setAttribute('aria-pressed',String(i===r.area));
  }
  hallNav.querySelector('small').textContent=r.area===1?r.b.n:
    r.area===0?(r.gemCount===4?'Crystal hunt complete':'Collect the glowing gems · '+r.gemCount+'/4'):
    (r.drumCount===3?'Spring steps complete':'Jump and land on the gold drum · '+r.drumCount+'/3');
  $('mission').hidden=r.area!==1;
  WS.near=r.area===1?r.mainAction:{n:'Return to main hall',go:()=>walkHall(1)};
  $('wgo').textContent=WS.near.n;$('wgo').disabled=false;
}
function walkHall(i){
  if(!room||busy)return;
  const x=[150,400,650][i];
  room.moveTo={x,y:580};
  WS.k={};destination=null;WS.vx=WS.vy=0;
}
hallNav.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>walkHall(i));
function hallReward(gems){
  const loot=gems?[0,0,2]:[6,4,0];
  loot.forEach((n,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+n));
  coins+=25;saveNow();renderTop();snd('fanfare');
  toast(gems?'+25 coins · 2 crystals packed!':'+25 coins · 6 timber and 4 fabric packed!');
}
function stepHalls(r){
  const p=r.p,area=p.x<260?0:p.x>540?2:1;
  const landed=r.lastHeight>0&&!r.z;r.lastHeight=r.z||0;
  if(r.area!==area){r.area=area;r.lastPad=-1;hallStatus(r)}
  if(r.moveTo)return true;
  if(area===0&&r.gemCount<4){
    const [x,y]=r.gems[r.orderGems[r.gemCount]];
    if(Math.hypot(p.x-x,p.y-y)<24){
      r.gemCount++;snd('coin');hallStatus(r);
      if(r.gemCount===4)hallReward(true);
    }
  }
  if(area===2&&r.drumCount<3&&landed){
    const [x,y]=r.drums[r.drumCount];
    if(Math.hypot(p.x-x,p.y-y)<32){
      r.drumCount++;snd('boing');hallStatus(r);
      if(r.drumCount===3)hallReward(false);
      else r.vz=7;
    }
  }
  return area!==1;
}
function enterHouse(b){
  const i=BLD.indexOf(b), level=trail.indexOf(i), kind=(level<0?i:level)%3;
  const hard=level>=3;
  room={b,id:'house'+i,kind,level,p:{x:400,y:579,ph:0},score:0,hard,
    ball:{x:400,y:495,vx:0,vy:0},goal:400,frame:0,idle:0,
    notes:hard?[2,0,3,1,2]:[0,1,2],lastPad:-1,
    lights:[0,2,1,3,...(hard?[0,1,2]:[])]};
  WS.vx=WS.vy=0; WS.k={}; destination=null;
  window.Squishy3D?.resetLook();
  $('map').textContent='Exit';
  WS.near={n:'Open '+b.k,go:()=>{leaveHouse();b.go()}};
  $('wgo').textContent=WS.near.n; $('wgo').disabled=false;
  openHalls(room);unlock(); snd('sparkle');
  roomHint(kind===0?'Walk to each gold star':kind===1?'Step on bells '+room.notes.map(n=>n+1).join(' · '):'Push the moon into the gold goal',true);
}
function leaveHouse(){
  trailHud.hidden=true;crossing=null;
  $('world').classList.remove('indoors','sky-course','rescue-course');
  $('mission').hidden=false;
  $('app').classList.remove('play-menu');
  $('playMenu').setAttribute('aria-expanded','false');
  const wasVenue=room?.venue||room?.vault||room?.arena||room?.sky||room?.rescue||room?.yarn||room?.dungeon;
  if(room?.vault||room?.arena||room?.sky||room?.rescue||room?.yarn||room?.dungeon)$('world').classList.remove('vault');
  room=null;destination=null;WS.k={};WS.vx=WS.vy=0;WS.near=null;
  $('map').textContent='🗺️ Map';$('wgo').disabled=true;$('wgo').textContent='Find a door';
  window.speechSynthesis?.cancel();
  if(wasVenue){regionUI();window.Squishy3D?.resetLook();return}
  mission();
}
function finishHouse(){
  const r=room;
  if(r.done)return;
  if(r.venue)return finishVenue(r);
  r.done=true;
  const earned=starsWon===r.level;
  if(earned)starsWon++;
  const reward=earned?50*starsWon:10;
  coins+=reward; renderTop();saveNow();snd('sparkle');
  roomHint('Complete! +'+reward+' coins');
  busy=true;WS.k={};
  modal(`<span class="x-big pop">⭐</span><h2>${earned?'Star '+starsWon+' of 6':'Great practice!'}</h2>
    <p>+${reward} coins · ${starsWon===6?'Star keeper! Your golden crown is glowing.':'Next up at '+BLD[trail[starsWon]].n}</p>
    ${starsWon<6?`<button class="x-btn" onclick="visitHouse(${trail[starsWon]})">Next adventure →</button>`:''}
    <button class="x-btn" onclick="closeModal()">Explore the building</button>
    <button class="x-btn ghost" onclick="closeModal();enterHouse(room.b)">Play again</button>
    <button class="x-btn ghost" onclick="leaveHouse();closeModal()">Go outside</button>`);
}
function stepHouse(){
  const r=room,p=r.p;
  const x=p.x,y=p.y;
  p.x=Math.max(50,Math.min(r.dungeon?1090:750,x+WS.vx));p.y=Math.max(394,Math.min(606,y+WS.vy));
  WS.mv=Math.hypot(x-p.x,y-p.y)>.05; WS.t++; r.frame++;
  if(WS.mv){p.ph+=.25;if(WS.t%16===0)snd('step')}
  if(r.vault||r.arena||r.sky||r.rescue||r.yarn||r.dungeon)return;
  if(stepHalls(r)||r.done)return;
  if(r.venue&&r.kind!==2)return stepVenue(r);
  const pad=pads.findIndex(([a,b])=>Math.hypot(p.x-a,p.y-b)<24);
  if(r.kind===0){
    if(pad===r.lights[r.score]){
      snd('coin'); r.score++;
      if(r.score===r.lights.length)return finishHouse();
      roomHint(`Stars found · ${r.score} / ${r.lights.length}`);
    }
  }else if(r.kind===1){
    if(pad!==r.lastPad && pad>=0){
      if(!muted&&actx)tone(actx.currentTime,[392,494,587,784][pad],[392,494,587,784][pad],.55);
      if(pad===r.notes[r.score])r.score++;
      if(r.score===r.notes.length)return finishHouse();
      roomHint('Next bells · '+r.notes.slice(r.score).map(n=>n+1).join(' · '));
    }
    r.lastPad=pad;
  }else{
    // Transfer the player's normal velocity to the moon, with drag and wall restitution.
    const m=r.ball,dx=m.x-p.x,dy=m.y-p.y,d=Math.hypot(dx,dy)||.01;
    r.goal=r.hard?400+Math.sin(r.frame/58)*49:400;
    if(d<31){
      const nx=dx/d,ny=dy/d;
      const impulse=Math.max(0,(WS.vx-m.vx)*nx+(WS.vy-m.vy)*ny)*1.55;
      m.vx+=nx*impulse;m.vy+=ny*impulse;m.x+=nx*(31-d);m.y+=ny*(31-d);
      if(impulse>1)snd('boing');
    }
    m.x+=m.vx;m.y+=m.vy;m.vx*=.987;m.vy*=.987;
    if(m.y<=405&&Math.abs(m.x-r.goal)<40)return finishHouse();
    if(m.x<277||m.x>523){m.vx*=-.83;m.x=Math.max(277,Math.min(523,m.x))}
    if(m.y<400||m.y>596){m.vy*=-.83;m.y=Math.max(400,Math.min(596,m.y))}
    if(++r.idle>180){Object.assign(m,{x:400,y:495,vx:0,vy:0});r.idle=0}
    if(Math.hypot(m.vx,m.vy)>.1)r.idle=0;
  }
}
// A top-down playfield for devices without WebGL.
function drawHouse(){
  const w=wcv.width=wcv.clientWidth,h=wcv.height=wcv.clientHeight;
  const sc=Math.min(w/275,h/305),c=wg,cx=Math.max(158,Math.min(room.dungeon?975:642,room.p.x));
  WS.cam=[cx-w/2/sc,500-h/2/sc,sc];
  c.translate(w/2,h/2);c.scale(sc,sc);c.translate(-cx,-500);
  c.fillStyle=room.b.c;c.fillRect(25,365,750,270);
  c.textAlign='center';c.font='bold 24px sans-serif';c.fillStyle='#53285f';
  if(room.dungeon)drawDungeon2D(c);
  if(room.yarn)drawYarn2D(c);
  if(room.rescue)drawRescue2D(c);
  if(room.sky)drawSky2D(c);
  if(room.arena)drawArena2D(c);
  if(room.vault)drawTreasure2D(c);
  room.orderGems.forEach((n,i)=>{if(i>=room.gemCount)c.fillText(i===room.gemCount?'💎':'◌',...room.gems[n])});
  room.drums.forEach(([x,y],i)=>{c.fillStyle=i===room.drumCount?'#ffae00':'#9479bc';c.beginPath();c.arc(x,y,30,0,7);c.fill();c.fillStyle='white';c.fillText(i+1,x,y+8)});
  if(room.venue)drawVenue(c,room);
  if(room.kind===2){c.fillStyle='#ffb214';c.fillRect(room.goal-40,380,80,22);c.fillText('🌕',room.ball.x,room.ball.y+9)}
  else if(!room.venue&&!room.vault&&!room.arena&&!room.sky&&!room.rescue&&!room.yarn&&!room.dungeon)pads.forEach(([x,y],i)=>c.fillText(room.kind?i+1:i===room.lights[room.score]?'⭐':'',x,y+8));
  for(const u of LB.p)if(u.scene===room.id)drawAv(c,u.tx,u.ty,17,u,u.ph);
  drawAv(c,room.p.x,room.p.y,17,av,room.p.ph);
}
let dragStart;
wcv.addEventListener('pointerdown',e=>{
  if(!kingdom3DBridge.canPlay()||dragStart)return;
  if(room)room.moveTo=null;
  destination=roadPlan=null; wcv.setPointerCapture(e.pointerId);
  dragStart={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
});
wcv.addEventListener('pointermove',e=>{
  const a=dragStart;if(!a||a.id!==e.pointerId||!kingdom3DBridge.canPlay())return;
  const x=e.clientX-a.x,y=e.clientY-a.y;
  if(!a.moved&&Math.hypot(x,y)<(window.Squishy3D?.ready?4:6))return;
  a.moved=true;a.x=e.clientX;a.y=e.clientY;
  window.Squishy3D?.orbit(x,y);
});
wcv.addEventListener('pointerup',e=>{
  const a=dragStart;if(a?.id!==e.pointerId)return;dragStart=null;
  if(!a||a.moved||!WS.cam||!kingdom3DBridge.canPlay()||window.Squishy3D?.held)return;
  const r=wcv.getBoundingClientRect(),[x,y,s]=WS.cam;
  const point=window.Squishy3D?.ready?Squishy3D.unproject(e.clientX,e.clientY):
    {x:x+(e.clientX-r.left)/s,y:y+(e.clientY-r.top)/s};
  if(point)destination={...point,life:165};
});
wcv.onlostpointercapture=wcv.onpointercancel=e=>{if(dragStart?.id===e.pointerId)dragStart=null;};
addEventListener('blur',()=>{destination=dragStart=null});
addEventListener('resize',()=>{dragStart=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden){dragStart=null;WS.k={}}});
