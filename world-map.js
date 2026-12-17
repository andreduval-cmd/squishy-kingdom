(() => {
  const stage=document.getElementById('wstage');
  const style=document.createElement('style');style.textContent=`
  .kingdom-map{position:absolute;right:14px;top:52px;z-index:8;width:142px;padding:8px;border:1px solid #d4c4d5;border-radius:18px;background:#fffbf2ed;color:#57425f;box-shadow:0 5px 18px #44324822;cursor:pointer;font:600 11px Geist, sans-serif}
  .kingdom-map canvas{display:block;width:100%;height:140px;border-radius:10px;margin:5px 0}.kingdom-map small{display:block;line-height:1.4;font-size:10px}
  .kingdom-atlas{width:min(700px,92vw);max-height:85dvh;overflow:auto;border:1px solid #d4c4d5;border-radius:22px;padding:24px;background:#fffbf2;color:#57425f}.kingdom-atlas::backdrop{background:#39294288}.kingdom-atlas header{display:flex;align-items:center;justify-content:space-between}.kingdom-atlas button{min-height:44px;border:1px solid #d4c4d5;border-radius:12px;background:#f5eaf2;color:#57425f;padding:10px;cursor:pointer}.kingdom-atlas h2{margin:0}.kingdom-destinations{display:grid;grid-template-columns:1fr 1fr;gap:8px}.kingdom-destinations button{text-align:left}.kingdom-atlas p{line-height:1.6;font-size:13px}
  @media(max-width:600px){.kingdom-map{width:102px;right:10px;top:51px;padding:6px}.kingdom-map canvas{height:94px}.kingdom-map small{font-size:9px}.kingdom-destinations{grid-template-columns:1fr}}
  `;document.head.append(style);
  const button=document.createElement('button');button.className='kingdom-map';button.setAttribute('aria-label','Open world map and choose a destination');button.innerHTML='<span>World map ↗</span><canvas width="232" height="312" aria-hidden="true"></canvas><small>You are here</small>';stage.append(button);
  const canvas=button.querySelector('canvas'),ctx=canvas.getContext('2d'),hint=button.querySelector('small');
  const dialog=document.createElement('dialog');dialog.className='kingdom-atlas';dialog.setAttribute('aria-labelledby','atlas-title');dialog.innerHTML='<header><h2 id="atlas-title">Explore the kingdom</h2><button aria-label="Close world map">✕</button></header><p>Choose a destination to mark it on your map. The arrow points toward your destination; follow paths around buildings. Gates may require a higher league.</p><div class="kingdom-destinations"></div><p>● You · ◆ Destination · rectangles: buildings · lines: league gates</p><button data-clear>Clear destination</button>';document.body.append(dialog);
  dialog.querySelector('header button').onclick=()=>dialog.close();dialog.querySelector('[data-clear]').onclick=()=>{target=null;dialog.close();};dialog.addEventListener('close',()=>button.focus({preventScroll:true}));
  let target=null;
  const destinations=()=>{const d=kingdom3DBridge.read();return [...d.buildings.map(b=>({name:b.n,x:b.x+b.w/2,y:b.y+b.h+22,league:b.lg||0})),{name:'Cozy Corner',x:d.cozy.x+d.cozy.w/2,y:d.cozy.y+30},{name:'Kingdom portal',x:d.portal.x+d.portal.w/2,y:d.portal.y+d.portal.h+20}];};
  button.onclick=()=>{const d=kingdom3DBridge.read(),list=dialog.querySelector('.kingdom-destinations');list.replaceChildren();for(const place of destinations()){const el=document.createElement('button');el.textContent=place.name+(place.league>d.league?' · League '+place.league+' required':'');el.onclick=()=>{target=place;dialog.close();};list.append(el);}dialog.showModal();};
  function draw(){if(document.hidden||document.getElementById('world').hidden)return;const d=kingdom3DBridge.read();ctx.clearRect(0,0,232,312);ctx.fillStyle='#dce6c8';ctx.fillRect(0,0,232,312);ctx.fillStyle='#c5dcdf';ctx.fillRect(160,220,72,92);ctx.strokeStyle='#fff4dc';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(80,0);ctx.lineTo(80,218);ctx.moveTo(0,101);ctx.lineTo(160,101);ctx.stroke();
    for(const b of d.buildings){ctx.fillStyle=b.c;ctx.strokeStyle='#9f819b';ctx.fillRect(b.x/5,b.y/5,b.w/5,b.h/5);ctx.strokeRect(b.x/5,b.y/5,b.w/5,b.h/5);}
    for(const gate of d.gates){ctx.strokeStyle=gate.lg>d.league?'#aa526d':'#9bac8a';ctx.setLineDash([3,3]);ctx.beginPath();ctx.moveTo(0,gate.y/5);ctx.lineTo(160,gate.y/5);ctx.stroke();}ctx.setLineDash([]);
    for(const peer of d.peers){if(peer.scene!=='world')continue;ctx.fillStyle='#a886c4';ctx.beginPath();ctx.arc((peer.tx??peer.x)/5,(peer.ty??peer.y)/5,2.5,0,Math.PI*2);ctx.fill();}
    const x=d.player.x/5,y=d.player.y/5;
    if(target){const dx=target.x-d.player.x,dy=target.y-d.player.y,dist=Math.hypot(dx,dy);ctx.fillStyle='#b16f99';ctx.save();ctx.translate(target.x/5,target.y/5);ctx.rotate(Math.PI/4);ctx.fillRect(-4,-4,8,8);ctx.restore();ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));ctx.fillStyle='#624568';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(5,-4);ctx.lineTo(5,4);ctx.closePath();ctx.fill();ctx.restore();hint.textContent=dist<40?'Arrived · '+target.name:target.name+(target.league>d.league?' · locked':'');}
    else hint.textContent=d.player.x>800?'Whisper Woods':d.player.y<250?'Upper kingdom':d.player.y>800?'Southern district':'Town centre';
    ctx.fillStyle='#67466c';ctx.strokeStyle='#fffaf2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  setInterval(draw,150);draw();
  window.KingdomMap={get destination(){return target?.name||null;}};
})();
