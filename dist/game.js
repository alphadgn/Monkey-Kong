import {lockViewport} from "./viewport.js?v=7";
import {Controller,controllerAction} from './controller.js?v=7';
import {Picker} from './picker.js?v=7';
import {courseName} from './courses.js?v=7';
import {Run,DT,joystick,countdown} from './engine.js?v=7';
import {AudioTrack} from './audio.js?v=7';
import {View,label} from './art.js?v=7';

const el=id=>document.getElementById(id);
const action=el('action'),stick=el('stick'),jump=el('jump'),sound=el('sound'),help=el('instructions');
lockViewport(document,help,el('picker'));
function load(img,src){
  return new Promise((resolve,reject)=>{
    function check(){
      if(img.naturalWidth)resolve(img);else reject(Error('Image unavailable'));
    }
    img.onload=check;img.onerror=()=>reject(Error('Image unavailable'));
    if(src)img.src=src;
    if(img.complete)check();
  });
}
async function boot(){
  const [cover,portrait,hero,crest]=await Promise.all([
    load(el('cover')),load(new Image(),'assets/bayc-2931.jpg'),
    load(new Image(),'assets/hero.png'),load(el('crest'))
  ]);
  const view=new View(el('game'),{cover,portrait,hero,crest});
  let best=0;
  try{best=Number.parseInt(localStorage.getItem('monkeyKongBest') ?? localStorage.getItem('baycHigh'),10)||0}catch{}
  let blocked=false;
  const music=new AudioTrack(value=>{
    blocked=value;el('soundWarning').hidden=!value;
    if(value)sound.setAttribute('aria-label','Enable sound');
    else sound.setAttribute('aria-label',music.enabled?'Sound on':'Sound off');
  });
  const keyboard=new Set();
  let axis={x:0,y:0},stickId=null,jumpId=null;
  let last=0,accumulator=0,painted=-1,dirty=true,pulse=null;
  const r=new Run(onEvent,best);
  const controller=new Controller();
  const picker=new Picker(portrait,choice=>{
    if(!r.canChoose)return;
    music.unlock();
    if(r.choose(choice)){
      view.selectPortrait(r.character.id,r.character.image);
      const thumb=el('mini').getContext('2d');
      thumb.clearRect(0,0,96,96);thumb.drawImage(r.character.image,0,0,96,96);
      el('miniName').textContent='BAYC #'+r.character.id;
    }
  });
  function releaseStick(){
    stickId=null;axis={x:0,y:0};stick.classList.remove('active');
    el('knob').style.transform='';el('shaft').style.transform='';
  }
  function releaseJump(){jumpId=null;jump.classList.remove('held')}
  function release(){keyboard.clear();releaseStick();releaseJump()}
  function onEvent(event){
    if(event==='record'){
      try{localStorage.setItem('monkeyKongBest',r.best)}catch{}
      return;
    }
    try{music.sync(event,r.level)}catch{music.showBlocked(true)}
    if(event==='jump')return;
    release();refresh();
    syncTimer();
  }
  function refresh(){
    const mode=r.state;
    const offers={ready:'Start',play:'Pause',paused:'Resume',staged:'Resume',waiting:'Retry',next:'Continue',over:'Play again'};
    const title=offers[mode]||({intro:'Ready',dead:'Wait',clear:'Clear'})[mode];
    action.dataset.label=title;action.disabled=!offers[mode];
    label(el('actionText'),title);
    action.setAttribute('aria-label',title);
    jump.disabled=mode!=='play';
    el('currentApe').hidden=!r.character||mode!=='paused';
    el('notice').dataset.mode=mode;
    const message={
      intro:[countdown(r.time),'Level '+r.level+' · '+r.map.name],
      staged:['Ready?','Press Resume to restart the countdown'],
      paused:['Paused','Press Resume to continue'],
      dead:[r.lives?'Life lost':'Last life lost',r.lives+' '+(r.lives===1?'life':'lives')+' left'],
      waiting:['Level '+r.level+' · Ready?',r.lives+(r.lives===1?' life':' lives')+' left · Press Retry when ready'],
      over:['Game over','Score '+r.score.toLocaleString('en-US')+' · Press Play Again to choose your ape'],
      clear:['Clubhouse reached','+1,000 points'],
      next:['Level '+(r.level+1)+' · Ready?',courseName(r.level+1)+' · Press Continue when ready']
    }[mode];
    el('notice').hidden=!message;
    if(message){
      el('message').textContent=message[0];el('detail').textContent=message[1];
    }
    el('status').textContent=message?message.join(' '):mode==='ready'?'Monkey Kong. Press Start to play.':'Level '+r.level+' in play';
    dirty=true;
  }
  function activate(){
    if(action.disabled||help.open||picker.dialog.open)return;
    if(r.canChoose){
      // A physical controller press may not unlock the browser's audio context.
      // Prime it on the first trusted Start interaction as well as confirmation.
      music.unlock();picker.show(r);return;
    }
    if(r.state!=='play')music.unlock();
    r.action();
  }
  function toggleSound(){
    if(blocked&&music.enabled&&music.ctx)music.unlock();
    else if(r.state==='ready'){music.enabled=!music.enabled}
    else music.toggle();
    sound.setAttribute('aria-pressed',String(music.enabled));
    sound.setAttribute('aria-label',blocked?'Enable sound':music.enabled?'Sound on':'Sound off');
  }
  function suspend(){
    controller.suspend();release();
    if(r.state==='play')r.action();
    else if(r.state==='intro')r.change('staged');
    last=0;accumulator=0;
  }
  function steer(event){
    if(event.pointerId!==stickId)return;
    const rect=stick.getBoundingClientRect(),radius=rect.width*.33;
    let x=(event.clientX-rect.left-rect.width*.5)/radius;
    let y=(event.clientY-rect.top-rect.height*.5)/radius;
    const limit=Math.max(1,Math.hypot(x,y));x/=limit;y/=limit;
    axis=joystick(x,y);
    el('knob').style.transform='translate3d('+(x*61)+'%,'+(y*61-13)+'%,0)';
    el('shaft').style.transform='rotate('+Math.atan2(x,.4-y)+'rad) scaleY('+Math.max(.4,Math.hypot(x,.4-y)*1.62)+')';
  }
  stick.onpointerdown=e=>{
    if(r.state!=='play'||stickId!==null||e.button!==0)return;
    e.preventDefault();stickId=e.pointerId;
    stick.setPointerCapture(e.pointerId);stick.classList.add('active');steer(e);
  };
  stick.onpointermove=e=>{
    if(e.pointerId!==stickId)return;
    if(e.cancelable)e.preventDefault();
    steer(e);
  };
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
    if(e.pointerId===stickId)releaseStick();
  };
  jump.onpointerdown=e=>{
    if(r.state!=='play'||jumpId!==null||e.button!==0)return;
    e.preventDefault();jumpId=e.pointerId;jump.setPointerCapture(jumpId);jump.classList.add('held');r.jump();
  };
  jump.onpointerup=jump.onpointercancel=jump.onlostpointercapture=e=>{
    if(e.pointerId===jumpId)releaseJump();
  };
  jump.onclick=e=>{if(e.detail===0)r.jump()};
  stick.oncontextmenu=jump.oncontextmenu=e=>e.preventDefault();
  action.onclick=activate;
  sound.onclick=toggleSound;
  el('help').addEventListener('click',suspend);
  const moves={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
  window.addEventListener('keydown',e=>{
    if(help.open||picker.dialog.open||e.ctrlKey||e.metaKey||e.altKey)return;
    if(moves[e.code]){
      e.preventDefault();if(r.state==='play')keyboard.add(e.code);return;
    }
    if(e.code==='Space'&&r.state==='play'){
      e.preventDefault();if(!e.repeat)r.jump();return;
    }
    if(e.repeat)return;
    if(e.code==='KeyM'){e.preventDefault();toggleSound()}
    if((e.code==='KeyP'||e.code==='Escape')&&['play','paused'].includes(r.state)){
      e.preventDefault();activate();
    }
    if(e.code==='Enter'&&(e.target===document.body||e.target===action)&&r.state!=='play'){
      e.preventDefault();activate();
    }
  });
  window.addEventListener('keyup',e=>keyboard.delete(e.code));
  window.addEventListener('blur',suspend);
  window.addEventListener('pagehide',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
  let nextPoll=0,toastTimer,focused=document.hasFocus();
  function padStatus(status){
    const connected=status==='connected';
    if(connected&&['paused','staged'].includes(r.state))refresh();
    document.body.classList.toggle('hasPad',connected);
    el('padPicker').hidden=!connected;
    el('padState').textContent={
      connected:'Controller connected',
      unsupported:'Use a controller with a standard button layout.',
      unavailable:'Controller input is unavailable here. Open the game directly in a supported browser.',
      idle:'Waiting for a controller'
    }[status];
    if(connected||status==='idle'){
      const toast=el('padToast');
      toast.textContent=connected?'Controller connected':'Controller disconnected';
      toast.hidden=false;clearTimeout(toastTimer);
      toastTimer=setTimeout(()=>{toast.hidden=true},1800);
    }
  }
  function pollController(){
    if(!focused||document.hidden)return;
    const now=performance.now();
    if(now<nextPoll)return;
    nextPoll=now+5;
    const {status,key,changed,interrupt}=controller.poll(navigator);
    if(changed)padStatus(status);
    if(interrupt){
      if(r.state==='play'||r.state==='intro'){
        suspend();
        el('detail').textContent='Controller disconnected. Reconnect or use touch, then press Resume.';
        el('status').textContent=el('detail').textContent;
      }
      return;
    }
    if(!key)return;
    const dialog=help.open?'help':picker.dialog.open?'picker':null;
    switch(controllerAction(key,r.state,dialog)){
      case 'closeHelp':help.close();break;
      case 'picker':picker.control(key);break;
      case 'activate':activate();break;
      case 'jump':r.jump();break;
    }
  }
  window.addEventListener('blur',()=>{focused=false});
  window.addEventListener('focus',()=>{focused=true;nextPoll=0});
  window.addEventListener('pageshow',()=>{focused=document.hasFocus();nextPoll=0});
  window.addEventListener('gamepadconnected',()=>{nextPoll=0});
  window.addEventListener('gamepaddisconnected',()=>{nextPoll=0;pollController()});
  function getInput(){
    // A finger resting on the virtual stick gets exclusive steering until release.
    const base=stickId===null?controller.axis:axis;
    if(!keyboard.size)return base;
    const move={l:0,r:0,u:0,d:0};
    for(const code of keyboard)move[moves[code]]=1;
    return {x:move.r-move.l||base.x,y:move.d-move.u||base.y};
  }
  // Use the same monotonic clock for both paths. A slow display must not
  // stretch jingles, swallow joystick releases or leave gaps in the music.
  function syncTimer(){
    const active=['play','intro','clear','dead'].includes(r.state);
    if(active && pulse===null){
      last=performance.now();accumulator=0;
      pulse=setInterval(advance,1000/60);
    }else if(!active && pulse!==null){
      clearInterval(pulse);pulse=null;
    }
  }
  function advance(){
    pollController();
    if(pulse===null || document.hidden)return;
    const now=performance.now();
    const elapsed=last?Math.min((now-last)/1000,.15):0;
    last=now;
    accumulator+=elapsed;
    if(accumulator>=DT){
      const input=getInput();
      while(accumulator>=DT){
        accumulator-=DT;
        r.step(input);
        if(pulse===null)break;
      }
      dirty=true;
    }
    try{music.pump()}catch{music.showBlocked(true)}
  }
  function frame(ms){
    advance();
    if(dirty||(r.state==='ready'&&ms-painted>80)){
      if(r.state==='intro'&&el('message').textContent!==countdown(r.time)){
        el('message').textContent=countdown(r.time);
        el('status').textContent=countdown(r.time);
      }
      view.draw(r,ms/1000);painted=ms;dirty=false;
    }
    requestAnimationFrame(frame);
  }
  view.draw(r,0);
  label(jump.firstElementChild,'Jump');
  refresh();
  document.body.dataset.running='yes';
  requestAnimationFrame(frame);
}
boot().catch(error=>{console.error(error);window.dispatchEvent(new Event('game-failed'))});
