// Positions are in half-size cover pixels. The simulation always runs at 120 Hz.
export const DT=1/120;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
import {course,heightAt,supported,bridge} from './courses.js?v=7';
export {course,heightAt};
export const DANCE=1.8,INTRO=3.45;
export const countdown=t=>t<=.45000001?'GO!':String(Math.min(3,Math.ceil(t-.45000001)));
export function joystick(x,y){
  const distance=Math.hypot(x,y);
  if(distance<.17)return {x:0,y:0};
  const strength=clamp((distance-.10)/.71,.42,1);
  return {x:Math.abs(x)>.40*distance?Math.sign(x)*strength:0,
    y:Math.abs(y)>.46*distance?Math.sign(y):0};
}
export class Run {
  // The confirmed image belongs to the game, not to a particular life or course.
  #character=null;
  get character(){return this.#character}
  get canChoose(){return this.state==='ready'||this.state==='over'}
  choose(choice){
    if(!this.canChoose||!choice?.image||!Number.isInteger(choice.id))return false;
    this.#character=Object.freeze({id:choice.id,image:choice.image,random:Boolean(choice.random)});
    this.action();
    return true;
  }
  constructor(notify=()=>{},best=0){
    this.notify=notify;this.best=best;
    this.lives=3;this.score=0;this.level=1;this.state='ready';
    this.setCourse();
  }
  setCourse(){
    this.map=course(this.level);
    this.resetLife();
  }
  resetLife(){
    const x=this.map.reverse?463:65;
    this.player={x,y:heightAt(this.map.floors[0],x),floor:0,ladder:null,dir:this.map.reverse?-1:1,vy:0,moving:false,stride:0,pace:0};
    this.barrels=[];this.pops=[];this.clock=0;this.nextBarrel=.72;this.jumpTimer=0;
    this.jumpGrace=0;this.spawnCount=0;
  }
  change(state,time=0){
    this.state=state;this.time=time;this.jumpTimer=0;this.notify(state);
  }
  action(){
    switch(this.state){
      case 'ready': case 'over':
        this.level=1;this.score=0;this.lives=3;this.setCourse();this.change('intro',INTRO);break;
      case 'next':this.level++;this.setCourse();this.change('intro',INTRO);break;
      case 'waiting':
        this.resetLife();this.change('intro',INTRO);break;
      case 'play':this.change('paused');break;
      case 'staged':this.change('intro',INTRO);break;
      case 'paused':this.change('play');break;
    }
  }
  jump(){if(this.state==='play')this.jumpTimer=.135}
  award(points,x,y){
    this.score+=points;
    if(this.score>this.best){this.best=this.score;this.notify('record')}
    this.pops.push({points,x,y,life:.64});
  }
  die(){
    if(this.state!=='play')return;
    this.lives--;this.change('dead',1.38);
  }
  step(input){
    if(this.state!=='play'){
      if(this.time>0 && (this.time-=DT)<=0){
        if(this.state==='intro')this.change('play');
        else if(this.state==='dead')this.change(this.lives?'waiting':'over');
        else if(this.state==='clear')this.change('next');
      }
      return;
    }
    const support=this.map.floors[this.player.floor];
    if(support?.gap?.width){
      const cart=bridge(support,this.clock);
      if(this.player.x>=cart.a&&this.player.x<=cart.b)
        this.player.x+=bridge(support,this.clock+DT).a-cart.a;
    }
    this.clock+=DT;
    this.pops=this.pops.filter(q=>(q.life-=DT)>0);
    const oldX=this.player.x,oldFloor=this.player.floor;
    this.move(input);
    const runner=this.player;
    if(runner.floor===5){
      runner.moving=false;runner.pace=0;runner.dir=1;
      this.award(1000,runner.x,runner.y-60);
      this.change('clear',DANCE);return;
    }
    const advancing=runner.moving&&runner.floor>=0&&runner.floor===oldFloor;
    if(advancing)runner.stride=(runner.stride+Math.abs(runner.x-oldX)/76)%1;
    const target=advancing?Math.abs(input.x||0):0;
    runner.pace+=(target-runner.pace)*(target>runner.pace ? .24 : .32);
    if(runner.pace<.005)runner.pace=0;
    const p=this.player,m=this.map;
    if(p.y>727){this.die();return}
    if(this.clock>=this.nextBarrel){
      const x=m.reverse?236:(m.double&&this.spawnCount%2?455:322);
      this.barrels.push({x,y:heightAt(m.floors[4],x),floor:4,dir:m.reverse?1:-1,spin:0,
        vy:0,fall:false,passed:-1,serial:this.spawnCount,warning:null,slide:null,chosenFloor:-1,diverted:false});
      this.nextBarrel=this.clock+m.interval*(m.heavy?.88:1)*(1+.067*Math.sin(++this.spawnCount*4));
    }
    for(const b of this.barrels){
      this.roll(b,input);
      if(b.gone)continue;
      // Foot and torso hitbox, with some clearance for the outstretched hands.
      const dx=Math.abs(b.x-p.x),dy=b.y-p.y;
      // Solid ramps shelter a jumping player from barrels on the floor above.
      if(p.floor===-1 && !p.ladder && !b.fall && !b.slide && b.floor>p.launchFloor)continue;
      const top=p.ladder?-16:-37;
      if(dx<21 && dy>top && dy<24){this.die();return}
      if(dx<10 && dy>=26 && dy<65 && p.floor===-1 && p.ladder===null && !b.fall && !b.slide && b.passed!==b.floor){
        b.passed=b.floor;this.award(100,p.x,p.y-53);
      }
    }
    this.barrels=this.barrels.filter(b=>!b.gone);
    m.bananas=m.bananas.filter(q=>{
      if(Math.abs(q.x-p.x)<21 && Math.abs(q.y-(p.y-25))<30){
        this.award(200,q.x,q.y-19);return false;
      }
      return true;
    });

  }
  move({x=0,y=0}){
    const p=this.player,m=this.map;
    const ox=p.x,oy=p.y;
    if(x)p.dir=Math.sign(x);
    if(p.floor>=0){this.jumpGrace=.075;p.launchFloor=p.floor}
    else this.jumpGrace=Math.max(0,this.jumpGrace-DT);
    p.moving=false;
    if(this.jumpTimer>0 && (this.jumpGrace>0 || p.ladder!==null)){
      const short=p.ladder?.kind==='refuge';
      p.floor=-1;p.ladder=null;p.vy=short?-215:-337;this.jumpTimer=0;this.jumpGrace=0;this.notify('jump');
    }
    this.jumpTimer=Math.max(0,this.jumpTimer-DT);
    if(y && p.floor!==-1){
      const source=y<0?p.floor:p.floor-1;
      const l=source===4 && Math.abs(p.x-m.finish.x)<=22?m.finish:
        m.ladders.find(a=>a.i===source && (y<0||a.kind!=='refuge') && Math.abs(p.x-a.x)<=23);
      if(l){
        p.ladder=l;p.launchFloor=l.i;p.x=l.x;p.floor=-1;p.vy=0;this.jumpGrace=0;
      }
    }
    if(p.ladder){
      const l=p.ladder;
      if(!y && x){p.ladder=null;p.vy=0}
      else {
        p.y=clamp(p.y+y*(l.kind==='finish'?86:152)*DT,l.top,l.bottom);
        p.moving=p.y!==oy;
        if((p.y<=l.top && l.kind!=='refuge') || p.y>=l.bottom){
          p.floor=p.y<=l.top?l.i+1:l.i;p.ladder=null;
        }
        return;
      }
    }
    p.x=clamp(p.x+x*187*DT,5,523);
    p.moving=Math.abs(x)>.05;
    if(p.floor>=0){
      const f=m.floors[p.floor];
      if(supported(f,p.x,this.clock)){p.y=heightAt(f,p.x);return}
      p.floor=-1;p.vy=0;
    }
    p.vy+=1080*DT;p.y+=p.vy*DT;
    if(p.vy<0)return;
    for(let i=m.floors.length-1;i>=0;i--){
      const f=m.floors[i],surface=heightAt(f,p.x);
      if(supported(f,p.x,this.clock) && oy<=heightAt(f,ox)+.1 && p.y>=surface){
        p.y=surface;p.floor=i;p.vy=0;break;
      }
    }
  }
  // Choose a descent once, well before the barrel gets there. The warning
  // never changes mid-approach, even if the player changes direction.
  signal(b,input){
    if(!b.floor||b.diverted||b.warning||b.chosenFloor===b.floor)return;
    const m=this.map;
    const lead=m.speed*Math.max(.58,.89-.04*(this.level-1));
    const lane=m.ladders.find(l=>l.i===b.floor-1 && l.kind==='inside');
    if(!lane)return;
    const gap=(lane.x-b.x)*b.dir;
    if(gap<=0){b.chosenFloor=b.floor;return}
    if(gap>lead)return;
    // Do not send a barrel down a ladder if there is too little warning time.
    b.chosenFloor=b.floor;
    if(gap<m.speed*.52 || b.serial===0)return;
    const approaching=(lane.x-this.player.x)*(input.x||0)>0;
    const nearby=Math.abs(this.player.x-lane.x)<135;
    const roll=(b.serial*37+b.floor*53+this.level*13)%100;
    const chance=Math.min(72,18+this.level*4+(nearby?8:0)+(approaching?11:0));
    if(roll<chance && !this.barrels.some(other=>other!==b &&
      (other.warning===lane||other.slide===lane)))b.warning=lane;
  }
  roll(b,input={}){
    if(b.slide){
      const l=b.slide;
      b.spin+=b.dir*DT*6;
      b.y=Math.min(l.bottom,b.y+(174+Math.min(60,this.level*6))*DT);
      if(b.y>=l.bottom){
        b.floor=l.i;b.slide=null;b.dir*=-1;b.vy=0;
      }
      return;
    }
    const f=this.map.floors[b.floor],v=this.map.speed;
    b.spin+=b.dir*DT*v/14;
    if(!b.fall){
      this.signal(b,input);
      b.x+=b.dir*v*DT;
      if(b.warning&&(b.x-b.warning.x)*b.dir>=0){
        b.slide=b.warning;b.warning=null;b.diverted=true;
        b.x=b.slide.x;b.y=b.slide.top;return;
      }
      b.y=heightAt(f,b.x);
      if(!supported(f,b.x,this.clock) || b.x<=f.a || b.x>=f.b){
        b.fall=true;b.vy=0;
      }
    }else{
      b.y+=(b.vy+=1020*DT)*DT;b.x+=b.dir*43*DT;
      if(!b.floor){if(b.y>740)b.gone=true;return}
      const next=this.map.floors[b.floor-1];
      if(b.y>=heightAt(next,b.x)){
        b.floor--;b.dir*=-1;
        if(supported(next,b.x,this.clock)){
          b.fall=false;b.vy=0;b.y=heightAt(next,b.x);
        }
      }
    }
  }
}
