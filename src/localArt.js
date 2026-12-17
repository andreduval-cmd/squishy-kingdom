// Build the same recognizable silhouettes at street scale and as indoor exhibits.
export function landmark(g,zone,{mesh,box,ball,cylinder,cone,star},color){
  const cream='#fff6dc',gold='#ffbc31',leaf='#23aa72';
  switch(zone){
    case 0:
      for(let i=-1;i<=1;i++){
        const h=i?1.6:2.6;
        box(g,i?color:gold,i,h/2,0,.94,h,1);
        for(let y=.5;y<h;y+=.66)box(g,cream,i,y,.52,.55,.25,.1);
      }
      mesh(g,star,gold,0,3,0,.52,.52,.52);
      break;
    case 1:
      mesh(g,cylinder,cream,0,1,0,.15,2,.15);
      ball(g,'#ff5d94',0,2.1,0,1.18,1.18,.4);
      for(let i=0;i<22;i++){
        const a=i*.51,r=.045*i;
        ball(g,cream,r*Math.cos(a),2.1+r*Math.sin(a),.4-r*.16,.134);
      }
      break;
    case 2:
      mesh(g,cylinder,'#95543c',0,.55,0,.2,1.1,.2);
      for(let i=0;i<3;i++){
        const size=1.25-i*.25;
        mesh(g,cone,'#398184',0,1+i*.8,0,size,1.8,size);
        mesh(g,cone,cream,0,1.28+i*.8,0,size*.87,1.46,size*.87);
      }
      break;
    case 3:case 8:
      mesh(g,cylinder,'#af5c3d',0,1.15,0,.23,2.3,.23);
      for(let j=0;j<7;j++){
        const a=j*6.283/7;
        ball(g,leaf,.68*Math.sin(a),2.35,.68*Math.cos(a),.44,.22,1.04).rotation.y=a;
      }
      for(let i=-1;i<=1;i++)ball(g,zone===8?gold:'#8b462a',i*.31,2,.29,.22);
      break;
    case 4:
      ball(g,color,0,1.6,0,1.09);
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10;
        ball(g,i%2?gold:cream,1.58*Math.cos(a),1.6+.64*Math.cos(a),1.58*Math.sin(a),.26,.13,.26);
      }
      mesh(g,star,cream,.95,2.85,0,.38,.38,.38);
      break;
    case 5:
      mesh(g,cylinder,cream,0,.85,0,.58,1.7,.58);
      ball(g,'#f24953',0,1.82,0,1.55,.96,1.55);
      for(let i=0;i<7;i++)ball(g,cream,1.09*Math.sin(i*.898),2.46,1.09*Math.cos(i*.898),.22,.13,.22);
      break;
    case 6:
      ball(g,gold,0,1.55,0,1.18,1.18,.26);
      for(let i=0;i<10;i++){
        const a=i*.628;
        box(g,gold,1.26*Math.sin(a),1.55+1.26*Math.cos(a),0,.44,.48,.36).rotation.z=-a;
      }
      ball(g,color,0,1.55,0,.75,.75,.36);ball(g,cream,0,1.55,0,.28,.28,.45);
      break;
    case 7:
      for(let i=-1;i<=1;i++)ball(g,cream,i,1,0,1,i?.72:1.44,1);
      mesh(g,star,gold,0,2.8,0,.54,.54,.54);
  }
}
