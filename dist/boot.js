// Let players read pairing instructions even while the game assets are loading.
(()=>{
  const byId=id=>document.getElementById(id);
  const help=byId('instructions');
  byId('help').onclick=()=>{
    help.showModal();
    help.scrollTop=0;
  };
  for(const id of ['dismissGuide','closeHelp'])byId(id).onclick=()=>help.close();
  const fail=()=>{
    if(document.body.dataset.running==='yes')return;
    byId('message').textContent='Game unavailable';
    byId('detail').textContent='Check your connection and press Retry.';
    byId('notice').hidden=false;
    byId('action').disabled=false;
    byId('actionText').textContent='Retry';
    byId('action').onclick=()=>location.reload();
  };
  window.addEventListener('game-failed',fail);
  document.querySelector('script[type="module"]').addEventListener('error',fail);
  setTimeout(fail,12000);
})();
