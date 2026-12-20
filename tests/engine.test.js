import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,DT,course,joystick,heightAt} from '../dist/engine.js';

import {navigate} from './routes.js';
const neutral={x:0,y:0};
function advance(r,seconds,input=neutral){
  for(let n=0;n<Math.round(seconds/DT);n++)r.step(input);
}
function start(r){
  r.action();assert.equal(r.state,'intro');for(let n=0;n<430&&r.state==='intro';n++)r.step(neutral);assert.equal(r.state,'play');
}
test('idle is stable, and starting produces exactly one jingle',()=>{
  const events=[],r=new Run(e=>events.push(e));advance(r,60);assert.equal(r.clock,0);
  start(r);assert.deepEqual(events,['intro','play']);
});
test('joystick dead zone, diagonal motion, short and full drags, and release',()=>{
  assert.deepEqual(joystick(.01,.1),neutral);
  assert.deepEqual(joystick(1,0),{x:1,y:0});
  assert.deepEqual(joystick(-.85,-.7),{x:-1,y:-1});
  assert.deepEqual(joystick(0,.9),{x:0,y:1});
  const r=new Run();start(r);advance(r,.5,joystick(.4,0));
  const x=r.player.x;assert(x>65 && x<150);
  advance(r,.2);assert.equal(r.player.x,x);
  advance(r,.5,joystick(1,0));assert(r.player.x>x+92);
  assert.equal(r.player.y,heightAt(r.map.floors[0],r.player.x));assert.equal(r.score,200);
});
test('jump arcs above the ramp and lands once',()=>{
  const events=[],r=new Run(e=>events.push(e));start(r);
  const ground=r.player.y;r.jump();advance(r,.28);
  assert(ground-r.player.y>48);r.jump();advance(r,.6);
  assert.equal(r.player.y,ground);assert.equal(r.player.floor,0);
  assert.equal(events.filter(x=>x==='jump').length,1);
});
test('climb, hold still, descend, then climb to the next ramp',()=>{
  const r=new Run();start(r);advance(r,1.87,{x:1});advance(r,.2,{y:-1});
  const y=r.player.y;assert(r.player.ladder);advance(r,.25);assert.equal(y,r.player.y);
  advance(r,.3,{y:1});assert.equal(r.player.floor,0);
  advance(r,.55,{y:-1});assert.equal(r.player.floor,1);
});
test('pause freezes player, jump, obstacles and score, resume continues the same run',()=>{
  const r=new Run();start(r);advance(r,1);r.jump();advance(r,.17);
  assert(r.barrels.length>0);r.action();const frozen=JSON.stringify(r);
  advance(r,45,{x:1});r.jump();assert.equal(JSON.stringify(r),frozen);
  r.action();assert.equal(r.state,'play');advance(r,.1);assert.notEqual(JSON.stringify(r),frozen);
});
test('barrel impacts end one life, then the player must manually retry or start over',()=>{
  let events=[];const r=new Run(e=>events.push(e));start(r);
  for(let i=2;i>=0;i--){
    advance(r,.9,{x:1});advance(r,24);
    assert.equal(r.lives,i);assert.equal(r.state,i?'waiting':'over');
    const before=JSON.stringify(r);advance(r,120,{x:1,y:-1});r.jump();assert.equal(JSON.stringify(r),before);
    start(r);assert.equal(r.player.x,65);
    assert.equal(r.score,i?200:0);assert.equal(r.best,200);
  }
  assert.equal(r.lives,3);assert.equal(events.filter(e=>e==='dead').length,3);
});
test('walking off the bottom edge also costs a life',()=>{
  const r=new Run();start(r);advance(r,1,{x:-1});
  assert.equal(r.state,'dead');assert.equal(r.lives,2);r.action();assert.equal(r.state,'dead');
  advance(r,2);assert.equal(r.state,'waiting');
});
test('24 consecutive levels via real inputs, live barrels, jumps and mandatory final climbs',()=>{
  const events=[],r=new Run(e=>events.push(e));start(r);
  const choices=[0,0,0,0,0,1,1,0,1,0,1,0,3,0,2,1,2,0,1,1,1,1,3,0];
  const designs=new Set();
  for(let level=1;level<=24;level++){
    const {name,speed,interval,finish}=r.map;
    designs.add(name);
    assert.equal(navigate(r,choices[level-1],0),'clear','level '+level);
    assert.equal(r.lives,3);assert.equal(r.player.floor,5);
    assert.equal(r.player.x,finish.x);assert.equal(r.player.y,finish.top);
    const score=r.score;
    advance(r,1.7);assert.equal(r.state,'clear');
    advance(r,.15);assert.equal(r.level,level);assert.equal(r.state,'next');
    const held=JSON.stringify(r);advance(r,50,{x:1,y:-1});r.jump();
    assert.equal(JSON.stringify(r),held);
    start(r);assert.equal(r.score,score);assert.equal(r.level,level+1);
    assert(r.map.speed>speed);assert(r.map.interval<interval);
  }
  assert.equal(events.filter(v=>v==='clear').length,24);
  assert.equal(designs.size,12);assert(r.score>65000);
});

test('each ladder has a valid landing and each lane moves downhill',()=>{
  for(let i=1;i<=18;i++){
    const m=course(i);
    m.floors.forEach((f,n)=>assert((f.z-f.y)*(n%2?1:-1)*(m.reverse?-1:1)>0));
    for(const l of m.ladders){
      if(l.kind==='refuge'){
        assert.equal(l.bottom-l.top,47);
        assert(l.top-heightAt(m.floors[l.i+1],l.x)>22);
      }else{
        assert(l.bottom-l.top>62);
        assert.equal(l.top,heightAt(m.floors[l.i+1],l.x));
      }
      for(const f of [m.floors[l.i],m.floors[l.i+1]])assert(l.x>f.a&&l.x<f.b);
    }
  }
});
