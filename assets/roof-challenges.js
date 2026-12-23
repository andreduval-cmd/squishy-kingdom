// A run lives only for the current attempt. Finished rewards use the regular save.
let roofQuest=null,roofRace=null,stagedRace=null;
const raceBar=document.createElement('div');
raceBar.id='roof-standings';raceBar.hidden=true;
$('wstage').append(raceBar);
function raceCommand(action,index){
  if(!ONLINE.connected||!ONLINE.code)return toast('Connect to a Friends room first.');
  ONLINE.send({type:'state',...ONLINE.state()});
  ONLINE.send({type:'roofRace',action,index,id:roofRace?.id});
}
function raceMenu(){
  if(!ONLINE.code)return '<button class="x-btn" onclick="showSrv()">Play with friends</button><p>Create or join a Friends room, then open Roof runs to race.</p>';
  if(!roofRace)return '<p>Win a Friends race for an extra 50 coins and 3 crystals.</p>';
  const r=roofRace,joined=r.players[ONLINE.id];
  return `<article id="roof-lobby" class="roof-card"><strong>${r.index?'Crystal circuit':'Golden hop'} · ${regionName(r.zone)}</strong>
    <p id="race-roster"></p>
    ${r.start?'<p>Race underway</p>':joined?
    '<button class="x-btn" onclick="copyRaceInvite()">Copy invite</button><p id="race-copy">Room '+ONLINE.code+'</p>'+
    (r.host===ONLINE.id?'<button class="x-btn" id="race-start" onclick="raceCommand(&quot;start&quot;)">Start race</button>':'<p>Waiting for the host to start</p>'):
    '<button class="x-btn" id="race-join" onclick="raceCommand(&quot;join&quot;)">Join race</button>'}
    ${joined?'<button class="x-btn ghost" onclick="leaveRace()">Leave race</button>':''}
    <button class="x-btn ghost" onclick="closeModal()">Back to world</button></article>`;
}
async function copyRaceInvite(){
  const link=new URL(location.href);link.search='';link.hash='';link.searchParams.set('room',ONLINE.code);
  const label=$('race-copy');
  try{await navigator.clipboard.writeText(link.href);label.textContent='Copied! Ask friends to join the room and tap Roof runs.'}
  catch{label.textContent=link.href;}
}
function leaveRace(){
  raceCommand('leave');
  if(roofQuest?.race)endRoofCourse();
  closeModal();
}
function raceFrozen(){
  return roofQuest?.race&&(!roofRace?.start||Date.now()+(ONLINE.clockOffset||0)<roofRace.start||roofQuest.waiting);
}
function showLobby(){
  WS.k={};busy=true;
  modal('<h2>Friends race</h2><button class="x-btn ghost" onclick="showRaceBoard()">🏆 Leaderboard</button>'+raceMenu());
  updateRoster();
}
function updateRoster(){
  if(!$('race-roster')||!roofRace)return;
  const runners=Object.values(roofRace.players);
  $('race-roster').textContent=runners.length+' racers · '+runners.map(p=>p.name).join(' · ');
  if(roofRace.start)$('race-roster').textContent=Object.values(roofRace.players).map(p=>p.name+' · '+(p.place?'#'+p.place+' in '+(p.time/1000).toFixed(2)+'s':p.out?'out':p.next+' roofs')).join(' / ');
  if($('race-start'))$('race-start').disabled=runners.length<2;
}
ONLINE.onRoof=r=>{
  const old=roofRace,was=old?.players[ONLINE.id],me=r?.players[ONLINE.id];
  roofRace=r;
  if(!r||!me){
    if(roofQuest?.race){endRoofCourse();toast('Race ended or connection lost.')}
    if($('roof-lobby')&&(was||!r))closeModal();
    if(r&&!old&&$('roof-board')&&!roofQuest)showLobby();
    if(r&&$('roof-lobby')){
      if(old?.start!==r.start)showLobby();
      else updateRoster();
    }
    if(!roofQuest&&(was||old?.id!==r?.id||old?.start!==r?.start))roofButton.textContent=r&&!r.start?'🪙 Join roof race':'🪙 Roof runs';
    stagedRace=null;return;
  }
  if(!r.start){
    if(!was||old.id!==r.id)showLobby();
    updateRoster();roofButton.textContent='🪙 Race lobby';return;
  }
  updateRoster();
  if(stagedRace!==r.id){
    stagedRace=r.id;
    if(room||A||DLG||KG.on||tab!=='world'||window.kingdomVisitActive||rideState().passenger||BT.on||expedition?.mode==='race'||!window.Squishy3D?.ready){
      raceCommand('leave');toast('Stay outdoors on foot for the race.');return;
    }
    if(!linked(r.zone)){raceCommand('leave');toast('Open a bridge route to this city first.');return}
    if(zoneNow()!==r.zone)relocate(atlasRoads.global(r.zone,{x:400,y:505}),{ride:0});
    startRoofCourse(r.index,r.id);
    ONLINE.send({type:'state',...ONLINE.state()});
  }
  if(me.out&&roofQuest?.race){
    endRoofCourse();busy=true;WS.k={};
    modal('<h2>Out of the race</h2><p>Complete the marked roofs without touching the street.</p><button class="x-btn" onclick="closeModal()">Back to exploring</button>');
  }
};
ONLINE.onRoofEvent=msg=>{
  if(msg.type==='roofError'){toast(msg.message);return}
  const q=roofQuest;
  if(!q?.waiting||q.race!==msg.id)return;
  finishRoof(q,msg);
};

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
  if(roofRace&&(!roofQuest||roofQuest.race)){showLobby();return}
  if(roofQuest){
    modal('<h2>'+roofQuest.name+'</h2><p>Land on the marked roofs in order. Touching the street resets your run. Release movement to settle on a roof and jump again.</p><button class="x-btn" onclick="closeModal()">Keep bouncing</button><button class="x-btn ghost" onclick="startRoofCourse('+roofQuest.index+')">Restart</button><button class="x-btn ghost" onclick="endRoofCourse();closeModal()">Leave challenge</button>');
    return;
  }
  modal('<h2 id="roof-board">Rooftop challenges</h2><button class="x-btn ghost" onclick="showRaceBoard()">🏆 Leaderboard & weekly rewards</button><p>Jump toward the gold coin, then steer to each marked roof without touching the street. Finish at the crystal to keep your haul.</p>'+raceMenu()+
    roofCourses().map((course,i)=>`<article class="roof-card"><strong>${course.name} · ${course.stops.length} roofs</strong>
    <p>${course.stops.map(s=>s.name).join(' → ')}</p>
    <b>🪙 ${course.stops.length*25} coins · 💎 ${course.loot[2]} crystals</b>
    <p>${course.loot[0]} timber · ${course.loot[1]} fabric</p>
    <button class="x-btn" onclick="startRoofCourse(${i})">Start ${course.name}</button>
    ${ONLINE.code?'<button class="x-btn ghost" onclick="raceCommand(&quot;create&quot;,'+i+')">Race friends · '+course.name+'</button>':''}</article>`).join('')+
    '<p>Start on foot at the first roof. Materials go in your backpack.</p><button class="x-btn ghost" onclick="closeModal()">Back to exploring</button>');
}
function endRoofCourse(){
  raceBar.hidden=true;
  roofQuest=null;
  WS.near=null;$('wgo').disabled=true;$('wgo').textContent='Explore';
  roofButton.classList.remove('running');
  roofButton.textContent='🪙 Roof runs';
  if(expedition&&!room)tripHint();
}
function startRoofCourse(index,race=null){
  if(!window.Squishy3D?.ready||room||rideState().passenger||BT.on||expedition?.mode==='race'){
    closeModal();toast('Finish your race, dock or hop off first. Rooftop runs need 3D mode.');return;
  }
  const course=roofCourses()[index],body=expedition||WS;
  const first=course.stops[0];
  const origin=atlasRoads.origin(zoneNow());
  course.stops.forEach(s=>{s.wx=(origin[0]+s.x)/25;s.wz=(origin[1]+s.y)/25;});
  roofQuest={...course,index,race,zone:zoneNow(),next:0,body};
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
    if(q.race)raceCommand("leave");
    endRoofCourse();return;
  }
  if(q.race){
    const r=roofRace;
    if(!r||r.id!==q.race)return;
    const remaining=r.start-Date.now()-(ONLINE.clockOffset||0);
    const seconds=Math.ceil(remaining/1000);
    raceBar.hidden=false;
    const ranks=Object.entries(r.players).sort(([,a],[,b])=>(a.place||99)-(b.place||99)||Number(!!a.out)-Number(!!b.out)||b.next-a.next);
    const scores=ranks.map(([id,p])=>(id===ONLINE.id?'You':p.name)+' '+(p.place?'#'+p.place:p.out?'out':p.next+'/'+q.stops.length)).join('  ·  ');
    if(raceBar.textContent!==scores)raceBar.textContent=scores;
    if(seconds>0||q.waiting){
      roofButton.textContent=q.waiting?'Checking finish…':'Race starts in '+seconds;
      return;
    }
  }
  const run=q.body.roofRun;
  if(run?.active)q.launched=true;
  if((q.launched||q.next)&&!run?.active&&!busy){
    if(q.race){q.waiting=true;raceCommand('fall');return}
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
  if(!q||q.waiting||q.zone!==zoneNow()||q.body!==(expedition||WS)||q.stops[q.next].id!==id)return;
  if(q.race){
    ONLINE.send({type:'state',...ONLINE.state(),lift:Math.round(q.body.roofRun.height*25),roofId:q.race,checkpoint:q.next});
  }
  q.next++;
  if(q.next<q.stops.length){
    snd('coin');
    const box=roofButton.getBoundingClientRect();
    float(box.left+box.width/2,box.bottom+36,'+25 🪙');
    return;
  }
  if(q.race){q.waiting=true;return}
  finishRoof(q);
}
function finishRoof(q,prize){
  endRoofCourse();
  const reward=q.next*25+(prize?.bonusCoins||0);
  q.loot[2]+=prize?.bonusCrystals||0;
  coins+=reward;
  q.loot.forEach((amount,i)=>estate.cargo[i]=Math.min(999999,estate.cargo[i]+amount));
  renderTop();saveNow();snd('fanfare');confetti();
  busy=true;WS.k={};
  modal(`<h2>${q.name} complete!</h2>${prize?'<p>Place #'+prize.place+' · '+(prize.time/1000).toFixed(2)+'s</p>'+(prize.place===1?'<strong>Winner bonus included · +50 coins and +3 crystals</strong>':''):''}<p>🪙 +${reward} coins</p>
    <p>In your backpack<br><b>+${q.loot[0]} timber · +${q.loot[1]} fabric · +${q.loot[2]} crystals</b></p>
    <p>${q.index?'Enough for a workshop.':'Enough for a garden.'} Enter your kingdom and choose Unload backpack to build.</p>
    ${prize?'<button class="x-btn" onclick="showRaceBoard('+q.index+')">🏆 Leaderboard & weekly rewards</button>':''}
    <button class="x-btn" onclick="enterEstateWorld()">Enter my kingdom</button>
    ${prize?'':'<button class="x-btn ghost" onclick="startRoofCourse('+q.index+')">Run again</button>'}
    <button class="x-btn ghost" onclick="closeModal()">Keep exploring</button>`);
}


