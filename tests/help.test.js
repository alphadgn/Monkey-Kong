import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
const boot=readFileSync(new URL('../dist/boot.js',import.meta.url),'utf8');

function loadingPage(){
  // Run just the early handlers, with no game module, assets or controller.
  const nodes=Object.fromEntries([...html.matchAll(/ id="([^"]+)"/g)].map(m=>[m[1],{}]));
  const window=new EventTarget(),module=new EventTarget();
  const document={
    body:{dataset:{}},
    getElementById:id=>nodes[id],
    querySelector:()=>module
  };
  const dialog=nodes.instructions;
  dialog.showModal=()=>{dialog.open=true};
  dialog.close=()=>{dialog.open=false};
  runInNewContext(boot,{window,document,setTimeout(){}});
  return {nodes,dialog,module};
}

test('Help opens at the top during loading and both close controls work',()=>{
  const {nodes,dialog}=loadingPage();
  for(const close of [nodes.dismissGuide,nodes.closeHelp]){
    dialog.scrollTop=200;
    nodes.help.onclick();
    assert.equal(dialog.open,true);
    assert.equal(dialog.scrollTop,0);
    close.onclick();
    assert.equal(dialog.open,false);
  }
});
test('a failed module still offers Retry and accessible controller instructions',()=>{
  const {nodes,dialog,module}=loadingPage();
  module.dispatchEvent(new Event('error'));
  assert.equal(nodes.notice.hidden,false);
  assert.equal(nodes.actionText.textContent,'Retry');
  assert.equal(nodes.action.disabled,false);
  nodes.help.onclick();
  assert.equal(dialog.open,true);
  assert.ok(nodes.padState);
});
