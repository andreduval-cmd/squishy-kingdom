function skyGuide(){
  busy=true;WS.k={};
  modal('<h2>Sky Stitch</h2><p>Cross six floating cushions. Use the action bar for guided jumps or steer and jump yourself. The gold spring sends you higher. A miss returns you to your last cushion.</p>'+
    '<p>Step on both buttons to lower the gate. Split them with a friend for two extra crystals each. On bridges, wait for the striped barriers to drop or queue a timed jump.</p>'+
    '<p>Finish for 90 coins, 8 fabric and 3 crystals.</p>'+
    (room?.sky?'<button class="x-btn" onclick="closeModal()">Continue</button>':'<button id="sky-join" class="x-btn" onclick="joinSky()">Start crossing</button><button class="x-btn ghost" onclick="closeModal()">Back</button>'));
}
function joinSky(){
  if(!exploring())return;
  closeModal();
  room={sky:true,id:stageId('sky'),kind:4,b:{c:'#6fbbdc'},frame:0,p:{x:90,y:500,ph:0},z:0,vz:0,
    pad:0,lastY:500,orderGems:[],drums:[],solo:SkyCourse.create(Date.now(),crossing?.index??-1),pressed:0};
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;
  $('world').classList.add('indoors','vault','sky-course');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  skySend();skyStep(room);snd('boing');
}
function skySend(){
  if(ONLINE.connected)ONLINE.send({type:'state',...ONLINE.state()});
}
function skyView(){
  if(!room?.sky)return null;
  return {state:ONLINE.connected?ONLINE.sky:room.solo,now:Date.now()+(ONLINE.connected?ONLINE.clockOffset||0:0),
    id:ONLINE.connected?ONLINE.id:'solo',pad:room.pad};
}
let paidSky=0;
function skyWin({start,team}){
  checkpoint('sky');
  if(paidSky===start)return;
  paidSky=start;coins+=90;
  estate.cargo[1]=Math.min(999999,estate.cargo[1]+8);
  estate.cargo[2]=Math.min(999999,estate.cargo[2]+(team?5:3));
  renderTop();saveNow();snd('fanfare');
  toast('+90 coins · +8 fabric · '+(team?'+5 crystals · Team bonus!':'+3 crystals'),3500);
}
ONLINE.onSkyWin=skyWin;
function skyJump(r){
  if(airborne()||r.pad>=5)return;
  const spring=r.pad===2;
  r.vz=spring?13:9;
  r.flight={to:r.pad+1,steps:Math.ceil(2*r.vz/.55+1)};
  r.moveTo=destination=null;WS.k={};
  tricks.start(spring?'spring':'boost',spring?.8:.48);snd(spring?'boing':'jump');
}
function skyMotion(r){
  const {now,state}=skyView(),f=r.flight;
  if(r.pad===3&&!state?.open)r.p.x=Math.min(r.p.x,492);
  if(f){
    // Re-evaluate the moving target every frame so slow displays still land on it.
    const n=Math.max(1,f.steps--);
    WS.vx=(SkyCourse.pads[f.to][0]-r.p.x)/n;
    WS.vy=(SkyCourse.y(f.to,now)+r.lane-r.p.y)/Math.min(n,5);
  }else if(!r.z&&!r.flying){
    const y=SkyCourse.y(r.pad,now);
    r.p.y+=y-r.lastY;r.lastY=y;
  }
}
function skyReset(r,i,now){
  r.pad=i;r.lastY=SkyCourse.y(i,now);
  r.p.x=SkyCourse.pads[i][0];r.p.y=r.lastY+(r.lane||0);
  r.z=r.vz=WS.vx=WS.vy=0;r.flight=r.moveTo=destination=null;r.flying=false;
  tricks.start('rescue',.62);snd('pop');skySend();
}
function skyStep(r){
  const {now,state:s,id}=skyView();
  if(!ONLINE.connected){
    const prize=SkyCourse.sample(s,{scene:'sky',id,...r.p,lift:r.z},now);
    if(prize)skyWin(prize);
  }
  const u=s?.players[id];
  const title=t=>{if($('mission').textContent!==t)$('mission').textContent=t};
  if(!u){
    title('Sky Stitch · Joining…');
    return setFindAction('Leave course',leaveHouse);
  }
  const lane=Object.keys(s.players).length>1?(u.slot%2?16:-16):0;
  if(r.lane!==lane){
    if(!r.pad&&!r.z)r.p.y=500+lane;
    r.lane=lane;
  }
  if(u.done){
    if(!r.done){r.done=true;r.pad=5;r.lastY=500;r.flying=false;tricks.start('cheer',1.4);WS.vx=WS.vy=0;r.flight=null}
    if(!r.z&&!SkyCourse.on(5,r.p,now))skyReset(r,5,now);
    title('Sky Stitch · Finish!');
    return setFindAction('Return outside',leaveHouse);
  }
  const barrier=SkyCourse.barrier(r.pad,now,s.road);
  if(r.z>0){
    if(barrier>.7&&Math.abs(r.p.x-(SkyCourse.pads[r.pad][0]+SkyCourse.pads[r.pad+1][0])/2)<12&&r.z<80){
      skyReset(r,u.pad,now);toast('Wait for the striped barrier to drop');return;
    }
    r.queued=false;
    if(!r.flying&&r.z>18){r.flying=true;skySend()}
    title(r.pad===2?'Spring launch!':'Sky Stitch · In flight');
    return setFindAction('Double jump',()=>{$('wstage').querySelector('[data-jump]').click()});
  }
  if(r.pad===3&&!s.open)r.p.x=Math.min(r.p.x,492);
  const i=SkyCourse.pads.findIndex((_,k)=>SkyCourse.on(k,r.p,now));
  if(i<0||i!==r.pad&&(i!==r.pad+1||!r.flying||i===4&&!s.open)){
    skyReset(r,u.pad,now);toast('Back on cushion '+(u.pad+1));
  }else if(r.flying){
    r.flying=false;r.flight=null;r.pad=i;r.lastY=SkyCourse.y(i,now);
    WS.vx=WS.vy=0;r.landed=now;tricks.start('balance',.54);snd('boing');skySend();
  }
  if(u.pad!==r.pad){
    if(now-(r.landed||0)>1700)skyReset(r,u.pad,now);
    return setFindAction('Regain balance',()=>{});
  }
  const count=s.pressed.filter(Boolean).length;
  if(count!==r.pressed){
    r.pressed=count;
    if(s.pressed.some(q=>q?.by===id&&now-q.at<800))tricks.start('switch',.55);
    snd(s.open?'sparkle':'pop');
  }
  if(r.pad===3&&!s.open){
    title('Lower the gate · '+count+'/2');
    const side=s.pressed[0]?1:s.pressed[1]?0:r.lane>0?1:0;
    return setFindAction(side?'Press pink switch':'Press blue switch',()=>{
      destination=null;WS.k={};r.moveTo={x:452,y:side?553:447};
    });
  }
  if(s.road>=0&&[1,4].includes(r.pad)){
    if(barrier>.15||SkyCourse.barrier(r.pad,now+740,s.road)>.15){
      title('Striped barrier · Wait for a gap');
      return setFindAction(r.queued?'Jump queued':'Time my jump',()=>{r.queued=true});
    }
    if(r.queued){r.queued=false;skyJump(r);return}
  }
  title('Sky Stitch · '+(r.pad+1)+'/6');
  setFindAction(r.pad===2?'Spring launch':r.pad===4?'Jump to finish':'Jump to cushion '+(r.pad+2),()=>skyJump(r));
}
function drawSky2D(c){
  const {now,state}=skyView();
  c.fillStyle='#8bcbea';c.fillRect(25,365,750,270);
  SkyCourse.pads.forEach(([x,w,d],i)=>{
    c.fillStyle=i===2?'#ffc035':'#f4eaff';c.fillRect(x-w,SkyCourse.y(i,now)-d,w*2,d*2);
  });
  for(const k of [0,1]){
    c.fillStyle=state?.pressed[k]?'#40ac69':k?'#f24c82':'#2581de';
    c.beginPath();c.arc(452,k?553:447,19,0,Math.PI*2);c.fill();
  }
  if(!state?.open){c.fillStyle='#653875';c.fillRect(504,400,10,200)}
}
