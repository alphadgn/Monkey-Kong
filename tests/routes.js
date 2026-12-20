import {Run} from '../dist/engine.js';
export function navigate(r,mask,delay){
  const m=r.map;
  for(let i=0;i<delay && r.state==='play';i++) r.step({});
  let prev=0;
  for(let i=0;i<2200 && r.state==='play';i++){
    const p=r.player;
    if(p.floor!==-1)prev=p.floor;
    const goal=prev<4?m.ladders[prev+((mask>>prev)&1)*4].x:m.finish.x;
    if(p.ladder||p.floor>=0&&Math.abs(goal-p.x)<5){
      r.step({y:-1});continue;
    }
    const dir=Math.abs(goal-p.x)<2?0:Math.sign(goal-p.x),gap=m.floors[prev].gap;
    const dist=gap?(dir>0?gap.a-p.x:p.x-gap.b):Infinity;
    if(p.floor>=0&&((gap && dist>=-7 && dist<Math.min(18,116-(gap.b-gap.a)) && dist<Math.abs(goal-p.x))
       ||r.barrels.some(b=>!b.fall&&b.floor===prev&&b.dir*dir<0&&(b.x-p.x)*dir>0&&(b.x-p.x)*dir<(187+m.speed)*.27)))r.jump();
    r.step({x:dir});
  }
  return r.state;
}
if(typeof process!=='undefined'&&process.argv[1]?.endsWith('routes.js')){
 for(let level=1;level<=24;level++){
  let result;
  outer:for(let wait=0;wait<400;wait+=15){
    for(let mask=0;mask<16;mask++){
      const r=new Run();r.level=level;r.setCourse();r.change('play');
      if(navigate(r,mask,wait)==='clear'){result=[mask,wait,r.score];break outer}
    }
  }
  console.log(level,result)
 }
}
