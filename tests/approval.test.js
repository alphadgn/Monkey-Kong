import test from 'node:test';
import assert from 'node:assert/strict';
import {zipEntries,numberOf,fileNumber,drawNumber,entriesFor} from '../dist/roster.js';
import {bridge,supported} from '../dist/courses.js';
import {Run,DT,course,countdown,heightAt} from '../dist/engine.js';
import {pose,celebration} from '../dist/runner.js';
import {deflateRawSync} from 'node:zlib';
function tick(r,n,input={}){
  for(let i=0;i<n;i++)r.step(input);
}
test('walking underneath or jumping onto the porch is never a win',()=>{
  const r=new Run();r.change('play');
  r.nextBarrel=10;
  const p=r.player;
  p.floor=4;p.x=200;p.y=heightAt(r.map.floors[4],200);
  tick(r,22,{x:-1});assert.equal(r.state,'play');
  r.jump();tick(r,85,{y:0});assert.equal(p.floor,4);
  tick(r,20,{y:-1});assert.equal(p.ladder.kind,'finish');
  tick(r,25,{y:1});assert.equal(p.floor,4);assert.equal(r.state,'play');
  tick(r,60,{y:-1});assert.equal(p.floor,5);assert.equal(r.score,1000);
  const time=r.clock;tick(r,240,{x:1});assert.equal(r.state,'next');assert.equal(r.clock,time);
  assert.equal(r.score,1000);r.action();assert.equal(r.level,2);assert.equal(r.state,'intro');
});
test('countdown prevents movement and new barrels until go',()=>{
  const r=new Run();r.action();
  for(const expected of ['3','2','1','GO!']){
    assert.equal(countdown(r.time),expected);assert.equal(r.clock,0);
    assert.equal(r.player.x,65);assert.equal(r.barrels.length,0);
    tick(r,Math.round((expected==='GO!'?.5:1)/DT),{x:1});
  }
  assert.equal(r.state,'play');assert(r.player.x>65);
});
test('dance alternates steps, fists up and lands on the porch',()=>{
  const dancer=t=>pose({dance:t,floor:5},t);
  const left=dancer(.6),right=dancer(1);
  assert(left.near.ankle.y<right.near.ankle.y);
  assert(left.far.ankle.y>right.far.ankle.y);
  assert(celebration(1.4).y<-12);assert(Math.abs(celebration(1.8).y)<1e-6);
  for(const hand of ['near','far'])assert(dancer(1.8)[hand].wrist.y<dancer(1.8)[hand].shoulder.y);
});
test('no gaps at ladder landings, every moving bridge carries a standing player',()=>{
  for(let i=1;i<=12;i++){
    const r=new Run();r.level=i;r.setCourse();r.change('play');
    const m=r.map;
    for(const l of [...m.ladders,m.finish]){
      assert(supported(m.floors[l.i],l.x,0));
      if(l.i<4&&l.kind!=='refuge')assert(supported(m.floors[l.i+1],l.x,0));
    }
    for(const [j,f] of m.floors.entries()){
      if(!f.gap?.width)continue;
      r.resetLife();
      const b=bridge(f,0),x=(b.a+b.b)/2;
      Object.assign(r.player,{floor:j,x,y:heightAt(f,x)});
      tick(r,39);assert.equal(r.player.floor,j);
      assert(Math.abs(r.player.x-x-bridge(f,r.clock).a+b.a)<.01);
    }
  }
});
test('only valid numbered portraits map to roster slots, #0 is valid',async()=>{
  for(const n of ['-1','1e3','5.2','',10000,'#abc'])assert.equal(numberOf(n),null);
  assert.equal(numberOf('#0'),0);assert.equal(numberOf('9999'),9999);
  assert.equal(fileNumber('folder/Bored Ape Yacht Club #0123.PNG'),123);
  assert.equal(fileNumber('BAYC #4.jpg'),4);
  const files=['0.png','9999.webp','2931.jpg','other.png','abc.svg','10000.png'].map(name=>new File(['test'],name));
  assert.deepEqual((await entriesFor(files,null)).map(a=>a.id),[0,9999]);
  assert.equal((await entriesFor([files[3]],372))[0].id,372);
});
test('random is drawn only from available numbers and avoids the previous ape',()=>{
  assert.equal(drawNumber([2931],2931),2931);
  assert.equal(drawNumber([2931,0],2931),0);
  assert.equal(drawNumber([0,3124,9999],0,()=>0),3124);
  assert.equal(drawNumber([0,3124,9999],3124,()=>.99),9999);
});
test('stored and compressed numbered ZIP members can be read without extracting paths',async()=>{
  const plain=Buffer.from('archive reading test');
  for(const method of [0,8]){
    const name=Buffer.from('portraits/0042.png');
    const body=method===0?plain:deflateRawSync(plain);
    const header=Buffer.alloc(30),dir=Buffer.alloc(46),end=Buffer.alloc(22);
    header.writeUInt32LE(0x04034b50);header.writeUInt16LE(name.length,26);header.writeUInt16LE(method,8);
    dir.writeUInt32LE(0x02014b50);dir.writeUInt16LE(name.length,28);dir.writeUInt16LE(method,10);
    dir.writeUInt32LE(body.length,20);dir.writeUInt32LE(plain.length,24);
    end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,10);
    end.writeUInt32LE(dir.length+name.length,12);end.writeUInt32LE(header.length+name.length+body.length,16);
    const data=new Blob([header,name,body,dir,name,end]);
    const entries=await zipEntries(data);
    assert.equal(entries[0].id,42);assert.equal(await (await entries[0].read()).text(),plain.toString());
  }
  await assert.rejects(zipEntries(new Blob(['not a zip'])));
});
test('large numbered file set can be indexed without decoding every image at launch',async()=>{
  const files=Array.from({length:9996},(_,n)=>({name:n+'.png',size:128}));
  const records=await entriesFor(files,null);
  assert.equal(records.length,9995);
  assert.equal(records[0].id,0);
  assert.equal(records.at(-1).id,9995);
  assert(!records.some(f=>f.id===2931));
});
