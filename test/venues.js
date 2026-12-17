// Runs inside the game page. Use the same doorway actions and simulation as the player.
export function checkVenues(){
  const previous=passport[0],stamps=passport[1],stars=starsWon;
  for(let z=0;z<9;z++){
    startTrip(z,true);
    for(let lot=0;lot<4;lot++){
      const [x,y]=expedition.lots[lot];
      parkSpot(x,y<400?182:615);wstep();
      const before=here(),ride=expedition.ride;
      useNear();
      const r=room;
      if(r?.id!=='venue'+z+'-'+lot)throw Error('Missing door '+z+' '+lot);
      const touch=i=>{
        [r.p.x,r.p.y]=r.points[i];wstep();
      };
      if(r.type==='ball'){
        WS.k={u:true};
        for(let tick=0;tick<110&&!r.done;tick++)wstep();
        WS.k={};
      }else if(r.type==='sneak'){
        for(let tick=0;tick<200&&!r.done;tick++){
          WS.k={u:!r.stop};wstep();
        }
        WS.k={};
      }else if(r.type==='catch'){
        for(let tick=0;tick<25&&!r.done;tick++)touch(0);
      }else if(r.type==='pairs'){
        for(const face of new Set(r.faces))r.faces.forEach((v,i)=>{if(face===v)touch(i)});
      }else if(r.type==='sum'){
        for(const n of [4,3,2,1])if(!r.done&&n+r.score<=r.item)touch(r.labels.indexOf(String(n)));
      }else if(r.type==='switch'){
        const off=[0,1,2,3].filter(i=>!r.active.includes(i));
        for(let i=off[0];i<off[1];i++)touch(i);
      }else r.order.forEach(touch);
      if(!r.done||!venueWon(z,lot))throw Error('Unfinished '+r.title);
      leaveHouse();closeModal();
      if(room||expedition.ride!==ride||here().x!==before.x||here().y!==before.y)throw Error('Exit failed '+r.id);
    }
  }
  const save=encode(),legacy=atob(save).split('.');legacy.pop();
  legacy[0]='19';legacy[legacy.length-1]=legacy.at(-1).split('-').slice(0,13).join('-');
  applyCode(btoa(legacy.join('.')));
  if(indoorWins!==0||passport[1]!==stamps)throw Error('v19 migration');
  applyCode(save);
  if(starsWon!==stars||passport[1]!==stamps||indoorWins!==2**36-1||passport[0]!==previous+36*120)throw Error('Indoor progress lost');
  return indoorWins;
}
