// Pointer lock requires a user gesture and browsers may consume Escape.
// Keep menu state independent of capture so touch, keyboard and drag still work.
export function walkInput({canvas,controls,modal,resume,enter,touchMenu,reset,turn,automatic,onPause}){
  let walking=false,paused=false,captured=false,pending=false,drag=null;
  let walked=0,hidden=false,revealing=false;
  function showHUD(){
    walked=0;hidden=false;
    document.body.classList.remove('walkHidden');
  }
  function movement(seconds){
    if(!walking||paused||modal.open||hidden||document.hidden)return;
    walked+=seconds;
    if(walked>=5){
      hidden=true;
      document.body.classList.add('walkHidden');
    }
  }
  const touch=matchMedia('(pointer: coarse)');
  const free=()=>walking&&!paused&&!modal.open&&!automatic();
  const locked=()=>document.pointerLockElement===canvas;
  function clear(){
    drag=null;reset();
  }
  function refresh(){
    controls.hidden=walking&&!paused;
    resume.hidden=!walking;
    enter.hidden=!free()||locked()||touch.matches||!canvas.requestPointerLock;
    touchMenu.hidden=!walking||paused||modal.open||(!touch.matches&&!!canvas.requestPointerLock);
    if(paused){
      controls.setAttribute('role','dialog');
      controls.setAttribute('aria-label','Walk menu');
    }else{
      controls.removeAttribute('role');
      controls.removeAttribute('aria-label');
    }
  }
  function release(){
    clear();captured=false;
    if(locked())document.exitPointerLock();
  }
  function pause(){
    if(!walking||modal.open||paused)return;
    showHUD();paused=true;
    release();onPause();refresh();
    controls.scrollTop=0;
    resume.focus({preventScroll:true});
  }
  function unavailable(){
    pending=false;
    enter.querySelector('b').textContent='Click to retry or drag to look';
    refresh();
  }
  function play(capture=true){
    if(!walking||modal.open)return;
    paused=false;
    canvas.focus({preventScroll:true});
    refresh();
    if(!capture||!free()||pending||locked()||touch.matches||!canvas.requestPointerLock)return;
    pending=true;
    try{canvas.requestPointerLock()?.catch(unavailable);}
    catch{unavailable();}
  }
  function setWalk(active){
    clear();
    showHUD();walking=active;paused=false;
    document.body.classList.toggle('walking',active);
    if(!active)release();
    refresh();
  }
  function toggle(){
    if(paused)play();else pause();
  }
  document.addEventListener('pointerlockchange',()=>{
    pending=false;
    if(locked()){
      if(!free()){release();return;}
      drag=null;captured=true;
      enter.querySelector('b').textContent='Click to look around';
    }else if(captured){
      // An explicit exit for a dialog or camera switch cleared captured.
      captured=false;pause();
    }
    refresh();
  });
  document.addEventListener('pointerlockerror',unavailable);
  modal.addEventListener('close',refresh);
  touch.addEventListener('change',refresh);
  resume.onclick=enter.onclick=()=>play();
  touchMenu.onclick=pause;
  canvas.addEventListener('pointerdown',e=>{
    if(!walking||modal.open)return;
    if(e.button===2)return;
    if(e.button!==0||!e.isPrimary)return;
    if(paused){play(e.pointerType==='mouse');return;}
    if(!free()||locked())return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    if(e.pointerType==='mouse')play();
  });
  // Locked mice may deliver mouse events without a corresponding pointer event.
  // One right click may produce both mousedown and contextmenu. Consume
  // the entire gesture when revealing the HUD, including under pointer lock.
  canvas.addEventListener('mousedown',e=>{
    if(!walking||modal.open||e.button!==2)return;
    revealing=hidden;
    if(revealing)showHUD();else pause();
  });
  document.addEventListener('contextmenu',e=>{
    if(document.body.matches('.voyage:not(.inspector)'))return;
    if(walking&&!modal.open&&(e.target===canvas||paused)){
      e.preventDefault();
      if(!revealing)pause();
      revealing=false;
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||!free()||locked())return;
    turn(e.clientX-drag.x,e.clientY-drag.y);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  document.addEventListener('mousemove',e=>{
    if(locked()&&free())turn(e.movementX,e.movementY);
  });
  function blur(){
    clear();
    if(walking&&!modal.open&&(locked()||captured||automatic()))pause();
  }
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
  return {setWalk,movement,get hidden(){return hidden;},toggle,play,refresh,release,get paused(){return paused;}};
}