function showRaceBoard(course=roofRace?.index??0){
  busy=true;WS.k={};
  modal(`<section id="race-board"><h2>🏆 Rooftop leaderboard</h2>
    <p>Ranked by wins, then fastest time. Only friends you’ve raced appear here.</p>
    <div class="score-filters">
      <select aria-label="City" id="score-city"></select>
      <select aria-label="Course" id="score-course"><option value="0">Golden hop</option><option value="1">Crystal circuit</option></select>
      <select aria-label="Period" id="score-period"><option value="week">This week</option><option value="all">All time</option></select>
    </div>
    <div id="score-results" aria-live="polite"></div>
    <div id="weekly-awards"></div>
    <button class="x-btn ghost" onclick="closeModal();roofBoard()">Back to roof runs</button>
    <button class="x-btn ghost" onclick="closeModal()">Close</button></section>`);
  const board=$('race-board'),city=$('score-city'),track=$('score-course'),period=$('score-period');
  for(let i=-1;i<parks.length;i++)city.add(new Option(regionName(i),i));
  city.value=roofRace?.zone??zoneNow();track.value=course;
  const results=$('score-results'),awards=$('weekly-awards');
  let revision=0;
  async function refresh(){
    const token=++revision;
    results.textContent='Loading times…';
    try{
      const response=await fetch('/roof-board?zone='+city.value+'&course='+track.value+'&period='+period.value);
      if(!response.ok)throw Error();
      const data=await response.json();
      if(!board.isConnected||token!==revision)return;
      results.innerHTML='<table><thead><tr><th>Rank</th><th>Racer</th><th>Best time</th><th>Wins</th></tr></thead><tbody></tbody></table>';
      const body=results.querySelector('tbody');
      let rank=0;
      data.rows.forEach((row,i)=>{
        const prev=data.rows[i-1];
        if(!prev||prev.best!==row.best||prev.wins!==row.wins)rank=i+1;
        const tr=body.insertRow();
        if(row.you)tr.className='my-score';
        for(const value of [rank,row.name+(row.you?' (you)':''),(row.best/1000).toFixed(3)+'s',row.wins])tr.insertCell().textContent=value;
      });
      if(!data.rows.length)results.textContent='No finishes here yet. Race a friend to set the first time.';
      const w=data.current;
      awards.innerHTML=`<h3>Weekly kingdom rewards</h3>
        <p>Across all Friends races · ${w.finishes} finished · ${w.wins} won<br>Resets ${new Date(data.reset).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} local time</p>
        <p>Claim by the end of the following week. Supplies go to your storehouse.</p><div id="award-status" role="status"></div>`;
      for(const week of [data.previous,w]){
        week.tiers.forEach((tier,i)=>{
          if(week!==w&&(!tier.earned||tier.claimed))return;
          const item=document.createElement('div');item.className='race-award';
          item.innerHTML='<div><b></b><small></small></div><button class="x-btn"></button>';
          item.querySelector('b').textContent=(week===w?'':'Last week · ')+tier.label;
          item.querySelector('small').textContent=supplies(tier.loot);
          const button=item.querySelector('button');
          button.disabled=tier.claimed||!tier.earned;
          button.textContent=tier.claimed?'Claimed':tier.earned?'Claim':tier.wins?w.wins+' / '+tier.wins:'0 / 1';
          button.onclick=async()=>{
            button.disabled=true;
            try{
              const reply=await fetch('/roof-board?week='+week.week+'&tier='+i,{method:'POST',headers:{'X-Roof-Claim':'1'}});
              if(reply.status===409){await refresh();return}
              if(!reply.ok)throw Error();
              const {loot}=await reply.json();
              loot.forEach((n,j)=>estate.stock[j]=Math.min(999999,estate.stock[j]+n));
              saveNow();snd('fanfare');
              button.textContent='Claimed';
              if(board.isConnected)$('award-status').textContent='Added to your storehouse · '+supplies(loot);
            }catch{button.disabled=false;button.textContent='Retry';}
          };
          awards.append(item);
        });
      }
    }catch{
      if(token===revision)results.textContent='Scores unavailable. Check your connection and allow cookies, then reopen the leaderboard.';
    }
  }
  city.onchange=track.onchange=period.onchange=refresh;
  refresh();
}
