// WebKit may forward a second finger as a gesture even with pointer capture.
// Cancel page movements without consuming taps or either independent pointer.
export function lockViewport(doc,...dialogs){
  function preventPan(event){
    if(!event.cancelable)return;
    if(dialogs.some(d=>d.open && d.contains(event.target)) && event.type==='touchmove'
        && event.touches.length===1)return;
    event.preventDefault();
  }
  for(const type of ['touchmove','gesturestart','gesturechange','gestureend']){
    doc.addEventListener(type,preventPan,{capture:true,passive:false});
  }
}
