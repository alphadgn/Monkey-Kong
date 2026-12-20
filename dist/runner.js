// A side-view skeleton in game pixels. The root is the runner's ground contact.
// Phase follows distance travelled, so a slower joystick push also slows the feet.
const tau=Math.PI*2;
const mix=(a,b,u)=>a+(b-a)*u;
const point=(x,y)=>({x,y});
const blend=(p,q,t)=>point(mix(p.x,q.x,t),mix(p.y,q.y,t));
function joint(a,b,upper,lower,bend){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.max(.001,Math.hypot(dx,dy));
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  const offset=Math.sqrt(Math.max(0,upper*upper-along*along))*bend;
  return point(a.x+(dx*along+dy*offset)/d,a.y+(dy*along-dx*offset)/d);
}
// Toe-off, heel recovery, knee drive and the next landing. A planted shoe
// travels back one world pixel for each pixel of forward travel.
const swing=[
  [.32,-12.16,-5.2,0],[.39,-16.1,-10.2,.54],[.48,-16.8,-16.7,.96],
  [.56,-13.6,-19,1.14],[.65,-6.2,-17.2,.91],[.75,3.7,-14.3,.39],
  [.84,12.3,-12,-.10],[.91,16.1,-9.3,-.29],[.96,15.1,-6.9,-.15],[1,12.16,-5.2,0]
];
function stepAt(t){
  if(t<=.32)return {x:12.16-76*t,y:-5.2,angle:0};
  let i=1;while(i<swing.length-1&&swing[i][0]<t)i++;
  const a=swing[i-1],b=swing[i],u=(t-a[0])/(b[0]-a[0]);
  return {x:mix(a[1],b[1],u),y:mix(a[2],b[2],u),angle:mix(a[3],b[3],u)};
}
// Each foot steps out in turn. Bend into the beat, spring, then absorb the landing.
export function celebration(t){
  const phase=Math.max(0,Math.min(t,1.8));
  const ramp=(a,b)=>Math.min(1,Math.max(0,(phase-a)/(b-a)));
  const beat=(a,b)=>Math.sin(Math.PI*ramp(a,b));
  const left=beat(.4,.8),right=beat(.8,1.2);
  const flight=ramp(1.2,1.6);
  const lift=4*flight*(1-flight);
  return {x:7*(right-left),y:-13*lift,turn:.23*(left-right),
    dip:4*beat(0,.4)+3*(left+right)+3*beat(1.08,1.2)+4*beat(1.6,1.8),
    raise:ramp(0,.23),left,right,lift};
}
export function pose(p,time){
  const dance=p.dance===undefined?null:celebration(p.dance);
  const climb=p.ladder,air=!climb&&p.floor<0;
  const phase=p.stride||0,pace=p.pace||0;
  const run=pace>.004?Math.min(1,Math.sqrt(pace)*1.12):0;
  const push=Math.cos((phase-.145)*2*tau);
  const armDrive=Math.cos((phase+.078)*tau);
  const cycle=climb?(climb.bottom-p.y)/13*Math.PI:0;
  const float=Math.cos(time*3.5);
  const hip=point(0,climb?-19:air?-21:mix(-21.5+float*.35,-21+push*1.94,run));
  if(dance)hip.y+=dance.dip;
  const torsoAngle=dance?dance.turn-.2:climb?-.26:air?-.08:mix(-.225,.021+armDrive*.036,run);
  function side(near){
    const sign=near?1:-1;
    const drive=armDrive*sign;
    const foot=stepAt((phase+(near?0:.5))%1);
    let ankle=blend(point(-sign*5.5,-5.2),foot,run);
    let angle=foot.angle*run;
    let wrist;
    const hipJoint=point(hip.x-sign*1.8,hip.y);
    const sx=near?-2.7:6,sy=near?-13.7:-12.5;
    const shoulder=point(sx*Math.cos(torsoAngle)-sy*Math.sin(torsoAngle),
      hip.y+sx*Math.sin(torsoAngle)+sy*Math.cos(torsoAngle));
    if(dance){
      const kick=near?dance.left:dance.right;
      const swing=near?dance.right:dance.left;
      ankle=point(-sign*(6+6*kick+3*dance.lift),-5.2-kick*7-dance.lift*4);
      angle=sign*(kick*.32+dance.lift*.24);
      wrist=point(shoulder.x-sign*(7+5*dance.raise+3*swing),shoulder.y+14-28*dance.raise+12*kick);
    }else if(climb){
      const reach=Math.cos(cycle)*sign;
      ankle=point(-sign*7.5,-10.6+reach*6);
      angle=-.08+Math.sin(cycle)*sign*.12;
      wrist=point(-sign*10.4,shoulder.y-7.6-reach*6.7);
    }else if(air){
      const rise=Math.min(1,Math.max(0,(337-p.vy)/674));
      const tuck=Math.sin(rise*Math.PI);
      ankle=near?point(12-4*rise,-9-5*tuck):point(-13+5*rise,-12-5*tuck);
      angle=near?-.16:.86-.5*rise;
      wrist=near?point(shoulder.x-14,shoulder.y+6):point(shoulder.x+11,shoulder.y-10);
    }else{
      const back=point(shoulder.x-14,shoulder.y+8.3);
      const front=point(shoulder.x+16.5,shoulder.y+3.3);
      const race=blend(front,back,(drive+1)*.5);
      race.y+=5.7*(1-drive*drive);
      const rest=point(shoulder.x+(near?-1.5:5.2),shoulder.y+15+float*.44);
      wrist=blend(rest,race,run);
    }
    const knee=joint(hipJoint,ankle,11.7,11.2,climb?-sign:1);
    const elbow=joint(shoulder,wrist,10.2,9.5,climb?sign:-1);
    return {hip:hipJoint,knee,ankle,angle,shoulder,elbow,wrist};
  }
  return {hip,torsoAngle,near:side(true),far:side(false),run,air};
}

