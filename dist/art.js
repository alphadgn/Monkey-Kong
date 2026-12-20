import {playerParts,drawRunner} from './runner.js?v=7';
import {heightAt,bridge} from './courses.js?v=7';
import {DANCE} from './engine.js?v=7';
import {paintEmblems} from './emblems.js?v=7';

// Pixel lettering is drawn locally so the HUD never has to wait for a font.
const font={
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
 D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
 G:[15,16,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],
 J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 0:[14,17,17,17,17,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,6,8,16,31],
 3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],
 6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],
 9:[14,17,17,15,1,1,14],'+':[0,4,4,31,4,4,0],'-':[0,0,0,31,0,0,0],
 ' ':[0,0,0,0,0,0,0],'#':[10,10,31,10,31,10,10]
};
function pixels(s,draw){
  Array.from(s.toUpperCase()).forEach((ch,k)=>{
    (font[ch]||font[' ']).forEach((bits,y)=>{
      for(let x=0;x<5;x++)if(bits&(16>>x))draw(6*k+x,y);
    });
  });
}
export function label(target,s){
  let d='';
  pixels(s,(x,y)=>{d+='M'+(x*4)+' '+(y*4)+'h6v4.4h-6z'});
  target.innerHTML='<span class="sr">'+s+'</span><svg class="pixel" aria-hidden="true" viewBox="0 0 '+(s.length*24-2)+' 28.4"><path d="'+d+'"/></svg>';
}
function type(g,s,x,y,w,h,color){
  const dx=w/(s.length*6-.7),dy=h/7;
  g.fillStyle=color;
  pixels(s,(px,py)=>g.fillRect(x+px*dx,y+py*dy,dx*1.28,dy*1.09));
}
function shape(g,d,fill,stroke,width=1){
  const path=new Path2D(d);
  if(fill){g.fillStyle=fill;g.fill(path)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(path)}
}
function line(g,x,y,u,v,color,width){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=width;g.stroke();
}
function layer(w=1056,h=1408,scale=2){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d',{willReadFrequently:true});g.scale(scale,scale);g.lineJoin='round';return g;
}
function face(g,portrait,x,y,w){
  // The player's face comes directly from the user's square #2931 upload.
  const d='M123 126 Q116 98 130 94 Q177 69 212 87 Q235 82 249 102 L276 94 L272 100 L282 99 L292 122 L290 136 C318 122 336 143 321 174 Q312 192 284 207 C287 217 312 235 297 251 Q272 302 211 290 Q164 280 157 218 L160 206 Q118 218 106 191 Q93 166 110 143 Q116 129 123 126Z';
  g.save();g.translate(x,y);g.scale(w/228,w/228);g.translate(-99,-78);
  const p=new Path2D(d);g.strokeStyle='#100c1d';g.lineWidth=9;g.stroke(p);
  g.clip(p);g.drawImage(portrait,0,0,420,421);g.restore();
}
function sprites(a){
  const head=layer(152,149,1);
  face(head,a.portrait,4,4,144);
  const banana=layer(56,60,1);
  banana.clip(new Path2D('M4 44 Q32 39 35 14 L32 5 L42 4 L43 15 Q59 36 30 52 Q16 59 4 52 Z'));
  banana.drawImage(a.cover,619,715,56,60,0,0,56,60);
  const keg=layer(116,90,1);
  keg.clip(new Path2D('M3 39 Q12 -2 45 2 L92 12 Q117 20 111 54 Q105 87 79 87 L34 80 Q-5 74 3 39Z'));
  keg.drawImage(a.cover,687,865,116,90,0,0,116,90);
  return {player:playerParts(a,head.canvas),banana:banana.canvas,keg:keg.canvas};
}
function hud(g,r,portrait){
  g.save();
  g.fillStyle='#020628';g.fillRect(23,31,88,19);g.fillRect(422,31,89,19);
  const fmt=n=>String(n).padStart(7,'0').slice(-7);
  type(g,fmt(r.score),27,33,81,13,'white');
  type(g,fmt(r.best),426,33,79,13,'white');
  g.fillStyle='#020628';g.fillRect(80,63,22,27);
  type(g,String(r.lives),84,68,13,18,'#ffe859');
  g.fillStyle='#020628';g.fillRect(431,65,79,20);
  type(g,'LEVEL '+String(r.level).padStart(2,'0'),433,68,75,13,'#ffe450');
  g.save();g.beginPath();g.arc(39.5,77.5,18.5,0,Math.PI*2);g.clip();
  g.drawImage(portrait,20,58,39,39);g.restore();
  g.restore();
}
function beam(g,f){
  const {a,b,y,z,color}=f,len=Math.hypot(b-a,z-y);
  g.save();g.translate(a,y);g.rotate(Math.atan2(z-y,b-a));
  g.shadowColor=color;g.shadowBlur=16;
  g.fillStyle='#130d31';g.fillRect(0,0,len,19);
  g.shadowBlur=0;
  const count=Math.round(len/23);
  for(let i=0;i<count;i++){
    const x=i*len/count,dx=len/count;
    line(g,x,16,x+dx*.5,2,color,4);
    line(g,x+dx*.5,2,x+dx,16,color,4);
    line(g,x+dx*.5,4,x+dx,17,'#12033260',2);
  }
  for(const yy of [0,15]){
    g.fillStyle=color;g.fillRect(0,yy,len,5);
    g.fillStyle='#ffffffa6';g.fillRect(0,yy,len,1.5);
    g.fillStyle='#14072580';g.fillRect(0,yy+4,len,1.6);
  }
  g.restore();
}
function ladder(g,l,danger=false){
  const n=Math.round((l.bottom-l.top)/13);
  const shortcut=l.kind==='inside';
  const shade=danger?'#5e001a':shortcut?'#072866':'#601645';
  const rail=danger?'#ff1544':shortcut?'#10c4f4':'#ff8f18';
  const rim=danger?'#ffdbb8':shortcut?'#c2fcff':'#ffef8b';
  const start=l.kind==='refuge'?l.top:l.top+18;
  for(let i=1;i<n;i++){
    const y=l.top+(l.bottom-l.top)*i/n;
    if(y<start)continue;
    line(g,l.x-10,y,l.x+10,y,shade,6);
    line(g,l.x-10,y,l.x+10,y,rail,4);
    line(g,l.x-10,y-1.5,l.x+10,y-1.5,rim,1.6);
  }
  for(const x of [l.x-10,l.x+10]){
    line(g,x,start,x,l.bottom,shade,6);
    line(g,x,start,x,l.bottom,rail,4);
    line(g,x-1,start,x-1,l.bottom,rim,1.3);
  }
  if(l.kind==='refuge'){
    g.fillStyle='#100e23';g.fillRect(l.x-14,l.top-4,28,9);
    for(let j=-12;j<=8;j+=7)line(g,l.x+j,l.top+3,l.x+j+4,l.top-3,'#ffd33f',3.4);
  }
}
function warning(g,l,t){
  g.save();
  g.shadowColor='#ff103f';g.shadowBlur=12;
  ladder(g,l,true);
  g.translate(l.x,l.top+28);
  g.shadowBlur=0;
  for(let i=0;i<2;i++){
    g.translate(0,10);
    const active=Math.sin(t*17+i*2)>0;
    shape(g,'M-10 -6 L0 0 L10 -6 V1 L0 8 L-10 1 Z',active?'#fff5bc':'#ff315c','#84052b',1.4);
  }
  g.restore();
}
const neon=['#ffffff','#ff7900','#7fffd4','#e1ad01','#65743a','#c8a2ff','#a0a0a0'];
function sign(g,time,win){
  // The sign sits on the two planks just below the skull in the original artwork.
  const step=(time%14)/2,at=Math.floor(step);
  const a=neon[at],b=neon[(at+1)%7],u=Math.max(0,(step-at-.72)/.28);
  const blend=[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-u)+parseInt(b.slice(i,i+2),16)*u));
  const light='rgb('+blend.join(',')+')';
  g.save();g.translate(270,117.5);g.rotate(-.048);
  const wood=g.createLinearGradient(0,-15,0,15);
  for(const [p,c] of [[0,'#cf6d31'],[.1,'#693328'],[.48,'#421925'],[.5,'#150922'],[.55,'#592429'],[.95,'#411a1f'],[1,'#d57228']])wood.addColorStop(p,c);
  g.fillStyle=wood;g.fillRect(-38,-14.4,76,29);
  for(const x of [-36,36])for(const y of [-11,11]){
    g.fillStyle='#ffd675';g.fillRect(x-1,y-1,1.7,1.7);
  }
  g.font='1000 12px monospace';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  for(const [s,y] of [['BORED',-6],['CLUBHOUSE',6.5]]){
    g.shadowBlur=0;g.lineWidth=2.8;g.strokeStyle='#090622';g.strokeText(s,0,y,69);
    g.lineWidth=.5;g.strokeStyle='#fff6bc';g.strokeText(s,0,y,69);
    g.shadowColor=light;g.shadowBlur=win?15:5+2*Math.sin(4*time);
    g.fillStyle=light;g.fillText(s,0,y,69);
  }
  g.restore();
}
function deck(g,f){
  if(!f.gap){beam(g,f);return}
  const {a,b,width}=f.gap;
  beam(g,{...f,b:a,z:heightAt(f,a)});beam(g,{...f,a:b,y:heightAt(f,b)});
  if(width)line(g,a,heightAt(f,a)+10,b,heightAt(f,b)+10,'#75edff66',2);
  for(const [x,dir] of [[a,-1],[b,1]]){
    const y=heightAt(f,x);
    line(g,x,y,x,y+18,'#130e2a',7);
    for(let n=0;n<3;n++)line(g,x-dir*2,y+3+n*6,x+dir*3,y+n*6,'#ffcb32',3);
  }
}
function platform(g,f,cart){
  const {a,b}=cart;
  g.save();g.translate(a,heightAt(f,a));g.rotate(Math.atan((f.z-f.y)/(f.b-f.a)));
  const w=b-a;
  g.fillStyle='#084663';g.fillRect(0,0,w,15);
  g.shadowColor='#00fbff';g.shadowBlur=9;
  g.fillStyle='#afffff';g.fillRect(0,0,w,3);g.fillRect(0,13,w,2);
  for(const x of [8,w-8]){
    const d=x===8?1:-1;
    line(g,x,8,x+4*d,5,'#61fffd',2);line(g,x,8,x+4*d,11,'#61fffd',2);
  }
  g.restore();
}
function finishGlow(g,m,t,won){
  const l=m.finish;
  g.save();g.translate(l.x,l.top);
  g.shadowColor='#ffd150';g.shadowBlur=won?20:9;
  if(won){
    for(let i=0;i<19;i++){
      const angle=i*2.4,phase=(t*1.36+i*.406)%1;
      g.globalAlpha=Math.sin(Math.PI*phase);
      sparkle(g,Math.cos(angle)*(21+phase*29),-32-phase*42+Math.sin(angle)*33,2.6+phase*2,i%2?'#fff298':'#ffb425');
    }
  }else{
    g.translate(0,-11+Math.sin(t*5)*2);
    shape(g,'M-8 0 L0 -8 L8 0 H3 V6 H-3 V0Z','#fff46d','#631b3c',1.4);
  }
  g.restore();
}
function customHead(img){
  // Scale a user portrait consistently and remove only the connected solid backdrop.
  const g=layer(256,256,1);
  g.drawImage(img,0,0,256,256);
  const data=g.getImageData(0,0,256,256),px=data.data,seen=new Uint8Array(65536);
  const queue=[0,255];
  for(let i=0;i<queue.length;i++){
    const n=queue[i],k=n*4;
    if(n<0||n>=65536||seen[n])continue;
    seen[n]=1;
    if(px[k+3]&&Math.abs(px[k]-px[0])+Math.abs(px[k+1]-px[1])+Math.abs(px[k+2]-px[2])>61)continue;
    px[k+3]=0;queue.push(n-256,n+256);
    if(n%256)queue.push(n-1);if(n%256!==255)queue.push(n+1);
  }
  g.putImageData(data,0,0);
  const h=layer(176,174,1);
  h.beginPath();h.roundRect(0,0,176,174,[5,5,65,65]);h.clip();
  h.drawImage(g.canvas,44,0,193,190,0,0,176,174);
  return h.canvas;
}

