// Passport slots: XP, stamps, ride, finish, station, pet, house color, furniture.
const parks=[
  ['New Squish City','Sprinkle express','Pick up the bakery order, leap through the ring and deliver it to the Bounce House.','#73ddb6','#ff779d','Royal Bakery','Bounce House'],
  ['Candyland Valley','Rainbow recipe','Gather the three ingredients in order, then deliver the cake.','#ffb8cf','#c88aff','Sugar mill','Cake café'],
  ['Mochi Mountain','Snow rescue','Find two lost pufflings and bounce them back to the lodge.','#c8e7ff','#738bd3','Snow lodge','Ski lift'],
  ['Bubblewrap Bay','Pearl dive','Skim the lagoon for three pearls and bring them to the lighthouse.','#66dfda','#ffc86a','Coral cave','Lighthouse'],
  ['Galaxy Gardens','Orbit run','Use low gravity to fly through two launch rings and reach the observatory.','#8274d1','#ff8fc7','Moon lab','Star dome'],
  ['Enchanted Forest','Firefly trail','Follow the glowing trail and guide the fireflies back to their tree.','#76cc91','#a492ff','Moss den','Elder tree'],
  ['Clockwork City','Midnight bells','Pick up the winding key and set the hands of the bell tower.','#91d1c8','#ffb632','Key shop','Bell tower'],
  ['Cloud Harbor','Sky mail','Collect a mailbag and catch the flying letters at the sky dock.','#b5e3ff','#ff7898','Air post','Sky dock'],
  ['Sunstone Oasis','The lost spring','Find the water crystal and match the buried treasures to water the garden.','#ffda89','#1fbabe','Crystal vault','Sun garden']
];
const parkTasks=[
  [[615,185,'Bakery'],[615,390,'Spring ring',1],[185,185,'Bounce House']],
  [[290,290,'Sugar'],[510,510,'Berry'],[185,390,'Cream'],[185,185,'Cake café']],
  [[510,290,'Puffling'],[290,520,'Puffling'],[185,390,'Spring ring',1],[615,185,'Snow lodge']],
  [[185,615,'Pearl'],[510,510,'Pearl'],[615,390,'Pearl'],[185,185,'Lighthouse']],
  [[615,390,'Launch ring',1],[185,390,'Launch ring',1],[185,185,'Star dome']],
  [[290,290,'Glow 1'],[510,290,'Glow 2'],[510,510,'Glow 3'],[295,520,'Glow 4'],[185,185,'Elder tree']],
  [[615,185,'Winding key'],[295,185,'Bell tower gate']],
  [[185,615,'Mailbag'],[295,185,'Sky dock gate']],
  [[510,510,'Water crystal'],[295,185,'Garden gate']]
];
const rides=['Walk','Jelly convertible','Hover pudding','Slime ski','Hamster ball'];
const finishes=['#ff597b','#5fcbff','#ffcb41','#ac83fe','#47efd0'];
const stations=['Plaza pop','Moon beats','Jelly jazz','Quiet'];
const tunes=[[72,76,79,84,83,79,76,74,72,74,76,79,81,79,76,74],[57,0,69,72,0,76,74,0,64,0,67,71,72,0,69,0],[67,70,72,0,75,74,72,0,67,70,74,77,75,74,0,70]];

