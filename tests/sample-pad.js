// Preview-only fixture. Load before game.js when exercising the UI with a simulated pad.
const pad={index:0,mapping:'standard',id:'Test controller',connected:true,
  buttons:Array.from({length:17},()=>({pressed:false,value:0})),axes:[0,0,0,0]};
Object.defineProperty(navigator,'getGamepads',{value:()=>[pad.connected?pad:null]});
const map={KeyJ:0,KeyK:1,KeyZ:9,KeyH:14,KeyL:15,KeyU:12,KeyN:13};
const guide=document.createElement('div');
guide.textContent='Preview test · J Cross / K Back / Z Options / H L Left Right / U N Up Down / V disconnect';
guide.style='position:absolute;top:0;left:0;width:168px;background:#201038;font-size:14px;padding:12px;z-index:20';
document.body.append(guide);
for(const type of ['keydown','keyup'])addEventListener(type,e=>{
  if(e.code==='KeyV'&&type==='keydown'&&!e.repeat)pad.connected=!pad.connected;
  const btn=pad.buttons[map[e.code]];
  if(btn){btn.pressed=type==='keydown';btn.value=Number(btn.pressed);e.preventDefault()}
},true);
