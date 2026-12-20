import test from 'node:test';
import assert from 'node:assert/strict';
import {lockViewport} from '../dist/viewport.js';
import {readFileSync} from 'node:fs';

function setup(){
  const handlers=new Map(),help={open:false,contains:target=>target==='guide'};
  lockViewport({addEventListener(type,handler,options){
    assert.deepEqual(options,{capture:true,passive:false});handlers.set(type,handler);
  }},help);
  function blocked(type,target,count=1){
    let prevented=false;
    handlers.get(type)?.({type,target,cancelable:true,touches:Array(count),preventDefault(){prevented=true}});
    return prevented;
  }
  return {help,blocked};
}
test('joystick drags, simultaneous jump and drags crossing the cabinet edge cannot scroll',()=>{
  const {blocked}=setup();
  for(const target of ['knob','jump','body','canvas'])for(const fingers of [1,2,3]){
    assert.equal(blocked('touchmove',target,fingers),true);
    assert.equal(blocked('touchstart',target,fingers),false);
    assert.equal(blocked('touchend',target,fingers),false);
    assert.equal(blocked('pointermove',target,fingers),false);
  }
  for(const type of ['gesturestart','gesturechange','gestureend'])assert(blocked(type,'body',2));
});
test('only the open instructions can scroll and only with one finger',()=>{
  const {help,blocked}=setup();
  assert(blocked('touchmove','guide'));help.open=true;
  assert(!blocked('touchmove','guide'));assert(blocked('touchmove','guide',2));
  assert(blocked('touchmove','body'));help.open=false;assert(blocked('touchmove','guide'));
});
test('the document has no scrollable axis and the game stays fixed',()=>{
  const css=readFileSync(new URL('../dist/game.css',import.meta.url),'utf8');
  assert.match(css,/html,body\{[^}]*overflow:hidden;overscroll-behavior:none/);
  assert.match(css,/body\{position:fixed;inset:0;[^}]*touch-action:none/);
  assert.match(css,/\.deck \*\{touch-action:none/);
});
