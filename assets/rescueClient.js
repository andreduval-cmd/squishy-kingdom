function rescueGuide(){
  busy=true;WS.k={};
  modal('<h2>Cloud Rescue</h2><p>Bring three chicks back to the nest. Friends can fly alongside you from Treasure in the same room.</p>'+
    '<p>Launch to pick up a chick. Steer left or right with the stick or A and D. Tap Flap or Space just before a high ring. On bridges, steer against the wind and catch at least one ring to land. Practice flights always land.</p>'+
    '<p>Each delivery earns 30 coins and 3 fabric. Each ring adds 10 coins. Finish the flock for 3 crystals, or 5 if friends help.</p>'+
    (room?.rescue?'<button class="x-btn" onclick="closeModal()">Continue</button>':'<button id="rescue-join" class="x-btn" onclick="joinRescue()">Go to the island</button><button class="x-btn ghost" onclick="closeModal()">Back</button>'));
}
function joinRescue(){
  if(!exploring())return;
  closeModal();
  const solo=CloudRescue.create(Date.now(),crossing?.index??-1);CloudRescue.join(solo,'solo');
  room={rescue:true,id:stageId('rescue'),kind:4,b:{c:'#85bbea'},frame:0,p:{x:90,y:456,ph:0},z:0,vz:0,
    steer:0,orderGems:[],drums:[],solo};
  destination=roadPlan=null;WS.k={};WS.vx=WS.vy=0;runControl.reset();
  $('world').classList.add('indoors','vault','rescue-course');$('app').classList.remove('play-menu');
  $('mission').hidden=false;$('map').textContent='Exit';
  window.Squishy3D?.resetLook(-Math.PI/2);
  if(ONLINE.connected)ONLINE.send({type:'state',...ONLINE.state()});
  rescueStep(room);snd('boing');
}
function rescueView(){
  if(!room?.rescue)return null;
  const state=ONLINE.connected?ONLINE.rescue:room.solo,now=Date.now()+(ONLINE.connected?ONLINE.clockOffset||0:0);
  const id=ONLINE.connected?ONLINE.id:'solo',p=state?.players[id];
  return {state,now,id,self:p&&CloudRescue.pose(p,now)};
}
function flightAction(action){
  if(!room?.rescue||busy)return;
  if(ONLINE.connected)ONLINE.send({type:'flight',action});
  else CloudRescue.input(room.solo,'solo',action,0,Date.now());
}
const rescuePaid=new Set();
function rescuePay({key,rings,finish,team}){
  if(finish)checkpoint('rescue');
  if(rescuePaid.has(key))return;
  if(rescuePaid.size>64)rescuePaid.clear();
  rescuePaid.add(key);
  if(finish){
    const count=team?5:3;
    estate.cargo[2]=Math.min(999999,estate.cargo[2]+count);
    toast((team?'Team rescue!':'Flock reunited!')+' +'+count+' crystals',3000);snd('fanfare');
  }else{
    const earned=30+rings*10;
    coins+=earned;estate.cargo[1]=Math.min(999999,estate.cargo[1]+3);
    toast('Safe landing! +'+earned+' coins · +3 fabric',2200);snd('sparkle');
  }
  renderTop();saveNow();
}
ONLINE.onRescuePay=rescuePay;
function rescueStep(r){
  const {state:s,now,id}=rescueView(),p=s?.players[id];
  r.steer=Math.max(-1,Math.min(1,Number(!!WS.k.r)-Number(!!WS.k.l)+worldStick.x));
  if(!p){
    $('mission').textContent='Cloud Rescue · Joining…';
    return setFindAction('Return outside',leaveHouse);
  }
  if(!ONLINE.connected){
    CloudRescue.step(s,now,(_,reward)=>rescuePay(reward));
    CloudRescue.input(s,id,'steer',r.steer,now);
  }
  const pos=CloudRescue.pose(p,now);
  Object.assign(r.p,{x:pos.x,y:pos.y});r.z=pos.z;r.frame++;WS.t++;
  WS.mv=p.phase==='fly'||p.phase==='back';
  if(p.miss&&p.miss!==r.miss){r.miss=p.miss;toast('Missed the wind rings! Fly through one to land.')}
  if(p.flap&&r.flap!==p.flap){r.flap=p.flap;snd('boing')}
  if(p.mask!==r.mask){if(p.mask)snd('coin');r.mask=p.mask}
  const saved=s.chicks.filter(c=>c?.land).length;
  const hint=p.phase==='fly'&&p.next<3?[' · Straight',' · Left + flap',' · Right'][p.next]:'';
  const text=s.end?'Flock safe · Next flight '+Math.max(0,Math.ceil((s.end+12000-now)/1000))+'s':saved+'/3 safe'+hint;
  if($('mission').textContent!==text)$('mission').textContent=text;
  if(s.end)return setFindAction('Return outside',leaveHouse);
  if(p.phase==='fly')return setFindAction('Flap · '+[1,2,4].filter(b=>p.mask&b).length+'/3 rings',()=>flightAction('flap'));
  if(p.phase==='back')return setFindAction('Flying back…',()=>{});
  if(!s.chicks.includes(null))return setFindAction('Waiting for friends · Exit',leaveHouse);
  if(p.phase==='home'&&now-p.land<500)return setFindAction('Landing…',()=>{});
  if(p.phase==='home')return setFindAction('Fly back for another',()=>flightAction('return'));
  setFindAction('Launch with a chick',()=>flightAction('launch'));
}
function drawRescue2D(c){
  const {state:s,id}=rescueView();c.fillStyle='#8fcdf4';c.fillRect(25,365,750,270);
  c.fillStyle='#fff5e9';for(const x of [90,690])c.fillRect(x-51,395,102,210);
  CloudRescue.gates.forEach(([x,y,z],i)=>{
    c.strokeStyle=s?.players[id]?.mask&1<<i?'#159280':'#f8a329';
    c.lineWidth=6;c.beginPath();c.arc(x,y,43,0,Math.PI*2);c.stroke();
    if(z>90){c.fillStyle='#352448';c.fillText('Flap',x,y)}
  });
}