function cityTune(i){
  const zone=expedition.zone,melody=tunes[passport[4]];
  if(!melody)return 0;
  const note=melody[(i*(zone===6?3:1)+zone*2)%16];
  return note?note+[0,5,-5,2,-7,-3,7,4,-2][zone]:0;
}
const nearby=(p,q,r=39)=>Math.hypot(p.x-q[0],p.y-q[1])<r;
const {course:lap,pillows:blocks}=KingdomRoutes;
function familyBlocked(){try{return !!localStorage.sqFamily}catch{return false}}
async function lockFamily(){
  const pin=$('familyPin').value;
  if(!/^\d{4,8}$/.test(pin)||!window.crypto?.subtle)return toast('Use 4 to 8 digits on a secure connection.');
  const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(pin)))).join('-');
  if(familyBlocked()){
    if(localStorage.sqFamily!==key)return toast('Check your PIN');
    localStorage.removeItem('sqFamily');
  }else{
    localStorage.sqFamily=key;
    if(srv!=='solo')enter('solo');
  }
  familySettings();
}
function familySettings(){
  busy=true;
  modal(`<h2>Family settings</h2><p>Online play is ${familyBlocked()?'off':'on'}. This PIN only applies to this browser. Clearing site data removes it and your local saves.</p>
  <input aria-label="Family PIN" id="familyPin" placeholder="4–8 digit PIN" inputmode="numeric" type="password" maxlength="8">
  <button class="x-btn" onclick="lockFamily()">${familyBlocked()?'Enable online play':'Restrict to solo play'}</button>
  <button class="x-btn ghost" onclick="closeModal()">Done</button>`);
}
function parkReward(amount,msg){
  passport[0]=Math.min(999999,passport[0]+amount);coins+=Math.floor(amount/2);
  snd('sparkle');renderTop();saveNow();toast(msg+' · +'+amount+' XP');
}
function tripState(){
  const t=room||BT.on?null:rideState();
  return t?{ride:t.ride,paint:passport[3],lift:Math.round((expedition?t.z:WS.z)||0),share:t.share,passenger:t.passenger,build:t.build}: {};
}
function trailMap(t){
  const line=t.mode==='quest'?t.route:lap;
  const path=line.map(a=>a.slice(0,2).join(',')).join(' ');
  return `<svg viewBox="0 0 800 800" class="parkMap" role="img" aria-label="Route map. Blue marks you and gold marks the goal.">
    <rect width="800" height="800" fill="${t.theme[3]}"/>
    <rect x="185" y="185" width="430" height="430" stroke="#fff9dd" stroke-width="90" rx="33" fill="none"/>
    <polyline points="${path}" stroke="#ac59ad" stroke-width="13" stroke-dasharray="18 12" fill="none"/>
    ${t.lots.map(([x,y,n])=>`<text x="${x}" y="${y}">${n}</text>`).join('')}
    <text x="400" y="400">Fort</text>
    ${LB.p.filter(p=>p.scene==="world"&&p.zone===t.zone).map(u=>`<circle cx="${u.tx-atlasRoads.origin(t.zone)[0]}" cy="${u.ty-atlasRoads.origin(t.zone)[1]}" r="22" fill="#8a2bb9"/>`).join('')}
    ${t.goal?`<circle cx="${t.goal[0]}" cy="${t.goal[1]}" r="33" fill="#ffb713" stroke="#fff" stroke-width="8"/>`:''}
    <circle cx="${t.p.x}" cy="${t.p.y}" r="24" fill="#282dc3" stroke="#fff" stroke-width="7"/>
  </svg>`;
}
function cityMenu(){
  if(room||A||KG.on||DLG)return;
  busy=true;WS.k={};destination=null;
  const t=expedition,i=t?.zone??0,zone=parks[i];
  const allies=t&&ONLINE.code?LB.p.filter(p=>p.scene==="world"&&p.zone===t.zone&&p.share&&nearby(here(),[p.tx,p.ty],80)):[];
  modal(`<h2>${zone[0]}</h2><p class="tripLevel">Level ${parkLevel()} · ${kingdomXP()} XP · ${passport[1].toString(2).split('1').length-1}/${parks.length} stamps</p>
  <p><b>${zone[1]}</b> · ${zone[2]}</p>
  ${t?`<h3>${KingdomRoutes.styles[i][4]} Indoor adventures</h3>
    <p class="routeCaption">Choose a building to go inside, or walk up to its gold step and press E.</p>
    <div class="parkActions venueList" style="--street:${KingdomRoutes.styles[i][0]};--local:${zone[3]}">${t.lots.map(([,,name],lot)=>`<button onclick="visitVenue(${lot})">${venueWon(i,lot)?'★ ':''}${name}<br><small>${venues[i][lot][0]}</small></button>`).join('')}</div>
  <div class="parkActions">
    <button onclick="closeModal()">Continue</button>
    <button onclick="garage()">Garage</button>
    <button onclick="joinLap()">${ONLINE.connected?'Join race':'Time trial'}</button>
    <button onclick="fortQuest()">Pillow fort</button>
    <button onclick="homeKit()">My cottage</button>
    <button onclick="travelCity(${i},true)">Restart trail</button>
    <button onclick="tagRun()">Bubble chase</button><button onclick="rescue()">Factory rescue</button>
    <button onclick="travelCity(-1)">Return to plaza</button>
    ${ONLINE.code&&t.ride?`<button onclick="expedition.share=!expedition.share;cityMenu()">Ride sharing · ${t.share?'On':'Off'}</button>`:''}
    ${allies.map(p=>`<button onclick="boardRide('${p.id}')">Ride with friend</button>`).join('')}
    </div>${trailMap(t)}`: `<button class="x-btn" onclick="travelCity(0)">Visit New Squish City →</button>`}
  ${routePanel()}<h3>${regionName(zoneNow())} · Travel</h3><div class="parkActions">${parks.map(([name,,,,color],j)=>`<button style="border-color:${color}" onclick="travelCity(${j})">${linked(j)?'✓ ':'↗ '}${name}</button>`).join('')}</div>
  <p>Follow the gold arrow. Tap the ground or steer with WASD. Use H for your horn. Invite friends in Settings to share a ride.</p>
  <button class="x-btn ghost" onclick="closeModal()">Close</button>`);
}
function endTrip(){
  relocate({x:400,y:505},{ride:0});
}
function startTrip(zone,restart=false){
  if(room)leaveHouse();
  relocate(atlasRoads.global(zone,{x:400,y:615}),{ride:passport[2]||1,restart});
  closeModal();unlock();snd('boing');speakGuide(parks[zone][2]);tripHint();
}
function garage(){
  busy=true;
  modal(`<h2>Squeaky garage</h2><p>Borrow a ride · ${rides[expedition.ride]}</p>
    <div class="parkActions">${rides.map((r,i)=>`<button aria-pressed="${expedition.ride===i}" onclick="pickRide(${i})">${r}</button>`).join('')}</div>
    <p>Choose a paint color · Hold Squish in a hover pudding to fly at Level 12</p>${finishes.map((c,i)=>`<button class="swatch" aria-label="Paint ${i+1}" style="background:${c}" onclick="passport[3]=${i};garage()">${passport[3]===i?'✓':''}</button>`).join('')}
    <div class="parkActions"><button onclick="passport[4]=(passport[4]+1)%4;garage()">Radio · ${stations[passport[4]]}</button><button onclick="cityHorn()">Honk!</button></div>
    <button class="x-btn" onclick="saveNow();closeModal()">Let’s go</button>`);
}
function pickRide(n){
  if(n&&expedition.roofRun?.active)return toast('Land on the street before choosing a ride.');
  expedition.passenger=null;expedition.share=false;expedition.ride=passport[2]=n;garage();
}
function cityHorn(){
  unlock();if(!muted&&actx){const t=actx.currentTime;tone(t,480,720,.13);tone(t+.14,620,340,.18)}
}
function homeKit(){
  busy=true;
  modal(`<h2>My cottage</h2><p>Customize the cottage by the south road. Your decorations stay on this device.</p>
    <div class="parkActions">${['No pet','Bunny','Kitten','Star puff'].map((pet,i)=>`<button ${parkLevel()<i*2?'disabled':''} onclick="expedition.pet=passport[5]=${i};homeKit()">${passport[5]===i?'✓ ':''}${pet} ${i?'· Lv '+i*2:''}</button>`).join('')}
    ${['Garden','Lanterns','Chimney','Fence','Pool','Royal crest'].map((name,i)=>`<button ${parkLevel()<i*2+1?'disabled':''} onclick="expedition.furniture=passport[7]^=1<<${i};homeKit()">${passport[7]>>i&1?'✓ ':''}${name} · Lv ${i*2+1}</button>`).join('')}</div>
    ${finishes.slice(0,4).map((c,i)=>`<button class="swatch" style="background:${c}" aria-label="Cottage color ${i+1}" onclick="expedition.house=passport[6]=${i};homeKit()">${passport[6]===i?'✓':''}</button>`).join('')}
    <button class="x-btn" onclick="if(!room)parkSpot(185,615);saveNow();closeModal()">${room?'Done':'Visit cottage'}</button>`);
}
function parkSpot(x,y){
  const t=expedition;Object.assign(t.p,{x,y});t.roofRun=null;t.vx=t.vy=t.z=t.vz=0;t.passenger=destination=null;WS.k={};
}
function boardRide(id){
  const t=expedition;t.passenger=id;t.build=false;t.ride=0;t.share=false;t.mode='tour';closeModal();
}
function joinLap(){
  const t=expedition;parkSpot(...lap[0]);t.build=false;t.mode='race';t.index=1;t.start=Date.now()+(ONLINE.connected?8000:3000);
  t.online=ONLINE.connected;t.enrolled=false;closeModal();
  if(t.online){ONLINE.send({type:'state',...ONLINE.state()});ONLINE.send({type:'race'})}
  speakGuide('Follow the gold gates around the track.');
}
function fortQuest(){
  const t=expedition;t.mode='fort';t.build=true;t.fort=0;t.passenger=null;
  closeModal();speakGuide('Collect the four pillows together to build your fort.');
}
function tagRun(){
  const t=expedition;t.build=false;t.mode='chase';t.bubble=null;t.passenger=null;t.index=1;t.tail=[];t.tag=0;t.shield=0;
  closeModal();speakGuide('Stay ahead of the bubble and reach the gold gates!');
}
function tripHint(){
  const t=expedition;
  if(!t)return;
  const goal=roadPlan||gpsRoute?null:t.goal;
  const hint=roadPlan?'To '+regionName(roadPlan.zone):t.passenger?'Sharing a ride':t.wait||(
    t.mode==='race'?'Race · Gate '+t.index+'/8':t.mode==='fort'?'Fort · '+t.fort.toString(2).replace(/0/g,'').length+'/4':
    t.mode==='chase'?'Bubble chase · '+t.index+'/8':t.mode==='tour'?t.theme[0]:'Lv '+parkLevel()+' · '+(goal?.[2]||t.theme[1]));
  if($('mission').textContent!==hint)$('mission').textContent=hint;
  const a=$('tripArrow');a.hidden=!goal;
  if(goal){
    a.style.transform='rotate('+(Math.atan2(goal[0]-t.p.x,t.p.y-goal[1])+(window.Squishy3D?.ready?Squishy3D.angle:0))+'rad)';
  }
}
function tripWin(title,xp){
  const t=expedition;t.mode='tour';t.goal=null;t.wait='';t.build=false;t.tail=null;
  estateReward(t.zone);parkReward(xp,title);busy=true;WS.k={};destination=null;
  modal(`<h2>★ ${title}</h2><p>+${xp} XP · Level ${parkLevel()} · +${Math.floor(xp/2)} coins</p>
    <button class="x-btn" onclick="travelCity(${(t.zone+1)%parks.length})">Explore ${parks[(t.zone+1)%parks.length][0]} →</button>
    <button class="x-btn ghost" onclick="cityMenu()">More adventures</button>
    <button class="x-btn ghost" onclick="closeModal()">Keep exploring</button>`);
}
function parkProgress(t){
  const p=t.p,net=ONLINE.parks?.[t.id];
  t.wait='';t.goal=null;
  if(t.mode==='quest'){
    t.goal=t.route[t.index];
    if(!nearby(p,t.goal,55))t.pausedChallenge=false;
    if(nearby(p,t.goal,42)&&(!t.goal[3]||t.z>13)){
      if(t.zone>=6&&t.index===t.route.length-1){
        if(!t.pausedChallenge)cityChallenge(t);
        return;
      }
      snd('coin');t.index++;
      routeSteps[t.zone]=t.index%t.route.length;saveSoon();
      if(t.index===t.route.length){
        const replay=passport[1]>>t.zone&1;passport[1]|=1<<t.zone;
        return tripWin(t.theme[1]+' complete',replay?100:300);
      }
      t.goal=t.route[t.index];speakGuide('Next, '+t.goal[2]);
    }
  }
  if(t.mode==='fort'){
    if(ONLINE.connected){
      if(blocks.some((q,i)=>nearby(p,q)&&!(t.fort>>i&1)))t.contributed=true;
      t.fort=net?.fort||0;
    }
    else blocks.forEach((v,i)=>{if(nearby(p,v))t.fort|=1<<i});
    t.goal=blocks.find((_,i)=>!(t.fort>>i&1));
    if(t.fort===15){
      if(net&&(!t.contributed||t.lastRound===net.round)){t.wait='Fort party! New build soon';return}
      t.contributed=false;t.lastRound=net?.round;return tripWin('Pillow fort built',125);
    }
  }else if(ONLINE.connected){
      if(blocks.some((q,i)=>nearby(p,q)&&!(t.fort>>i&1)))t.contributed=true;
      t.fort=net?.fort||0;
    }
  if(t.mode==='race'){
    const race=net?.race,runner=race?.runners[ONLINE.id],now=Date.now();
    if(t.online){
      if(!runner||!ONLINE.connected){
        if(t.enrolled||now>t.start-5500){t.mode='tour';toast('Race unavailable. Try again after the lap.')}
        else t.wait='Joining race…';
        return;
      }
      t.enrolled=true;t.index=runner.next;t.start=race.start-ONLINE.clockOffset;
      if(runner.time){
        const rank=Object.values(race.runners).filter(a=>a.time&&a.time<runner.time).length+1;
        return tripWin('Place '+rank+' · '+(runner.time/1000).toFixed(1)+' s',120);
      }
    }
    t.goal=lap[t.index];
    if(now<t.start)t.wait='Ready · '+Math.ceil((t.start-now)/1000);
    else if(now-t.start>120000){t.mode='tour';toast('Time’s up! Try another lap.')}
    else if(!t.online&&nearby(p,t.goal,48)){
      if(++t.index===lap.length)return tripWin('Lap · '+((now-t.start)/1000).toFixed(1)+' s',100);
      snd('coin');
    }
  }
  if(t.mode==='chase'){
    t.goal=lap[t.index];
    t.tail.push([p.x,p.y]);
    if(t.tail.length>50-t.index*3)t.bubble=t.tail.splice(0,t.tail.length-50+t.index*3).at(-1);
    if(t.bubble&&nearby(p,t.bubble,25)&&--t.shield<0){
      t.shield=90;snd('pop');t.vz=8;t.boost=35;toast('Bubble bounce! Speed boost');
    }
    if(nearby(p,t.goal,48)){
      if(++t.index===lap.length)return tripWin('Bubble dash',140);
      snd('coin');
    }
  }
}
function driveStep(dx,dy){
  const t=expedition,p=t.p;
  t.frame++;WS.t++;
  const freeze=t.mode==='race'&&Date.now()<t.start;
  if(!freeze){
    const speed=t.roofRun?.boost?(runControl.running?9:7.5):[3,5.3,4.9,5.7,4.6][t.ride]*(t.boost>0?1.35:1)*(runControl.running?1.6:1)*(hasBoost(4)?1.38:1);
    if(t.boost>0)t.boost--;
    const grip=roadPlan ? .42 : t.zone===2 ? .083 : t.ride ? .16 : .29;
    t.vx+=(dx*speed-t.vx)*grip;t.vy+=(dy*speed-t.vy)*grip;
    const x=p.x,y=p.y;
    if(t.roofRun?.pause)t.vx=t.vy=0;
    const blocked=(a,b)=>!parkOpen(t.zone,a,b)&&!(a>=55&&a<=745&&b>=55&&b<=745&&t.roofRun?.canEnter(t.roofRun.at(a/25,b/25)?.id));
    if(blocked(x+t.vx,y))t.vx*=-.48;else p.x+=t.vx;
    if(blocked(p.x,y+t.vy))t.vy*=-.48;else p.y+=t.vy;
    WS.mv=Math.hypot(p.x-x,p.y-y)>.2;
    if(t.zone===3&&Math.abs(p.y-615)<18&&Math.floor(p.x/32)!==Math.floor(x/32))snd('pop');
    if(WS.mv){t.angle=Math.atan2(t.vx,t.vy);p.ph+=.25}
    outskirts(t);
    if(t.cd>0)t.cd--;
    if(t.roofRun?.active){
      t.roofRun.step(p.x/25,p.y/25,1/60);
      t.z=t.roofRun.height*25;t.vz=0;
      if(t.roofRun.active){
        WS.near=null;$('wgo').disabled=true;$('wgo').textContent=t.roofRun.rest?'Jump to bounce':'Steer to a roof';
        crossBoundary();return;
      }
    }
    if(!t.cd&&[185,615].some(x=>nearby(p,[x,390],38))){
      t.vz=9;t.cd=56;snd('boing');
    }
    t.z=Math.max(0,t.z+t.vz);t.vz-=t.zone===4?.32:.6;
    if(!t.z&&t.vz<0){if(t.vz< -6){snd('pop');t.spring=12}t.vz=0}
    if(t.spring>0)t.spring--;
    t.props.forEach((q,i)=>{
      if(nearby(p,q,24)&&(!t.bumps[i]||t.frame-t.bumps[i]>45)){
        t.bumps[i]=t.frame;
        if(t.zone===6||t.zone===5){
          const hz=(t.zone===6?330:440)*[1,1.125,1.25,1.5,1.875][i%5];
          if(!muted&&actx)tone(actx.currentTime,hz,hz,.48);
        }else snd('pop');
        if(t.zone===3)t.boost=24;
        if(t.zone===7&&!t.z&&!roadPlan){t.vz=6;snd('boing')}
      }
    });
    if(WS.mv&&t.frame%3===0){t.trail.unshift([p.x,p.y,t.z]);if(t.trail.length>13)t.trail.pop()}
  }
  if(crossBoundary())return;
  if(roofQuest)return roofStartHint();
  if(!roadPlan)parkProgress(t);
  tripHint();
  if(parkLevel()>=12&&t.ride===2&&window.Squishy3D?.held){t.vz=0;t.z=Math.min(90,t.z+3)}
  const options=[
    ...(t.pausedChallenge&&t.mode==="quest"?[[t.goal,t.theme[1],()=>cityChallenge(t)]]:[]),
    ...t.lots.map(([x,y,name],i)=>[[x,y<400?182:615],'Enter '+name,()=>enterVenue(i)]),
    [[400,400],'Build fort',fortQuest],[[400,615],'Race',joinLap],
    [[400,185],'World map',worldGuide]
  ];
  const action=options.find(([q])=>nearby(p,q,55));
  const [n,go]=action&&t.mode!=='race'&&t.mode!=='chase'?action.slice(1):
    [t.ride?'Hop off':'Borrow ride',()=>{t.ride=t.ride?0:passport[2]||1;t.share=false;snd('boing')}];
  WS.near={n,go};$('wgo').disabled=false;if($('wgo').textContent!==n)$('wgo').textContent=n;
}
function drawTrip(){
  const t=expedition,c=wg,w=wcv.width=wcv.clientWidth,h=wcv.height=wcv.clientHeight;
  if(!w||!h)return;
  const sc=Math.min(w,h)/490;
  WS.cam=[t.p.x-w/2/sc,t.p.y-h/2/sc,sc];
  const [street,facade,trim,sky,icon]=KingdomRoutes.styles[t.zone];
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);c.scale(sc,sc);c.translate(-t.p.x,-t.p.y);
  function tile(x,y,w,h,r,color){
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  tile(0,0,800,800,50,t.theme[3]);
  drawRoads2D(c,t.zone);
  for(let i=0;i<28;i++){
    const x=i<14?i%2?25:775:42+(i%14)*54,y=i<14?42+i*54:i%2?25:775;
    const g=atlasRoads.global(t.zone,{x,y});if(atlasRoads.onRoad(g.x,g.y))continue;
    tile(x-21,y-10,42,38,16,'#65376b55');tile(x-21,y-22,42,41,17,facade);
    c.font='25px sans-serif';c.textAlign='center';c.fillStyle=trim;c.fillText(icon,x,y+7);
  }
  c.lineJoin='round';c.lineWidth=103;c.strokeStyle='#fff0cc';c.strokeRect(185,185,430,430);
  c.strokeStyle=street;c.lineWidth=90;c.strokeRect(185,185,430,430);
  c.setLineDash([18,14]);c.lineWidth=4;c.strokeStyle='#fff4bb';c.strokeRect(185,185,430,430);c.setLineDash([]);
  c.textAlign='center';c.font='600 20px Fredoka';
  t.lots.forEach(([x,y,name],i)=>{
    tile(x-72,y-38,144,86,14,'#823f7e');tile(x-72,y-45,144,84,14,i===3?finishes[t.house]:t.theme[4]);
    const dir=i<2?1:-1;
    tile(x-19,y+dir*41-10,38,20,4,'#643858');
    tile(x-25,y+dir*55-5,50,10,4,'#ffbe29');
    c.fillStyle=trim;c.fillText(icon,x,y-24);
    tile(x-73,y-20,146,32,12,'#fff8eb');c.fillStyle='#562956';c.fillText(name,x,y+3,136);
  });
  for(const x of [185,615]){
    tile(x-32,352,64,76,7,'#ffba2a');
    for(let j=0;j<3;j++)tile(x-21+j*18,362,6,56,2,'#fff9e9');
  }
  for(let i=0;i<4;i++){
    const [x,y]=blocks[i];
    if(t.fort>>i&1)tile(356+i%2*46,356+Math.floor(i/2)*46,43,43,12,finishes[i]);
    else if(t.mode==='fort')tile(x-19,y-19,38,38,10,finishes[i]);
  }
  c.fillStyle='#532855';c.fillText('Pillow fort',400,340);drawGPS(c,t.zone);
  if(t.goal){c.beginPath();c.arc(t.goal[0],t.goal[1],32,0,7);c.fillStyle='#ffb018';c.fill();c.fillStyle='#fff';c.font='36px sans-serif';c.fillText('★',t.goal[0],t.goal[1]+12)}
  if(t.mode==='chase'&&t.bubble)tile(t.bubble[0]-20,t.bubble[1]-20,40,40,20,'#58aaff');
  drawTreasure2D(c);
  for(const u of LB.p)if(u.scene==="world"){const q=atlasRoads.local(t.zone,{x:u.tx,y:u.ty});drawAv(c,q.x,q.y,19,u,u.ph)}
  if(t.ride)tile(t.p.x-30,t.p.y-8-t.z*.3,60,38,14,finishes[passport[3]]);
  drawAv(c,t.p.x,t.p.y-t.z*.3,23,av,t.p.ph);
}
$('wstage').insertAdjacentHTML('beforeend','<span id="tripArrow" hidden aria-hidden="true">↑</span><div id="tripTools" hidden><button onclick="cityHorn()">Honk</button><button onclick="garage()">Rides</button></div>');

