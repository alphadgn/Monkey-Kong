import test from 'node:test';
import assert from 'node:assert/strict';
import {Controller,controllerAction} from '../dist/controller.js';
import {Run} from '../dist/engine.js';
import {navigate} from './routes.js';

function setup(){
  const pad={id:'DualSense Wireless Controller',index:1,axes:[0,0,0,0],mapping:'standard',
    buttons:Array.from({length:17},()=>({value:0,pressed:false})),connected:true};
  const device={getGamepads:()=>[null,pad]};
  const c=new Controller();
  function press(...buttons){
    pad.buttons.forEach((b,i)=>b.pressed=buttons.includes(i));
    return c.poll(device);
  }
  return {pad,c,press,device};
}
function advance(r,n,input={}){
  for(let i=0;i<n;i++)r.step(input);
}
test('no controller or a blocked API keeps all controller input neutral',()=>{
  const c=new Controller();
  for(const device of [{},{getGamepads(){throw Error('blocked')}}]){
    assert.equal(c.poll(device).status,'unavailable');
    assert.deepEqual(c.axis,{x:0,y:0});
  }
  const {pad,device}=setup();
  pad.mapping='';pad.id='joystick';assert.equal(c.poll(device).status,'unsupported');
  pad.id='DualShock 4';assert.equal(c.poll(device).status,'connected');
});
test('stick dead zone, analog speed and D-pad priority',()=>{
  const {pad,press,c}=setup();
  pad.axes=[.1,-.12];press();assert.deepEqual(c.axis,{x:0,y:0});
  pad.axes=[.5,0];press();assert(c.axis.x>.4&&c.axis.x<1);
  assert.equal(press(12).key,'up');assert.deepEqual(c.axis,{x:0,y:-1});
  press(13,14);assert.deepEqual(c.axis,{x:-1,y:1});
  press(15);assert.deepEqual(c.axis,{x:1,y:0});
});
test('controller button edges do not double select, repeat jumps, or skip ready screens',()=>{
  const {press}=setup();
  const first=press(0);assert.equal(controllerAction(first.key,'ready'),'activate');
  for(let i=0;i<25;i++)assert.equal(press(0).key,null);
  press();assert.equal(controllerAction(press(0).key,'ready','picker'),'picker');
  press();assert.equal(controllerAction(press(0).key,'play'),'jump');
  for(const mode of ['play','dead','waiting','next','clear','over'])assert.equal(controllerAction(press(0).key,mode),null);
  for(const mode of ['ready','waiting','next','over','staged','paused']){
    press();assert.equal(controllerAction(press(0).key,mode),'activate');
  }
  press();assert.equal(controllerAction(press(1).key,'paused','help'),'closeHelp');
  for(const button of [9,2]){
    press();assert.equal(controllerAction(press(button).key,'play'),'activate');
    assert.equal(press(button).key,null);
    press();assert.equal(controllerAction(press(button).key,'paused'),'activate');
  }
});
test('a lost active controller interrupts once, reconnect requires a neutral state',()=>{
  const {pad,c,press}=setup();
  press(15);assert.equal(c.axis.x,1);
  pad.connected=false;assert(press().interrupt);
  assert.equal(c.axis.x,0);assert(!press().interrupt);
  pad.connected=true;assert.equal(press(0,15).key,null);assert.equal(c.axis.x,0);
  press();assert.equal(press(0).key,'accept');
  c.suspend();assert.equal(press(15).key,null);press();
  assert.equal(press(15).key,'right');
});
test('simulated gamepad drives real walking, ladder movement and jump physics',()=>{
  const {pad,c,press}=setup();
  const r=new Run();r.choose({id:2931,image:{}});advance(r,415);
  pad.axes=[1,0];press();advance(r,131,c.axis);assert(Math.abs(r.player.x-270)<2);
  press(12);advance(r,85,c.axis);assert.equal(r.player.floor,1);
  pad.axes=[0,0];if(controllerAction(press(0).key,r.state)==='jump')r.jump();
  advance(r,20,c.axis);assert.equal(r.player.floor,-1);
});
for(const random of [false,true]){
  test((random?'Random':'By number')+' locks the confirmed image through a clear, pause, retries and all three lives',()=>{
    const r=new Run();
    const candidate={id:2931,image:{},random};
    const different={id:0,image:{}};
    assert(r.canChoose);assert(r.choose(candidate));
    const locked=r.character;assert(Object.isFrozen(locked));
    assert.equal(locked.image,candidate.image);
    const check=()=>{
      assert(!r.canChoose);assert(!r.choose(different));assert.equal(r.character,locked);
    };
    check();advance(r,414);if(r.state==='intro')r.step({});
    assert.equal(r.state,'play');r.action();assert.equal(r.state,'paused');check();
    r.action();assert.equal(navigate(r,0,0),'clear');check();
    advance(r,230);assert.equal(r.state,'next');check();
    r.action();check();assert.equal(r.level,2);
    for(let i=2;i>=0;i--){
      advance(r,420);check();r.die();check();advance(r,190);
      if(i){assert.equal(r.state,'waiting');check();r.action();check()}
    }
    assert.equal(r.state,'over');assert(r.canChoose);assert(r.choose(different));
    assert.equal(r.character.id,0);assert.equal(r.character.image,different.image);
    assert.equal(r.lives,3);assert.equal(r.level,1);assert.equal(r.score,0);
  });
}