function scene(assets,r){
  const g=layer(),a=assets.cover;
  g.drawImage(a,0,0,528,704);
  if(r.state==='ready')return g.canvas;
  g.save();
  g.beginPath();g.rect(8,201,512,488);g.clip();
  const grad=g.createLinearGradient(0,207,0,690);
  grad.addColorStop(0,'#080526');grad.addColorStop(.36,'#10143b');grad.addColorStop(.65,'#071e42');grad.addColorStop(1,'#130c33');
  g.fillStyle=grad;g.fillRect(0,200,528,500);
  for(let i=0;i<170;i++)g.fillStyle=i%3?'#568cd967':'#bfadfc66',g.fillRect(13+i*89%496,203+i*167%476,i%4?1:2,1);
  // Edge foliage, bay and posts are sampled from the same artwork as the title screen.
  for(let x=51;x<530;x+=73){
    g.fillStyle='#0207228a';g.fillRect(x,225,11,465);
    line(g,x,231,x,671,'#43366561',2);
    for(const f of r.map.floors){
      if(x>f.a && x<f.b)line(g,x+4,heightAt(f,x)+51,x+32,heightAt(f,x)+16,'#31266272',7);
    }
  }
  g.drawImage(a,16,402,65,500,8,201,32.5,250);
  g.drawImage(a,16,888,65,44,8,451,32.5,46);
  g.drawImage(a,16,994,65,256,8,497,32.5,128);
  g.drawImage(a,977,392,63,54,488.5,196,31.5,27);
  g.save();g.translate(528,0);g.scale(-1,1);g.globalAlpha=.78;
  g.drawImage(a,16,420,61,490,8,223,30.5,232);
  g.drawImage(a,16,888,61,44,8,455,30.5,42);
  g.drawImage(a,16,994,61,256,8,497,30.5,128);g.restore();
  for(const mirrored of [false,true]){
    g.save();
    if(mirrored){g.translate(528,0);g.scale(-1,1)}
    const fade=g.createLinearGradient(17,0,43,0);
    fade.addColorStop(0,'#090a2900');fade.addColorStop(1,'#0b1133');
    g.fillStyle=fade;g.fillRect(16,210,27,411);g.restore();
  }
  g.save();
  g.clip(new Path2D('M8 177 H520 V221 L414 230 L273 230 L273 216 L192 215 L190 237 L100 237 L98 208 L8 210Z'));
  g.drawImage(a,0,0,528,704);g.restore();
  g.drawImage(a,16,1358,1024,20,8,679,512,10);
  g.save();g.clip(new Path2D('M8 626 L39 628 L59 663 L108 658 L133 673 L202 673 L220 686 L242 679 L260 672 L311 672 L323 681 L353 661 L399 668 L448 644 L520 631 L520 693 L8 693Z'));
  g.drawImage(a,0,0,528,704);g.restore();
  g.restore();
  for(const l of r.map.ladders)ladder(g,l);
  for(const f of r.map.floors)deck(g,f);
  const stair=r.map.finish;
  for(const x of [stair.x-8.5,stair.x+8.5]){
    line(g,x,stair.top-4,x,stair.bottom,'#a34820',5);line(g,x,stair.top-4,x,stair.bottom,'#ffde53',3);
  }
  for(let i=0;i<4;i++){
    const y=stair.top+i*(stair.bottom-stair.top)/4;
    line(g,stair.x-8,y,stair.x+8,y,'#ffc745',3);
    line(g,stair.x-8,y-1,stair.x+8,y-1,'#ffffa8',1);
  }
  return g.canvas;
}
function sparkle(g,x,y,size,color='#fff6a5'){
  g.save();g.translate(x,y);g.scale(size,size);
  shape(g,'M0 -1.35 L.18 -.21 L1 0 L.18 .21 L0 1.35 L-.18 .21 L-1 0 L-.18 -.21Z',color);
  g.restore();
}
export class View{
  constructor(canvas,assets){
    // Keep the detailed static illustration at full resolution. Draw the moving
    // layer at the device's pixel density without re-blitting the whole poster.
    const scale=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    canvas.width=Math.round(528*scale);canvas.height=Math.round(704*scale);
    this.g=canvas.getContext('2d');this.g.scale(canvas.width/528,canvas.height/704);
    this.assets=assets;this.surface=canvas;
    this.s=sprites(assets);
    this.g.imageSmoothingQuality='low';
  }
  selectPortrait(id,img){
    if(!this.originalHead)this.originalHead=this.s.player.head;
    this.s.player.head=id===2931?this.originalHead:customHead(img);
    this.assets.portrait=img;this.scoreTag=null;
  }
  draw(r,now){
    const g=this.g,ready=r.state==='ready',m=r.map;
    if(this.map!==m || this.ready!==ready){
      if(this.bg)this.bg.remove();
      this.bg=scene(this.assets,r);this.map=m;this.ready=ready;
      paintEmblems(this.bg.getContext('2d'),this.assets.crest);
      this.bg.setAttribute('aria-hidden','true');
      this.bg.className='scenery';
      this.surface.before(this.bg);this.scoreTag=null;
    }
    const tag=[r.score,r.best,r.lives,r.level].join('/');
    if(this.scoreTag!==tag){
      hud(this.bg.getContext('2d'),r,this.assets.portrait);
      this.scoreTag=tag;
    }
    g.clearRect(0,0,528,704);
    const won=r.state==='clear'||r.state==='next';
    const elapsed=r.state==='clear'?Math.min(DANCE,DANCE-r.time):won?DANCE:0;
    const t=ready?now:r.clock+elapsed;
    sign(g,t,won);
    for(const [i,x,y] of [[1,126,53],[2,409,57],[3,117,106],[4,283,22],[5,465,110],[6,54,147],[7,204,74]]){
      sparkle(g,x,y,Math.max(.01,4*Math.sin(t*2.4+i*1.4)),'#fff9e3');
    }
    if(ready){
      for(const [i,x,y] of [[1,306,285],[2,270,371],[3,342,518],[4,229,450],[5,54,600],[6,475,578]]){
        sparkle(g,x,y,Math.max(.01,5*Math.sin(t*2.9+i*1.4)));
      }
      return;
    }
    const p=r.player;
    g.save();g.beginPath();g.rect(8,11,512,680);g.clip();
    for(const f of m.floors){
      const cart=bridge(f,r.clock);if(cart)platform(g,f,cart);
    }
    finishGlow(g,m,t,won);
    for(const [i,q] of m.bananas.entries()){
      const y=q.y+Math.sin(t*3.3+i)*2;
      g.drawImage(this.s.banana,q.x-12,y-12,24,25);
      sparkle(g,q.x+10,y-11,2+Math.sin(t*5+i)*1.9);
    }
    for(const b of r.barrels)if(b.warning||b.slide)warning(g,b.warning||b.slide,t);
    for(const b of r.barrels){
      g.save();g.translate(b.x,b.y-14);
      if(b.slide)g.rotate(b.dir*Math.PI/2);
      for(let i=0;i<3;i++)line(g,-b.dir*(18+i),i*6-6,-b.dir*(26+Math.sin(b.spin+i)*3),i*6-6,'#c8ddffb0',1.3);
      g.rotate(b.spin);g.drawImage(this.s.keg,-17,-14,34,28);g.restore();
    }
    g.save();g.translate(p.x,Math.min(p.y,688));g.scale(p.dir,1);
    if(r.state==='waiting'||r.state==='over')g.globalAlpha=0;
    if(r.state==='dead'){
      const k=1-r.time/1.38;
      g.translate(0,-Math.sin(k*Math.PI)*43+k*k*85);
      g.rotate(k*4.5);g.globalAlpha=1-k;
    }
    if(p.moving&&p.floor!==-1){
      for(let i=0;i<3;i++){
        const phase=(t*3.5+i/3)%1;g.fillStyle='rgba(235,228,255,'+(.85-phase*.8)+')';
        g.beginPath();g.arc(-17-phase*30,-3-phase*12,2+phase*3,0,7);g.fill();
      }
    }
    const f=m.floors[p.floor];
    drawRunner(g,won?{...p,dance:elapsed}:p,t,this.s.player,f?(f.z-f.y)/(f.b-f.a):0);g.restore();
    if(!won)for(const q of r.pops){
      g.globalAlpha=Math.min(1,q.life*4);
      type(g,'+'+q.points,q.x-19,q.y-32*(.64-q.life),40,11,'#fff273');
    }
    g.restore();
  }
}
