// Presentation layer. Existing controls own commands, permissions and rewards.
(()=>{
 const app=$('app'),stage=$('wstage'),world=$('world'),icon=plushIcon;
 Object.assign(plushPaths,{
   menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
   coin:'<circle cx="12" cy="12" r="10" fill="#ffce4a"/><circle cx="12" cy="12" r="7" stroke="#fff4ac"/><path d="M12 8v8"/>',
   gem:'<path fill="#71e1e6" d="M2 9l5-6h10l5 6-10 12z"/><path d="M2 9h20M9 9l3 12 3-12-3-6z"/>',
   squish:'<path fill="#ffaacc" d="M5 11C1 1 8 1 10 9h4c2-8 9-8 5 2 6 8 0 11-7 11S-1 19 5 11Z"/><path d="M8 15v1m8-1v1"/>',
   door:'<path fill="#ffd8a6" d="M5 21V9a7 7 0 0 1 14 0v12Z"/><path d="M14 13h1"/>',
   climb:'<path d="M6 3v18M18 3v18M6 6h12M6 12h12M6 18h12"/>',
   talk:'<path fill="#ffd3e5" d="M3 10a9 8 0 1 1 6 8l-5 3 1-6z"/><path d="M9 10h.1m6 0h.1"/>',
   star:'<path fill="#ffdc64" d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>'
 });
 const clean=s=>s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').trim();
 const set=(el,v)=>{if(el.textContent!==v)el.textContent=v};
 stage.insertAdjacentHTML('beforeend','<div id="purse">'+icon('coin')+'<div><b id="balance"></b><small id="income"></small></div>'+icon('gem')+'<b id="gems"></b></div><button id="context"></button><button id="questTip"></button><button id="retreat">Exit</button><button id="courseTitle"></button>');
 const menu=$('playMenu'),ctx=$('context');
 const center=document.createElement('button');
 center.type='button';center.id='recenter';center.className='camera-center';
 center.title=center.ariaLabel='Recenter camera behind character';
 center.innerHTML='<svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8V5Q3 3 5 3H8M16 3H19Q21 3 21 5V8M21 16V19Q21 21 19 21H16M8 21H5Q3 21 3 19V16"/><path fill="#ffdd85" d="M12 6L17 17L12 14.5L7 17Z"/></svg>';
 center.onclick=()=>window.Squishy3D?.recenter();
 center.hidden=true;stage.append(center);
 const chatClose=document.createElement('button');
 chatClose.textContent='Close chat';chatClose.id='hudChatClose';
 chatClose.onclick=()=>world.classList.remove('chatting');
 document.querySelector('.online-panel').prepend(chatClose);
 menu.innerHTML=icon('menu');menu.ariaLabel='Game menu';
 const sheet=document.createElement('dialog');sheet.id='hudSheet';sheet.ariaLabel='Game menu';document.body.append(sheet);
 function open(){
  WS.k={};worldStick.reset();menu.setAttribute('aria-expanded','true');
  const actions=[];
  function button(name,key,action,stay=false){
    actions.push(()=>{if(!stay)sheet.close();if(typeof action==='function')action();else $(action)?.click()});
    return '<button data-tool="'+(typeof action==='string'?action:name)+'" data-cmd="'+(actions.length-1)+'">'+icon(key)+name+'</button>';
  }
  let grid=button('World map','world','city')+button('Local map','home','map')+button('Quests','star','mission')+
   button('Kingdom','crown','my-kingdom')+button('Roof runs','trophy','roof-runs')+button('Treasure','box','treasure-trail')+
   button('Avatar','squish','me')+button('Bag','box','bag')+button('Trade','trade',()=>setTab('trade'));
  if(room)grid=button('Exit','door','map')+button('Guide','help','mission');
  if(expedition&&!room)grid+=button('Rides','world',()=>garage())+button('Honk','volume',()=>cityHorn());
  if(ONLINE.connected)grid+=button('Friends','talk','friends-open')+button('Voice','volume','voice-open')+button('Chat','talk',()=>world.classList.toggle('chatting'));
  if(!$('viewMode').hidden)grid+=button($('viewMode').textContent,'world','viewMode')+button('Zoom out','l','world-zoom-out',true)+button('Zoom in','r','world-zoom-in',true);
  grid+=button(full?'Exit full':'Full screen','world','wideView')+button('How to play','help','help')+button('Settings','settings','gear')+button('Save','save','save');
  grid+=button(muted?'Sound on':'Sound off','volume','mute')+button(mus?'Music off':'Music on','music','music')+button('Ask Mochi','talk','mochi');
  if(!room&&!$('hol').hidden)grid+=button('Daily gift','box','hol');
  if(!$('cpy').hidden)grid+=button('Copy save','save','cpy');
  sheet.innerHTML='<header>Kingdom menu<button id="hudClose" aria-label="Close menu">×</button></header><div class="menuGrid">'+grid+'</div><footer></footer>';
  $('hudClose').onclick=()=>sheet.close();
  sheet.querySelectorAll('[data-cmd]').forEach(b=>b.onclick=actions[b.dataset.cmd]);
  document.querySelectorAll('.x-tabs [data-tab]').forEach(b=>{
    const copy=b.cloneNode(true);copy.removeAttribute('role');copy.onclick=()=>{sheet.close();b.click()};sheet.querySelector('footer').append(copy);
  });
  if(room)sheet.querySelector('footer').hidden=true;
  sheet.showModal();sheet.scrollTop=0;
 }
 menu.onclick=open;sheet.onclose=()=>menu.setAttribute('aria-expanded','false');
 sheet.onclick=e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()};
 $('retreat').onclick=()=>$(roofQuest?'roof-runs':'map').click();
 $('courseTitle').onclick=()=>$(roofQuest?'roof-runs':'mission').click();
 let last='',timer,command;
 const action=(label,key,fn)=>{
   command=fn;
   if(ctx.dataset.text!==label){ctx.dataset.text=label;ctx.innerHTML=icon(key)+'<span></span>';ctx.lastChild.textContent=label}
 };
 let down=null,gestured=false;
 ctx.onpointerdown=e=>{
   gestured=false;down=e.clientY;ctx.setPointerCapture(e.pointerId);
   if(ctx.dataset.text==='Squish'&&AZ.z&&canSq(AZ.z)){
     $('sqz').dispatchEvent(new PointerEvent('pointerdown'));gestured=true;
   }
 };
 ctx.onpointermove=e=>{
   if(down!==null&&!gestured&&down-e.clientY>28&&!room&&onFoot()){
     gestured=true;worldMoves.action('climb');
   }
 };
 ctx.onpointerup=ctx.onpointercancel=ctx.onlostpointercapture=()=>{down=null;sqzStop()};
 ctx.onclick=e=>{if(!gestured||!e.detail){interact();command?.()}gestured=false};
 function interact(){
  const b=activeBody(),p=b.p;
  const area=room?.id||'world'+zoneNow(),items=ONLINE.connected?ONLINE.toys?.[area]:soloToys[area];
  const held=items?.some(t=>t.owner===(ONLINE.id||'solo'));
  if(!room&&onFoot()&&held)return action('Throw','grab',()=>worldMoves.action('grab'));
  if(!$('wgo').disabled&&WS.near&&!WS.near.off){
    const text=clean($('wgo').textContent);
    const label=!room&&$('wgo').textContent.includes('🚪')?'Enter':room||crossing||text.length<=17?text:/talk/i.test(text)?'Talk':/enter|visit|go in/i.test(text)?'Enter':text;
    return action(label,/talk/i.test(text)?'talk':/open|chest/i.test(text)?'box':'door',useNear);
  }
  if(!$('sqz').hidden&&AZ.z&&canSq(AZ.z))return action('Squish','squish',()=>$('sqz').click());
  if(onFoot()){
    if(held||items?.some(t=>!t.owner&&Math.hypot(t.x-p.x/25,t.z-p.y/25,t.y-.46-(b.z||0)/25)<2.35))
      return action(held?'Throw':'Grab','grab',()=>worldMoves.action('grab'));
    if(!room&&!b.roofRun?.active&&window.Squishy3D?.ready){
      const close=expedition?b.lots.some(([x,y])=>Math.abs(p.x-x)<99&&Math.abs(p.y-y)<82):
       BLD.some(l=>!l.soft&&Math.abs(p.x-l.x-l.w/2)<l.w/2+PR+22&&Math.abs(p.y-l.y-l.h/2)<l.h/2+PR+22);
      if(close)return action('Climb','climb',()=>worldMoves.action('climb'));
    }
  }
  action('Squish','squish',()=>($('plush-squeeze')||$('sqz')).click());
 }
 const arrival=document.createElement('div');
 arrival.id='districtArrival';arrival.hidden=true;arrival.setAttribute('role','status');
 stage.append(arrival);
 let district,arrivalTimer;
 function announceDistrict(){
   const zone=zoneNow();
   if(room||roofQuest){arrival.hidden=true;return}
   if(district===zone)return;
   district=zone;
   clearTimeout(arrivalTimer);
   arrival.textContent='✦ '+regionName(zone)+' ✦';
   arrival.hidden=false;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     arrival.getAnimations().forEach(a=>a.cancel());
     arrival.animate([{opacity:0,transform:'translateX(-36px)'},{opacity:1,transform:'none',offset:.1},
       {opacity:1,transform:'none',offset:.9},{opacity:0,transform:'translateX(24px)'}],{duration:2500,easing:'linear',fill:'forwards'});
   }
   arrivalTimer=setTimeout(()=>arrival.hidden=true,2500);
 }
 function update(){
  if(!ONLINE.connected||world.hidden)world.classList.remove('chatting');
  if(world.hidden||!$('start').hidden)return;
  announceDistrict();
  const course=!!(roofQuest||room&&(room.sky||room.arena||room.dungeon||room.yarn||room.vault||room.rescue));
  center.hidden=!window.Squishy3D?.ready||!!(room&&course);
  world.classList.toggle('focused',course);world.classList.toggle('interior',!!room);
  if(!$('balance').dataset.ticking)set($('balance'),$('coins').textContent);set($('income'),$('cps').textContent.split(' ')[0]);if(!$('gems').dataset.ticking)set($('gems'),fmt(estate.cargo[2]));
  menu.classList.toggle('loot',exploring()&&!readyIn(0));
  menu.classList.toggle('quest',starsWon<6||!estate.plots.some(Boolean));
  const title=clean($(roofQuest?'roof-runs':'mission').textContent);
  const raceTime=roofQuest?.race&&roofRace?.start?Math.floor((Date.now()+(ONLINE.clockOffset||0)-roofRace.start)/1000):0;
  set($('courseTitle'),title+(raceTime>0?' · '+raceTime+'s':''));set($('retreat'),roofQuest?'Runs':crossing?'Retreat':'Exit');
  const cottage=!estate.plots.some(Boolean)&&!expedition;
  const quest=room||course?'':cottage?'Build your first cottage':title;
  if(last!==quest){
    last=quest;clearTimeout(timer);const q=$('questTip');q.hidden=!quest;
    q.innerHTML=icon('star')+'<span></span>';q.lastChild.textContent=quest;
    q.onclick=()=>$(cottage?'my-kingdom':'mission').click();timer=setTimeout(()=>q.hidden=true,arrival.hidden?4000:6500);
  }
  interact();
 }
 // Only expose a dismiss action when the original dialog already permits it.
 const exit=document.createElement('button');exit.id='dialogBack';exit.textContent='×';exit.ariaLabel='Close dialog';
 const modalRoot=$('modal');
 new MutationObserver(()=>{
   const original=modalRoot.querySelector('button[onclick="closeModal()"],button[onclick="closeModal();"]');
   if(original&&!exit.isConnected){exit.onclick=()=>original.click();modalRoot.prepend(exit)}
 }).observe(modalRoot,{childList:true});
 $('questTip').hidden=true;
 setInterval(update,100);
})();