// Repair a rotating path of jelly pipes. Each piece has two openings.
function rescue(round=0){
  busy=true;WS.k={};destination=null;
  if(expedition){expedition.mode='tour';expedition.build=false;expedition.goal=null}
  const pets=['Pip','Bun','Nova'];
  const paths=[[0,1,2,5,8],[0,3,4,1,2,5,8],[0,1,2,5,4,3,6,7,8]];
  const path=paths[round],links=[-3,1,3,-1];
  const tiles=Array.from({length:9},(_,i)=>{
    const j=path.indexOf(i);
    if(j<0)return [0,2];
    const pair=[j===0?3:links.indexOf(path[j-1]-i),i===8?1:links.indexOf(path[j+1]-i)];
    return pair.map(n=>(n+1+(i*7+round)%3)%4);
  });
  modal(`<h2>Stiff-Bot rescue · ${round+1}/3</h2>
    <p>Tap pipes to turn them. Connect the blue pump on the left to ${pets[round]} on the right.</p>
    <div class="pipeBoard">${tiles.map((_,i)=>`<button aria-label="Turn pipe ${i+1}"></button>`).join('')}</div>
    <p aria-live="polite" id="pipeHelp">Help ${pets[round]} float free!</p>
    <button id="pipeNext" class="x-btn" disabled>Keep turning</button>
    <button class="x-btn ghost" onclick="closeModal()">Back outside</button>`);
  const buttons=[...$('modal').querySelectorAll('.pipeBoard button')];
  function flow(){
    const wet=new Set();
    let i=0,input=3,won=false;
    while(i>=0&&i<9&&!wet.has(i)&&tiles[i].includes(input)){
      wet.add(i);
      const out=tiles[i].find(n=>n!==input);
      if(i===8&&out===1){won=true;break}
      if((out===1&&i%3===2)||(out===3&&i%3===0))break;
      i+=links[out];input=(out+2)%4;
    }
    buttons.forEach((b,j)=>{
      b.disabled=won;b.classList.toggle('flowing',wet.has(j));
      b.setAttribute('aria-label','Pipe '+(j+1)+' '+tiles[j].map(n=>['up','right','down','left'][n]).join(' and '));
      b.innerHTML=`<svg viewBox="0 0 80 80" aria-hidden="true">${tiles[j].map(n=>`<path d="M40 40V0" transform="rotate(${n*90} 40 40)"/>`).join('')}</svg>`;
    });
    if(won){
      snd('sparkle');$('pipeHelp').textContent=pets[round]+' is free!';
      const next=$('pipeNext');next.disabled=false;
      next.textContent=round===2?'Celebrate!':'Next friend →';
      next.onclick=()=>round===2?tripWin('Factory friends rescued',200):rescue(round+1);
    }
  }
  buttons.forEach((b,i)=>b.onclick=()=>{tiles[i]=tiles[i].map(n=>(n+1)%4);snd('tap');flow()});
  flow();
}

