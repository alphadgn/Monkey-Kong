import {joystick} from './engine.js?v=7';

const still=Object.freeze({x:0,y:0});
const pressed=(pad,n)=>Boolean(pad.buttons[n]?.pressed || pad.buttons[n]?.value>.5);
function compatible(pad){
  return pad&&pad.connected!==false&&pad.buttons?.length>=10&&
    (pad.mapping==='standard'||(!pad.mapping&&/dualsense|dualshock|playstation|wireless controller|054c/i.test(pad.id)));
}
// Standard layout: south = Cross/A, east = Circle/B, west = Square/X.
// Accept Options/Menu and the west face button for platforms reserving Options.
function read(pad){
  const dpad=[12,13,14,15].map(n=>Number(pressed(pad,n)));
  const x=Number(pad.axes?.[0])||0,y=Number(pad.axes?.[1])||0;
  const axis=dpad.some(Boolean)?{x:dpad[3]-dpad[2],y:dpad[1]-dpad[0]}:
    Math.hypot(x,y)<.22?still:joystick(x,y);
  return {index:pad.index,id:pad.id,axis,
    pause:pressed(pad,9)||pressed(pad,2),accept:pressed(pad,0),back:pressed(pad,1),
    left:axis.x<-.58,right:axis.x>.58,up:axis.y<0,down:axis.y>0};
}
const keys=['pause','back','accept','left','right','up','down'];
export class Controller {
  constructor(){
    this.status='idle';this.previous=null;this.axis=still;this.used=false;this.ignore=false;
  }
  suspend(){
    this.ignore=true;this.axis=still;
  }
  poll(device){
    let pads=[],unavailable=false;
    try{
      if(typeof device?.getGamepads!=='function')unavailable=true;
      else pads=Array.from(device.getGamepads()||[]).filter(p=>p&&p.connected!==false);
    }catch{unavailable=true}
    const old=this.previous,available=pads.filter(compatible).map(read);
    // Don't steal control from the active player because another pad connects.
    let pad=old&&available.find(p=>p.index===old.index&&p.id===old.id);
    const lost=Boolean(old&&!pad);
    const interrupt=lost&&this.used;
    if(lost){this.used=false;this.suspend()}
    const active=p=>keys.some(key=>p[key])||p.axis.x!==0||p.axis.y!==0;
    if(!this.used)pad=available.find(active)||pad;
    pad=pad||available[0]||null;
    const status=pad?'connected':unavailable?'unavailable':pads.length?'unsupported':'idle';
    const changed=this.status!==status;
    this.status=status;
    const same=old&&pad&&pad.index===old.index&&pad.id===old.id;
    this.previous=pad;
    if(pad&&this.ignore&&!active(pad))this.ignore=false;
    this.axis=pad&&!this.ignore?pad.axis:still;
    let key=null;
    if(pad&&!this.ignore){
      if(active(pad))this.used=true;
      // Each press can perform at most one action, even when a dialog opens.
      key=keys.find(k=>pad[k]&&!(same&&old[k]))||null;
    }
    return {key,status,changed,interrupt};
  }
}

export function controllerAction(key,state,dialog){
  if(!key)return null;
  if(dialog==='help')return ['pause','back','accept'].includes(key)?'closeHelp':null;
  if(dialog==='picker')return 'picker';
  if(state==='play')return key==='accept'?'jump':key==='pause'?'activate':null;
  if(['ready','over','paused','staged','waiting','next'].includes(state)&&
    (key==='accept'||key==='pause'))return 'activate';
  return null;
}