// Keep original text values available for the existing game labels and live regions.
(()=>{
 const icon=plushIcon;
 Object.assign(plushPaths,{
   heart:'<path fill="#ff8fad" d="M12 21 3 12C-2 4 8 0 12 6c4-6 14-2 9 6Z"/>',
   lock:'<rect x="4" y="10" width="16" height="12" rx="4" fill="#eabaf6"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
   jump:'<path fill="#ffeaaa" d="m2 12 10-10 10 10h-6v6H8v-6Z"/><path d="M6 22h12"/>',
   leaf:'<path fill="#7fe0bd" d="M5 19Q0 5 21 3q-1 18-16 16Z"/><path d="m3 21 11-11"/>',
   flower:'<path fill="#ffa9c9" d="M8 7a4 4 0 0 1 8 0 4 4 0 0 1 3 8 4 4 0 0 1-7 5 4 4 0 0 1-7-5 4 4 0 0 1 3-8Z"/><circle cx="12" cy="12" r="3" fill="#ffd667"/>',
   check:'<path d="m3 11 6 6L21 5"/>',
   snack:'<circle cx="12" cy="12" r="9" fill="#ffd391"/><path d="M8 10h.4m6-3h.4m1 7h.4m-7 2h.4"/>',
   cloud:'<path fill="#aae0ff" d="M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 2c6 1 4 8-1 8Z"/>',
   rocket:'<path fill="#ffb5c8" d="M7 12Q8 4 21 3q0 12-10 14Z"/><path d="m7 16-4 4m4-8H3l4-4h2m3 9v4l4-4v-2"/>',
   candy:'<path fill="#ffbfdd" d="M5 10 2 5l7 1m10 8 3 5-7-1"/><circle cx="12" cy="12" r="7" fill="#d0bcff"/><path d="M9 16l6-8"/>',
   roll:'<path d="M4 10a8 8 0 1 1 2 8M4 4v7h7"/>',
   grab:'<path fill="#ffd4b7" d="M7 14V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9c0 7-9 8-13 3l-4-6q0-5 5 1Z"/>'
 });
 document.querySelector('.x-top').insertAdjacentHTML('beforeend','<button id="tabBack" aria-label="Return to world">×</button>');
 $('tabBack').onclick=()=>setTab('world');
 $('main').addEventListener('click',e=>{const section=e.target.closest('[data-section]');if(section)setTab(section.dataset.section)});
 document.querySelector('[data-tab=home] span').innerHTML=icon('squish');
 document.querySelectorAll('[data-jump]').forEach(el=>el.innerHTML=icon('jump')+'Jump');
 const symbols={coin:'🪙💰',gem:'💎🔷',box:'🎁📦🎀🎒',trophy:'🏆🥇',world:'🌍🌎🌏🗺',squish:'🐰🐱🐶🐸🐻🐾🧸🐥🐼',heart:'♥❤💗💕💝💖💌',star:'★⭐🌟✨⚡💫',door:'🚪🏠',climb:'🧗',talk:'💬',save:'💾📋',help:'❓',lock:'🔒🔐',check:'✅✔',flower:'🌸🌷🌺🌻',leaf:'🍃🌱🌳🌲🌿🎄',snack:'🍪🍕🍩🍓🍎🍰',cloud:'☁🌤⛅🌦🌈',candy:'🍬🍭🍡',rocket:'🚀🪐',music:'🎵🎶',crown:'👑🏰',trade:'🤝',jump:'⬆',grab:'👆👋'};
 const keys=new Map(Object.entries(symbols).flatMap(([k,list])=>Array.from(list,c=>[c,k])));
 const pattern=/(?:\p{Extended_Pictographic}|[★♥])(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu;
 function decorate(node){
   if(node.nodeType!==3||!node.isConnected||!node.data.match(pattern)||node.parentElement.closest('svg,script,style,textarea,option,.symbol,.online-panel,#friends-panel,#mlog,[contenteditable]'))return;
   const f=document.createDocumentFragment();let at=0;
   for(const m of node.data.matchAll(pattern)){
     f.append(node.data.slice(at,m.index));at=m.index+m[0].length;
     const s=document.createElement('span');s.className='symbol';
     s.innerHTML=icon(keys.get(Array.from(m[0])[0])||'star');
     const source=document.createElement('span');source.hidden=true;source.textContent=m[0];s.append(source);f.append(s);
   }
   f.append(node.data.slice(at));node.replaceWith(f);
 }
 function scan(root){
   if(root.nodeType===3)return decorate(root);
   if(root.nodeType!==1||root.matches('svg,.symbol,canvas'))return;
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
   while(walker.nextNode())nodes.push(walker.currentNode);
   nodes.forEach(decorate);
 }
 scan($('app'));
 new MutationObserver(records=>{
   for(const r of records)for(const n of r.addedNodes)scan(n);
 }).observe($('app'),{subtree:true,childList:true});
})();

// Tips sit outside the modal focus stack. Only their own buttons consume input.
(()=>{
 const card=document.createElement('aside');
 card.id='coach';card.hidden=true;card.setAttribute('aria-live','polite');$('app').append(card);
 const steps=[['Move','Drag the stick or use WASD. Push to the edge to sprint.'],['Jump','Hold Jump or Space for a higher bounce. Swipe down on Jump to roll.'],['Interact','Follow the gold button. It changes near doors, friends and toys.']];
 let step=-1,tip='',seen=new Set();
 function hide(){step=-1;tip='';card.hidden=true;window.speechSynthesis?.cancel()}
 function draw(){
   if(step>=steps.length)return hide();
   const [label,text]=steps[step];
   card.innerHTML='<strong>'+(step+1)+'/3 · '+label+'</strong><p>'+text+'</p><button>Skip</button><button>'+(step===2?'Done':'Next')+'</button>';
   card.hidden=false;card.querySelector('button').onclick=hide;
   card.lastChild.onclick=()=>{step++;draw()};speakGuide(text);
 }
 window.showPlushGuide=()=>{step=0;draw()};
 function hint(id,title,text){
   if(seen.has(id))return;
   try{if(sessionStorage.getItem('hint-'+id))return;sessionStorage.setItem('hint-'+id,'1')}catch{}
   seen.add(id);tip=id;
   card.innerHTML='<strong>'+title+'</strong><p>'+text+'</p><button>Got it</button>';card.hidden=false;
   card.lastChild.onclick=hide;
 }
 setInterval(()=>{
   if(!$('start').hidden||$('ov').classList.contains('on')||document.querySelector('dialog[open]'))return;
   const type=tab==='boxes'?'boxes':tab!=='world'?'':$('world').classList.contains('focused')?'course':
     exploring()&&WS.near&&/chest|dig for|harvest/i.test(WS.near.n)?'treasure':'';
   if(step>=0){if(tab!=='world'||room)hide();else return}
   if(tip&&tip!==type)hide();
   if(type==='boxes')hint(type,'Your first box','Spend coins to meet a new squishy. Check Book → Kingdom for the odds.');
   if(type==='course')hint(type,'Course controls','Tap the gold action for guidance. Tap progress for the rules.');
   if(type==='treasure')hint(type,'Treasure nearby','Use the gold action to collect materials. Find more in Menu → Treasure.');
 },200);
})();

// Visual feedback observes existing balances and sampled jump height only.
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const effects=new Map();
 let previous=[coins,estate.cargo[2]],lastPress;
 document.addEventListener('pointerdown',e=>lastPress={x:e.clientX,y:e.clientY,at:performance.now()},true);
 const point=()=>{
   if(tab==='world'&&window.Squishy3D?.ready){
     const p=room?room.p:here();
     return Squishy3D.project(p.x,p.y,1)||{x:innerWidth/2,y:innerHeight*.58};
   }
   return lastPress&&performance.now()-lastPress.at<1800?lastPress:{x:innerWidth/2,y:innerHeight*.5};
 };
 function fly(el,amount,key){
   const bounds=el.getBoundingClientRect(),from=point();
   from.x+=key==='coin'?-44:44;
   const gain=document.createElement('div');gain.className='payout';
   gain.innerHTML=plushIcon(key)+'+'+fmt(amount);document.body.append(gain);
   const dx=bounds.left+bounds.width/2-from.x,dy=bounds.top+bounds.height/2-from.y;
   gain.style.left=from.x+'px';gain.style.top=from.y+'px';
   const flight=gain.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:0},
     {transform:'translate(-50%,-140%)',opacity:1,offset:.24},
     {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.8)',opacity:0}],
     {duration:740,easing:'ease-in-out'});
   flight.onfinish=()=>gain.remove();
 }
 window.hudTotals=(money,crystals,passive)=>{
   const totals=[money,crystals];
   totals.forEach((value,i)=>{
     const old=previous[i],delta=value-old;
     if(!delta)return;
     const el=i?$('gems'):tab==='world'?$('balance'):$('coins');
     cancelAnimationFrame(effects.get(el));delete el.dataset.ticking;
     if(passive||delta<1||reduce.matches||!el.offsetWidth||!$('start').hidden)return;
     fly(el,delta,i?'gem':'coin');
     const start=performance.now();
     el.dataset.ticking='1';
     function tick(time){
       const t=Math.min(1,Math.max(0,(time-start-220)/430));
       el.textContent=fmt(old+delta*(1-Math.pow(1-t,3)));
       if(t<1)return effects.set(el,requestAnimationFrame(tick));
       delete el.dataset.ticking;
       el.animate([{scale:1},{scale:1.32,color:'#c45a10'},{scale:1}],{duration:300});
       const flash=document.createElement('span');flash.className='glint';flash.innerHTML=plushIcon('star');
       el.append(flash);setTimeout(()=>flash.remove(),400);
     }
     effects.set(el,requestAnimationFrame(tick));
   });
   previous=totals;
 };
 window.hudTabEnter=t=>{
  if(!reduce.matches&&t!=='world')$('main').animate([{opacity:0,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:200,easing:'ease-out'});
 };
 let lastBody,peak=0;
 function observeLand(){
   if(tab==='world'&&!reduce.matches&&!document.hidden&&!$('world').hidden){
     const b=activeBody();
     if(b!==lastBody){lastBody=b;peak=0}
     const lift=b.z||0;
     if(lift>0)peak=Math.max(lift,peak);
     else if(peak){
       if(peak>=16&&window.Squishy3D?.ready&&$('viewMode').textContent!=='3rd person'){
         const p=room?room.p:here(),spot=Squishy3D.project(p.x,p.y,.16);
         if(spot)for(let i=-3;i<=3;i++){
           if(!i)continue;
           const fleck=document.createElement('i');fleck.className='puff';
           fleck.style.left=spot.x+'px';fleck.style.top=spot.y+'px';
           if(Math.abs(i)===2)fleck.innerHTML=plushIcon('heart');
           document.body.append(fleck);
           fleck.animate([{transform:'scale(.5)'},{transform:'translate('+i*9+'px,-9px)'},{transform:'translate('+i*17+'px,'+(-12-Math.abs(i%3)*12)+'px) scale(.4)',opacity:0}],{duration:460,easing:'ease-out'}).onfinish=()=>fleck.remove();
         }
       }
       peak=0;
     }
   }
   requestAnimationFrame(observeLand);
 }
 requestAnimationFrame(observeLand);
})();