// The final checkpoint stays in the save until the player solves the puzzle.
function cityChallenge(t){
  busy=true;WS.k={};t.vx=t.vy=0;t.pausedChallenge=true;
  modal(`<h2>${t.theme[1]}</h2><p id="taskText" aria-live="polite"></p>
    <div id="taskBoard" class="challenge-${t.zone}"></div>
    <button class="x-btn ghost" onclick="closeModal()">Try later</button>`);
  const board=$('taskBoard'),hint=$('taskText');
  const win=()=>{
    if(expedition!==t||!board.isConnected)return;
    const replay=passport[1]>>t.zone&1;
    passport[1]|=1<<t.zone;routeSteps[t.zone]=0;t.pausedChallenge=false;
    tripWin(t.theme[1]+' complete',replay?100:300);
  };
  const say=text=>{hint.textContent=text;speakGuide(text)};
  if(t.zone===6){
    board.innerHTML=`<div class="bellClock"><b>12</b><b>3</b><b>6</b><b>9</b><i></i></div>
      <div class="parkActions"><button aria-label="Back one hour">↶ −1</button><button aria-label="Forward one hour">+1 ↷</button></div>
      <button class="x-btn" id="chime">Ring the bell</button>`;
    let hour=12,round=0;
    const times=[3,9,12];
    const show=()=>{
      board.querySelector('i').style.transform='rotate('+hour*30+'deg)';
      hint.textContent='Set the clock to '+times[round]+' o’clock. Now showing '+((hour%12+12)%12||12)+'.';
    };
    board.querySelectorAll('.parkActions button').forEach((b,i)=>b.onclick=()=>{
      hour+=i?1:-1;snd('coin');show();
    });
    $('chime').onclick=()=>{
      if((hour-times[round])%12!==0)return say('Keep turning the hand to '+times[round]+'.');
      snd('chime');if(++round===times.length)return win();
      show();speakGuide(hint.textContent);
    };
    show();speakGuide(hint.textContent);
  }else if(t.zone===7){
    say('Catch five letters! Let the clouds float by.');
    let caught=0;
    board.innerHTML='<button class="freezeMail">Pause wind</button>';
    const pause=board.firstChild;
    let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function wind(){
      board.classList.toggle('calm',paused);
      pause.textContent=paused?'Start wind':'Pause wind';
    }
    pause.onclick=()=>{paused=!paused;wind()};wind();
    for(let i=0;i<5;i++){
      const lane=document.createElement('div');
      lane.className='mailLane';board.append(lane);
      const letter=document.createElement('button');
      letter.textContent='💌';letter.ariaLabel='Catch letter '+(i+1);
      letter.style.animationDelay=-(Math.random()*4)+'s';
      letter.onclick=()=>{
        letter.disabled=true;letter.textContent='⭐';snd('coin');
        hint.textContent=++caught+' of 5 letters caught!';
        if(caught===5)win();
      };
      lane.append(letter);
    }
  }else{
    say('Find four matching pairs to bring the spring back to life.');
    const faces=['🌵','🌴','☀️','💧','🌵','🌴','☀️','💧'];
    for(let i=faces.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [faces[i],faces[j]]=[faces[j],faces[i]];
    }
    let first=null,pairs=0,waiting=false;
    faces.forEach((face,i)=>{
      const tile=document.createElement('button');
      const hide=b=>{b.textContent='✦';b.ariaLabel='Explore tile '+(1+[...board.children].indexOf(b))};
      board.append(tile);hide(tile);
      tile.onclick=()=>{
        if(waiting||first===tile)return;
        tile.textContent=face;tile.ariaLabel=face;snd('coin');
        if(!first){first=tile;return}
        if(first.textContent===face){
          first.disabled=tile.disabled=true;first=null;snd('chime');
          hint.textContent=++pairs+' of 4 pairs found!';
          if(pairs===4)win();
        }else{
          waiting=true;
          setTimeout(()=>{hide(first);hide(tile);first=null;waiting=false},950);
        }
      };
    });
  }
}
