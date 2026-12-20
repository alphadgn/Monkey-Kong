import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Run,DT,course,heightAt} from '../dist/engine.js';
import {pose} from '../dist/runner.js';

function advance(r,steps,keys={}){
  for(let i=0;i<steps;i++)r.step(keys);
}
function ready(level=1){
  const r=new Run();r.level=level;r.setCourse();r.change('play');return r;
}
test('two distinct routes from every floor and an offset at each exit',()=>{
  for(let i=1;i<=18;i++){
    const m=course(i);
    for(let j=0;j<4;j++){
      const exits=m.ladders.filter(l=>l.i===j&&l.kind!=='refuge');
      assert.equal(exits.length,2);
      assert(Math.abs(exits[0].x-exits[1].x)>46);
      for(const l of exits){
        const next=m.ladders.filter(k=>k.i===j+1&&k.kind!=='refuge');
        for(const k of next)assert(Math.abs(k.x-l.x)>23);
        assert.equal(l.bottom,heightAt(m.floors[j],l.x));
        assert.equal(l.top,heightAt(m.floors[j+1],l.x));
      }
      assert.equal(m.bananas.filter(b=>b.i===j).length,m.variant===2?5:3);
    }
  }
});
test('the cyan shortcut works in both directions and saves running time',()=>{
  const r=ready();
  advance(r,131,{x:1});assert.equal(r.score,200);advance(r,85,{y:-1});
  assert.equal(r.player.floor,1);assert.equal(r.player.x,270);
  assert.equal(r.score,400); // The exit is within reach of the banana on the higher floor.
  advance(r,82,{y:1});assert.equal(r.player.floor,0);
});
test('short ladder offers cover from a rolling barrel and cannot lead to an upper floor',()=>{
  const r=ready(3),p=r.player,l=r.map.ladders.find(l=>l.kind==='refuge');
  advance(r,48,{x:1});advance(r,60,{y:-1});
  assert.equal(p.y,l.top);assert.equal(p.ladder,l);
  r.barrels.push({x:p.x+28,y:l.bottom,floor:0,dir:-1,spin:0,vy:0,fall:false,passed:-1});
  advance(r,50,{y:-1});assert.equal(r.lives,3);assert.equal(p.y,l.top);
  r.jump();advance(r,150);assert.equal(p.floor,0);
});
test('normal play shows advance warning before a real barrel drops and reverses',()=>{
  const r=ready();
  let signalled=null,first,sliding=false,landed=false;
  for(let k=0;k<1900;k++){
    r.step({});
    for(const b of r.barrels){
      if(!signalled&&b.warning){signalled=b.warning;first=r.clock}
      if(signalled&&b.slide===signalled){
        if(!sliding)assert(r.clock-first>=.5);
        sliding=true;assert.equal(b.x,signalled.x);
      }
      if(sliding&&b.diverted&&b.floor===signalled.i&&!b.slide){
        assert.equal(b.dir,b.floor%2?1:-1);
        assert.equal(b.y,heightAt(r.map.floors[b.floor],b.x));
        landed=true;break;
      }
    }
    if(landed)break;
  }
  assert(landed);
});
test('a player climbing into a descending barrel loses exactly one life',()=>{
  const r=ready(),l=r.map.ladders.find(l=>l.i===0&&l.kind==='inside');
  advance(r,131,{x:1});advance(r,26,{y:-1});
  r.barrels.push({x:l.x,y:r.player.y-6,slide:l,spin:0,dir:1,diverted:true,floor:1});
  r.step({y:-1});assert.equal(r.state,'dead');assert.equal(r.lives,2);
  advance(r,1200);assert.equal(r.state,'waiting');assert.equal(r.lives,2);
});
test('a planted sneaker stays in place while the hips advance and the other foot recovers',()=>{
  const p={stride:0,pace:1,floor:0};
  const start=pose(p,0);p.stride=.27;const mid=pose(p,.1);
  assert(Math.abs(start.near.ankle.x-mid.near.ankle.x-.27*76)<1e-7);
  assert.equal(start.near.ankle.y,mid.near.ankle.y);
  assert(start.near.ankle.x>start.far.ankle.x);
  assert(start.near.wrist.x<start.far.wrist.x);
  p.stride=.5;const next=pose(p,.2);
  assert(next.near.ankle.x<next.far.ankle.x);
  assert(next.near.wrist.x>next.far.wrist.x);
  assert(next.near.ankle.y<start.near.ankle.y-10);
  assert.notEqual(start.near.knee.y,next.near.knee.y);
});
test('stride rate tracks control speed, holds on pause and blends back to idle',()=>{
  const a=ready(),b=ready();
  advance(a,30,{x:1});advance(b,30,{x:-.5});
  assert(Math.abs(a.player.stride-2*b.player.stride)<1e-8);
  assert.equal(b.player.dir,-1);
  const held=pose(a.player,a.clock);
  a.action();advance(a,250,{x:-1});assert.deepEqual(pose(a.player,a.clock),held);
  a.action();advance(a,36);assert.equal(a.player.pace,0);
  assert.equal(pose(a.player,a.clock).near.ankle.y,-5.2);
});
test('climbing swaps feet once per rung and freezes when holding position',()=>{
  const r=ready();advance(r,131,{x:1});advance(r,15,{y:-1});
  const a=pose(r.player,r.clock);
  advance(r,Math.round(13/(152*DT)),{y:-1});
  const b=pose(r.player,r.clock);
  assert((a.near.ankle.y-a.far.ankle.y)*(b.near.ankle.y-b.far.ankle.y)<0);
  advance(r,15);assert.deepEqual(pose(r.player,r.clock),b);
});
