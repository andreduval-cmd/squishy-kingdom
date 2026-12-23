function yarnGuide(){
  busy=true;WS.k={};
  modal('<h2>Yarn Rally</h2><p>Roll the ball through three glowing gates. On bridges, dodge the moving spool and clear three more gates on the way back.</p>'+
    '<p>Tap Dash to line up and charge toward the next gate. For manual play, walk or roll into the ball, or jump and slam beside it for a big bounce. Steer to cancel a guided run.</p>'+
    '<p>Everyone who hits the ball and stays for the finish earns 100 coins, 10 fabric and 3 crystals. Score together for 2 extra crystals each.</p>'+
    (room?.yarn?'<button class="x-btn" onclick="closeModal()">Continue</button>':'<button id="yarn-join" class="x-btn" onclick="joinYarn()">Enter the mill</button><button class="x-btn ghost" onclick="closeModal()">Back</button>'));
}
function joinYarn(){
  if(!exploring())return;
  closeModal();
  room={yarn:true,id:stageId('yarn'),kind:4,b:{c:'#74c0af'},frame:0,p:{x:76,y:500,ph:0},z:0,vz:0,
    orderGems:[],drums:[],aim:-Math.PI/2,solo:YarnRally.create(Date.now(),crossing?.index??-1)};
  if(ONLINE.connected)room.p.y+=((LB.p.filter(u=>u.scene==='yarn').length%3+1)%3-1)*46;
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;
  $('world').classList.add('indoors','vault','sky-course');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  if(ONLINE.connected)ONLINE.send({type:'state',...ONLINE.state()});
  yarnStep(room);snd('boing');
}
let yarnPaid=0;
function yarnWin({start,team}){
  checkpoint('yarn');
  if(yarnPaid===start)return;
  yarnPaid=start;coins+=100;
  estate.cargo[1]=Math.min(999999,estate.cargo[1]+10);
  estate.cargo[2]=Math.min(999999,estate.cargo[2]+(team?5:3));
  renderTop();saveNow();snd('fanfare');
  toast('+100 coins · +10 fabric · '+(team?'+5 crystals · Team bonus!':'+3 crystals'),3500);
}
ONLINE.onYarnWin=yarnWin;
function yarnView(){
  if(!room?.yarn)return null;
  return {state:ONLINE.connected?ONLINE.yarn:room.solo,now:Date.now()+(ONLINE.connected?ONLINE.clockOffset||0:0),id:ONLINE.connected?ONLINE.id:'solo'};
}
function yarnMotion(r){
  if(tricks.kind!=='ram')return;
  const t=tricks.pose.t;
  const v=t<.15?-1:t<.39?4.6:t<.68?-1.6:0;
  WS.vx=Math.sin(tricks.yaw)*v;WS.vy=Math.cos(tricks.yaw)*v;
  if(t>=.18&&!r.sent){
    r.sent=true;
    if(ONLINE.connected)ONLINE.send({type:'state',...ONLINE.state()});
  }
}
function yarnStep(r){
  const {state:s,id,now}=yarnView();
  const title=text=>{if($('mission').textContent!==text)$('mission').textContent=text};
  if(!s){title('Yarn Rally · Joining…');return setFindAction('Leave mill',leaveHouse)}
  if(!ONLINE.connected){
    YarnRally.contact(s,{id,scene:'yarn',...r.p,lift:r.z,moving:WS.mv,pose:tricks.pose,guiding:r.chase},now);
    YarnRally.step(s,now,(_,win)=>yarnWin(win));
  }
  if(r.start!==s.start){
    r.start=s.start;r.hit=r.gate=0;r.chase=false;r.moveTo=null;
    r.spawn??=r.p.y;Object.assign(r.p,{x:76,y:r.spawn});r.aim=-Math.PI/2;WS.vx=WS.vy=0;
  }
  if(s.end){
    if(!r.done){r.done=true;r.chase=false;r.moveTo=null;tricks.start('cheer',1.5)}
    title('All gates! · Next round '+Math.max(0,Math.ceil((s.end+12000-now)/1000))+'s');
    return setFindAction('Return outside',leaveHouse);
  }
  r.done=false;
  if(s.gate!==r.gate){r.gate=s.gate;snd('coin');if(s.gate===3)toast('Turn back through the next three gates!')}
  if(s.hit!==r.hit){
    r.hit=s.hit;snd('boing');
    if(s.by===id&&s.kind==='push'&&!tricks.kind)tricks.start('push',.43,Math.atan2(s.x-r.p.x,s.y-r.p.y));
  }
  const dx=s.x-r.p.x,dy=s.y-r.p.y,d=Math.hypot(dx,dy);
  if(d>65)r.aim=Math.atan2(-dx,-dy);
  const hits=s.players[id]?.hits||0;
  title((s.gate>=3?'Return leg':'Yarn Rally')+' · '+s.gate+'/'+YarnRally.course(s).length+' · '+hits+' hit'+(hits===1?'':'s'));
  if(r.chase&&!airborne()&&tricks.kind!=='ram'){
    const [ax,ay]=YarnRally.aim(s);
    r.moveTo={x:Math.max(56,Math.min(744,s.x-55*ax)),y:Math.max(398,Math.min(602,s.y-55*ay))};
    if(Math.hypot(r.p.x-r.moveTo.x,r.p.y-r.moveTo.y)<15&&now-s.hit>470){
      r.chase=false;r.moveTo=null;r.sent=false;WS.vx=WS.vy=0;
      tricks.start('ram',.62,Math.atan2(dx,dy));
    }
  }
  if(airborne())return setFindAction('Slam!',()=>worldMoves.action('dodge'));
  setFindAction(r.chase?'Cancel run':tricks.kind==='ram'?'Charging…':'Dash to gate '+(s.gate+1),()=>{
    if(tricks.kind==='ram')return;
    destination=null;WS.k={};r.moveTo=null;r.chase=!r.chase;
  });
}
function drawYarn2D(c){
  const {state:s}=yarnView();if(!s)return;
  YarnRally.course(s).forEach(([x,y],i)=>{
    c.strokeStyle=i===s.gate?'#ffd13a':'#8966ae';c.lineWidth=6;
    c.beginPath();c.arc(x,y,33,0,Math.PI*2);c.stroke();
  });
  c.fillStyle='#eb487d';c.beginPath();c.arc(s.x,s.y,31,0,Math.PI*2);c.fill();
}
