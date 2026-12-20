// Each phase gets its own gain node, so a new jingle can replace the music cleanly.
export const phrases={
  intro:[[196,0,.15],[233,.14,.15],[294,.28,.15],[392,.42,.15],[466,.56,.14],[587,.70,.34]],
  clear:[[392,0,.14],[494,.13,.14],[587,.26,.14],[784,.39,.24],[659,.63,.16],[784,.8,.14],[988,.95,.15],[1175,1.10,.51]],
  dead:[[330,0,.16],[277,.17,.17],[220,.35,.2],[165,.55,.23],[110,.78,.23],[73.42,1,.34]]
};
export class AudioTrack {
  constructor(showBlocked=()=>{}){
    this.enabled=true;this.state='ready';this.level=1;this.step=0;
    this.showBlocked=showBlocked;this.ctx=null;this.next=0;
    this.lastState='ready';
  }
  // Called synchronously in a click or key event. Never gate the game on a promise.
  unlock(){
    if(!this.enabled)return;
    try{
      if(!this.ctx){
        const Ctx=window.AudioContext||window.webkitAudioContext;
        this.ctx=new Ctx();
        this.master=this.ctx.createGain();this.master.gain.value=.78;
        this.master.connect(this.ctx.destination);
        this.ctx.onstatechange=()=>{
          if(this.ctx.state==='running')this.showBlocked(false);
          else if(this.enabled&&this.state==='play')this.showBlocked(true);
        };
        // Prime the output in the same trusted event on mobile WebKit.
        const starter=this.ctx.createBufferSource();
        starter.buffer=this.ctx.createBuffer(1,1,this.ctx.sampleRate);
        starter.connect(this.master);starter.start();
      }
      const unlock=this.ctx.resume();
      if(unlock)unlock.catch(()=>this.showBlocked(this.enabled));
      if(this.ctx.state==='running')this.showBlocked(false);
      if(this.state==='play'&&!this.bus)this.begin();
    }catch{this.showBlocked(true)}
  }
  toggle(){
    this.enabled=!this.enabled;
    if(this.enabled){
      this.unlock();
      if(this.master)this.master.gain.value=.78;
      if(this.state==='play')this.begin();
    }else{
      this.showBlocked(false);this.stop();
      if(this.master)this.master.gain.value=0;
    }
  }
  stop(){
    if(!this.bus)return;
    const old=this.bus,t=this.ctx.currentTime;
    old.gain.setTargetAtTime(0,t,.008);
    setTimeout(()=>old.disconnect(),80);this.bus=null;
  }
  sync(state,level){
    if(state==='record')return;
    if(state==='jump'){
      if(!this.bus||!this.enabled||this.state!=='play')return;
      const t=this.ctx.currentTime;
      this.voice(185,t,.19,.21,'triangle',718);
      this.voice(100,t,.12,.095,'sine',350);
      return;
    }
    this.stop();
    this.lastState=this.state;this.state=state;this.level=level;
    if(state==='play' && this.lastState!=='paused')this.step=0;
    if(!this.ctx||!this.enabled)return;
    this.begin();
  }
  begin(){
    if(this.bus||!this.ctx||!this.enabled)return;
    const c=this.ctx;
    this.bus=c.createGain();this.bus.connect(this.master);
    const t=c.currentTime+.018;
    if(this.state==='play'){
      this.next=t;this.pump();
      if(c.state!=='running')this.showBlocked(true);
    }else if(phrases[this.state]){
      if(this.state==='intro'){
        for(const at of [0,1,2])this.voice(330,t+at,.11,.11,'sine');
      }
      const start=this.state==='intro'?2.38:0;
      for(const [f,offset,d] of phrases[this.state]){
        const delay=start+offset;
        this.voice(f,t+delay,d,.20,'triangle',this.state==='dead'?f*.84:0);
        this.voice(f/2,t+delay,d,.115,'sine');
        if(this.state==='clear')this.voice(f*1.5,t+delay+.065,d,.054,'triangle');
      }
    }
  }
  voice(f,t,d,v,wave,end=0){
    const c=this.ctx,osc=c.createOscillator(),env=c.createGain();
    osc.type=wave;osc.frequency.setValueAtTime(f,t);
    if(end)osc.frequency.exponentialRampToValueAtTime(end,t+d*.81);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(v,t+.012);
    env.gain.exponentialRampToValueAtTime(v*.45,t+d*.55);
    env.gain.exponentialRampToValueAtTime(.0001,t+d);
    osc.connect(env);env.connect(this.bus);
    osc.start(t);osc.stop(t+d+.008);
  }
  pump(){
    if(this.state!=='play'||!this.enabled||!this.bus)return;
    const now=this.ctx.currentTime;
    const beat=60/Math.min(118,87+(this.level-1)*2)/4;
    if(this.next<now-.04)this.next=now+.01;
    while(this.next<now+.17){
      const k=this.step%128,t=this.next,i=k%16,bar=k>>4;
      const root=[73.416,73.416,61.735,65.406,73.416,87.307,58.27,55][bar];
      // Pulsing low strings, doubled one octave up for small speakers.
      if(i%2===0){
        const freq=root*[1,1,1.5,1,2,1.5,1,1.5][i>>1];
        const amp=i%4===0?.195:.103;
        this.voice(freq,t,beat*1.94,amp,'sine');
        this.voice(freq*2,t,beat*1.65,amp*.51,'triangle');
        this.voice(freq*3.005,t,beat*1.23,amp*.12,'triangle');
      }
      if([0,6,8,14].includes(i))this.voice(134,t,.168,.18,'sine',36);
      if(i===0||i===8){
        this.voice(root*1.495,t,beat*7.92,.066,'triangle');
        this.voice(root*2.007,t,beat*7.91,.05,'sine');
      }
      if(i===4||i===12)this.voice(root*4,t,.112,.046,'triangle',118);
      if(i===3||i===10||i===15){
        const motif=[3,3.56,4,3,4,3,4.75,4][bar];
        this.voice(root*motif,t,beat*(i===15?1:3),.054,'triangle');
      }
      this.next+=beat;this.step++;
    }
  }
}
