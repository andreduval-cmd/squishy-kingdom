// In each city the four entries follow the lot order in regionModel.
// Each room has a scene shared by friends and a personal challenge.
const venues=[
  [['Crown cupcakes','recipe','Flour Milk Berry Cream'],['Bounce league','ball','jelly'],['Taxi dispatch','carry','Fare Taxi Bags Van'],['Window lights','switch','windows']],
  [['Sugar rush','catch','Mint'],['Cake orders','recipe','Cake Icing Jam Cherry'],['Gumball fuel','sum',7],['Gingerbread twins','pairs','Gum Toffee']],
  [['Ski patrol','carry','Skier Lodge Cub Den'],['Avalanche hush','sneak','lift'],['Ice rink','ball','snowball'],['Chalet choir','music','chimes']],
  [['Pearl twins','pairs','Pearl Shell'],['Beacon rescue','switch','beacons'],['Tide pool','catch','Buoy'],['Reef nursery','carry','Egg Nest Fish Reef']],
  [['Moon samples','sum',9],['Planet song','music','planets'],['Rocket ignition','switch','engines'],['Meteor watch','sneak','telescope']],
  [['Sleeping owl','sneak','nest'],['Root rescue','carry','Seed Soil Rain Root'],['Acorn twins','pairs','Nut Leaf'],['Fairy feast','recipe','Honey Mint Plum Dew']],
  [['Locksmith','switch','locks'],['Clock chimes','music','bells'],['Gear count','sum',8],['Cuckoo chase','catch','Bird']],
  [['Sorting room','carry','Mail Box Gift Sled'],['Wind sprint','sneak','dock'],['Cloud polo','ball','cloud'],['Sky lullaby','music','harps']],
  [['Gem twins','pairs','Jade Ruby'],['Desert bloom','recipe','Sand Seed Water Sun'],['Solar charge','sum',6],['Sunset cup','ball','sunstone']]
];
const venueBit=(zone,lot)=>2**(zone*4+lot);
// Arithmetic keeps all 36 bits, including the four above the JS bitwise range.
const venueWon=(zone,lot)=>Math.floor(indoorWins/venueBit(zone,lot))%2===1;
function visitVenue(lot){
  if(!expedition||expedition.passenger)return toast('Hop off the shared ride first.');
  if(['race','chase'].includes(expedition.mode))return toast('Finish the race or chase first.');
  const [x,y]=expedition.lots[lot];
  closeModal();parkSpot(x,y<400?182:615);enterVenue(lot);
}
function enterVenue(lot){
  const t=expedition;
  if(!t||t.passenger||roadPlan||!t.lots[lot])return;
  const [title,type,item]=venues[t.zone][lot];
  const order=[0,1,2,3];
  for(let i=3;i;i--){
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  const words=String(item).split(' ');
  const r=room={venue:true,lot,type,title,item,zone:t.zone,id:'venue'+t.zone+'-'+lot,
    b:{n:t.lots[lot][2],c:t.theme[3]},accent:t.theme[4],kind:type==='ball'?2:3,
    p:{x:400,y:579,ph:0},frame:0,score:0,lastPad:-1,idle:0,goal:400,
    ball:{x:400,y:495,vx:0,vy:0},hard:type==='ball'&&t.zone>=7,
    points:pads.map(p=>p.slice()),labels:[],order,active:[],chosen:[],matched:[]};
  t.vx=t.vy=t.z=t.vz=0;t.share=false;t.build=false;
  WS.k={};WS.vx=WS.vy=0;destination=roadPlan=null;
  $('tripTools').hidden=$('tripArrow').hidden=true;
  $('map').textContent='Exit';WS.near={n:'Adventure',go:venueGuide};
  $('wgo').textContent=WS.near.n;$('wgo').disabled=false;
  window.Squishy3D?.resetLook();unlock();snd('sparkle');saveSoon();
  switch(type){
    case 'recipe':
      r.order=[0,1,2,3].map(i=>order.indexOf(i));
      r.labels=order.map(i=>words[i]);r.brief='Mix in order. Walk to '+words.join(', ')+'.';break;
    case 'carry':
      r.labels=order.map(i=>words[i]);r.order=[0,1,2,3].map(i=>order.indexOf(i));
      r.brief='Bring '+words[0]+' to '+words[1]+', then '+words[2]+' to '+words[3]+'.';break;
    case 'music':
      r.labels=['1','2','3','4'];r.order.push(order[0]);
      r.brief='Play the '+item+' in this order. '+r.order.map(i=>i+1).join(', ');break;
    case 'ball':r.brief='Push the '+item+' through the gold goal.';break;
    case 'sum':
      r.labels=order.map(i=>String(i+1));r.brief='Make '+item+' by adding different pads. Step again to subtract.';break;
    case 'switch':
      r.active=order.slice(0,2);r.brief='Light all four '+item+'. Each pad flips itself and the next number. Four flips one.';break;
    case 'catch':
      r.points=[[400,440]];r.labels=[item];r.brief='Catch the moving '+item+' four times.';break;
    case 'pairs':
      r.faces=order.map(i=>words[i%2]);r.brief='Step on two tiles to find a pair. Match both pairs.';break;
    case 'sneak':
      r.points=[[400,414]];r.labels=[item];r.brief='Reach the '+item+'. Walk on GO and freeze on STOP.';break;
  }
  openHalls(r);venueHint(r);toast(r.b.n+' · '+r.title);speakGuide(r.brief);
}
function venueGuide(){
  const r=room;if(!r?.venue)return;
  busy=true;WS.k={};destination=null;
  modal(`<h2>${r.title}</h2><p>${parks[r.zone][0]} · ${r.b.n}</p>
    <p>${r.brief}</p><p>Walk with the arrows or tap the floor. Choose Exit to return outside.</p>
    <button class="x-btn" onclick="closeModal()">Continue</button>
    <button class="x-btn ghost" onclick="closeModal();enterVenue(${r.lot})">Restart</button>
    ${r.lot===2?'<button class="x-btn ghost" onclick="garage()">Customize ride</button>':''}
    ${r.lot===3?'<button class="x-btn ghost" onclick="homeKit()">Decorate cottage</button>':''}
    <button class="x-btn ghost" onclick="leaveHouse();closeModal()">Go outside</button>`);
}
function finishVenue(r){
  r.done=true;
  const first=!venueWon(r.zone,r.lot),xp=first?120:30;
  if(first)indoorWins+=venueBit(r.zone,r.lot);
  estateReward(r.zone);busy=true;WS.k={};destination=null;parkReward(xp,r.title);
  roomHint('★ '+r.title+' complete');
  modal(`<h2>★ ${r.title}</h2><p>+${xp} XP · +${xp/2} coins</p>
    <p>${parks[r.zone][0]} · ${[0,1,2,3].filter(i=>venueWon(r.zone,i)).length} / 4 indoor adventures</p>
    <button class="x-btn" onclick="closeModal()">Explore the building</button>
    <button class="x-btn" onclick="leaveHouse();closeModal()">Go outside</button>
    <button class="x-btn ghost" onclick="closeModal();enterVenue(${r.lot})">Play again</button>
    <button class="x-btn ghost" onclick="leaveHouse();cityMenu()">Local map</button>`);
}
function venueHint(r){
  let hint=r.brief;
  switch(r.type){
    case 'recipe':case 'carry':
      r.active=[r.order[r.score]];
      hint=(r.type==='recipe'?'Add ':r.score%2?'Deliver to ':'Pick up ')+r.labels[r.active[0]]+' · '+r.score+'/4';break;
    case 'music':hint='Play '+r.item+' · '+r.order.slice(r.score).map(i=>i+1).join(' → ');break;
    case 'sum':hint='Add to '+r.item+' · Total '+r.score;break;
    case 'switch':
      r.labels=pads.map((_,i)=>(i+1)+(r.active.includes(i)?' ON':' OFF'));
      hint='Light all '+r.item+' · Flip two at once';break;
    case 'pairs':
      r.labels=r.faces.map((face,i)=>r.matched.includes(i)||r.chosen.includes(i)?face:'?');
      hint='Match pairs · '+r.matched.length/2+'/2';break;
    case 'catch':hint='Catch '+r.item+' · '+r.score+'/4';break;
    case 'sneak':hint=r.stop?'STOP · Stay still':'GO · Reach the '+r.item;break;
  }
  roomHint(hint);
}
function stepVenue(r){
  if(r.type==='catch'){
    const a=r.frame*.018+r.score*Math.PI;
    r.points[0]=[400+92*Math.sin(a),487+62*Math.cos(a)];
  }
  if(r.type==='sneak'){
    const tick=r.frame%130,stop=tick>=39;
    if(!!r.stop!==stop){r.stop=stop;venueHint(r);snd(stop?'boing':'chime')}
    if(stop&&tick>54&&WS.mv){
      r.p.y=579;r.p.x=400;WS.vx=WS.vy=0;destination=null;
      r.frame=0;r.stop=false;venueHint(r);toast('Try again! Stop when the sign changes.');return;
    }
  }
  if(r.hideAt){
    if(r.frame<r.hideAt)return;
    r.hideAt=0;r.chosen=[];venueHint(r);
  }
  const i=r.points.findIndex(q=>nearby(r.p,q,25));
  if(i===r.lastPad)return;
  r.lastPad=i;if(i<0)return;
  switch(r.type){
    case 'recipe':case 'carry':case 'music':
      if(r.type==='music'&&!muted&&actx){
        const hz=[392,494,587,784][i];tone(actx.currentTime,hz,hz,.55);
      }
      if(i!==r.order[r.score])return;
      if(++r.score===r.order.length)return finishHouse();
      break;
    case 'sneak':if(!r.stop)return finishHouse();r.lastPad=-1;return;
    case 'catch':if(++r.score===4)return finishHouse();break;
    case 'sum':case 'switch':
      for(const j of r.type==='sum'?[i]:[i,(i+1)%4]){
        if(r.active.includes(j))r.active.splice(r.active.indexOf(j),1);else r.active.push(j);
      }
      if(r.type==='switch'&&r.active.length===4)return finishHouse();
      if(r.type==='sum'){
        r.score=r.active.reduce((total,j)=>total+Number(r.labels[j]),0);
        if(r.score===r.item)return finishHouse();
      }
      break;
    case 'pairs':
      if(r.matched.includes(i)||r.chosen.includes(i))return;
      r.chosen.push(i);
      if(r.chosen.length===2){
        if(r.faces[r.chosen[0]]===r.faces[i]){
          r.matched.push(...r.chosen);r.active=r.matched;r.chosen=[];
          if(r.matched.length===4)return finishHouse();
        }else r.hideAt=r.frame+55;
      }
      break;
  }
  snd('coin');venueHint(r);
}
function drawVenue(c,r){
  c.fillStyle=r.accent;c.fillRect(250,380,300,16);
  c.fillStyle='#482145';c.font='bold 14px sans-serif';c.fillText(r.b.n,400,393);
  if(r.kind===2)return;
  r.points.forEach(([x,y],i)=>{
    c.fillStyle=r.active.includes(i)?'#ffcb36':'#fff6dc';
    c.beginPath();c.roundRect(x-32,y-17,64,34,12);c.fill();
    c.fillStyle='#482145';c.fillText(r.labels[i],x,y+5,60);
  });
}
