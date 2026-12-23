let estateWorldSession=null;
function estateLayout(){
 estate.positions??=Array.from({length:6},(_,i)=>[(i%3-1)*7,Math.floor(i/3)*7-5]);
 return estate.plots.flatMap((kind,slot)=>kind?[{slot,kind,level:estate.levels[slot],x:estate.positions[slot][0],z:estate.positions[slot][1]}]:[]);
}
function enterEstateWorld(code=null){
 if(estateWorldSession)return;
 if(!$("start").hidden)startGameDisplay();
 if(!code)estateStarter();
 closeModal();estatePreview?.destroy();estatePreview=null;ONLINE.voice.leave();window.kingdomVisitActive=true;busy=true;WS.k={};roadPlan=destination=null;
 const owner=!code,keys={},overlay=document.createElement('section');overlay.className='estate-world';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label',owner?'Your walkable kingdom':'Visiting a friend’s kingdom');
 overlay.innerHTML='<canvas aria-label="Walkable 3D kingdom"></canvas><header><b></b><button data-friends>Friends</button><button data-invite>Invite friends</button><button data-exit>Leave kingdom</button></header><aside><label>Building <select data-slot></select></label><label>Type <select data-kind><option value="1">Cottage</option><option value="2">Garden</option><option value="3">Workshop</option><option value="4">Crystal tower</option></select></label><button data-place>Place / move building</button><button data-upgrade>Upgrade selected</button><button data-bank>Unload backpack</button><small data-stock></small></aside><p class="estate-world-status" role="status"></p><div class="estate-world-pad"></div>';
 const app=document.getElementById('app'),wasInert=app.inert;app.inert=true;document.body.append(overlay);overlay.querySelector('b').textContent=owner?'My kingdom':'Friend’s kingdom';overlay.querySelector('aside').hidden=!owner;overlay.querySelector('[data-invite]').hidden=!owner;
 const status=overlay.querySelector('[role=status]'),slotSelect=overlay.querySelector('[data-slot]'),kindSelect=overlay.querySelector('[data-kind]');kindSelect.querySelectorAll('option').forEach(o=>o.textContent=estateKinds[+o.value].name+' · '+supplies(estateKinds[+o.value].cost));
 const friendButton=overlay.querySelector('[data-friends]');
 friendButton.hidden=!ONLINE.connected;
 friendButton.textContent=ONLINE.friends.button.textContent;
 friendButton.onclick=()=>ONLINE.friends.open();
 let pendingFriend=null;
 function inviteFriend(key){
   if(!owner)return;
   if(invite)return ONLINE.friends.send('kingdom',key,invite.searchParams.get('kingdom'));
   pendingFriend=key;connect();
 }
 let socket=null,id=null,layout=owner?estateLayout():[],placing=false,view=null,stopped=false,invite=null;
 const tell=text=>status.textContent=text;
 let guideStage=owner&&!estate.tutorialComplete&&!estate.tutorialSkipped?2:0;
 const guide=document.createElement('div');guide.className='estate-build-guide';overlay.querySelector('aside').prepend(guide);
 const buildToggle=document.createElement('button');
 buildToggle.textContent='Build';buildToggle.className='build-toggle';
 buildToggle.hidden=!owner;
 overlay.querySelector('header b').after(buildToggle);
 function drawer(open){
   overlay.classList.toggle('build-open',open);
   buildToggle.textContent=open?'Close':'Build';
   buildToggle.setAttribute('aria-expanded',String(open));
 }
 buildToggle.onclick=()=>drawer(!overlay.classList.contains('build-open'));
 function guideUI(){
  drawer(false);
  guide.hidden=!guideStage;
  if(!guideStage)return;
  if(guideStage===4){guide.innerHTML='<strong>Your first cottage is ready!</strong><p>Walk around your new home. Complete adventures for more materials, or invite a friend to visit.</p><button data-guide-finish>Keep exploring</button>';guide.querySelector('button').onclick=()=>{guideStage=0;guideUI();};return;}
  guide.innerHTML=guideStage===2?'<strong>2 of 3 · Choose your cottage</strong><p>We’ll select your first empty plot and a cottage. Your starter materials cover the cost.</p><button data-guide-next>Select cottage</button><button data-guide-skip>Skip guide</button>':'<strong>3 of 3 · Place your cottage</strong><p>Tap clear ground beside the path. Leave room around yourself and other buildings. Invalid spots cost nothing.</p><button data-guide-next>Choose a spot</button><button data-guide-skip>Skip guide</button>';
  guide.querySelector('[data-guide-next]').onclick=()=>{const slot=estate.plots.findIndex(k=>!k);if(slot<0){guideStage=0;guideUI();return;}slotSelect.value=slot;kindSelect.value='1';guideStage=3;placing=true;guideUI();tell('Tap clear ground to place your first cottage.');};
  guide.querySelector('[data-guide-skip]').onclick=()=>{estate.tutorialSkipped=true;placing=false;guideStage=0;saveNow();guideUI();tell('Guide skipped. Resume it from My kingdom whenever you like.');};
 }
 guideUI();
 function send(m){if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(m));}
 function refresh(){if(owner){slotSelect.replaceChildren(...estate.plots.map((k,i)=>{const o=document.createElement('option');o.value=i;o.textContent=`${i+1} · ${k?estateKinds[k].name+' Lv '+estate.levels[i]:'Empty'}`;return o;}));overlay.querySelector('[data-stock]').textContent=supplies(estate.stock)+' · Backpack '+supplies(estate.cargo);}view?.layout(layout);}
 function valid(items){return !items.some((a,i)=>Math.abs(a.x)>10||Math.abs(a.z)>10||Math.abs(a.x)<3&&a.z>7||items.slice(i+1).some(b=>Math.abs(a.x-b.x)<3&&Math.abs(a.z-b.z)<3));}
 function save(){layout=estateLayout();saveNow();send({type:'layout',layout});refresh();}
 function place(point){if(!owner||!placing||!point)return;const slot=+slotSelect.value,old=estate.plots[slot],kind=old||+kindSelect.value,level=estate.levels[slot]||1;
  const next=layout.filter(b=>b.slot!==slot).concat({slot,kind,level,...point});if(!valid(next))return tell('Choose clear ground, away from other buildings and the arrival path.');
  if(view&&Math.abs(view.position.x-point.x)<1.9&&Math.abs(view.position.z-point.z)<1.9)return tell('Move away from that spot before placing a building.');
  if(!old){const cost=estateKinds[kind].cost;if(cost.some((n,i)=>estate.stock[i]<n))return tell('Not enough supplies. Complete adventures and unload your backpack here.');cost.forEach((n,i)=>estate.stock[i]-=n);estate.plots[slot]=kind;estate.levels[slot]=1;}
  estate.positions[slot]=[point.x,point.z];placing=false;if(!old&&kind===1&&!estate.tutorialComplete){estate.tutorialComplete=true;if(guideStage)guideStage=4;}save();guideUI();slotSelect.value=slot;tell('Building placed. Walk around it, or select another plot to build.');
 }
 function close(){if(stopped)return;stopped=true;actions.destroy();window.removeEventListener('resize',stick.reset);socket?.close();view?.destroy();window.removeEventListener('keydown',keydown,true);window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);overlay.remove();app.inert=wasInert;window.kingdomVisitActive=false;estateWorldSession=null;WS.k={};busy=false;if(owner){saveNow();kingdomButton.textContent=estate.plots.some(Boolean)?'My kingdom':'Build first cottage';}document.getElementById('my-kingdom')?.focus();}
 const movement=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D','j','J','l','L']);
 function keydown(e){if(ONLINE.friends.panel.open)return;if(e.key==='Tab'){const list=[...overlay.querySelectorAll('button,select')].filter(el=>!el.disabled&&el.getClientRects().length);const first=list[0],last=list.at(-1);if(e.shiftKey&&document.activeElement===first||!e.shiftKey&&document.activeElement===last){e.preventDefault();(e.shiftKey?last:first)?.focus();}return;}if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(placing){placing=false;tell('Placement cancelled. Tap Choose a spot to try again.');}else close();return;}if(movement.has(e.key)&&!['INPUT','SELECT'].includes(e.target.tagName)){e.preventDefault();e.stopImmediatePropagation();keys[e.key.toLowerCase()]=true;}}
 function keyup(e){if(movement.has(e.key)){e.preventDefault();e.stopImmediatePropagation();keys[e.key.toLowerCase()]=false;}}
 function blur(){stick.reset();for(const k in keys)keys[k]=false;}
 window.addEventListener('keydown',keydown,true);window.addEventListener('keyup',keyup,true);window.addEventListener('blur',blur);
 const actions=movementButtons(overlay,()=>view?.jump(),()=>!stopped&&!placing,()=>view);
 const stick=playStick(overlay.querySelector('.estate-world-pad'));
 const center=$('recenter').cloneNode(true);
 center.removeAttribute('id');center.hidden=false;center.onclick=()=>view?.recenter();
 overlay.append(center);
 window.addEventListener('resize',stick.reset);
 overlay.querySelector('[data-exit]').onclick=close;
 overlay.querySelector('[data-place]').onclick=()=>{placing=!placing;if(placing)drawer(false);tell(placing?'Tap clear ground to place the selected building. Escape cancels.':'Placement cancelled.');};
 overlay.querySelector('[data-upgrade]').onclick=()=>{const i=+slotSelect.value,k=estate.plots[i],lv=estate.levels[i];if(!k||lv>=3)return tell('Select a building below level 3.');const cost=estateKinds[k].cost.map(n=>n*(lv+1));if(cost.some((n,j)=>estate.stock[j]<n))return tell('Not enough supplies for that upgrade.');cost.forEach((n,j)=>estate.stock[j]-=n);estate.levels[i]++;save();slotSelect.value=i;tell('Building upgraded.');};
 overlay.querySelector('[data-bank]').onclick=()=>{estate.cargo.forEach((n,i)=>{estate.stock[i]=Math.min(999999,estate.stock[i]+n);estate.cargo[i]=0;});save();tell('Backpack unloaded into your storehouse.');};
 function connect(visit){if(socket)return;socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/kingdom-visits');tell('Connecting to the kingdom…');socket.onopen=()=>send({type:visit?'visit':'host',code:visit,layout,name:playerName,avatar:av,color:/^#[0-9a-f]{6}$/i.test(COL[av.c])?COL[av.c]:'#e4b4cf',shape:av.p});socket.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
  if(m.type==='joined'){id=m.id;view?.spawn(m.spawn);invite=new URL(location.href);invite.search='';invite.hash='';invite.searchParams.set('kingdom',m.code);if(pendingFriend){inviteFriend(pendingFriend);pendingFriend=null;}tell(owner?'Kingdom open. Press Copy invite to share. Keep this kingdom open while friends visit.':'Welcome! Walk with WASD, arrow keys, or the on-screen controls.');overlay.querySelector('[data-invite]').textContent='Copy invite';}
  if(m.type==='state'){if(!owner){layout=m.layout;view?.layout(layout);}view?.players(m.players,id,m.toys);overlay.querySelector('b').textContent=(owner?'My kingdom':'Friend’s kingdom')+' · '+m.players.length+' here';}
  if(m.type==='error')tell(m.message);
  if(m.type==='closed'){tell(m.message);view?.players([],id);}
 };socket.onerror=()=>tell('Connection failed. Leave and reopen the kingdom to try again.');socket.onclose=()=>{socket=null;invite=null;if(!stopped)view?.players([],id);if(!stopped)tell(owner?'Invites are offline. Press Invite friends to open a new visit.':'This visit has ended. Leave and ask the host for a new invite.');overlay.querySelector('[data-invite]').textContent='Invite friends';};}
 overlay.querySelector('[data-invite]').onclick=async()=>{if(!invite){connect();return;}try{await navigator.clipboard.writeText(invite.href);tell('Invite copied. Friends can visit while you keep this kingdom open.');}catch{tell('Copy this invite: '+invite.href);}};
 try{view=Squishy3D.walkEstate(overlay.querySelector('canvas'),{avatar:av,color:/^#[0-9a-f]{6}$/i.test(COL[av.c])?COL[av.c]:'#e4b4cf',boing:()=>{snd('boing');tell('Rooftop bounce! Steer toward another building.');},placing:()=>{if(center.hidden!==placing)center.hidden=placing;return placing},sprint:()=>actions.running,input:()=>({turn:Number(!!keys.j)-Number(!!keys.l),x:stick.x+(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),z:stick.y+(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0)}),tell, toy:(action,yaw)=>send({type:'toy',action,yaw}),move:p=>send({type:'move',...p})});refresh();}catch{tell('3D could not start on this device. Close this view and enable WebGL to walk around.');}
 overlay.querySelector('canvas').onclick=e=>{if(view?.dragged())return;const point=view?.pick(e.clientX,e.clientY);if(placing)place(point);else if(point)view?.walk(point);};
 estateWorldSession={close,inviteFriend,get holding(){return view?.carry()},get peerMoves(){return view?.peerMoves||[]},get position(){return view?.position;},get height(){return view?.height;},get roof(){return view?.roof;},get peers(){return view?.peerCount||0;},get invite(){return invite?.href;},get owner(){return owner;},place,project:p=>view?.project(p), get layout(){return layout;}};
 if(code)connect(code);else tell('Walk with WASD, arrow keys, or tap the ground. Choose a building, then tap Place / move.');
 overlay.querySelector('[data-exit]').focus();
}
const estateInviteCode=new URL(location.href).searchParams.get('kingdom');
if(/^[a-f0-9]{16}$/.test(estateInviteCode||'')){
 const visit=document.createElement('button');visit.className='estate-visit-invite';visit.textContent='Visit invited kingdom';visit.onclick=()=>{enterEstateWorld(estateInviteCode);visit.remove();};document.body.append(visit);
}