function sprite(img,d,w,h,ox=0,oy=0,rotate=0){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.translate(ox,oy);ctx.rotate(rotate);
  const mask=new Path2D(d);ctx.clip(mask);ctx.drawImage(img,0,0);
  return c;
}
export function playerParts(assets,head){
  // Preserve the approved jersey, clenched hand and white sneaker as independent parts.
  const shirt=sprite(assets.hero,
    'M115 117 L119 103 L145 109 L139 123 L155 139 L143 159 L132 160 Q125 185 110 193 Q88 200 66 184 L67 176 L84 150 L76 150 L75 122 L104 120 Z',
    98,101,-62,-99);
  const hand=sprite(assets.hero,
    'M191 150 Q192 138 201 136 L207 138 Q216 132 220 136 Q226 135 226 142 L230 151 Q234 160 225 164 L217 169 L195 174 Z',
    47,45,-188,-132);
  const shoe=sprite(assets.cover,
    'M356 1192 Q357 1185 363 1187 L371 1187 L376 1182 L378 1175 L389 1171 L399 1178 L406 1177 Q421 1175 424 1192 L424 1195 Q399 1204 359 1213 Z',
    76,40,-34,-1226,.259);
  return {shirt,head,hand,shoe};
}
function stroke(g,a,b,width,color){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
}
const ink='#08091d';
function limb(g,a,b,c,wide,thin,primary,lit){
  stroke(g,a,b,wide+2.4,ink);stroke(g,b,c,thin+2.4,ink);
  stroke(g,a,b,wide,primary);stroke(g,b,c,thin,primary);
  const highlight=point(mix(a.x,b.x,.82),mix(a.y,b.y,.82)-1.1);
  stroke(g,point(a.x,a.y-1.3),highlight,1.35,lit);
  stroke(g,point(b.x,b.y-1.05),blend(b,c,.78),.9,lit);
}
function leg(g,l,parts,near){
  limb(g,l.hip,l.knee,l.ankle,6.6,5.1,near?'#353747':'#1a1e31',near?'#646a83':'#383e54');
  g.save();g.translate(l.ankle.x,l.ankle.y);g.rotate(l.angle);
  if(!near)g.globalAlpha=.88;
  g.drawImage(parts.shoe,-5.35,-3.55,16.7,9.6);
  g.restore();
}
function arm(g,l,parts,near){
  limb(g,l.shoulder,l.elbow,l.wrist,5.5,4.6,near?'#48464a':'#302d3a',near?'#797681':'#515066');
  const cuff=blend(l.shoulder,l.elbow,.43);
  stroke(g,l.shoulder,cuff,7.5,ink);
  stroke(g,l.shoulder,cuff,5.65,'#f7f2ef');
  const dx=l.elbow.x-l.shoulder.x,dy=l.elbow.y-l.shoulder.y;
  const seam=blend(l.shoulder,l.elbow,.28);
  g.lineCap='butt';
  stroke(g,point(seam.x+dy*.28,seam.y-dx*.28),point(seam.x-dy*.28,seam.y+dx*.28),1.7,ink);
  g.lineCap='round';
  g.save();g.translate(l.wrist.x,l.wrist.y);
  g.rotate(Math.atan2(l.wrist.y-l.elbow.y,l.wrist.x-l.elbow.x)*.7);
  g.drawImage(parts.hand,-5.4,-5.1,11,10.8);g.restore();
}
export function drawRunner(g,p,t,parts,slope){
  const body=pose(p,t);
  g.save();g.lineCap='round';g.lineJoin='round';
  if(p.dance!==undefined){
    const dance=celebration(p.dance);g.translate(dance.x,dance.y);
  }
  if(p.floor>=0){
    g.rotate(Math.atan(slope*p.dir));
    g.fillStyle='rgba(5,6,25,.48)';g.beginPath();g.ellipse(0,.35,15.5,1.85,0,0,tau);g.fill();
  }
  leg(g,body.far,parts,false);
  arm(g,body.far,parts,false);
  leg(g,body.near,parts,true);
  g.save();g.translate(0,body.hip.y);g.rotate(body.torsoAngle);
  g.fillStyle='#242639';g.strokeStyle=ink;g.lineWidth=1.3;
  g.beginPath();g.ellipse(0,-.4,7.9,4.45,0,0,tau);g.fill();g.stroke();
  g.drawImage(parts.shirt,-8.8,-21.8,22.2,23.4);
  g.drawImage(parts.head,-5.1,-43.2,33.6,32.9);
  g.restore();
  arm(g,body.near,parts,true);
  g.restore();
}
