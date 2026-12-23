// Shared by the room server and both renderers. Coordinates are in map units.
globalThis.KingdomRoutes = {
  course:[[400,615],[615,615],[615,390],[615,185],[400,185],[185,185],[185,390],[185,615],[400,615]],
  pillows:[[295,520],[510,510],[510,290],[290,290]],
  phrases:['Hello!','Race with me!','Meet at the fort','Follow me!','Great job!','Thank you!','I need help','See you soon!']
};

// Outdoor coordinates are shared by the renderer, both input modes and the room server.
// The northern road through Whisper Woods joins a three-row network of islands.
Object.assign(KingdomRoutes,{
  origins:[[1360,105],[2360,105],[3360,105],[3360,1105],[2360,1105],[1360,1105],[1360,2105],[2360,2105],[3360,2105]],
  origin(zone){return this.origins[zone]||[0,0]},
  region(x,y){
    if(x<1260)return -1;
    const col=Math.min(2,Math.floor((x-1260)/1000));
    return y<1005?col:y<2005?5-col:6+col;
  },
  global(zone,p){
    const [x,y]=this.origin(zone);
    return {x:p.x+x,y:p.y+y};
  },
  local(zone,p){
    const [x,y]=this.origin(zone);
    return {x:p.x-x,y:p.y-y};
  },
  roads:[
    [990,505,1545,505,-1,0],
    [1975,505,2545,505,0,1],[2975,505,3545,505,1,2],
    [1975,1505,2545,1505,5,4],[2975,1505,3545,1505,4,3],
    [1760,720,1760,1290,0,5],[2760,720,2760,1290,1,4],[3760,720,3760,1290,2,3],
    [1975,2505,2545,2505,6,7],[2975,2505,3545,2505,7,8],
    [1760,1720,1760,2290,5,6],[2760,1720,2760,2290,4,7],[3760,1720,3760,2290,3,8]
  ],
  onRoad(x,y,margin=0){
    return this.roads.some(([a,b,c,d])=>x>=a-35+margin&&x<=c+35-margin&&y>=b-35+margin&&y<=d+35-margin);
  }
});
// Shared rooms and solo games light the same thirteen bridge beacons.
KingdomRoutes.beacons=function(x,y){
  return this.roads.reduce((mask,[a,b,c,d],i)=>
    Math.hypot(x-(a+c)/2,y-(b+d)/2)<62?mask|(1<<i):mask,0);
};

// Street, facade, trim, evening sky and local emblem for the map and renderers.
KingdomRoutes.styles=[
  ['#6156a0','#fb7196','#ffd357','#977edb','♛'],
  ['#c75b95','#ffc2de','#ad6ad5','#fd9ab0','🍬'],
  ['#789ccc','#88b7e8','#356599','#aac1ff','❄'],
  ['#329fae','#ff9668','#127587','#5f93d8','⚓'],
  ['#493d89','#8263cc','#53ebed','#261956','✦'],
  ['#a97750','#aace68','#257658','#325975','🍄'],
  ['#47716b','#e6944f','#185665','#775072','⚙'],
  ['#7ca7df','#fff4de','#eb6587','#e4b2f7','☁'],
  ['#cf8752','#ffbb62','#008581','#e96763','☀']
];

// Treasure landmarks are in local map units. Slot 3 is the breakable hatch.
KingdomRoutes.finds=zone=>{
  if(zone===-1)return [[266,462],[314,552],[531,554],[536,347],[268,369],[700,530]];
  const locations=[[323,570],[116,291],[683,482],[378,256],[465,565],[630,300]];
  return locations.map(([x,y])=>[zone%2?800-x:x,zone%3===2?800-y:y]);
};

// One ordered route per bridge, shared in both directions.
KingdomRoutes.trails=[
  ['sky','yarn'],['arena','rescue'],['rescue','sky','arena'],
  ['sky','arena','yarn'],['yarn','rescue','sky'],
  ['yarn','arena'],['sky','rescue','yarn'],['arena','sky','rescue'],
  ['rescue','arena','yarn','sky'],['sky','yarn','arena','rescue'],
  ['arena','yarn','sky'],['yarn','sky','rescue','arena'],['rescue','sky','yarn','arena']
];
KingdomRoutes.dungeonRoads=[2,5,7,10,12];
for(const i of KingdomRoutes.dungeonRoads)KingdomRoutes.trails[i].push('dungeon');
KingdomRoutes.events={dungeon:'Moonstone Hollow',arena:'Pillow Rumble',sky:'Sky Stitch',rescue:'Cloud Rescue',yarn:'Yarn Rally'};
KingdomRoutes.outposts=[[6,6],[794,6],[794,794],[6,794]];
KingdomRoutes.bridge=function(from,to){
  return this.roads.findIndex(([,,,,a,b])=>a===from&&b===to||a===to&&b===from);
};
KingdomRoutes.connected=function(from,to,progress=[]){
  const seen=new Set([from]);
  for(const z of seen){
    this.roads.forEach(([,,,,a,b],i)=>{
      if(progress[i]!==this.trails[i].length)return;
      if(a===z)seen.add(b);
      if(b===z)seen.add(a);
    });
  }
  return seen.has(to);
};
