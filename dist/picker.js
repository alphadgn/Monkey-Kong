import {Roster,ORIGINAL,numberOf,drawNumber} from './roster.js?v=7';
import {courseName} from './courses.js?v=7';

const el=id=>document.getElementById(id);
function preview(canvas,image){
  canvas.hidden=!image;
  if(!image)return;
  const g=canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.drawImage(image,0,0,canvas.width,canvas.height);
}
// The picker may only be opened before a new game.
export class Picker {
  constructor(original,start){
    this.roster=new Roster(original);
    this.player={id:ORIGINAL,random:false};
    this.start=start;this.dialog=el('picker');
    this.seq=0;this.busy=false;
    const input=el('apeId');
    input.onfocus=()=>input.select();
    input.oninput=()=>{this.showList(false);this.populate(numberOf(input.value))};
    input.onkeydown=e=>{
      if(e.key==='Enter'){e.preventDefault();if(!e.repeat&&!el('go').disabled)el('go').click()}
    };
    el('byId').onclick=()=>this.setMode(false);
    el('random').onclick=()=>this.setMode(true);
    el('redraw').onclick=()=>this.populate(this.randomId(this.candidate?.id));
    el('go').onclick=()=>{
      if(!this.dialog.open||this.busy||!this.candidate)return;
      if(this.confirming){
        const chosen=this.candidate;
        this.dialog.close();
        this.start(chosen);
      }else this.confirm(true);
    };
    el('backToPick').onclick=()=>this.confirm(false);
    el('artList').onclick=()=>this.showList(el('numbers').hidden);
    el('addArt').onclick=()=>{
      if(this.busy)this.cancel=true;
      else el('files').click();
    };
    el('files').onchange=()=>this.importFiles();
    el('closePicker').onclick=()=>this.dialog.close();
    this.dialog.oncancel=e=>{if(this.busy)e.preventDefault()};
    this.dialog.onclose=()=>{this.seq++};
    this.roster.loaded.then(()=>{
      if(this.dialog.open&&!this.busy&&!this.confirming){
        this.updateList();
        if(!this.candidate)this.populate(numberOf(input.value));
      }
    });
  }
  randomId(previous){
    return drawNumber([...this.roster.keys],previous);
  }
  updateList(){
    const count=this.roster.keys.size;
    el('artList').textContent=count===1?'1 available':count.toLocaleString()+' available';
    el('redraw').hidden=count<2;
  }
  showList(show){
    el('artList').setAttribute('aria-expanded',String(show));
    const list=el('numbers');list.hidden=!show;list.replaceChildren();
    if(!show)return;
    const ids=[...this.roster.keys].sort((a,b)=>a-b);
    let cursor=0;
    const more=()=>{
      for(const id of ids.slice(cursor,cursor+60)){
        const b=document.createElement('button');b.type='button';b.textContent='#'+id;
        b.onclick=()=>{el('apeId').value=id;this.showList(false);this.populate(id)};
        list.append(b);
      }
      cursor+=60;
      if(cursor<ids.length){
        const button=document.createElement('button');button.textContent='More';
        button.onclick=()=>{button.remove();more()};list.append(button);
      }
    };more();
  }
  show(r){
    if(!r.canChoose||this.dialog.open)return;
    this.player=r.character||this.player;
    const selected=this.player;
    el('apeId').value=selected.id;
    this.updateList();
    this.dialog.showModal();
    this.setMode(selected.random,selected.random?this.randomId(this.player.id):selected.id);
  }
  setMode(random,id){
    this.random=random;
    el('byId').setAttribute('aria-pressed',String(!random));
    el('random').setAttribute('aria-pressed',String(random));
    this.showList(false);
    this.confirm(false);
    this.populate(id??(random?this.randomId(this.player.random?this.player.id:null):numberOf(el('apeId').value)));
  }
  async populate(id){
    const seq=++this.seq,random=this.random;
    this.candidate=null;
    const note=el('pickNote'),portrait=el('portrait');
    el('go').disabled=true;
    el('addArt').textContent='+ Add portraits';
    preview(portrait,null);
    portrait.setAttribute('aria-label','No portrait selected');
    if(id===null){note.textContent='Enter a BAYC number from 0 to 9999.';return}
    if(!this.roster.keys.has(id)){
      note.textContent='No portrait for #'+id+' yet. Add its image or choose an available number.';
      el('addArt').textContent='+ Add #'+id+' or a ZIP';
      return;
    }
    note.textContent='Loading portrait…';
    try{
      const image=await this.roster.get(id);
      if(this.seq!==seq)return;
      if(!image)throw Error();
      this.candidate={id,image,random};
      preview(portrait,image);portrait.setAttribute('aria-label','BAYC #'+id);
      el('picked').textContent='BAYC #'+id;
      note.textContent=random?(this.roster.keys.size===1?'Only #2931 is available. Add portraits for more variety.':'One random ape for the whole game.'):'';
      el('go').disabled=false;
    }catch{
      if(this.seq===seq)note.textContent='This portrait could not load. Add it again or choose another.';
    }
  }
  confirm(on){
    this.confirming=on;
    this.showList(false);
    this.dialog.classList.toggle('confirm',on);
    el('tabs').hidden=el('addArea').hidden=el('pickNote').hidden=on;
    el('numberPanel').hidden=on||this.random;
    el('drawPanel').hidden=on||!this.random;
    el('confirmPanel').hidden=el('backToPick').hidden=!on;
    el('lockNote').hidden=!on;
    el('selectTitle').textContent=on?'Play as this ape?':'Choose your ape';
    el('go').textContent=on?'Confirm':'Start game';
    if(on){
      el('identity').textContent='BAYC #'+this.candidate.id;
      el('confirmLevel').textContent='Level 1 · '+courseName(1);
      el('go').focus({preventScroll:true});
    }
  }
  async importFiles(){
    const files=Array.from(el('files').files);
    if(!files.length)return;
    const fallback=this.random?null:numberOf(el('apeId').value);
    this.busy=true;this.cancel=false;this.seq++;
    this.showList(false);
    const lock=on=>{for(const id of ['byId','random','closePicker','redraw','apeId','artList','go'])el(id).disabled=on};
    lock(true);
    const hint=el('addHint'),add=el('addArt');
    add.textContent='Stop import';
    let id=this.candidate?.id??fallback??ORIGINAL;
    try{
      const result=await this.roster.add(files,fallback,(n,total)=>{
        hint.textContent='Importing '+(n+1)+' of '+total;return !this.cancel;
      });
      const {count,last}=result;
      if(count){
        id=count===1?last:this.roster.keys.has(id)?id:last;
        hint.textContent=count+' added '+(this.roster.db?'in this browser.':'for this session only.');
      }else hint.textContent='Use numbered PNG, JPG or WebP files, or a ZIP. #2931 is built in.';
    }catch(e){hint.textContent=e.message||'Import failed. Try numbered image files.'}
    finally{
      this.busy=false;el('files').value='';lock(false);this.updateList();
      el('apeId').value=id;
      this.populate(this.random?this.randomId(this.player.id):id);
    }
  }
  control(key){
    if(!this.dialog.open||this.busy)return;
    if(key==='back'){
      if(this.confirming)this.confirm(false);
      else this.dialog.close();
      return;
    }
    if(key==='accept'){el('go').click();return}
    if(this.confirming)return;
    if(key==='left'||key==='right'){
      const random=key==='right';
      if(random!==this.random)this.setMode(random);
      return;
    }
    if(key!=='up'&&key!=='down')return;
    if(this.random){this.populate(this.randomId(this.candidate?.id));return}
    const ids=[...this.roster.keys].sort((a,b)=>a-b);
    const i=ids.indexOf(numberOf(el('apeId').value));
    const next=ids[i===-1?0:(i+(key==='up'?-1:1)+ids.length)%ids.length];
    el('apeId').value=next;this.showList(false);this.populate(next);
  }
}
