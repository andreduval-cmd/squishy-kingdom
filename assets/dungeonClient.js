function dungeonGuide(){
  busy=true;WS.k={};
  modal('<h2>Moonstone Hollow</h2><p>Follow the action bar or jump and slam the two star runes. Squeeze under the rollers, board a cart and tap Jump once for each crystal barrier.</p>'+
    '<p>Jump over the guardian’s rings and slam all three seals. Friends can split the stars for two bonus crystals. Each rider must cross the mine and open the chest.</p>'+
    (room?.dungeon?'<button class="x-btn" onclick="closeModal()">Continue</button>':'<button id="dungeon-join" class="x-btn" onclick="joinDungeon()">Enter the mine</button><button class="x-btn ghost" onclick="closeModal()">Back</button>'));
}
function joinDungeon(){
  if(!exploring())return;
  closeModal();ONLINE.dungeon=null;
  room={dungeon:true,id:stageId('dungeon'),kind:4,b:{c:'#38304e'},frame:0,p:{x:85,y:500,ph:0},z:0,vz:0,
    orderGems:[],drums:[],solo:Hollow.create(Date.now(),crossing?.index??-1)};
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;
  $('world').classList.add('indoors','vault','sky-course');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  dungeonSend();dungeonStep(room);snd('boing');
}
function dungeonView(){
  if(!room?.dungeon)return null;
  return {state:ONLINE.connected?ONLINE.dungeon:room.solo,now:Date.now()+(ONLINE.connected?ONLINE.clockOffset||0:0),
    id:ONLINE.connected?ONLINE.id:'solo'};
}
function dungeonSend(){
  if(ONLINE.connected)ONLINE.send({type:'state',...ONLINE.state()});
}
let paidDungeon=0;
function dungeonWin({start,team}){
  if(!room?.dungeon||paidDungeon===start)return;
  paidDungeon=start;checkpoint('dungeon');coins+=160;
  [8,5,team?8:6].forEach((n,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+n));
  tricks.start('cheer',.9);renderTop();saveNow();snd('fanfare');
  toast('+160 coins · 8 timber · 5 fabric · '+(team?'8 crystals · Team bonus!':'6 crystals'),3500);
}
ONLINE.onDungeonWin=dungeonWin;
function dungeonAction(action){
  if(!room?.dungeon)return;
  if(ONLINE.connected){dungeonSend();ONLINE.send({type:'cart',action});return}
  const {state,id,now}=dungeonView();
  Hollow.step(state,now);
  const prize=Hollow.action(state,id,action,now);
  if(prize)dungeonWin(prize);
}
function dungeonMotion(r){
  const {state:s,id}=dungeonView(),u=s?.players[id],p=r.p;
  const min=u?.stage===3?754:50,max=!s?.open?280:u?.stage!==3?465:s.defeated?1090:966;
  WS.vx=Math.max(min-p.x,Math.min(max-p.x,WS.vx));
  if(p.x>=300&&p.x<=410){
    if(!r.tight){r.tight=true;tricks.start('squeeze',.65);snd('boing')}
    tricks.elapsed=Math.min(.36,tricks.elapsed);
    WS.vx=Math.max(-2,Math.min(2,WS.vx));r.z=r.vz=0;r.autoSlam=false;
    if(!r.sent&&p.x>=325&&p.x<=396){r.sent=true;dungeonSend()}
  }else if(r.tight){
    r.tight=r.sent=false;tricks.start('unfold',.55);snd('boing');
  }
}
function dungeonStep(r){
  const {state:s,id,now}=dungeonView(),p=r.p;
  const title=t=>{if($('mission').textContent!==t)$('mission').textContent=t};
  if(r.autoSlam&&r.z>=32){
    dungeonSend();tricks.start('slam',.38);r.vz=-15;r.autoSlam=false;
  }
  if(!ONLINE.connected){
    Hollow.step(s,now);
    Hollow.sample(s,{scene:'dungeon',id,...p,lift:r.z,pose:tricks.pose},now);
  }
  const u=s?.players[id];
  if(!u)return setFindAction('Entering mine…',()=>{});
  if(!r.placed){
    r.placed=true;p.y=Hollow.lane(u);p.x+=Math.floor(u.slot/3)*12;
  }
  const go=(label,x,y)=>setFindAction(label,()=>{r.guided=r.moveTo={x,y};destination=null});
  if(u.done){title('Moonstone Hollow · Cleared');return setFindAction('Return outside',leaveHouse)}
  if(u.stage===2){
    const pos=Hollow.cart(u,now);
    if(!r.riding||tricks.kind!==pos.pose.kind)snd(pos.pose.kind==='vaultHop'?'jump':'boing');
    r.riding=true;r.moveTo=destination=null;WS.mv=true;WS.vx=WS.vy=r.vz=0;
    p.x=pos.x;p.y=pos.y;r.z=pos.z;tricks.start(pos.pose.kind,1);tricks.elapsed=pos.pose.t;
    const i=now-u.ride<1740?0:1;
    title('Crystal rails · '+u.jumps.filter(Boolean).length+'/2 jumps');
    return setFindAction((u.jumps[i]?'Queued ':'Jump rail ')+(i+1)+'/2',()=>dungeonAction('hop'));
  }
  if(r.riding){
    r.riding=false;p.x=u.stage===3?775:445;r.z=r.vz=WS.vx=WS.vy=0;
    tricks.start(u.stage===3?'unfold':'stumble',.65);snd('boing');
    if(u.stage===1)toast('Bumped! Tap Jump once for each rail.',2300);
  }
  const boss=u.stage===3;
  if(!boss&&s.open){
    title('Moonstone Hollow · Crystal rails');
    if(u.stage===1&&p.x>=412)return setFindAction('Board cart',()=>dungeonAction('board'));
    // Re-enter the rollers if a reconnect lost the original squeeze sample.
    if(!u.stage&&p.x>410)r.moveTo={x:355,y:Hollow.lane(u)};
    return go('Squeeze through',445,Hollow.lane(u));
  }
  if(boss&&s.defeated){
    title('Guardian asleep · Treasure');
    if(Math.hypot(p.x-1050,p.y-500)<32)return setFindAction('Open chest',()=>dungeonAction('claim'));
    return go('Find chest',1050,500);
  }
  const wave=Hollow.wave(s,now);
  if(boss&&wave>1800&&wave<3100&&now-(r.bump||0)>1600&&r.z<12&&!r.autoSlam&&
    Math.abs(Math.hypot(977-p.x,500-p.y)-(wave-1800)*.19)<10&& !['impact','slam'].includes(tricks.kind)){
    r.bump=now;
    if(r.guided&&Math.hypot(p.x-r.guided.x,p.y-r.guided.y)<40)r.moveTo=r.guided;
    p.x=Math.max(754,p.x-24);r.vz=4;tricks.start('stumble',.62);snd('boing');
  }
  const locks=boss?s.seals:s.runes,points=boss?Hollow.seals:Hollow.runes;
  const choices=points.map(([x,y],i)=>({x,y,i,d:Math.hypot(x-p.x,y-p.y)})).filter(q=>!locks[q.i]);
  const q=choices.find(q=>q.d<32)||choices[u.slot%choices.length];
  title((boss?(wave>1150&&wave<2200?'Jump the ring!':'Guardian seals'):'Star gate')+' · '+locks.filter(Boolean).length+'/'+locks.length);
  if(!q)return;
  const name=(boss?'seal ':'rune ')+(q.i+1);
  if(q.d>=32||tricks.kind==='stumble'&&airborne())return go('Find '+name,q.x,q.y);
  setFindAction('Slam '+name,()=>{
    if(airborne()||r.tight)return;
    r.guided=r.moveTo=destination=null;WS.vx=WS.vy=0;
    r.vz=8;r.autoSlam=true;tricks.start('boost',.32);snd('jump');
  });
}
function drawDungeon2D(c){
  const {state:s,now}=dungeonView();
  if(!s)return;
  c.save();c.fillStyle='#382d56';c.fillRect(30,375,1090,250);
  c.fillStyle='#a877cd';c.fillRect(308,390,92,220);
  if(!s.open)c.fillRect(280,390,12,220);
  for(const y of [462,500,538])c.fillRect(445,y-3,330,6);
  c.fillStyle='#ff6770';for(const t of Hollow.hurdles)c.fillRect(445+330*t/5100,430,10,140);
  [...Hollow.runes,...Hollow.seals].forEach(([x,y],i)=>{
    c.fillStyle=[...s.runes,...s.seals][i]?'#56edbb':'#ffda62';c.beginPath();c.arc(x,y,28,0,7);c.fill();
  });
  c.font='44px sans-serif';c.fillText(s.defeated?'💤':'👾',977,500);c.fillText('🎁',1050,500);
  const radius=(Hollow.wave(s,now)-1800)*.19;
  if(radius>0){c.strokeStyle='#ff8085';c.beginPath();c.arc(977,500,radius,0,7);c.stroke()}
  c.restore();
}
