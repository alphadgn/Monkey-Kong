// Local browser fixture. Load as a module before game.js in a preview copy of
// index.html and serve the test routes module from the same directory.
import {Run} from './engine.js?v=7';
import {navigate} from './routes.js';
const choose=Run.prototype.choose;
Run.prototype.choose=function(choice){
  if(!choose.call(this,choice))return false;
  const game=this;
  function simulate(label,event,offset){
    const btn=document.createElement('button');
    btn.textContent=label;
    btn.style='position:fixed;left:8px;bottom:'+offset+'px;z-index:8;background:#413491;padding:9px';
    document.body.append(btn);
    btn.onclick=()=>{
      for(let n=0;n<420&&game.state==='intro';n++)game.step({});
      if(game.state!=='play')return;
      event();
    };
  }
  simulate('Complete course',()=>navigate(game,0,0),64);
  simulate('Lose a life',()=>game.die(),16);
  return true;
};
